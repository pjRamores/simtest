import { type ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { adminApi } from '@/lib/adminApi';
import { useToastStore } from '@/stores/toastStore';
import { usePersistedState } from '@/hooks/usePersistedState';
import { DIFFICULTIES, DIFFICULTY_LABELS, type Question } from '@simtest/shared';
import { useAdminExamSubjects } from '@/hooks/useAdminExamSubjects';
import Modal from '@/components/Modal';
import QuestionSourceField from '@/components/admin/QuestionSourceField';

interface ImportPreviewRow {
  rowNumber: number;
  status: string;
  error?: string;
  duplicateQuestionId?: string;
  payload?: Record<string, unknown>;
}
export default function AdminQuestionImportExportPage() {
  const addToast = useToastStore((s) => s.addToast);

  const examSubjects = useAdminExamSubjects();
  const [format, setFormat] = useState<'json' | 'csv'>('json');
  const [rawData, setRawData] = useState('[]');
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [loadingConfirm, setLoadingConfirm] = useState(false);
  const [loadingExport, setLoadingExport] = useState<'json' | 'csv' | null>(null);
  const [loadingDatasetInfo, setLoadingDatasetInfo] = useState(false);
  const [lastBatchId, setLastBatchId] = useState<string | null>(null);
  const [mode, setMode] = useState<'skip_duplicates' | 'insert_all' | 'replace_exact'>('skip_duplicates');
  const [source, setSource] = useState('');
  const [preview, setPreview] = useState<{
    batchId: string;
    totalRows: number;
    validRows: number;
    duplicateRows: number;
    invalidRows: number;
    passagesDetected?: number;
    rows: ImportPreviewRow[];
  } | null>(null);
  const [compareRow, setCompareRow] = useState<ImportPreviewRow | null>(null);
  const [includeNear, setIncludeNear] = useState<Set<number>>(new Set());

  const toggleIncludeNear = (rowNumber: number) => {
    setIncludeNear((prev) => {
      const next = new Set(prev);
      if (next.has(rowNumber)) next.delete(rowNumber);
      else next.add(rowNumber);
      return next;
    });
  };

  // Duplicate rows the compare modal can page through.
  const duplicateRows = useMemo(() => preview?.rows.filter((r) => r.duplicateQuestionId) ?? [], [preview]);
  const compareIndex = compareRow ? duplicateRows.findIndex((r) => r.rowNumber === compareRow.rowNumber) : -1;
  const goToDuplicate = (index: number) => {
    const next = duplicateRows[index];
    if (next) setCompareRow(next);
  };
  const [exportFilters, setExportFilters] = usePersistedState('importExport.filters', {
    search: '',
    subjectArea: '',
    subtopic: '',
    topic: '',
    difficulty: '',
    type: '',
    status: '',
    includeDeleted: false,
  });
  const [datasetInfo, setDatasetInfo] = useState<{
    total: number;
    bySubject: Record<string, number>;
    byDifficulty: Record<string, number>;
  } | null>(null);

  const parsedData = useMemo(() => {
    if (format === 'csv') return rawData;
    try {
      const parsed = JSON.parse(rawData);
      if (Array.isArray(parsed)) return parsed;
      // Compound format: { passages: [...], questions: [...] }
      if (
        parsed &&
        typeof parsed === 'object' &&
        Array.isArray(
          (
            parsed as {
              questions?: unknown[];
            }
          ).questions,
        )
      ) {
        return parsed as { passages: Record<string, unknown>[]; questions: Record<string, unknown>[] };
      }
      return [];
    } catch {
      return [];
    }
  }, [format, rawData]);
  const topSubjects = useMemo(
    () =>
      Object.entries(datasetInfo?.bySubject ?? {})
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5),
    [datasetInfo?.bySubject],
  );

  const topDifficulties = useMemo(
    () =>
      Object.entries(datasetInfo?.byDifficulty ?? {})
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5),
    [datasetInfo?.byDifficulty],
  );

  // ── Local JSON file browsing ─────────────────────────────────────────
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const applyImportedText = (text: string) => {
    setRawData(text);
    setFormat('json');
    setPreview(null);
    addToast('success', 'Loaded JSON file into the import field.');
  };
  const browseJsonFile = async () => {
    const picker = (
      window as unknown as {
        showOpenFilePicker?: (options?: {
          id?: string;
          startIn?: string;
          multiple?: boolean;
          types?: Array<{ description?: string; accept: Record<string, string[]> }>;
        }) => Promise<Array<{ getFile: () => Promise<File> }>>;
      }
    ).showOpenFilePicker;

    // The File System Access API remembers the last-used directory per
    // `id`, so succeeding uploads reopen in the same folder.
    if (typeof picker === 'function') {
      try {
        const [handle] = await picker({
          id: 'question-import-json',
          startIn: 'documents',
          multiple: false,
          types: [{ description: 'JSON files', accept: { 'application/json': ['.json'] } }],
        });
        if (!handle) return;
        const file = await handle.getFile();
        applyImportedText(await file.text());
      } catch (err) {
        // The user cancelling the picker throws AbortError — ignore it.
        if ((err as DOMException)?.name !== 'AbortError') {
          addToast('error', 'Could not read the selected file.');
        }
      }
      return;
    }

    // Fallback for browsers without the File System Access API.
    fileInputRef.current?.click();
  };

  const onFileInputChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow re-selecting the same file
    if (!file) return;
    try {
      applyImportedText(await file.text());
    } catch {
      addToast('error', 'Could not read the selected file.');
    }
  };

  const clearImportData = () => {
    setRawData('');
    setPreview(null);
    setLastBatchId(null);
  };

  const runPreview = async () => {
    if (!source.trim()) {
      addToast('error', 'Select a source before previewing the import.');
      return;
    }
    setLoadingPreview(true);
    try {
      const result = await adminApi.previewQuestionImport(format, parsedData as string | Record<string, unknown>[], source.trim());
      setPreview(result);
      setIncludeNear(new Set());
      setLastBatchId(result.batchId);
      addToast('success', `Preview ready: ${result.validRows} valid, ${result.duplicateRows} duplicates.`);
    } catch (e) {
      const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
      addToast('error', msg ?? 'Could not preview import.');
    } finally {
      setLoadingPreview(false);
    }
  };

  const runConfirm = async () => {
    if (!preview?.batchId) {
      addToast('error', 'Run preview before confirming import.');
      return;
    }
    setLoadingConfirm(true);
    try {
      const result = await adminApi.confirmQuestionImport(preview.batchId, mode, [...includeNear]);
      addToast('success', `Import confirmed: inserted ${result.inserted}, updated ${result.updated}, skipped ${result.skipped}.`);
      setLastBatchId(preview.batchId);
      // Clear the payload so the same batch can't be re-imported by accident (Undo still uses lastBatchId).
      setRawData('');
      setPreview(null);
      setIncludeNear(new Set());
    } catch (e) {
      const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
      addToast('error', msg ?? 'Could not confirm import.');
    } finally {
      setLoadingConfirm(false);
    }
  };
  const runUndo = async () => {
    if (!lastBatchId) {
      addToast('error', 'No batch to undo.');
      return;
    }
    try {
      const result = await adminApi.undoQuestionImportBatch(lastBatchId);
      addToast('success', `Undo applied: reverted ${result.revertedInserts} inserts and ${result.revertedUpdates} updates.`);
    } catch (e) {
      const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
      addToast('error', msg ?? 'Could not undo batch.');
    }
  };

  const downloadFile = async (kind: 'json' | 'csv') => {
    setLoadingExport(kind);
    try {
      const result = await adminApi.exportQuestions({
        format: kind,
        status: exportFilters.status || undefined,
        includeDeleted: exportFilters.includeDeleted,
        search: exportFilters.search || undefined,
        subjectArea: exportFilters.subjectArea || undefined,
        subtopic: exportFilters.subtopic || undefined,
        topic: exportFilters.topic || undefined,
        difficulty: exportFilters.difficulty || undefined,
        type: exportFilters.type || undefined,
      });
      const url = URL.createObjectURL(result.blob);
      const filename = `questions-export-${Date.now()}.${kind}`;
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
      addToast('error', msg ?? 'Could not export questions.');
    } finally {
      setLoadingExport(null);
    }
  };

  const downloadJson = () => {
    void downloadFile('json');
  };

  const downloadCsv = () => {
    void downloadFile('csv');
  };

  useEffect(() => {
    let cancelled = false;
    const loadDatasetInfo = async () => {
      setLoadingDatasetInfo(true);
      try {
        const result = await adminApi.listQuestions({
          page: 1,
          limit: 1,
          includeDeleted: exportFilters.includeDeleted,
          search: exportFilters.search || undefined,
          subjectArea: exportFilters.subjectArea || undefined,
          subtopic: exportFilters.subtopic || undefined,
          topic: exportFilters.topic || undefined,
          difficulty: exportFilters.difficulty || undefined,
          type: exportFilters.type || undefined,
          publicationStatus: exportFilters.status || undefined,
        });
        if (cancelled) return;
        setDatasetInfo({
          total: result.total,
          bySubject:
            (
              result as unknown as Record<string, unknown> & {
                filterCounts?: { bySubject?: Record<string, number> };
              }
            ).filterCounts?.bySubject ?? {},
          byDifficulty:
            (
              result as unknown as Record<string, unknown> & {
                filterCounts?: { byDifficulty?: Record<string, number> };
              }
            ).filterCounts?.byDifficulty ?? {},
        });
      } catch {
        if (!cancelled) setDatasetInfo(null);
      } finally {
        if (!cancelled) setLoadingDatasetInfo(false);
      }
    };

    void loadDatasetInfo();
    return () => {
      cancelled = true;
    };
  }, [
    exportFilters.search,
    exportFilters.subjectArea,
    exportFilters.subtopic,
    exportFilters.topic,
    exportFilters.difficulty,
    exportFilters.type,
    exportFilters.status,
    exportFilters.includeDeleted,
  ]);
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Import Questions With Dedup</h2>
        <p className="mt-1 text-sm text-slate-600">
          Paste JSON array or CSV content, preview duplicate matches, then confirm with a dedup strategy. Imported rows are assigned to the selected set above.
        </p>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <label className="text-sm text-slate-700">
            Format
            <select value={format} onChange={(e) => setFormat(e.target.value as 'json' | 'csv')} className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm">
              <option value="json">JSON</option>
              <option value="csv">CSV</option>
            </select>
          </label>
          <label className="text-sm text-slate-700">
            Confirm mode
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as 'skip_duplicates' | 'insert_all' | 'replace_exact')}
              className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            >
              <option value="skip_duplicates">Skip duplicates</option>
              <option value="insert_all">Insert all rows</option>
              <option value="replace_exact">Replace exact duplicates</option>
            </select>
          </label>
        </div>

        <div className="mt-3">
          <label htmlFor="import-source" className="text-sm font-medium text-slate-700">
            Source <span className="text-rose-600">*</span>
          </label>
          <QuestionSourceField id="import-source" value={source} onChange={setSource} required />
          <p className="mt-1 text-xs text-slate-400">Applied to every question in this import for data-lineage / audit tracking.</p>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void browseJsonFile()}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Browse JSON file…
          </button>
          <button type="button" onClick={clearImportData} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
            Clear
          </button>
          <span className="text-xs text-slate-400">Loads the file into the field below and remembers the folder for next time.</span>
          <input ref={fileInputRef} type="file" accept="application/json,.json" onChange={(e) => void onFileInputChange(e)} className="hidden" />
        </div>

        <textarea
          value={rawData}
          onChange={(e) => setRawData(e.target.value)}
          rows={14}
          className="mt-3 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs"
          placeholder={
            format === 'json'
              ? '[{...}] or { "passages": [{"_id": "<ObjectId>", "title": "...", "subjectArea": "...", "source": "...", "content": "..."}], "questions": [{...}] }'
              : 'subjectArea,subtopic,difficulty,type,questionText,...'
          }
        />

        <p className="mt-2 text-xs text-slate-500">
          JSON supports all question types. For <strong>multiple_response</strong> use
          <code className="mx-1">correctAnswer</code> as an array of labels; for
          <strong>ordering</strong> use <code className="mx-1">correctOrder</code>; for
          <strong>matching</strong> use <code className="mx-1">prompts</code> +<code className="mx-1">correctMatches</code>. CSV covers single-answer multiple choice only — use
          JSON for ordering and matching.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={runPreview}
            disabled={loadingPreview}
            className="rounded-md bg-primary-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
          >
            {loadingPreview ? 'Previewing...' : 'Preview Import'}
          </button>
          <button
            type="button"
            onClick={runConfirm}
            disabled={loadingConfirm || !preview}
            className="rounded-md border border-emerald-300 px-3 py-1.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
          >
            {loadingConfirm ? 'Confirming...' : 'Confirm Import'}
          </button>
          <button
            type="button"
            onClick={runUndo}
            disabled={!lastBatchId}
            className="rounded-md border border-primary-300 px-3 py-1.5 text-sm font-semibold text-primary-700 hover:bg-primary-50 disabled:opacity-50"
          >
            Undo Last Batch
          </button>
        </div>
      </section>
      {preview && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900">Preview Summary</h3>
          <p className="mt-1 text-sm text-slate-600">
            Batch {preview.batchId} | total {preview.totalRows} | valid {preview.validRows} | duplicates {preview.duplicateRows} | invalid {preview.invalidRows}
            {typeof preview.passagesDetected === 'number' && preview.passagesDetected > 0 ? ` | passages ${preview.passagesDetected}` : ''}
          </p>
          {mode === 'skip_duplicates' && includeNear.size > 0 && (
            <p className="mt-1 text-sm font-medium text-emerald-700">
              {includeNear.size} near-duplicate{includeNear.size === 1 ? '' : 's'} marked to import despite “Skip duplicates”.
            </p>
          )}

          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-2">Row</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Duplicate</th>
                  <th className="px-3 py-2">Error</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {preview.rows.slice(0, 100).map((row) => (
                  <tr key={`${row.rowNumber}-${row.status}`}>
                    <td className="px-3 py-2">{row.rowNumber}</td>
                    <td className="px-3 py-2">{row.status}</td>
                    <td className="px-3 py-2 font-mono text-xs">
                      {row.duplicateQuestionId ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate">{row.duplicateQuestionId}</span>
                          <button
                            type="button"
                            onClick={() => setCompareRow(row)}
                            className="shrink-0 rounded border border-primary-300 px-2 py-0.5 font-sans text-[11px] font-semibold text-primary-700 hover:bg-primary-50"
                          >
                            Compare
                          </button>
                          {row.status === 'duplicate_near' && (
                            <button
                              type="button"
                              onClick={() => toggleIncludeNear(row.rowNumber)}
                              className={`shrink-0 rounded px-2 py-0.5 font-sans text-[11px] font-semibold ${
                                includeNear.has(row.rowNumber) ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'border border-slate-300 text-slate-600 hover:bg-slate-50'
                              }`}
                              title="Applies when confirm mode is “Skip duplicates”"
                            >
                              {includeNear.has(row.rowNumber) ? 'Will import' : 'Will skip'}
                            </button>
                          )}
                        </div>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="px-3 py-2 text-primary-700">{row.error ?? '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {compareRow && (
        <DuplicateCompareModal
          row={compareRow}
          mode={mode}
          included={includeNear.has(compareRow.rowNumber)}
          onToggleInclude={() => toggleIncludeNear(compareRow.rowNumber)}
          onClose={() => setCompareRow(null)}
          position={compareIndex + 1}
          total={duplicateRows.length}
          onPrev={() => goToDuplicate(compareIndex - 1)}
          onNext={() => goToDuplicate(compareIndex + 1)}
        />
      )}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Export Questions</h2>
        <p className="mt-1 text-sm text-slate-600">Filter the selected set, review dataset size, then export JSON or CSV.</p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <label className="text-sm text-slate-700">
            Search text
            <input
              type="text"
              value={exportFilters.search}
              onChange={(e) => setExportFilters((prev) => ({ ...prev, search: e.target.value }))}
              className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
              placeholder="Question text contains..."
            />
          </label>
          <label className="text-sm text-slate-700">
            Subtest (Subject)
            <select
              value={exportFilters.subjectArea}
              onChange={(e) => setExportFilters((prev) => ({ ...prev, subjectArea: e.target.value }))}
              className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            >
              <option value="">All</option>
              {examSubjects.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-700">
            Subtopic
            <input
              type="text"
              value={exportFilters.subtopic}
              onChange={(e) => setExportFilters((prev) => ({ ...prev, subtopic: e.target.value }))}
              className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
              placeholder="Exact subtopic"
            />
          </label>
          <label className="text-sm text-slate-700">
            Topic tags (comma-separated)
            <input
              type="text"
              value={exportFilters.topic}
              onChange={(e) => setExportFilters((prev) => ({ ...prev, topic: e.target.value }))}
              className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
              placeholder="grammar, vocabulary"
            />
          </label>
          <label className="text-sm text-slate-700">
            Difficulty
            <select
              value={exportFilters.difficulty}
              onChange={(e) => setExportFilters((prev) => ({ ...prev, difficulty: e.target.value }))}
              className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            >
              <option value="">All</option>
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {DIFFICULTY_LABELS[d]}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-700">
            Type
            <select
              value={exportFilters.type}
              onChange={(e) => setExportFilters((prev) => ({ ...prev, type: e.target.value }))}
              className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            >
              <option value="">All</option>
              <option value="multiple_choice">Multiple choice</option>
              <option value="multiple_response">Multiple response</option>
              <option value="ordering">Ordering</option>
              <option value="matching">Matching</option>
              <option value="passage_based">Passage-based</option>
            </select>
          </label>
          <label className="text-sm text-slate-700">
            Publish status
            <select
              value={exportFilters.status}
              onChange={(e) => setExportFilters((prev) => ({ ...prev, status: e.target.value }))}
              className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            >
              <option value="">Any</option>
              <option value="draft">Draft</option>
              <option value="in_review">In review</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </label>
          <label className="mt-6 inline-flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={exportFilters.includeDeleted} onChange={(e) => setExportFilters((prev) => ({ ...prev, includeDeleted: e.target.checked }))} />
            Include deleted questions
          </label>
        </div>
        <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
          {loadingDatasetInfo ? (
            <p>Calculating dataset info...</p>
          ) : (
            <>
              <p className="font-semibold text-slate-800">Dataset info</p>
              <p className="mt-1">Matching records: {datasetInfo?.total ?? 0}</p>
              <p className="mt-1 text-xs text-slate-600">
                Subject buckets: {Object.keys(datasetInfo?.bySubject ?? {}).length} · Difficulty buckets: {Object.keys(datasetInfo?.byDifficulty ?? {}).length}
              </p>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Top subjects</p>
                  <ul className="mt-1 space-y-1 text-xs">
                    {topSubjects.length === 0 ? (
                      <li className="text-slate-500">No matching records</li>
                    ) : (
                      topSubjects.map(([subject, count]) => (
                        <li key={subject} className="flex items-center justify-between gap-2">
                          <span className="truncate text-slate-700">{subject}</span>
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 font-medium text-slate-700">{count}</span>
                        </li>
                      ))
                    )}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Top difficulties</p>
                  <ul className="mt-1 space-y-1 text-xs">
                    {topDifficulties.length === 0 ? (
                      <li className="text-slate-500">No matching records</li>
                    ) : (
                      topDifficulties.map(([difficulty, count]) => (
                        <li key={difficulty} className="flex items-center justify-between gap-2">
                          <span className="truncate text-slate-700">{DIFFICULTY_LABELS[difficulty as keyof typeof DIFFICULTY_LABELS] ?? difficulty}</span>
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 font-medium text-slate-700">{count}</span>
                        </li>
                      ))
                    )}
                  </ul>
                </div>
              </div>
            </>
          )}
        </div>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={downloadJson}
            disabled={loadingExport !== null}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {loadingExport === 'json' ? 'Exporting JSON...' : 'Export JSON'}
          </button>
          <button
            type="button"
            onClick={downloadCsv}
            disabled={loadingExport !== null}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {loadingExport === 'csv' ? 'Exporting CSV...' : 'Export CSV'}
          </button>
        </div>
      </section>
    </div>
  );
}
interface ComparableQuestion {
  subjectArea?: string;
  subtopic?: string;
  difficulty?: string;
  type?: string;
  questionText?: string;
  rationale?: string;
  choices?: { label?: string; text?: string }[];
  correctAnswer?: string | null;
  correctAnswers?: string[];
  correctOrder?: string[];
  correctMatches?: Record<string, string>;
  tags?: string[];
}

function str(v: unknown): string {
  return v == null ? '' : String(v);
}

function toComparable(src: Record<string, unknown>): ComparableQuestion {
  return {
    subjectArea: str(src.subjectArea),
    subtopic: str(src.subtopic),
    difficulty: str(src.difficulty),
    type: str(src.type),
    questionText: str(src.questionText),
    rationale: str(src.rationale),
    choices: Array.isArray(src.choices) ? (src.choices as Record<string, unknown>[]).map((c) => ({ label: str(c.label), text: str(c.text) })) : [],
    correctAnswer: src.correctAnswer == null ? null : str(src.correctAnswer),
    correctAnswers: Array.isArray(src.correctAnswers) ? (src.correctAnswers as unknown[]).map(String) : undefined,
    correctOrder: Array.isArray(src.correctOrder) ? (src.correctOrder as unknown[]).map(String) : undefined,
    correctMatches: src.correctMatches && typeof src.correctMatches === 'object' ? (src.correctMatches as Record<string, string>) : undefined,
    tags: Array.isArray(src.tags) ? (src.tags as unknown[]).map(String) : [],
  };
}

function describeChoices(q: ComparableQuestion): string {
  return (q.choices ?? []).map((c) => `${c.label ? `${c.label}. ` : ''}${c.text ?? ''}`).join('\n');
}

function describeAnswer(q: ComparableQuestion): string {
  if (q.correctAnswers && q.correctAnswers.length) return q.correctAnswers.join(', ');
  if (q.correctOrder && q.correctOrder.length) return q.correctOrder.join(' → ');
  if (q.correctMatches && Object.keys(q.correctMatches).length) {
    return Object.entries(q.correctMatches)
      .map(([k, v]) => `${k} → ${v}`)
      .join('\n');
  }
  return q.correctAnswer ?? '';
}
function DuplicateCompareModal({
  row,
  mode,
  included,
  onToggleInclude,
  onClose,
  position,
  total,
  onPrev,
  onNext,
}: {
  row: ImportPreviewRow;
  mode: 'skip_duplicates' | 'insert_all' | 'replace_exact';
  included: boolean;
  onToggleInclude: () => void;
  onClose: () => void;
  position: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
}) {
  const [existing, setExisting] = useState<Question | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!row.duplicateQuestionId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    adminApi
      .getQuestion(row.duplicateQuestionId)
      .then((r) => {
        if (!cancelled) setExisting(r.question);
      })
      .catch(() => {
        if (!cancelled) setError('Could not load the existing question.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [row.duplicateQuestionId]);

  const incoming = toComparable(row.payload ?? {});
  const existingCmp = existing ? toComparable(existing as unknown as Record<string, unknown>) : null;

  const fields: Array<{ label: string; get: (q: ComparableQuestion) => string }> = [
    { label: 'Subject', get: (q) => q.subjectArea ?? '' },
    { label: 'Subtopic', get: (q) => q.subtopic ?? '' },
    { label: 'Difficulty', get: (q) => q.difficulty ?? '' },
    { label: 'Type', get: (q) => q.type ?? '' },
    { label: 'Question', get: (q) => q.questionText ?? '' },
    { label: 'Choices', get: describeChoices },
    { label: 'Answer', get: describeAnswer },
    { label: 'Rationale', get: (q) => q.rationale ?? '' },
    { label: 'Tags', get: (q) => (q.tags ?? []).join(', ') },
  ];
  return (
    <Modal
      isOpen
      onClose={onClose}
      size="xl"
      title={`Compare duplicate — row ${row.rowNumber}`}
      description={row.status === 'duplicate_exact' ? 'Exact duplicate of an existing question.' : 'Near-duplicate of an existing question.'}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPrev}
              disabled={position <= 1}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              ← Prev
            </button>
            <span className="text-xs text-slate-500">
              {position} of {total} duplicates
            </span>
            <button
              type="button"
              onClick={onNext}
              disabled={position >= total}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Next →
            </button>
          </div>
          {row.status === 'duplicate_near' && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-slate-500">
                {mode === 'skip_duplicates' ? 'Applies to the current “Skip duplicates” confirm mode.' : 'Only affects imports run in “Skip duplicates” mode.'}
              </span>
              <button
                type="button"
                onClick={onToggleInclude}
                className={
                  included
                    ? 'rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700'
                    : 'rounded-md border border-emerald-300 px-3 py-1.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50'
                }
              >
                {included ? (
                  <span className="inline-flex items-center gap-1.5">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden className="h-4 w-4">
                      <path d="M4 12.5l5 5L20 6.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Will be imported — click to skip
                  </span>
                ) : (
                  'Include in import'
                )}
              </button>
            </div>
          )}
        </div>
      }
    >
      {loading ? (
        <p className="text-sm text-slate-500">Loading existing question...</p>
      ) : error ? (
        <p className="text-sm text-primary-700">{error}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse text-sm">
            <thead>
              <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="w-24 px-3 py-2">Field</th>
                <th className="px-3 py-2">Incoming (import)</th>
                <th className="px-3 py-2">Existing{row.duplicateQuestionId ? ` (${row.duplicateQuestionId})` : ''}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 align-top">
              {fields.map((f) => {
                const inc = f.get(incoming);
                const exi = existingCmp ? f.get(existingCmp) : '';
                const differ = inc.trim() !== exi.trim();
                return (
                  <tr key={f.label} className={differ ? 'bg-amber-50' : ''}>
                    <td className="px-3 py-2 font-medium text-slate-600">{f.label}</td>
                    <td className="px-3 py-2">
                      <pre className="whitespace-pre-wrap break-words font-sans text-slate-800">{inc || '-'}</pre>
                    </td>
                    <td className="px-3 py-2">
                      <pre className="whitespace-pre-wrap break-words font-sans text-slate-800">{exi || '-'}</pre>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-slate-400">Rows highlighted in amber differ between the imported row and the existing question.</p>
        </div>
      )}
    </Modal>
  );
}
