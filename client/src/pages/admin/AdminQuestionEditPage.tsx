import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Spinner from '@/components/Spinner';
import MathText from '@/components/MathText';
import AnswerReview from '@/components/exam/AnswerReview';
import FormattedTextarea from '@/components/admin/FormattedTextarea';
import QuestionSourceField from '@/components/admin/QuestionSourceField';
import { adminApi } from '@/lib/adminApi';
import { useToastStore } from '@/stores/toastStore';
import {
    DIFFICULTIES,
    type Difficulty,
    DIFFICULTY_DESCRIPTIONS,
    DIFFICULTY_LABELS,
    type Question,
    type QuestionPublicationStatus,
    type QuestionType,
    QUESTION_TYPE_DESCRIPTIONS,
    QUESTION_TYPE_LABELS,
    type RichContentBlock,
    type SubjectArea,
} from '@simtest/shared';
import { useAdminExamSubjects } from '@/hooks/useAdminExamSubjects';

/** Max bytes for a media file embedded inline as a base64 data URL content block. */
const MAX_INLINE_MEDIA_BYTES = 256 * 1024;

interface PassageOption {
    _id: string;
    title: string;
    subjectArea: string;
}

/** A, B, C, ... AA, AB, ... for a 0-based index. */
function labelForIndex(index: number): string {
    let n = index;
    let label = '';
    do {
        label = String.fromCharCode(65 + (n % 26)) + label;
        n = Math.floor(n / 26) - 1;
    } while (n >= 0);
    return label;
}

interface FormState {
    subjectArea: SubjectArea;
    subtopic: string;
    difficulty: Difficulty;
    type: QuestionType;
    passageId: string | null;
    questionText: string;
    choices: { label: string; text: string }[];
    correctAnswer: string;
    correctAnswers: string[];
    correctOrder: string[];
    matchPrompts: { key: string; text: string }[];
    correctMatches: Record<string, string>;
    rationale: string;
    tags: string;
    source: string;
    publicationStatus: QuestionPublicationStatus;
    mediaAssetIds: string;
    contentBlocksJson: string;
}

const EMPTY: FormState = {
    subjectArea: '' as SubjectArea,
    subtopic: '',
    difficulty: 'medium',
    type: 'multiple_choice',
    passageId: null,
    questionText: '',
    choices: [
        { label: 'A', text: '' },
        { label: 'B', text: '' },
        { label: 'C', text: '' },
        { label: 'D', text: '' },
    ],
    correctAnswer: 'A',
    correctAnswers: [],
    correctOrder: ['A', 'B', 'C', 'D'],
    matchPrompts: [
        { key: '1', text: '' },
        { key: '2', text: '' },
    ],
    correctMatches: {},
    rationale: '',
    tags: '',
    source: '',
    publicationStatus: 'draft',
    mediaAssetIds: '',
    contentBlocksJson: '[]',
};
/**
 * Relabel choices to A, B, C... by position and remap all answer-key references.
 */
function withRelabeledChoices(f: FormState, raw: { label?: string; text: string }[]): FormState {
    const labeled = raw.map((c, i) => ({ label: labelForIndex(i), text: c.text, old: c.label }));
    const remap = new Map<string, string>();
    labeled.forEach((c) => {
        if (c.old) remap.set(c.old, c.label);
    });
    const survives = (l: string) => remap.has(l);
    const mapLabel = (l: string) => remap.get(l) ?? l;
    const choices = labeled.map((c) => ({ label: c.label, text: c.text }));
    const labels = choices.map((c) => c.label);
    const correctMatches: Record<string, string> = {};
    for (const [k, v] of Object.entries(f.correctMatches)) {
        if (survives(v)) correctMatches[k] = mapLabel(v);
    }
    return {
        ...f,
        choices,
        correctAnswer: survives(f.correctAnswer) ? mapLabel(f.correctAnswer) : (labels[0] ?? 'A'),
        correctAnswers: f.correctAnswers.filter(survives).map(mapLabel),
        correctOrder: labels,
        correctMatches,
    };
}

