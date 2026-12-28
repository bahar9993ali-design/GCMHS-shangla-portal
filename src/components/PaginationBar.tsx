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
    <div className="mt-4 flex flex-col items-center justify-between gap-2.5 rounded-2xl border border-[#DCE5DF] bg-white px-4 py-3 shadow-2xs sm:flex-row print:hidden">
      <div className="text-xs font-bold text-[#52635A] tabular-nums">
        Showing <strong className="text-[#0D5C3A]">{start}–{end}</strong> of{' '}
        <strong className="text-[#111C16]">{totalItems}</strong> students · Page{' '}
        <strong className="text-[#0D5C3A]">{safePage}</strong> / {totalPages}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          disabled={safePage <= 1}
          className="inline-flex items-center gap-1 rounded-lg border border-[#D4DFD8] bg-[#F8FAF9] px-2.5 py-1.5 text-xs font-bold text-[#183024] hover:border-[#0D5C3A] disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Prev
        </button>

        {pageNumbers.map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => onPageChange(num)}
            className={`min-w-[30px] rounded-lg px-2 py-1.5 font-mono text-xs font-extrabold tabular-nums transition-colors ${
              num === safePage
                ? 'bg-[#0D5C3A] text-white shadow-xs'
                : 'border border-[#D4DFD8] bg-white text-[#334155] hover:border-[#0D5C3A] hover:bg-[#ECFDF5]'
            }`}
          >
            {num}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
          disabled={safePage >= totalPages}
          className="inline-flex items-center gap-1 rounded-lg border border-[#D4DFD8] bg-[#F8FAF9] px-2.5 py-1.5 text-xs font-bold text-[#183024] hover:border-[#0D5C3A] disabled:opacity-40"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
