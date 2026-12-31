import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, FileArchive, Loader2, Trash2, Upload } from 'lucide-react';
import type { ExportFormat, LocalPageFile } from '../types/manga';
import { formatBytes } from '../utils/mangaUtils';

interface LocalPackerPanelProps {
  files: LocalPageFile[];
  isPacking: boolean;
  onAddFiles: (files: FileList | File[]) => void;
  onRemoveFile: (id: string) => void;
  onMoveFile: (id: string, dir: -1 | 1) => void;
  onClearFiles: () => void;
  onPack: (opts: {
    seriesTitle: string;
    chapterNumber: string;
    chapterTitle: string;
    author: string;
    format: ExportFormat;
  }) => Promise<void>;
}

export function LocalPackerPanel({
  files,
  isPacking,
  onAddFiles,
  onRemoveFile,
  onMoveFile,
  onClearFiles,
  onPack,
}: LocalPackerPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [seriesTitle, setSeriesTitle] = useState('My Manga');
  const [chapterNumber, setChapterNumber] = useState('1');
  const [chapterTitle, setChapterTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [format, setFormat] = useState<ExportFormat>('cbz');
  const [error, setError] = useState<string | null>(null);

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files?.length) {
      setError(null);
      onAddFiles(e.dataTransfer.files);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!files.length) {
      setError('Add at least one image page (JPG, PNG, or WebP) before packing.');
      return;
    }
    if (!seriesTitle.trim()) {
      setError('Enter a series title for your archive metadata.');
      return;
    }
    setError(null);
    await onPack({
      seriesTitle: seriesTitle.trim(),
      chapterNumber: chapterNumber.trim() || '1',
      chapterTitle: chapterTitle.trim(),
      author: author.trim(),
      format,
    });
  };

  const totalBytes = files.reduce((sum, f) => sum + f.size, 0);

  return (
    <form onSubmit={handleSubmit} className="luxury-card space-y-3 rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#0d0d13] p-4" noValidate>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center rounded-xl border border-dashed px-4 py-4 text-center transition-colors ${
          dragging
            ? 'border-[#d4af63] bg-[#d4af63]/10'
            : 'border-zinc-300 dark:border-white/[0.12] bg-zinc-50 dark:bg-[#060609]'
        }`}
      >
        <Upload className="h-5 w-5 text-zinc-500 dark:text-[#d4af63]/80 mb-1.5" />
        <p className="text-sm font-medium text-zinc-900 dark:text-[#f5f1e8]">
          Drop manga page images here
        </p>
        <p className="text-xs text-zinc-500 dark:text-[#969087] mt-0.5 mb-2.5">
          JPG, PNG, WebP, GIF, or AVIF — packed locally in your browser with no file limit.
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              setError(null);
              onAddFiles(e.target.files);
              e.target.value = '';
            }
          }}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-zinc-300 dark:border-[#d4af63]/30 bg-white dark:bg-[#d4af63]/10 px-4 text-xs font-semibold text-zinc-900 dark:text-[#e5c782] hover:bg-zinc-100 dark:hover:bg-[#d4af63]/20 transition-colors cursor-pointer"
        >
          Choose Images
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="local-series-title" className="block text-xs font-medium text-zinc-600 dark:text-[#a8a298] mb-1">
            Series title
          </label>
          <input
            id="local-series-title"
            type="text"
            value={seriesTitle}
            onChange={(e) => setSeriesTitle(e.target.value)}
            className="h-10 w-full rounded-lg border border-zinc-300 dark:border-white/[0.12] bg-zinc-50 dark:bg-[#060609] px-3 text-sm text-zinc-950 dark:text-[#f5f1e8] focus:border-[#d4af63] focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="local-chapter-num" className="block text-xs font-medium text-zinc-600 dark:text-[#a8a298] mb-1">
              Chapter #
            </label>
            <input
              id="local-chapter-num"
              type="text"
              value={chapterNumber}
              onChange={(e) => setChapterNumber(e.target.value)}
              className="h-10 w-full rounded-lg border border-zinc-300 dark:border-white/[0.12] bg-zinc-50 dark:bg-[#060609] px-3 text-sm font-mono tabular-nums text-zinc-950 dark:text-[#f5f1e8] focus:border-[#d4af63] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="local-format" className="block text-xs font-medium text-zinc-600 dark:text-[#a8a298] mb-1">
              Format
            </label>
            <select
              id="local-format"
              value={format}
              onChange={(e) => setFormat(e.target.value as ExportFormat)}
              className="h-10 w-full rounded-lg border border-zinc-300 dark:border-white/[0.12] bg-zinc-50 dark:bg-[#060609] px-3 text-sm text-zinc-950 dark:text-[#f5f1e8] focus:border-[#d4af63] focus:outline-none"
            >
              <option value="cbz">CBZ</option>
              <option value="zip">ZIP</option>
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="local-chapter-title" className="block text-xs font-medium text-zinc-600 dark:text-[#a8a298] mb-1">
            Chapter title (optional)
          </label>
          <input
            id="local-chapter-title"
            type="text"
            value={chapterTitle}
            onChange={(e) => setChapterTitle(e.target.value)}
            placeholder="e.g. Opening Act"
            className="h-10 w-full rounded-lg border border-zinc-300 dark:border-white/[0.12] bg-zinc-50 dark:bg-[#060609] px-3 text-sm text-zinc-950 dark:text-[#f5f1e8] placeholder:text-zinc-500 focus:border-[#d4af63] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="local-author" className="block text-xs font-medium text-zinc-600 dark:text-[#a8a298] mb-1">
            Author (optional)
          </label>
          <input
            id="local-author"
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Writer or artist"
            className="h-10 w-full rounded-lg border border-zinc-300 dark:border-white/[0.12] bg-zinc-50 dark:bg-[#060609] px-3 text-sm text-zinc-950 dark:text-[#f5f1e8] placeholder:text-zinc-500 focus:border-[#d4af63] focus:outline-none"
          />
        </div>
      </div>

      {files.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-[#969087] tabular-nums">
            <span>
              {files.length} {files.length === 1 ? 'page' : 'pages'} · {formatBytes(totalBytes)}
            </span>
            <button
              type="button"
              onClick={onClearFiles}
              className="text-red-600 dark:text-red-400 hover:underline cursor-pointer"
            >
              Clear list
            </button>
          </div>
          <ul className="max-h-48 overflow-y-auto divide-y divide-zinc-200 dark:divide-white/[0.06] rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#060609]">
            {files.map((item, idx) => (
              <li key={item.id} className="flex items-center gap-3 px-3 py-2 text-xs">
                <span className="w-7 font-mono text-zinc-500 tabular-nums">{String(idx + 1).padStart(2, '0')}</span>
                <img
                  src={item.previewUrl}
                  alt={item.name}
                  className="h-9 w-7 rounded object-cover shrink-0 bg-zinc-200 dark:bg-zinc-800"
                />
                <span className="min-w-0 flex-1 truncate text-zinc-800 dark:text-zinc-200">{item.name}</span>
                <span className="hidden sm:inline font-mono text-zinc-500 tabular-nums">{formatBytes(item.size)}</span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Move ${item.name} up`}
                    disabled={idx === 0}
                    onClick={() => onMoveFile(item.id, -1)}
                    className="p-1 text-zinc-500 hover:text-zinc-900 dark:hover:text-white disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${item.name} down`}
                    disabled={idx === files.length - 1}
                    onClick={() => onMoveFile(item.id, 1)}
                    className="p-1 text-zinc-500 hover:text-zinc-900 dark:hover:text-white disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => onRemoveFile(item.id)}
                    className="p-1 text-zinc-500 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPacking}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#a61c2e] ring-1 ring-[#d4af63]/30 px-5 text-sm font-semibold text-[#fdfaf3] hover:bg-[#8a1525] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
        >
          {isPacking ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Packing Archive...
            </>
          ) : (
            <>
              <FileArchive className="h-4 w-4" />
              Pack &amp; Download {format.toUpperCase()}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