function moveOrder(f: FormState, index: number, dir: -1 | 1): FormState {
    const target = index + dir;
    if (target < 0 || target >= f.correctOrder.length) return f;
    const next = [...f.correctOrder];
    const a = next[index];
    const b = next[target];
    if (a === undefined || b === undefined) return f;
    next[index] = b;
    next[target] = a;
    return { ...f, correctOrder: next };
}

/**
 * Renumber prompt keys to 1, 2, 3... by position and remap correctMatches keys.
 */
function relabelPrompts(f: FormState, raw: { key?: string; text: string }[]): FormState {
    const labeled = raw.map((p, i) => ({ key: String(i + 1), text: p.text, old: p.key }));
    const matchPrompts = labeled.map((p) => ({ key: p.key, text: p.text }));
    const correctMatches: Record<string, string> = {};
    for (const p of labeled) {
        const v = p.old ? f.correctMatches[p.old] : undefined;
        if (v) correctMatches[p.key] = v;
    }
    return { ...f, matchPrompts, correctMatches };
}

function addPrompt(f: FormState): FormState {
    return relabelPrompts(f, [...f.matchPrompts, { key: '', text: '' }]);
}

function removePrompt(f: FormState, index: number): FormState {
    return relabelPrompts(
        f,
        f.matchPrompts.filter((_, i) => i !== index),
    );
}

/**
 * Per-type authoring validation hints shown live in the editor.
 */
