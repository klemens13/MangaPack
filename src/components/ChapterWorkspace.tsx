import { useEffect, useMemo, useState } from 'react';
import { ArrowDownWideNarrow, ArrowUpNarrowWide, BookOpen, Download, Eye, Search, X } from 'lucide-react';
import type { ArchiveMode, ChapterItem, ExportFormat, ImageQuality, SeriesData } from '../types/manga';
import {
  cleanChapterLabel,
  cleanSeriesTitle,
  cleanSynopsisText,
  dedupeAltTitles,
  filterChapters,
  selectChapterIdsByRange,
  selectPresetIds,
} from '../utils/mangaUtils';

interface ChapterWorkspaceProps {
  series: SeriesData;
  selectedIds: Set<string>;
  onChangeSelected: (next: Set<string>) => void;
  onExportChapters: (
    chapters: ChapterItem[],
    opts: { format: ExportFormat; archiveMode: ArchiveMode; quality: ImageQuality }
  ) => void;
  onPreviewChapter: (chapter: ChapterItem) => void;
  onCloseSeries: () => void;
  isExporting: boolean;
}

export function ChapterWorkspace({
  series,
  selectedIds,
  onChangeSelected,
  onExportChapters,
  onPreviewChapter,
  onCloseSeries,
  isExporting,
}: ChapterWorkspaceProps) {
  const [language, setLanguage] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'asc' | 'desc'>('asc');
  const [fromCh, setFromCh] = useState('1');
  const [toCh, setToCh] = useState(String(series.chapters.length || 1));
  const [format, setFormat] = useState<ExportFormat>('cbz');
  const [archiveMode, setArchiveMode] = useState<ArchiveMode>('merged');
  const [quality, setQuality] = useState<ImageQuality>('data');

  useEffect(() => {
    const asc = [...series.chapters].sort((a, b) => a.numericOrder - b.numericOrder);
    const hasCh1 = asc.some((c) => c.numericOrder === 1);
    const first = hasCh1 ? '1' : asc[0]?.number || '1';
    const last = asc[asc.length - 1]?.number || first;
    setFromCh(first);
    setToCh(last);
    setSort('asc');
    setLanguage('all');
    setSearch('');
  }, [series.id, series.chapters]);

  const visibleChapters = useMemo(
    () => filterChapters(series.chapters, { language, query: search, sort }),
    [series.chapters, language, search, sort]
  );

  const selectedChaptersOrdered = useMemo(() => {
    return series.chapters
      .filter((ch) => selectedIds.has(ch.id))
      .sort((a, b) => a.numericOrder - b.numericOrder);
  }, [series.chapters, selectedIds]);

  const applyPreset = (preset: 'first10' | 'first50' | 'next25' | 'latest10' | 'all' | 'clear') => {
    const ids = selectPresetIds(visibleChapters, preset, selectedIds);
    onChangeSelected(new Set(ids));
  };

  const applyRange = () => {
    const ids = selectChapterIdsByRange(visibleChapters, fromCh, toCh);
    onChangeSelected(new Set(ids));
  };

  const toggleOne = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    onChangeSelected(next);
  };

  const allVisibleSelected =
    visibleChapters.length > 0 && visibleChapters.every((ch) => selectedIds.has(ch.id));

  const toggleAllVisible = () => {
    if (allVisibleSelected) {
      const next = new Set(selectedIds);
      visibleChapters.forEach((ch) => next.delete(ch.id));
      onChangeSelected(next);
    } else {
      const next = new Set(selectedIds);
      visibleChapters.forEach((ch) => next.add(ch.id));
      onChangeSelected(next);
    }
  };

  const cleanTitle = cleanSeriesTitle(series.title, series.title);
  const altTitles = useMemo(
    () => dedupeAltTitles(series.altTitles || [], cleanTitle, 5),
    [series.altTitles, cleanTitle]
  );
  const cleanSynopsis = useMemo(
    () => cleanSynopsisText(series.description),
    [series.description]
  );

  return (
    <section
      id="chapter-workspace"
      aria-label="Parsed series chapter selector"
      className="border-b border-zinc-200 dark:border-white/[0.08] bg-[#f1efe9] dark:bg-[#08080c]"
    >
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        {/* Series Summary Header */}
        <div className="luxury-card relative overflow-hidden flex flex-col gap-6 md:flex-row md:items-start rounded-2xl border border-zinc-200/90 dark:border-[#d4af63]/18 bg-white dark:bg-[#0d0d13] p-6 sm:p-7">
          <div className="h-48 w-36 shrink-0 overflow-hidden rounded-xl bg-zinc-200 dark:bg-[#14141c] ring-1 ring-zinc-900/10 dark:ring-[#d4af63]/25 shadow-xl shadow-black/40 flex items-center justify-center">
            {series.coverUrl ? (
              <img
                src={series.coverUrl}
                alt={`${cleanTitle} cover art`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <BookOpen className="h-8 w-8 text-zinc-500" />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 space-y-1.5">
                <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-[#f5f1e8]">
                  {cleanTitle}
                </h2>
                {altTitles.length > 0 && (
                  <p
                    data-testid="alt-titles"
                    className="text-sm leading-relaxed text-[#7c5f1f] dark:text-[#d4af63]/90 font-medium"
                  >
                    {altTitles.join(' · ')}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onCloseSeries}
                aria-label="Clear loaded series"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 dark:border-white/[0.1] bg-transparent text-zinc-500 hover:border-[#d4af63]/40 hover:text-zinc-900 dark:hover:text-[#f5f1e8] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {cleanSynopsis && (
              <div className="pt-2 border-t border-zinc-200/80 dark:border-white/[0.07]">
                <p
                  data-testid="series-synopsis"
                  className="max-w-3xl text-sm sm:text-[15px] leading-relaxed text-zinc-700 dark:text-[#c7c2b8] whitespace-pre-line"
                >
                  {cleanSynopsis}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Range Controls & Export Configuration */}
        <div className="luxury-card rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0d0d13] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            {/* Numeric Range */}
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label htmlFor="range-from" className="block text-xs font-medium text-zinc-600 dark:text-[#a8a298] mb-1.5">
                  From Ch.
                </label>
                <input
                  id="range-from"
                  type="number"
                  step="any"
                  value={fromCh}
                  onChange={(e) => setFromCh(e.target.value)}
                  className="h-10 w-24 rounded-lg border border-zinc-300 dark:border-white/[0.12] bg-zinc-50 dark:bg-[#060609] px-3 text-sm font-mono tabular-nums text-zinc-950 dark:text-[#f5f1e8] focus:border-[#d4af63] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="range-to" className="block text-xs font-medium text-zinc-600 dark:text-[#a8a298] mb-1.5">
                  To Ch.
                </label>
                <input
                  id="range-to"
                  type="number"
                  step="any"
                  value={toCh}
                  onChange={(e) => setToCh(e.target.value)}
                  className="h-10 w-24 rounded-lg border border-zinc-300 dark:border-white/[0.12] bg-zinc-50 dark:bg-[#060609] px-3 text-sm font-mono tabular-nums text-zinc-950 dark:text-[#f5f1e8] focus:border-[#d4af63] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={applyRange}
                className="h-10 rounded-lg border border-zinc-300 dark:border-[#d4af63]/30 bg-zinc-100 dark:bg-[#d4af63]/10 px-4 text-xs font-semibold text-zinc-900 dark:text-[#e5c782] hover:bg-zinc-200 dark:hover:bg-[#d4af63]/20 transition-colors cursor-pointer whitespace-nowrap"
              >
                Apply Range
              </button>
            </div>

            {/* Export Options */}
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label htmlFor="export-format" className="block text-xs font-medium text-zinc-600 dark:text-[#a8a298] mb-1.5">
                  Format
                </label>
                <select
                  id="export-format"
                  value={format}
                  onChange={(e) => setFormat(e.target.value as ExportFormat)}
                  className="h-10 rounded-lg border border-zinc-300 dark:border-white/[0.12] bg-zinc-50 dark:bg-[#060609] px-3 text-xs font-medium text-zinc-950 dark:text-[#f5f1e8] focus:border-[#d4af63] focus:outline-none"
                >
                  <option value="cbz">CBZ (Comic Archive)</option>
                  <option value="zip">ZIP (Raw Images)</option>
                </select>
              </div>
              <div>
                <label htmlFor="archive-mode" className="block text-xs font-medium text-zinc-600 dark:text-[#a8a298] mb-1.5">
                  Packaging
                </label>
                <select
                  id="archive-mode"
                  value={archiveMode}
                  onChange={(e) => setArchiveMode(e.target.value as ArchiveMode)}
                  className="h-10 rounded-lg border border-zinc-300 dark:border-white/[0.12] bg-zinc-50 dark:bg-[#060609] px-3 text-xs font-medium text-zinc-950 dark:text-[#f5f1e8] focus:border-[#d4af63] focus:outline-none"
                >
                  <option value="merged">Single merged archive</option>
                  <option value="individual">One file per chapter</option>
                </select>
              </div>
              {series.source === 'mangadex' && (
                <div>
                  <label htmlFor="image-quality" className="block text-xs font-medium text-zinc-600 dark:text-[#a8a298] mb-1.5">
                    Quality
                  </label>
                  <select
                    id="image-quality"
                    value={quality}
                    onChange={(e) => setQuality(e.target.value as ImageQuality)}
                    className="h-10 rounded-lg border border-zinc-300 dark:border-white/[0.12] bg-zinc-50 dark:bg-[#060609] px-3 text-xs font-medium text-zinc-950 dark:text-[#f5f1e8] focus:border-[#d4af63] focus:outline-none"
                  >
                    <option value="data">Original</option>
                    <option value="dataSaver">Data Saver</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Quick Selection Presets (Zero Cap) */}
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-zinc-200 dark:border-white/[0.07]">
            <span className="text-xs text-zinc-500 dark:text-[#969087] mr-1">Quick select:</span>
            {([
              ['first10', 'First 10'],
              ['first50', 'First 50'],
              ['next25', 'Next 25'],
              ['latest10', 'Latest 10'],
              ['all', `Select All (${visibleChapters.length})`],
              ['clear', 'Clear'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(key)}
                className="h-8 rounded-lg border border-zinc-200 dark:border-white/[0.09] bg-zinc-50 dark:bg-[#07070a] px-3 text-xs font-medium text-zinc-800 dark:text-[#dad4c9] hover:border-zinc-400 dark:hover:border-[#d4af63]/45 dark:hover:text-[#f5f1e8] transition-colors cursor-pointer whitespace-nowrap tabular-nums"
              >
                {label}
              </button>
            ))}
          </div>

          {/* Chapter Filter Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-3 border-t border-zinc-200 dark:border-white/[0.07]">
            <div className="flex flex-1 items-center gap-2.5">
              <div className="relative flex-1 max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <label htmlFor="filter-chapters" className="sr-only">
                  Filter chapters
                </label>
                <input
                  id="filter-chapters"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter by number, title, or group..."
                  className="h-9 w-full rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-50 dark:bg-[#060609] pl-9 pr-3 text-xs text-zinc-950 dark:text-[#f5f1e8] placeholder:text-zinc-500 focus:border-[#d4af63] focus:outline-none"
                />
              </div>

              {series.languages.length > 1 && (
                <select
                  aria-label="Filter by language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="h-9 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-50 dark:bg-[#060609] px-2.5 text-xs text-zinc-950 dark:text-[#f5f1e8]"
                >
                  <option value="all">All languages</option>
                  {series.languages.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang.toUpperCase()}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={() => setSort((s) => (s === 'asc' ? 'desc' : 'asc'))}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-50 dark:bg-[#060609] px-3 text-xs font-medium text-zinc-800 dark:text-[#dad4c9] hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer whitespace-nowrap"
              >
                {sort === 'asc' ? (
                  <ArrowUpNarrowWide className="h-3.5 w-3.5" />
                ) : (
                  <ArrowDownWideNarrow className="h-3.5 w-3.5" />
                )}
                {sort === 'asc' ? 'Oldest first' : 'Newest first'}
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-medium text-zinc-600 dark:text-[#a8a298] tabular-nums whitespace-nowrap">
                {selectedChaptersOrdered.length} selected · Unlimited batch
              </span>
              <button
                type="button"
                disabled={selectedChaptersOrdered.length === 0 || isExporting}
                onClick={() =>
                  onExportChapters(selectedChaptersOrdered, { format, archiveMode, quality })
                }
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#a61c2e] ring-1 ring-[#d4af63]/30 px-4 text-xs font-semibold text-[#fdfaf3] hover:bg-[#8a1525] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap tabular-nums"
              >
                <Download className="h-4 w-4 shrink-0" />
                {selectedChaptersOrdered.length > 0
                  ? `Download ${selectedChaptersOrdered.length} ${format.toUpperCase()}`
                  : `Download ${format.toUpperCase()}`}
              </button>
            </div>
          </div>

          {/* Chapter Data Table */}
          <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-white/[0.08]">
            <div className="max-h-[420px] overflow-y-auto">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 z-10 border-b border-zinc-200 dark:border-white/[0.08] bg-zinc-100 dark:bg-[#111119] text-xs font-semibold text-zinc-600 dark:text-[#a8a298]">
                  <tr>
                    <th className="w-10 px-3 py-3">
                      <input
                        type="checkbox"
                        aria-label="Toggle all visible chapters"
                        checked={allVisibleSelected}
                        onChange={toggleAllVisible}
                        className="h-4 w-4 rounded accent-[#d4af63] cursor-pointer"
                      />
                    </th>
                    <th className="px-3 py-3 w-20">Ch.</th>
                    <th className="px-3 py-3">Title</th>
                    <th className="hidden md:table-cell px-3 py-3 w-20">Lang</th>
                    <th className="hidden sm:table-cell px-3 py-3 w-24 text-right">Pages</th>
                    <th className="px-3 py-3 w-36 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-white/[0.06] bg-white dark:bg-[#0b0b10]">
                  {visibleChapters.map((ch) => {
                    const checked = selectedIds.has(ch.id);
                    return (
                      <tr
                        key={ch.id}
                        className={`transition-colors ${
                          checked
                            ? 'bg-amber-50/70 dark:bg-[#d4af63]/[0.07]'
                            : 'hover:bg-zinc-50 dark:hover:bg-white/[0.03]'
                        }`}
                      >
                        <td className="px-3 py-2.5">
                          <input
                            type="checkbox"
                            aria-label={`Select chapter ${ch.number}`}
                            checked={checked}
                            onChange={() => toggleOne(ch.id)}
                            className="h-4 w-4 rounded accent-[#d4af63] cursor-pointer"
                          />
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs font-semibold text-zinc-900 dark:text-[#f5f1e8] tabular-nums">
                          {ch.number}
                        </td>
                        <td className="px-3 py-2.5 min-w-0">
                          <div className="truncate max-w-md text-zinc-800 dark:text-[#e6e0d5] text-xs sm:text-sm">
                            {cleanChapterLabel(ch.title, ch.number)}
                          </div>
                          {ch.group && (
                            <div className="truncate max-w-md text-xs text-zinc-500 dark:text-[#847e75]">
                              {ch.group}
                            </div>
                          )}
                        </td>
                        <td className="hidden md:table-cell px-3 py-2.5 font-mono text-xs text-zinc-500 dark:text-[#8f8980]">
                          {ch.language}
                        </td>
                        <td className="hidden sm:table-cell px-3 py-2.5 font-mono text-xs text-zinc-500 dark:text-[#8f8980] text-right tabular-nums">
                          {ch.pageCount > 0 ? ch.pageCount : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onPreviewChapter(ch)}
                              aria-label={`Read chapter ${ch.number}`}
                              className="inline-flex h-8 items-center gap-1 rounded-md border border-zinc-200 dark:border-white/[0.1] px-2.5 text-xs font-medium text-zinc-700 dark:text-[#dad4c9] hover:bg-zinc-100 dark:hover:border-[#d4af63]/40 dark:hover:text-[#f5f1e8] cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Read</span>
                            </button>
                            <button
                              type="button"
                              disabled={isExporting}
                              onClick={() =>
                                onExportChapters([ch], {
                                  format,
                                  archiveMode: 'individual',
                                  quality,
                                })
                              }
                              aria-label={`Download chapter ${ch.number}`}
                              className="inline-flex h-8 items-center justify-center rounded-md border border-zinc-200 dark:border-white/[0.1] px-2.5 text-xs font-medium text-zinc-700 dark:text-[#dad4c9] hover:border-[#d4af63]/55 hover:text-[#a61c2e] dark:hover:text-[#e5c782] disabled:opacity-50 cursor-pointer"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {visibleChapters.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-sm text-zinc-500">
                        No chapters match your current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
