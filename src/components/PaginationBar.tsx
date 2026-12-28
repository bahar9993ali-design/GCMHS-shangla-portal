import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export function PaginationBar({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
}: PaginationBarProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, totalItems);

  const pageNumbers: number[] = [];
  for (let i = 1; i <= totalPages; i++) {
    pageNumbers.push(i);
  }

  return (
    <div className="mt-4 flex flex-col items-start justify-between gap-4 border-t border-[#E5E7EB] pt-4 sm:flex-row sm:items-center print:hidden">
      <div className="text-left text-xs font-medium text-[#6B7280] tabular-nums">
        Showing <strong className="font-semibold text-[#0F5132]">{start}–{end}</strong> of{' '}
        <strong className="font-semibold text-[#111827]">{totalItems}</strong> students · Page{' '}
        <strong className="font-semibold text-[#0F5132]">{safePage}</strong> of {totalPages}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          disabled={safePage <= 1}
          className="btn-wave inline-flex h-9 items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#111827] hover:border-[#0F5132] disabled:opacity-40"
        >
          <ChevronLeft className="h-5 w-5 text-[#0F5132]" strokeWidth={1.75} />
          Prev
        </button>

        {pageNumbers.map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => onPageChange(num)}
            className={`btn-wave h-9 min-w-[36px] rounded-lg px-2 font-mono text-xs font-semibold tabular-nums ${
              num === safePage
                ? 'bg-[#0F5132] text-white border border-[#0F5132]'
                : 'border border-[#E5E7EB] bg-white text-[#111827] hover:border-[#B9975B]'
            }`}
          >
            {num}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
          disabled={safePage >= totalPages}
          className="btn-wave inline-flex h-9 items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#111827] hover:border-[#0F5132] disabled:opacity-40"
        >
          Next
          <ChevronRight className="h-5 w-5 text-[#0F5132]" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
}
