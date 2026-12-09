import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, pages, onChange, label = 'Results pages', scrollTarget }) {
  if (pages <= 1) return null;
  function move(next) {
    onChange(next);
    window.requestAnimationFrame(() => document.querySelector(scrollTarget || 'main')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }
  return <nav className="pagination" aria-label={label}>
    <button type="button" onClick={() => move(page - 1)} disabled={page <= 1} aria-label="Previous page" title="Previous page"><ChevronLeft /></button>
    <span aria-live="polite">Page <strong>{page}</strong> of <strong>{pages}</strong></span>
    <button type="button" onClick={() => move(page + 1)} disabled={page >= pages} aria-label="Next page" title="Next page"><ChevronRight /></button>
  </nav>;
}
