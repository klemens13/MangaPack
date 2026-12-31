import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Loader2, ScrollText, BookOpen, X } from 'lucide-react';
import type { ChapterItem } from '../types/manga';

interface ReaderModalProps {
  seriesTitle: string;
  chapter: ChapterItem;
  pages: string[];
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onDownload: () => void;
}

export function ReaderModal({
  seriesTitle,
  chapter,
  pages,
  loading,
  error,
  onClose,
  onDownload,
}: ReaderModalProps) {
  const [readMode, setReadMode] = useState<'paged' | 'webtoon'>('paged');
  const [pageIdx, setPageIdx] = useState(0);

  useEffect(() => {
    setPageIdx(0);
  }, [chapter.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (readMode === 'paged' && pages.length > 0) {
        if (e.key === 'ArrowRight' || e.key === ' ') {
          setPageIdx((i) => Math.min(pages.length - 1, i + 1));
        } else if (e.key === 'ArrowLeft') {
          setPageIdx((i) => Math.max(0, i - 1));
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, pages.length, readMode]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Reader: ${seriesTitle} Chapter ${chapter.number}`}
      className="fixed inset-0 z-50 flex flex-col bg-[#040406]/97 text-[#f5f1e8]"
    >
      {/* Top Reader Toolbar */}
      <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] px-4 py-3 sm:px-6 bg-[#07070a]/90 backdrop-blur-md">
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-bold text-[#f5f1e8]">
            {seriesTitle} <span className="text-[#d4af63]/60 font-normal">·</span> Ch. {chapter.number}
          </p>
          <p className="truncate text-xs text-[#9c968d] tabular-nums">
            {chapter.title || `Chapter ${chapter.number}`}
            {pages.length > 0 ? ` · Page ${pageIdx + 1} of ${pages.length}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex items-center rounded-lg border border-white/[0.1] bg-[#0e0e14] p-0.5">
            <button
              type="button"
              onClick={() => setReadMode('paged')}
              aria-label="Paged reading mode"
              className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2 sm:px-2.5 text-xs font-medium cursor-pointer ${
                readMode === 'paged' ? 'bg-[#1a1a24] text-[#e5c782]' : 'text-[#9c968d] hover:text-[#f5f1e8]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Paged</span>
            </button>
            <button
              type="button"
              onClick={() => setReadMode('webtoon')}
              aria-label="Vertical scroll reading mode"
              className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2 sm:px-2.5 text-xs font-medium cursor-pointer ${
                readMode === 'webtoon' ? 'bg-[#1a1a24] text-[#e5c782]' : 'text-[#9c968d] hover:text-[#f5f1e8]'
              }`}
            >
              <ScrollText className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Scroll</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onDownload}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#a61c2e] ring-1 ring-[#d4af63]/30 px-3 text-xs font-semibold text-[#fdfaf3] hover:bg-[#8a1525] cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Save CBZ
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close reader"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.1] text-[#c7c2b8] hover:border-[#d4af63]/40 hover:text-[#f5f1e8] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Content Viewport */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        {loading && (
          <div className="flex h-full min-h-[300px] flex-col items-center justify-center gap-3 text-[#a8a298]">
            <Loader2 className="h-6 w-6 animate-spin text-[#d4af63]" />
            <p className="text-sm">Loading chapter pages...</p>
          </div>
        )}

        {!loading && error && (
          <div className="mx-auto max-w-md rounded-xl border border-red-900/60 bg-red-950/30 p-6 text-center space-y-2 mt-12">
            <p className="text-sm font-semibold text-red-300">Unable to load pages</p>
            <p className="text-xs text-red-200/80">{error}</p>
          </div>
        )}

        {!loading && !error && pages.length > 0 && readMode === 'paged' && (
          <div className="mx-auto flex max-w-4xl flex-col items-center gap-4">
            <div className="relative flex w-full items-center justify-center">
              <img
                src={pages[pageIdx]}
                alt={`${seriesTitle} Chapter ${chapter.number} page ${pageIdx + 1}`}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] w-auto rounded bg-white object-contain"
              />
            </div>

            <div className="flex items-center gap-4">
              <button
                type="button"
                disabled={pageIdx === 0}
                onClick={() => setPageIdx((i) => Math.max(0, i - 1))}
                className="inline-flex h-10 items-center gap-1.5 rounded-md border border-zinc-700 px-4 text-xs font-medium text-zinc-200 hover:bg-zinc-800 disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <span className="font-mono text-xs text-zinc-400 tabular-nums">
                {pageIdx + 1} / {pages.length}
              </span>
              <button
                type="button"
                disabled={pageIdx >= pages.length - 1}
                onClick={() => setPageIdx((i) => Math.min(pages.length - 1, i + 1))}
                className="inline-flex h-10 items-center gap-1.5 rounded-md border border-zinc-700 px-4 text-xs font-medium text-zinc-200 hover:bg-zinc-800 disabled:opacity-35 cursor-pointer"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {!loading && !error && pages.length > 0 && readMode === 'webtoon' && (
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-2">
            {pages.map((src, i) => (
              <img
                key={`${chapter.id}-${i}`}
                src={src}
                alt={`${seriesTitle} Chapter ${chapter.number} page ${i + 1}`}
                referrerPolicy="no-referrer"
                className="w-full rounded bg-white object-contain"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
