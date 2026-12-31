import { useEffect, useState, type FormEvent } from 'react';
import { ChapterWorkspace } from './components/ChapterWorkspace';
import { DownloadsDrawer } from './components/DownloadsDrawer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { LandingSections } from './components/LandingSections';
import { ReaderModal } from './components/ReaderModal';
import { buildSampleSeries, SAMPLE_PAGE_URLS } from './data/content';
import type {
  ArchiveMode,
  ChapterItem,
  DownloadJob,
  ExportFormat,
  ImageQuality,
  InputMode,
  LocalPageFile,
  SearchResultItem,
  SeriesData,
} from './types/manga';
import {
  packLocalFilesToArchive,
  packSampleChaptersToArchive,
  triggerBlobDownload,
} from './utils/cbzPacker';
import {
  formatArchiveFilename,
  formatRangeLabel,
  naturalSortFiles,
  validateSeriesUrlInput,
} from './utils/mangaUtils';

const STORAGE_THEME_KEY = 'mangapack_theme';
const STORAGE_HISTORY_KEY = 'mangapack_downloads_v1';

function loadInitialTheme(): 'dark' | 'light' {
  try {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage failures
  }
  return 'dark';
}

function loadInitialJobs(): DownloadJob[] {
  try {
    const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DownloadJob[];
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 60);
  } catch {
    return [];
  }
}

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(loadInitialTheme);
  const [mode, setMode] = useState<InputMode>('url');

  // URL parser state
  const [urlInput, setUrlInput] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);

  // MangaDex search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);

  // Active series & selection state
  const [series, setSeries] = useState<SeriesData | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Local file packer state
  const [localFiles, setLocalFiles] = useState<LocalPageFile[]>([]);
  const [isPackingLocal, setIsPackingLocal] = useState(false);

  // Download queue / persistent history state
  const [jobs, setJobs] = useState<DownloadJob[]>(loadInitialJobs);
  const [downloadsOpen, setDownloadsOpen] = useState(false);

  // Built-in chapter reader modal state
  const [previewChapter, setPreviewChapter] = useState<ChapterItem | null>(null);
  const [previewPages, setPreviewPages] = useState<string[]>([]);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      // Persist completed/failed entries so reloads keep download history cleanly
      const savable = jobs
        .filter((j) => j.status === 'completed' || j.status === 'failed')
        .slice(0, 60);
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(savable));
    } catch {
      // ignore
    }
  }, [jobs]);

  const scrollToWorkspace = () => {
    window.setTimeout(() => {
      document.getElementById('chapter-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const applyLoadedSeries = (loaded: SeriesData) => {
    const ordered = [...loaded.chapters].sort((a, b) => a.numericOrder - b.numericOrder);
    const ch1Index = ordered.findIndex((c) => c.numericOrder === 1);
    const defaultStart = ch1Index >= 0 ? ch1Index : 0;
    setSeries({ ...loaded, chapters: ordered });
    setSelectedIds(new Set(ordered.slice(defaultStart, defaultStart + 10).map((c) => c.id)));
    scrollToWorkspace();
  };

  const handleLoadSample = () => {
    setUrlError(null);
    setMode('url');
    setUrlInput('sample://ashen-horizon');
    applyLoadedSeries(buildSampleSeries());
  };

  const parseSeriesUrl = async (targetUrl: string) => {
    setIsParsing(true);
    setUrlError(null);
    try {
      const res = await fetch('/api/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl }),
      });
      const payload = (await res.json()) as { series?: SeriesData; error?: string };
      if (!res.ok || !payload.series) {
        setUrlError(payload.error || 'Could not parse chapters from that link.');
        return;
      }
      applyLoadedSeries(payload.series);
    } catch {
      setUrlError('Unable to reach the parser service. Try the sample series or Local Files mode.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleParseSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (urlInput.trim().toLowerCase() === 'sample://ashen-horizon') {
      handleLoadSample();
      return;
    }
    const check = validateSeriesUrlInput(urlInput);
    if (!check.valid) {
      setUrlError(check.error || 'Invalid URL.');
      return;
    }
    setUrlInput(check.normalized);
    await parseSeriesUrl(check.normalized);
  };

  const handleSearchSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      setSearchError('Enter a manga or manhwa title to search.');
      return;
    }
    setIsSearching(true);
    setSearchError(null);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      const payload = (await res.json()) as { results?: SearchResultItem[]; error?: string };
      if (!res.ok) {
        setSearchError(payload.error || 'Search failed.');
        setSearchResults([]);
        return;
      }
      const list = payload.results || [];
      setSearchResults(list);
      if (list.length === 0) {
        setSearchError(`No series found on MangaDex matching "${q}".`);
      }
    } catch {
      setSearchError('Network error while searching MangaDex.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectSearchResult = async (item: SearchResultItem) => {
    setMode('url');
    setUrlInput(item.sourceUrl);
    await parseSeriesUrl(item.sourceUrl);
  };

  const updateJob = (id: string, patch: Partial<DownloadJob>) => {
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, ...patch } : j)));
  };

  const exportBatch = async (
    activeSeries: SeriesData,
    chapters: ChapterItem[],
    format: ExportFormat,
    quality: ImageQuality
  ) => {
    const jobId = `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const filename = formatArchiveFilename(activeSeries.title, chapters, format);

    const newJob: DownloadJob = {
      id: jobId,
      seriesTitle: activeSeries.title,
      filename,
      format,
      chapterRange: formatRangeLabel(chapters),
      chapterCount: chapters.length,
      pageCount: 0,
      sizeBytes: 0,
      progress: 8,
      status: 'downloading',
      createdAt: new Date().toISOString(),
      source: activeSeries.source,
    };

    setJobs((prev) => [newJob, ...prev]);

    try {
      if (activeSeries.source === 'sample') {
        const result = await packSampleChaptersToArchive({
          seriesTitle: activeSeries.title,
          author: activeSeries.author,
          chapters,
          pageUrls: SAMPLE_PAGE_URLS,
          format,
          onProgress: (progress, stage) => {
            updateJob(jobId, { progress, status: stage });
          },
        });
        triggerBlobDownload(result.blob, result.filename);
        updateJob(jobId, {
          status: 'completed',
          progress: 100,
          pageCount: result.pageCount,
          sizeBytes: result.blob.size,
          filename: result.filename,
        });
        return;
      }

      updateJob(jobId, { progress: 35, status: 'downloading' });
      const res = await fetch('/api/download-cbz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seriesTitle: activeSeries.title,
          author: activeSeries.author,
          format,
          quality,
          chapters: chapters.map((c) => ({
            id: c.id,
            number: c.number,
            title: c.title,
            url: c.url,
            language: c.language,
            source: c.source,
          })),
        }),
      });

      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || `Export failed (HTTP ${res.status}).`);
      }

      updateJob(jobId, { progress: 85, status: 'packing' });
      const blob = await res.blob();
      const totalPages = Number(res.headers.get('X-Total-Pages') || 0);
      triggerBlobDownload(blob, filename);

      updateJob(jobId, {
        status: 'completed',
        progress: 100,
        pageCount: totalPages,
        sizeBytes: blob.size,
      });
    } catch (err) {
      updateJob(jobId, {
        status: 'failed',
        error: err instanceof Error ? err.message : 'Export failed.',
      });
    }
  };

  const handleExportChapters = async (
    chapters: ChapterItem[],
    opts: { format: ExportFormat; archiveMode: ArchiveMode; quality: ImageQuality }
  ) => {
    if (!series || chapters.length === 0) return;
    setDownloadsOpen(true);

    if (opts.archiveMode === 'individual' && chapters.length > 1) {
      for (const ch of chapters) {
        await exportBatch(series, [ch], opts.format, opts.quality);
      }
    } else {
      await exportBatch(series, chapters, opts.format, opts.quality);
    }
  };

  const handlePreviewChapter = async (ch: ChapterItem) => {
    if (!series) return;
    setPreviewChapter(ch);
    setPreviewPages([]);
    setPreviewError(null);

    if (ch.source === 'sample') {
      setPreviewPages(SAMPLE_PAGE_URLS);
      return;
    }

    setPreviewLoading(true);
    try {
      const res = await fetch('/api/chapter-pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: ch.source,
          id: ch.id,
          url: ch.url,
          quality: 'data',
        }),
      });
      const payload = (await res.json()) as {
        pages?: Array<{ url: string }>;
        error?: string;
      };
      if (!res.ok || !payload.pages?.length) {
        setPreviewError(payload.error || 'No readable pages found for this chapter.');
        return;
      }
      setPreviewPages(payload.pages.map((p) => p.url));
    } catch {
      setPreviewError('Failed to fetch chapter pages.');
    } finally {
      setPreviewLoading(false);
    }
  };

  // Local file packer handlers
  const handleAddLocalFiles = (incoming: FileList | File[]) => {
    const validImages = Array.from(incoming).filter((f) => f.type.startsWith('image/'));
    if (!validImages.length) return;
    const mapped: LocalPageFile[] = validImages.map((file) => ({
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: file.name,
      size: file.size,
      previewUrl: URL.createObjectURL(file),
      file,
    }));
    setLocalFiles((prev) => naturalSortFiles([...prev, ...mapped]));
  };

  const handleRemoveLocalFile = (id: string) => {
    setLocalFiles((prev) => {
      const found = prev.find((p) => p.id === id);
      if (found) URL.revokeObjectURL(found.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  };

  const handleMoveLocalFile = (id: string, dir: -1 | 1) => {
    setLocalFiles((prev) => {
      const idx = prev.findIndex((p) => p.id === id);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleClearLocalFiles = () => {
    localFiles.forEach((f) => URL.revokeObjectURL(f.previewUrl));
    setLocalFiles([]);
  };

  const handlePackLocalFiles = async (opts: {
    seriesTitle: string;
    chapterNumber: string;
    chapterTitle: string;
    author: string;
    format: ExportFormat;
  }) => {
    if (!localFiles.length) return;
    setIsPackingLocal(true);
    setDownloadsOpen(true);

    const jobId = `job-local-${Date.now()}`;
    const filename = formatArchiveFilename(
      opts.seriesTitle,
      [{ number: opts.chapterNumber }],
      opts.format
    );

    setJobs((prev) => [
      {
        id: jobId,
        seriesTitle: opts.seriesTitle,
        filename,
        format: opts.format,
        chapterRange: `Ch. ${opts.chapterNumber}`,
        chapterCount: 1,
        pageCount: localFiles.length,
        sizeBytes: 0,
        progress: 10,
        status: 'packing',
        createdAt: new Date().toISOString(),
        source: 'local',
      },
      ...prev,
    ]);

    try {
      const packed = await packLocalFilesToArchive({
        ...opts,
        files: localFiles,
        onProgress: (progress) => updateJob(jobId, { progress }),
      });
      triggerBlobDownload(packed.blob, packed.filename);
      updateJob(jobId, {
        status: 'completed',
        progress: 100,
        sizeBytes: packed.blob.size,
        pageCount: packed.pageCount,
        filename: packed.filename,
      });
    } catch (err) {
      updateJob(jobId, {
        status: 'failed',
        error: err instanceof Error ? err.message : 'Local packing failed.',
      });
    } finally {
      setIsPackingLocal(false);
    }
  };

  const activeJobsCount = jobs.filter(
    (j) => j.status === 'queued' || j.status === 'downloading' || j.status === 'packing'
  ).length;

  const isExporting = activeJobsCount > 0;

  return (
    <div className="min-h-screen bg-[#f8f7f4] text-zinc-900 dark:bg-[#050507] dark:text-[#f5f1e8]">
      <Header
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        activeJobsCount={activeJobsCount}
        totalHistoryCount={jobs.length}
        onOpenDownloads={() => setDownloadsOpen(true)}
        onSelectLocalTab={() => setMode('local')}
      />

      <main>
        <HeroSection
          mode={mode}
          onModeChange={setMode}
          urlInput={urlInput}
          onUrlInputChange={(val) => {
            setUrlInput(val);
            if (urlError) setUrlError(null);
          }}
          urlError={urlError}
          isParsing={isParsing}
          onParseSubmit={handleParseSubmit}
          onLoadSample={handleLoadSample}
          searchQuery={searchQuery}
          onSearchQueryChange={(val) => {
            setSearchQuery(val);
            if (searchError) setSearchError(null);
          }}
          searchError={searchError}
          isSearching={isSearching}
          searchResults={searchResults}
          onSearchSubmit={handleSearchSubmit}
          onSelectSearchResult={handleSelectSearchResult}
          localFiles={localFiles}
          onAddLocalFiles={handleAddLocalFiles}
          onRemoveLocalFile={handleRemoveLocalFile}
          onMoveLocalFile={handleMoveLocalFile}
          onClearLocalFiles={handleClearLocalFiles}
          onPackLocalFiles={handlePackLocalFiles}
          isPackingLocal={isPackingLocal}
        />

        {series && (
          <ChapterWorkspace
            series={series}
            selectedIds={selectedIds}
            onChangeSelected={setSelectedIds}
            onExportChapters={handleExportChapters}
            onPreviewChapter={handlePreviewChapter}
            onCloseSeries={() => {
              setSeries(null);
              setSelectedIds(new Set());
            }}
            isExporting={isExporting}
          />
        )}

        <LandingSections
          onJumpToLocal={() => {
            setMode('local');
            document.getElementById('downloader')?.scrollIntoView({ behavior: 'smooth' });
          }}
          onJumpToSample={() => {
            handleLoadSample();
          }}
        />
      </main>

      <DownloadsDrawer
        open={downloadsOpen}
        jobs={jobs}
        onClose={() => setDownloadsOpen(false)}
        onRemoveJob={(id) => setJobs((prev) => prev.filter((j) => j.id !== id))}
        onClearHistory={() => setJobs([])}
      />

      {previewChapter && series && (
        <ReaderModal
          seriesTitle={series.title}
          chapter={previewChapter}
          pages={previewPages}
          loading={previewLoading}
          error={previewError}
          onClose={() => setPreviewChapter(null)}
          onDownload={() =>
            handleExportChapters([previewChapter], {
              format: 'cbz',
              archiveMode: 'individual',
              quality: 'data',
            })
          }
        />
      )}
    </div>
  );
}
