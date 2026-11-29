import React from 'react';

export function TablePagination({
  page = 1,
  totalPages = 1,
  total = 0,
  pageSize = 10,
  onPageChange,
  itemLabel = 'records',
}) {
  if (total <= 0) return null;

  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotalPages);
  const rangeStart = (safePage - 1) * pageSize + 1;
  const rangeEnd = Math.min(total, safePage * pageSize);

  return (
    <div className="px-4 py-3.5 border-t border-zinc-800/80 bg-zinc-950/70 rounded-b-2xl flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400 font-mono">
      <span>
        Showing <span className="text-white font-bold">{rangeStart}</span>–<span className="text-white font-bold">{rangeEnd}</span> of{' '}
        <span className="text-white font-bold">{total.toLocaleString()}</span> {itemLabel}
      </span>
      {safeTotalPages > 1 && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(Math.max(1, safePage - 1))}
            className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 disabled:opacity-40 disabled:pointer-events-none transition-all active:scale-95"
          >
            ← Previous
          </button>
          <span className="px-2 font-bold text-purple-400">
            {safePage} / {safeTotalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= safeTotalPages}
            onClick={() => onPageChange(Math.min(safeTotalPages, safePage + 1))}
            className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 disabled:opacity-40 disabled:pointer-events-none transition-all active:scale-95"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}

export default TablePagination;
