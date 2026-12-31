import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, FileArchive, Loader2, Trash2, X } from 'lucide-react';
import type { DownloadJob } from '../types/manga';
import { formatBytes } from '../utils/mangaUtils';

interface DownloadsDrawerProps {
  open: boolean;
  jobs: DownloadJob[];
  onClose: () => void;
  onRemoveJob: (id: string) => void;
  onClearHistory: () => void;
}

export function DownloadsDrawer({
  open,
  jobs,
  onClose,
  onRemoveJob,
  onClearHistory,
}: DownloadsDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const totalArchives = jobs.filter((j) => j.status === 'completed').length;
  const totalBytes = jobs.reduce((sum, j) => sum + (j.status === 'completed' ? j.sizeBytes : 0), 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Downloads and archive history"
        className="flex h-full w-full max-w-md flex-col border-l border-zinc-200 dark:border-[#d4af63]/20 bg-white dark:bg-[#08080c] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-zinc-200 dark:border-white/[0.08] px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-zinc-950 dark:text-[#f5f1e8]">
              Downloads &amp; History
            </h2>
            <p className="text-xs text-zinc-500 dark:text-[#969087] tabular-nums">
              {totalArchives} saved · {formatBytes(totalBytes)} · No daily cap
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close downloads drawer"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 dark:border-white/[0.1] text-zinc-500 hover:border-[#d4af63]/40 hover:text-zinc-950 dark:hover:text-[#f5f1e8] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {jobs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center space-y-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-400">
                <FileArchive className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-zinc-900 dark:text-[#f3efe6]">
                  No downloads yet
                </p>
                <p className="max-w-xs text-xs text-zinc-500 dark:text-zinc-400">
                  Parse a series link, try the 120-chapter sample, or pack local image files to build your first CBZ archive.
                </p>
              </div>
            </div>
          ) : (
            jobs.map((job) => (
              <div
                key={job.id}
                className="rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0e0e14] p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-xs font-semibold text-zinc-900 dark:text-[#f5f1e8]">
                      {job.filename}
                    </p>
                    <p className="truncate text-xs text-zinc-500 dark:text-[#969087] tabular-nums mt-0.5">
                      {job.seriesTitle} · {job.chapterRange} ({job.chapterCount} ch)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveJob(job.id)}
                    aria-label={`Remove ${job.filename} from history`}
                    className="p-1 text-zinc-400 hover:text-red-500 cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {(job.status === 'downloading' || job.status === 'packing' || job.status === 'queued') && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-[#c7c2b8] tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        <Loader2 className="h-3 w-3 animate-spin text-[#d4af63]" />
                        {job.status === 'packing' ? 'Packing archive...' : 'Fetching pages...'}
                      </span>
                      <span>{job.progress}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-white/[0.08]">
                      <div
                        className="h-full bg-gradient-to-r from-[#a61c2e] to-[#d4af63] transition-[width] duration-200"
                        style={{ width: `${Math.max(5, job.progress)}%` }}
                      />
                    </div>
                  </div>
                )}

                {job.status === 'completed' && (
                  <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Saved · {job.pageCount} pages
                    </span>
                    <span className="text-zinc-500 dark:text-zinc-400">
                      {formatBytes(job.sizeBytes)}
                    </span>
                  </div>
                )}

                {job.status === 'failed' && (
                  <div className="flex items-start gap-1.5 text-xs text-red-600 dark:text-red-400">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>{job.error || 'Archive export failed.'}</span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {jobs.length > 0 && (
          <div className="border-t border-zinc-200 dark:border-zinc-800 px-5 py-3 flex items-center justify-between">
            <span className="text-xs text-zinc-500">Stored locally in your browser</span>
            <button
              type="button"
              onClick={onClearHistory}
              className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
            >
              Clear history
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
