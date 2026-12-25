import type { ReactNode } from 'react';

export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  /** Render cell. Defaults to row[key] if column key matches a property. */
  render?: (row: T, index: number) => ReactNode;
  /** Tailwind classes for <th>/<td>. */
  className?: string;
  /** Accessor for sorting column header click (parent owns sort state). */
  sortable?: boolean;
}

interface Props<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  /** Stable id getter — used for React keys + selection bookkeeping. */
  getRowId: (row: T) => string;
  isLoading?: boolean;
  emptyMessage?: ReactNode;
  /** Selection — when provided, renders a leading checkbox column. */
  selectable?: boolean;
  selectedIds?: Set<string>;
  onSelectionChange?: (ids: Set<string>) => void;
  /** Optional row click handler (NOT triggered when clicking the checkbox cell). */
  onRowClick?: (row: T) => void;
  /** Sort header click handler (parent owns sort state). Additive = shift-click. */
  onSort?: (key: string, additive: boolean) => void;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  /** Multi-column sort state; takes precedence over sortBy/sortOrder when provided. */
  sortState?: { key: string; order: 'asc' | 'desc' }[];
}

export default function DataTable<T>({
  columns,
  rows,
  getRowId,
  isLoading,
  emptyMessage = 'No records to display.',
  selectable = false,
  selectedIds,
  onSelectionChange,
  onRowClick,
  onSort,
  sortBy,
  sortOrder,
  sortState,
}: Props<T>) {
  const allChecked = selectable && rows.length > 0 && rows.every((r) => selectedIds?.has(getRowId(r)));
  const someChecked = selectable && !allChecked && rows.some((r) => selectedIds?.has(getRowId(r)));

  const toggleAll = () => {
    if (!onSelectionChange) return;
    const next = new Set(selectedIds ?? []);
    if (allChecked) {
      rows.forEach((r) => next.delete(getRowId(r)));
    } else {
      rows.forEach((r) => next.add(getRowId(r)));
    }
    onSelectionChange(next);
  };

  const toggleRow = (id: string) => {
    if (!onSelectionChange) return;
    const next = new Set(selectedIds ?? []);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onSelectionChange(next);
  };

  const colCount = columns.length + (selectable ? 1 : 0);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200/80 text-left text-sm">
          <thead className="bg-slate-50/80">
            <tr>
              {selectable && (
                <th className="w-11 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all rows"
                    className="h-4 w-4 rounded border-slate-300 accent-primary-600"
                    ref={(el) => {
                      if (el) el.indeterminate = !!someChecked;
                    }}
                    checked={!!allChecked}
                    onChange={toggleAll}
                  />
                </th>
              )}
              {columns.map((col) => {
                const multiIdx = sortState ? sortState.findIndex((s) => s.key === col.key) : -1;
                const activeOrder = sortState
                  ? multiIdx >= 0
                    ? sortState[multiIdx]!.order
                    : undefined
                  : sortBy === col.key
                    ? sortOrder
                    : undefined;

                return (
                  <th
                    key={col.key}
                    className={`whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-500 ${col.className ?? ''}`}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        onClick={(e) => onSort?.(col.key, e.shiftKey)}
                        className={`inline-flex items-center gap-1 transition-colors hover:text-slate-900 ${
                          activeOrder ? 'text-slate-900' : ''
                        }`}
                      >
                        {col.header}
                        {activeOrder ? (
                          <span aria-hidden className="inline-flex items-center font-mono text-[10px] text-primary-600">
                            {activeOrder === 'asc' ? '↑' : '↓'}
                            {sortState && sortState.length > 1 && multiIdx >= 0 ? (
                              <sup className="ml-0.5 text-[9px]">{multiIdx + 1}</sup>
                            ) : null}
                          </span>
                        ) : (
                          <span aria-hidden className="font-mono text-[10px] text-slate-300">
                            ↕
                          </span>
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
            {isLoading ? (
              Array.from({ length: 6 }).map((_, rIdx) => (
                <tr key={`skeleton-${rIdx}`} aria-hidden="true">
                  {selectable && (
                    <td className="px-4 py-3.5">
                      <div className="skeleton h-4 w-4 rounded" />
                    </td>
                  )}
                  {columns.map((col, cIdx) => (
                    <td key={col.key} className="px-4 py-3.5">
                      <div
                        className={`skeleton h-3.5 ${cIdx === 0 ? 'w-3/4' : cIdx === columns.length - 1 ? 'w-12' : 'w-1/2'}`}
                      />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={colCount} className="px-4 py-14 text-center">
                  <p className="text-sm font-medium text-slate-500">{emptyMessage}</p>
                </td>
              </tr>
            ) : (
              rows.map((row, i) => {
                const id = getRowId(row);
                const isSelected = Boolean(selectedIds?.has(id));
                return (
                  <tr
                    key={id}
                    className={`transition-colors ${onRowClick ? 'cursor-pointer hover:bg-slate-50/90' : 'hover:bg-slate-50/50'} ${
                      isSelected ? 'bg-primary-50/60 hover:bg-primary-50/80' : ''
                    }`}
                    onClick={(e) => {
                      const target = e.target as HTMLElement;
                      if (target.closest('input,button,a')) return;
                      onRowClick?.(row);
                    }}
                  >
                    {selectable && (
                      <td className="px-4 py-3 align-middle">
                        <input
                          type="checkbox"
                          aria-label="Select row"
                          className="h-4 w-4 rounded border-slate-300 accent-primary-600"
                          checked={isSelected}
                          onChange={() => toggleRow(id)}
                        />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td key={col.key} className={`px-4 py-3 align-middle ${col.className ?? ''}`}>
                        {col.render ? col.render(row, i) : (((row as Record<string, unknown>)[col.key] as ReactNode) ?? '–')}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Standalone pagination control, designed to pair with DataTable. */
export function Pagination({
  page,
  totalPages,
  total,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (next: number) => void;
}) {
  const safeTotalPages = Math.max(1, totalPages);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-3 text-xs">
      <span className="text-slate-500 tabular-nums">
        Page <span className="font-semibold text-slate-800">{page}</span> of{' '}
        <span className="font-semibold text-slate-800">{safeTotalPages}</span>
        <span className="mx-1.5 text-slate-300" aria-hidden>
          ·
        </span>
        {total.toLocaleString()} record{total === 1 ? '' : 's'}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          ← Prev
        </button>
        <button
          type="button"
          disabled={page >= safeTotalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next →
        </button>
      </div>
    </div>
  );
}