function typeValidationHints(f: FormState): string[] {
    const hints: string[] = [];
    const labels = new Set(f.choices.map((c) => c.label));
    if (f.choices.some((c) => !c.text.trim())) hints.push('Every option needs text.');

    if (f.type === 'multiple_choice' || f.type === 'passage_based') {
        if (f.choices.length < 2) hints.push('Add at least 2 options.');
        if (!labels.has(f.correctAnswer)) hints.push('Select the single correct option.');
    } else if (f.type === 'multiple_response') {
        if (f.choices.length < 5) hints.push('Multiple response typically has 5+ options.');
        if (f.correctAnswers.length < 2) hints.push('Mark at least 2 correct options.');
    } else if (f.type === 'ordering') {
        if (f.choices.length < 3) hints.push('Ordering typically has 3-5 items.');
        if (f.correctOrder.length !== f.choices.length) hints.push('Define the full correct order.');
    } else if (f.type === 'matching') {
        if (f.matchPrompts.length < 3) hints.push('Matching typically has 3-7 prompts.');
        if (f.matchPrompts.some((p) => !p.text.trim())) hints.push('Every prompt needs text.');
        const unmapped = f.matchPrompts.filter((p) => !labels.has(f.correctMatches[p.key] ?? ''));
        if (unmapped.length > 0) hints.push(`Map every prompt to a response (${unmapped.length} unmapped).`);
    }
    return hints;
}
export default function AdminQuestionEditPage() {
    const { id } = useParams<{ id: string }>();
    const isNew = !id || id === 'new';
    const navigate = useNavigate();
    const addToast = useToastStore((s) => s.addToast);
    const [form, setForm] = useState<FormState>(EMPTY);
    const [loading, setLoading] = useState(isNew);
    const [saving, setSaving] = useState(false);
    const [publishing, setPublishing] = useState(false);
    const [archiving, setArchiving] = useState(false);
    const [drafting, setDrafting] = useState(false);
    const [preview, setPreview] = useState(false);
    const [passages, setPassages] = useState<PassageOption[]>([]);
    const [passagesLoading, setPassagesLoading] = useState(false);
    const examSubjects = useAdminExamSubjects();

// Default the subject to the selected exam's first subject when the current
// value isn't one of its subjects (new questions, or after switching exams).
    useEffect(() => {
        const first = examSubjects[0];
        if (!first) return;
        setForm((f) => (examSubjects.some((s) => s.key === f.subjectArea) ? f : { ...f, subjectArea: first.key as SubjectArea }));
    }, [examSubjects]);

    useEffect(() => {
        if (form.type !== 'passage_based') return;
        let cancelled = false;
        setPassagesLoading(true);
        adminApi
            .listPassages({ limit: 100 })
            .then((result) => {
                if (cancelled) return;
                setPassages(
                    result.items.map((p) => ({
                        _id: (p as unknown as PassageOption)._id,
                        title: (p as unknown as PassageOption).title ?? '',
                        subjectArea: (p as unknown as PassageOption).subjectArea ?? '',
                    })),
                );
            })
            .catch(() => {})
            .finally(() => {
                if (!cancelled) setPassagesLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [form.type]);

    useEffect(() => {
        if (isNew) return;
        let cancelled = false;
        (async () => {
            try {
                const { question } = await adminApi.getQuestion(id!);
                if (cancelled) return;
                setForm({
                    subjectArea: question.subjectArea,
                    subtopic: question.subtopic,
                    difficulty: question.difficulty,
                    type: question.type,
                    passageId: question.passageId,
                    questionText: question.questionText,
                    choices: question.choices,
                    correctAnswer: question.correctAnswer ?? '',
                    correctAnswers: question.correctAnswers ?? [],
                    correctOrder: question.correctOrder ?? question.choices.map((c) => c.label),
                    matchPrompts: question.matchPrompts ?? [],
                    correctMatches: question.correctMatches ?? {},
                    rationale: question.rationale,
                    tags: (question.tags ?? []).join(', '),
                    source: question.source ?? '',
                    publicationStatus: question.publicationStatus ?? 'draft',
                    mediaAssetIds: (question.mediaAssetIds ?? []).join(', '),
                    contentBlocksJson: JSON.stringify(question.contentBlocks ?? [], null, 2),
                });
            } catch (e) {
                const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
                addToast('error', msg ?? 'Could not load question.');
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [id, isNew, addToast]);

// Embeds a small media file directly as a base64 data URL content block.
    const embedInlineMedia = (file: File | null, kind: 'image' | 'audio' | 'video') => {
        if (!file) return;
        if (!file.type.startsWith(`${kind}/`)) {
            addToast('error', `Please choose ${kind === 'audio' ? 'an' : 'a'} ${kind} file.`);
            return;
        }
        if (file.size > MAX_INLINE_MEDIA_BYTES) {
            addToast('error', `File too large to embed inline (max ${Math.round(MAX_INLINE_MEDIA_BYTES / 1024)}) KB. Upload it to the media library instead.`);
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            const dataUrl = String(reader.result ?? '');
            if (!dataUrl.startsWith(`data:${kind}/`)) {
                addToast('error', 'Could not read file.');
                return;
            }
            const blocks = safeParseContentBlocks(form.contentBlocksJson);
            blocks.push({ id: `${kind}_${Date.now()}`, type: kind, dataUrl, altText: file.name } as RichContentBlock);
            setForm((prev) => ({ ...prev, contentBlocksJson: JSON.stringify(blocks, null, 2) }));
            addToast('success', `${kind.charAt(0).toUpperCase() + kind.slice(1)} embedded into content blocks.`);
        };
        reader.onerror = () => addToast('error', 'Could not read file.');
        reader.readAsDataURL(file);
    };
    const save = async (moveTo?: QuestionPublicationStatus) => {
        setSaving(true);
        const body: Partial<Question> & { passageId?: string | null } = {
            subjectArea: form.subjectArea,
            subtopic: form.subtopic,
            difficulty: form.difficulty,
            type: form.type,
            passageId: form.type === 'passage_based' ? form.passageId || null : null,
            questionText: form.questionText,
            choices: form.choices,
            rationale: form.rationale,
            source: form.source,
            tags: form.tags
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean),
            mediaAssetIds: form.mediaAssetIds
                .split(',')
                .map((id) => id.trim())
                .filter(Boolean),
            contentBlocks: safeParseContentBlocks(form.contentBlocksJson),
        };
        if (form.type === 'multiple_response') {
            body.correctAnswers = form.correctAnswers;
        } else if (form.type === 'ordering') {
            body.correctOrder = form.correctOrder;
        } else if (form.type === 'matching') {
            body.matchPrompts = form.matchPrompts;
            body.correctMatches = form.correctMatches;
        } else {
            body.correctAnswer = form.correctAnswer;
        }
        try {
            if (isNew) {
                await adminApi.createQuestion(body);
                addToast('success', 'Question created.');
            } else {
                await adminApi.updateQuestion(id!, body);
                if (moveTo && moveTo !== form.publicationStatus) {
                    await adminApi.transitionQuestionWorkflow(id!, moveTo);
                    setForm((prev) => ({ ...prev, publicationStatus: moveTo }));
                    addToast('success', moveTo === 'draft' ? 'Saved and moved to draft.' : 'Question updated.');
                } else {
                    addToast('success', 'Question updated.');
                }
            }
            navigate('/admin/questions');
        } catch (e) {
            const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
            addToast('error', msg ?? 'Save failed.');
        } finally {
            setSaving(false);
        }
    };

    const publishNow = async () => {
        if (isNew || !id) {
            addToast('info', 'Create the question first before publishing.');
            return;
        }
        if (form.publicationStatus === 'published') {
            addToast('info', 'This question is already published.');
            return;
        }

        setPublishing(true);
        try {
            await adminApi.transitionQuestionWorkflow(id, 'published');
            setForm((prev) => ({ ...prev, publicationStatus: 'published' }));
            addToast('success', 'Question published.');
        } catch (e) {
            const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
            addToast('error', msg ?? 'Publish failed.');
        } finally {
            setPublishing(false);
        }
    };

    const archiveNow = async () => {
        if (isNew || !id) {
            addToast('info', 'Create the question first before archiving.');
            return;
        }
        if (form.publicationStatus === 'archived') {
            addToast('info', 'This question is already archived.');
            return;
        }

        setArchiving(true);
        try {
            await adminApi.transitionQuestionWorkflow(id, 'archived');
            setForm((prev) => ({ ...prev, publicationStatus: 'archived' }));
            addToast('success', 'Question archived.');
        } catch (e) {
            const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
            addToast('error', msg ?? 'Archive failed.');
        } finally {
            setArchiving(false);
        }
    };
    const draftNow = async () => {
        if (isNew || !id) {
            addToast('info', 'Create the question first.');
            return;
        }
        if (form.publicationStatus === 'draft') {
            addToast('info', 'This question is already a draft.');
            return;
        }
        setDrafting(true);
        try {
            await adminApi.transitionQuestionWorkflow(id, 'draft');
            setForm(prev => ({ ...prev, publicationStatus: 'draft' }));
            addToast('success', 'Question moved to draft.');
        } catch (e) {
            const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
            addToast('error', msg ?? 'Move to draft failed.');
        } finally {
            setDrafting(false);
        }
    };

    if (loading)
        return (
            <div className="flex justify-center py-20">
                <Spinner />
            </div>
        );
    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <form
                className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                onSubmit={(e) => {
                    e.preventDefault();
                    save();
                }}
            >
                <div className="grid grid-cols-2 gap-3">
                    <Field label="Subject">
                        <select
                            value={form.subjectArea}
                            onChange={(e) => setForm({ ...form, subjectArea: e.target.value as SubjectArea })}
                            className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
                        >
                            {examSubjects.map((s) => (
                                <option key={s.key} value={s.key}>
                                    {s.label}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Difficulty">
                        <select
                            value={form.difficulty}
                            onChange={(e) => setForm({ ...form, difficulty: e.target.value as Difficulty })}
                            className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
                        >
                            {DIFFICULTIES.map((d) => (
                                <option key={d} value={d} title={DIFFICULTY_DESCRIPTIONS[d]}>
                                    {DIFFICULTY_LABELS[d]}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Type">
                        <select
                            value={form.type}
                            onChange={(e) => setForm({ ...form, type: e.target.value as FormState['type'] })}
                            className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
                        >
                            <option value="multiple_choice">Multiple choice</option>
                            <option value="multiple_response">Multiple response</option>
                            <option value="ordering">Ordering</option>
                            <option value="matching">Matching</option>
                            <option value="passage_based">Passage-based</option>
                        </select>
                    </Field>
                    <Field label="Publish status">
                        <input
                            type="text"
                            value={PUBLICATION_STATUS_LABELS[form.publicationStatus]}
                            readOnly
                            className="w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-sm text-slate-700"
                        />
                    </Field>
                    <Field label="Subtopic">
                        <input
                            type="text"
                            value={form.subtopic}
                            onChange={(e) => setForm({ ...form, subtopic: e.target.value })}
                            className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
                        />
                    </Field>
                </div>

                {form.type === 'passage_based' && (
                    <Field label="Passage">
                        <select
                            value={form.passageId ?? ''}
                            onChange={(e) => setForm({ ...form, passageId: e.target.value || null })}
                            className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
                            disabled={passagesLoading}
                        >
                            <option value="">{passagesLoading ? 'Loading passages...' : 'None'}</option>
                            {passages.map((p) => (
                                <option key={p._id} value={p._id}>
                                    {p.title} ({p.subjectArea})
                                </option>
                            ))}
                            {form.passageId && !passages.some((p) => p._id === form.passageId) && <option value={form.passageId}>{form.passageId}</option>}
                        </select>
                    </Field>
                )}

                <Field label="Question text (Markdown + KaTeX supported)">
                    <FormattedTextarea value={form.questionText} onChange={(questionText) => setForm({ ...form, questionText })} rows={4} required />
                </Field>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-xs font-semibold text-slate-700">{QUESTION_TYPE_LABELS[form.type] ?? form.type}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{QUESTION_TYPE_DESCRIPTIONS[form.type] ?? ''}</p>
                    {(() => {
                        const hints = typeValidationHints(form);
                        return hints.length > 0 ? (
                            <ul className="mt-2 list-inside list-disc space-y-0.5 text-xs text-amber-700">
                                {hints.map((h) => (
                                    <li key={h}>{h}</li>
                                ))}
                            </ul>
                        ) : (
                            <p className="mt-2 text-xs font-medium text-emerald-600">Answer key looks complete.</p>
                        );
                    })()}
                </div>
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-slate-700">{form.type === 'matching' ? 'Response options' : form.type === 'ordering' ? 'Items to order' : 'Options'}</span>
                        <button
                            type="button"
                            onClick={() => setForm((f) => withRelabeledChoices(f, [...f.choices, { label: '', text: '' }]))}
                            className="rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
                        >
                            + Add option
                        </button>
                    </div>
                    {form.choices.map((c, i) => (
                        <div key={c.label} className="flex items-center gap-2">
                            <span className="w-6 text-center text-sm font-bold text-slate-600">{c.label}</span>
                            <input
                                type="text"
                                value={c.text}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    setForm((f) => {
                                        const next = [...f.choices];
                                        const cur = next[i];
                                        if (!cur) return f;
                                        next[i] = { ...cur, text: value };
                                        return { ...f, choices: next };
                                    });
                                }}
                            />
                            {(form.type === 'multiple_choice' || form.type === 'passage_based') && (
                                <label className="inline-flex items-center gap-1 text-xs text-slate-600">
                                    <input type="radio" name="correct" checked={form.correctAnswer === c.label} onChange={() => setForm({ ...form, correctAnswer: c.label })} />
                                    Correct
                                </label>
                            )}
                            {form.type === 'multiple_response' && (
                                <label className="inline-flex items-center gap-1 text-xs text-slate-600">
                                    <input type="checkbox" checked={form.correctAnswers.includes(c.label)} onChange={(e) => setForm((f) => ({ ...f, correctAnswers: e.target.checked ? [...f.correctAnswers, c.label] : f.correctAnswers.filter((l) => l !== c.label) }))} />
                                    Correct
                                </label>
                            )}
                            <button
                                type="button"
                                onClick={() => setForm((f) => withRelabeledChoices(f, f.choices.filter((_, idx) => idx !== i)))}
                                disabled={form.choices.length <= 2}
                                title="Remove option"
                                className="rounded p-1 text-xs text-slate-400 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                x
                            </button>
                        </div>
                    ))}
                </div>
                {form.type === 'ordering' && (
                    <Field label="Correct order">
                        <ol className="space-y-2">
                            {form.correctOrder.map((label, i) => {
                                const text = form.choices.find((c) => c.label === label)?.text ?? '';
                                return (
                                    <li key={label} className="flex items-center gap-2 rounded-md border border-slate-200 p-2 text-sm">
                                        <span className="w-6 text-center font-bold text-slate-500">{i + 1}</span>
                                        <span className="w-6 text-center font-bold text-slate-600">{label}</span>
                                        <span className="flex-1 text-slate-700">
              <MathText inline>{text}</MathText>
            </span>
                                        <button
                                            type="button"
                                            disabled={i === 0}
                                            onClick={() => setForm((f) => moveOrder(f, i, -1))}
                                            className="rounded border border-slate-200 px-2 text-xs disabled:opacity-40"
                                        >
                                            ▲
                                        </button>
                                        <button
                                            type="button"
                                            disabled={i === form.correctOrder.length - 1}
                                            onClick={() => setForm((f) => moveOrder(f, i, 1))}
                                            className="rounded border border-slate-200 px-2 text-xs disabled:opacity-40"
                                        >
                                            ▼
                                        </button>
                                    </li>
                                );
                            })}
                        </ol>
                    </Field>
                )}
                {form.type === 'matching' && (
                    <Field label="Prompts and correct matches">
                        <div className="space-y-2">
                            {form.matchPrompts.map((p, i) => (
                                <div key={p.key} className="flex items-center gap-2">
                                    <span className="w-6 text-center text-sm font-bold text-slate-600">{p.key}</span>
                                    <input
                                        type="text"
                                        value={p.text}
                                        placeholder="Prompt text"
                                        onChange={(e) => {
                                            setForm((f) => {
                                                const next = [...f.matchPrompts];
                                                const cur = next[i];
                                                if (!cur) return f;
                                                next[i] = { ...cur, text: e.target.value };
                                                return { ...f, matchPrompts: next };
                                            });
                                        }}
                                        className="flex-1 rounded-md border border-slate-300 px-2 py-1.5 text-sm"
                                    />
                                    <select
                                        value={form.correctMatches[p.key] ?? ''}
                                        onChange={(e) => {
                                            setForm((f) => ({
                                                ...f,
                                                correctMatches: { ...f.correctMatches, [p.key]: e.target.value },
                                            }));
                                        }}
                                        className="rounded-md border border-slate-300 px-2 py-1.5 text-sm"
                                    >
                                        <option value="">option</option>
                                        {form.choices.map((c) => (
                                            <option key={c.label} value={c.label}>
                                                {c.label}
                                            </option>
                                        ))}
                                    </select>
                                    <button
                                        type="button"
                                        disabled={form.matchPrompts.length <= 2}
                                        onClick={() => setForm((f) => removePrompt(f, i))}
                                        title="Remove prompt"
                                        className="rounded p-1 text-xs text-slate-400 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        x
                                    </button>
                                </div>
                            ))}
                            <button type="button" onClick={() => setForm((f) => addPrompt(f))} className="rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50">
                                + Add prompt
                            </button>
                        </div>
                    </Field>
                )}

                <Field label="Rationale">
                    <FormattedTextarea value={form.rationale} onChange={(rationale) => setForm({ ...form, rationale })} rows={3} />
                </Field>

                <Field label="Tags (comma-separated)">
                    <input
                        type="text"
                        value={form.tags}
                        onChange={(e) => setForm({ ...form, tags: e.target.value })}
                        className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
                    />
                </Field>

                <Field label="Source">
                    <QuestionSourceField value={form.source} onChange={(source) => setForm({ ...form, source })} />
                </Field>

                <Field label="Media asset IDs (comma-separated)">
                    <input
                        type="text"
                        value={form.mediaAssetIds}
                        onChange={(e) => setForm({ ...form, mediaAssetIds: e.target.value })}
                        className="w-full rounded-md border border-slate-300 px-2 py-1.5 font-mono text-xs"
                        placeholder="ObjectId, ObjectId"
                    />
                </Field>
                <Field label="Rich content blocks (JSON array)">
    <textarea
        value={form.contentBlocksJson}
        onChange={(e) => setForm({ ...form, contentBlocksJson: e.target.value })}
        rows={6}
        className="w-full rounded-md border border-slate-300 px-2 py-1.5 font-mono text-xs"
        placeholder='[{"id":"intro","type":"paragraph","text":"Context..."}]'
    />
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                        {(['image', 'audio', 'video'] as const).map((kind) => (
                            <label
                                key={kind}
                                className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                                Embed {kind}
                                <input
                                    type="file"
                                    accept={`${kind}/*`}
                                    className="hidden"
                                    onChange={(e) => {
                                        embedInlineMedia(e.target.files?.[0] ?? null, kind);
                                        e.target.value = '';
                                    }}
                                />
                            </label>
                        ))}
                        <span className="text-xs text-slate-400">Small files only (≤ {Math.round(MAX_INLINE_MEDIA_BYTES / 1024)} KB)</span>
                    </div>
                </Field>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
                    <button
                        type="button"
                        onClick={() => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate('/admin/questions'))}
                        className="text-sm text-slate-600 hover:underline"
                    >
                        ← Back
                    </button>
                    <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => setPreview((v) => !v)} className="rounded-md border border-slate-200 px-3 py-1.5 text-sm">
                            {preview ? 'Hide preview' : 'Preview'}
                        </button>
                        {!isNew && (
                            <button
                                type="button"
                                onClick={publishNow}
                                disabled={publishing || archiving || drafting || form.publicationStatus === 'published'}
                                className="rounded-md border border-emerald-300 px-3 py-1.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
                            >
                                {publishing ? 'Publishing...' : form.publicationStatus === 'published' ? 'Published' : 'Publish now'}
                            </button>
                        )}
                        {!isNew && (form.publicationStatus === 'in_review' || form.publicationStatus === 'archived') && (
                            <button
                                type="button"
                                onClick={draftNow}
                                disabled={publishing || archiving || drafting}
                                className="rounded-md border border-amber-300 px-3 py-1.5 text-sm font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
                            >
                                {drafting ? 'Moving...' : 'Move to draft'}
                            </button>
                        )}
                        {!isNew && (
                            <button
                                type="button"
                                onClick={archiveNow}
                                disabled={publishing || archiving || drafting || form.publicationStatus === 'archived'}
                                className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                            >
                                {archiving ? 'Archiving...' : form.publicationStatus === 'archived' ? 'Archived' : 'Archive'}
                            </button>
                        )}
                        {!isNew && form.publicationStatus === 'published' ? (
                            <>
                                <button
                                    type="button"
                                    onClick={() => save('draft')}
                                    disabled={saving}
                                    className="rounded-md border border-amber-300 px-3 py-1.5 text-sm font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
                                >
                                    {saving ? 'Saving...' : 'Save as draft'}
                                </button>
                                <button type="submit" disabled={saving} className="rounded-md bg-primary-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50">
                                    {saving ? 'Saving...' : isNew ? 'Create' : 'Save changes'}
                                </button>
                            </>
                        ) : (
                            <button type="submit" disabled={saving} className="rounded-md bg-primary-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50">
                                {saving ? 'Saving...' : isNew ? 'Create' : 'Save changes'}
                            </button>
                        )}
                    </div>
                </div>
            </form>
            {preview && (
                <aside className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="text-sm font-bold text-slate-700">Preview</h3>
                    <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">{QUESTION_TYPE_LABELS[form.type] ?? form.type}</span>
                    <div className="prose primary-sm max-w-none text-slate-800">
                        <MathText>{form.questionText}</MathText>
                    </div>
                    <AnswerReview
                        type={form.type}
                        choices={form.choices}
                        matchPrompts={form.matchPrompts}
                        correctAnswer={form.correctAnswer}
                        correctAnswers={form.correctAnswers}
                        correctOrder={form.correctOrder}
                        correctMatches={form.correctMatches}
                        userAnswer={null}
                    />
                    {form.rationale && (
                        <div className="rounded-md bg-primary-50 p-3 text-sm text-primary-900">
                            <strong className="block">Rationale</strong>
                            <MathText>{form.rationale}</MathText>
                        </div>
                    )}
                </aside>
            )}

        </div>
    );
}
const PUBLICATION_STATUS_LABELS: Record<QuestionPublicationStatus, string> = {
    draft: 'Draft',
    in_review: 'In Review',
    published: 'Published',
    archived: 'Archived',
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
            {children}
        </label>
    );
}

function safeParseContentBlocks(value: string): RichContentBlock[] {
    try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? (parsed as RichContentBlock[]) : [];
    } catch {
        return [];
    }
}