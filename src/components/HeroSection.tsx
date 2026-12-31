import type { FormEvent } from 'react';
import { ArrowRight, BookOpen, FileArchive, FolderUp, Link2, Loader2, Search } from 'lucide-react';
import type { InputMode, LocalPageFile, SearchResultItem } from '../types/manga';
import { LocalPackerPanel } from './LocalPackerPanel';

interface HeroSectionProps {
  mode: InputMode;
  onModeChange: (mode: InputMode) => void;
  urlInput: string;
  onUrlInputChange: (val: string) => void;
  urlError: string | null;
  isParsing: boolean;
  onParseSubmit: (e: FormEvent) => void;
  onLoadSample: () => void;
  searchQuery: string;
  onSearchQueryChange: (val: string) => void;
  searchError: string | null;
  isSearching: boolean;
  searchResults: SearchResultItem[];
  onSearchSubmit: (e: FormEvent) => void;
  onSelectSearchResult: (item: SearchResultItem) => void;
  localFiles: LocalPageFile[];
  onAddLocalFiles: (files: FileList | File[]) => void;
  onRemoveLocalFile: (id: string) => void;
  onMoveLocalFile: (id: string, dir: -1 | 1) => void;
  onClearLocalFiles: () => void;
  onPackLocalFiles: (opts: {
    seriesTitle: string;
    chapterNumber: string;
    chapterTitle: string;
    author: string;
    format: 'cbz' | 'zip';
  }) => Promise<void>;
  isPackingLocal: boolean;
}

export function HeroSection({
  mode,
  onModeChange,
  urlInput,
  onUrlInputChange,
  urlError,
  isParsing,
  onParseSubmit,
  onLoadSample,
  searchQuery,
  onSearchQueryChange,
  searchError,
  isSearching,
  searchResults,
  onSearchSubmit,
  onSelectSearchResult,
  localFiles,
  onAddLocalFiles,
  onRemoveLocalFile,
  onMoveLocalFile,
  onClearLocalFiles,
  onPackLocalFiles,
  isPackingLocal,
}: HeroSectionProps) {
  return (
    <section
      id="downloader"
      className="relative border-b border-zinc-200 dark:border-white/[0.08] ink-grid overflow-x-clip"
    >
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
        <div className={`grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-10 ${mode === 'local' ? 'lg:items-start' : 'lg:items-center'}`}>
          {/* Left column: Headline + Active Input Workbench */}
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-3.5">
              <p className="font-mono text-xs tracking-[0.14em] uppercase text-[#7c5f1f] dark:text-[#d4af63]">
                Manga Downloader <span aria-hidden="true">·</span> CBZ &amp; ZIP <span aria-hidden="true">·</span> No Limits
              </p>

              <h1 className="font-display text-[clamp(2.35rem,4.6vw,4.25rem)] font-bold leading-[1.03] tracking-tight text-zinc-950 dark:text-[#f5f1e8] text-balance">
                Download Manga
                <br />
                Without Limits
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-zinc-600 dark:text-[#b2aca2]">
                Paste a{' '}
                <mark className="bg-transparent font-medium text-[#7c5f1f] dark:text-[#e5c782]">
                  series link
                </mark>{' '}
                or drop your own pages, pick any number of chapters, and save clean{' '}
                <mark className="bg-transparent font-medium text-[#7c5f1f] dark:text-[#e5c782]">
                  CBZ files
                </mark>{' '}
                for offline reading. No account, no daily cap, and no subscription.
              </p>
            </div>

            {/* Segmented Mode Switcher */}
            <div
              role="tablist"
              aria-label="Input source mode"
              className="grid w-full grid-cols-3 sm:inline-flex sm:w-auto items-center gap-1 rounded-xl bg-zinc-200/80 p-1 dark:bg-[#0c0c12] border border-zinc-300/70 dark:border-white/[0.08]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'url'}
                onClick={() => onModeChange('url')}
                className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'url'
                    ? 'bg-white text-zinc-950 shadow-sm dark:bg-[#161620] dark:text-[#f5f1e8] dark:ring-1 dark:ring-[#d4af63]/35'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-[#9c968d] dark:hover:text-[#f5f1e8]'
                }`}
              >
                <Link2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span>Series URL</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'search'}
                onClick={() => onModeChange('search')}
                className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'search'
                    ? 'bg-white text-zinc-950 shadow-sm dark:bg-[#161620] dark:text-[#f5f1e8] dark:ring-1 dark:ring-[#d4af63]/35'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-[#9c968d] dark:hover:text-[#f5f1e8]'
                }`}
              >
                <Search className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span className="sm:hidden">Search</span>
                <span className="hidden sm:inline">Search MangaDex</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'local'}
                onClick={() => onModeChange('local')}
                className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'local'
                    ? 'bg-white text-zinc-950 shadow-sm dark:bg-[#161620] dark:text-[#f5f1e8] dark:ring-1 dark:ring-[#d4af63]/35'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-[#9c968d] dark:hover:text-[#f5f1e8]'
                }`}
              >
                <FolderUp className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span>Local Files</span>
              </button>
            </div>

            {/* URL Parser Form */}
            {mode === 'url' && (
              <div className="space-y-3">
                <form
                  onSubmit={onParseSubmit}
                  className="flex flex-col gap-2.5 sm:flex-row sm:items-stretch"
                  noValidate
                >
                  <div className="flex-1">
                    <label htmlFor="series-url-input" className="sr-only">
                      Manga or manhwa series link
                    </label>
                    <input
                      id="series-url-input"
                      type="url"
                      value={urlInput}
                      onChange={(e) => onUrlInputChange(e.target.value)}
                      placeholder="https://mangadex.org/title/..."
                      className="h-12 w-full rounded-xl border border-zinc-300 dark:border-white/[0.12] bg-white dark:bg-[#0c0c12] px-4 text-sm text-zinc-950 dark:text-[#f5f1e8] placeholder:text-zinc-400 dark:placeholder:text-[#6f6a62] focus:border-[#d4af63] focus:outline-none focus:ring-2 focus:ring-[#d4af63]/25 font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isParsing}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#a61c2e] ring-1 ring-[#d4af63]/30 px-6 text-sm font-semibold text-[#fdfaf3] hover:bg-[#8a1525] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af63]"
                  >
                    {isParsing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Parsing...
                      </>
                    ) : (
                      <>
                        Parse Chapters
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>

                {urlError && (
                  <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                    {urlError}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-zinc-600 dark:text-[#9c968d]">
                  <button
                    type="button"
                    onClick={onLoadSample}
                    className="inline-flex items-center gap-1.5 font-medium text-[#7c5f1f] dark:text-[#d4af63] hover:underline cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Try 120-chapter sample series (Ashen Horizon)
                  </button>
                  <span aria-hidden="true" className="hidden sm:inline text-zinc-400 dark:text-zinc-600">·</span>
                  <span>Supports MangaDex URLs and public HTML series pages.</span>
                </div>
              </div>
            )}

            {/* MangaDex Search Form */}
            {mode === 'search' && (
              <div className="space-y-4">
                <form
                  onSubmit={onSearchSubmit}
                  className="flex flex-col gap-2.5 sm:flex-row sm:items-stretch"
                  noValidate
                >
                  <div className="flex-1">
                    <label htmlFor="mangadex-search-input" className="sr-only">
                      Search MangaDex catalog
                    </label>
                    <input
                      id="mangadex-search-input"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => onSearchQueryChange(e.target.value)}
                      placeholder="Search series title (e.g. Berserk, Yotsuba, Solo...)"
                      className="h-12 w-full rounded-xl border border-zinc-300 dark:border-white/[0.12] bg-white dark:bg-[#0c0c12] px-4 text-sm text-zinc-950 dark:text-[#f5f1e8] placeholder:text-zinc-400 dark:placeholder:text-[#6f6a62] focus:border-[#d4af63] focus:outline-none focus:ring-2 focus:ring-[#d4af63]/25"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSearching}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#a61c2e] ring-1 ring-[#d4af63]/30 px-6 text-sm font-semibold text-[#fdfaf3] hover:bg-[#8a1525] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af63]"
                  >
                    {isSearching ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Searching...
                      </>
                    ) : (
                      <>
                        <Search className="h-4 w-4" />
                        Search
                      </>
                    )}
                  </button>
                </form>

                {searchError && (
                  <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                    {searchError}
                  </p>
                )}

                {searchResults.length > 0 && (
                  <div className="max-h-80 overflow-y-auto rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#0d0d13] divide-y divide-zinc-200 dark:divide-white/[0.06]">
                    {searchResults.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectSearchResult(item)}
                        className="flex w-full items-center gap-3 p-3 text-left hover:bg-zinc-100 dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
                      >
                        <div className="h-14 w-10 shrink-0 overflow-hidden rounded bg-zinc-200 dark:bg-[#171720] flex items-center justify-center">
                          {item.coverUrl ? (
                            <img
                              src={item.coverUrl}
                              alt={`${item.title} cover`}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <BookOpen className="h-4 w-4 text-zinc-500" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-zinc-950 dark:text-[#f5f1e8]">
                            {item.title}
                          </p>
                          <p className="truncate text-xs text-zinc-500 dark:text-[#9c968d]">
                            {item.author}
                            {item.year ? ` · ${item.year}` : ''}
                            {item.status ? ` · ${item.status}` : ''}
                            {item.latestChapter ? ` · Latest Ch. ${item.latestChapter}` : ''}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-medium text-[#7c5f1f] dark:text-[#d4af63]">
                          Load →
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Local Image Files to CBZ Packer */}
            {mode === 'local' && (
              <LocalPackerPanel
                files={localFiles}
                isPacking={isPackingLocal}
                onAddFiles={onAddLocalFiles}
                onRemoveFile={onRemoveLocalFile}
                onMoveFile={onMoveLocalFile}
                onClearFiles={onClearLocalFiles}
                onPack={onPackLocalFiles}
              />
            )}

            {/* Unboxed Capability Line */}
            <div className="pt-2 border-t border-zinc-200/80 dark:border-white/[0.08] space-y-2">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-zinc-700 dark:text-[#c7c2b8]">
                <span>No daily limit</span>
                <span aria-hidden="true" className="text-zinc-400 dark:text-[#d4af63]/60">·</span>
                <span>Unlimited chapters per batch</span>
                <span aria-hidden="true" className="text-zinc-400 dark:text-[#d4af63]/60">·</span>
                <span>Zero subscriptions or ads</span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-[#7c7770]">
                MangaPack does not host copyrighted media. Download only from permitted sources or pack your own local files.
              </p>
            </div>
          </div>

          {/* Right column: 3-step luxury visual workflow cards */}
          <div className="lg:col-span-5">
            <ol aria-label="Workflow preview" className="space-y-4">
              <li className="luxury-card rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] hover:dark:border-[#d4af63]/30 transition-colors bg-white dark:bg-[#0d0d13] p-5">
                <div className="flex items-center justify-between gap-4 mb-3">
                  <span className="font-mono text-xs text-zinc-500 dark:text-[#a8a298]">01 · Paste or Drop</span>
                  <span className="font-mono text-xs text-zinc-400 dark:text-[#78726a]">Ctrl + V</span>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200 dark:border-white/[0.07] bg-zinc-50 dark:bg-[#060609] px-3.5 py-2.5 font-mono text-xs text-zinc-600 dark:text-[#dad4c9]">
                  <span className="truncate">mangadex.org/title/ashen-horizon</span>
                  <span className="shrink-0 font-sans font-semibold text-[#a61c2e] dark:text-[#d4af63]">Parse</span>
                </div>
              </li>

              <li className="luxury-card rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] hover:dark:border-[#d4af63]/30 transition-colors bg-white dark:bg-[#0d0d13] p-5">
                <div className="flex items-center justify-between gap-4 mb-3">
                  <span className="font-mono text-xs text-zinc-500 dark:text-[#a8a298]">02 · Pick Any Range</span>
                  <span className="font-mono text-xs text-[#7c5f1f] dark:text-[#d4af63] tabular-nums">No cap</span>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 dark:border-white/[0.07] bg-zinc-50 dark:bg-[#060609] px-3.5 py-2.5 font-mono text-xs tabular-nums">
                  <span className="text-zinc-900 dark:text-[#f5f1e8] font-semibold">Ch. 1 → 120</span>
                  <span className="text-zinc-500 dark:text-[#969087]">First 10 · First 50 · All</span>
                </div>
              </li>

              <li className="luxury-card rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] hover:dark:border-[#d4af63]/30 transition-colors bg-white dark:bg-[#0d0d13] p-5">
                <div className="flex items-center justify-between gap-4 mb-3">
                  <span className="font-mono text-xs text-zinc-500 dark:text-[#a8a298]">03 · Read Offline</span>
                  <span className="font-mono text-xs text-zinc-400 dark:text-[#78726a]">ComicInfo.xml</span>
                </div>
                <div className="flex items-center gap-3 rounded-lg border border-zinc-200 dark:border-white/[0.07] bg-zinc-50 dark:bg-[#060609] p-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#a61c2e]/15 ring-1 ring-[#d4af63]/25 text-[#a61c2e] dark:text-[#e5c782]">
                    <FileArchive className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-xs font-medium text-zinc-950 dark:text-[#f5f1e8]">
                      Ashen_Horizon_Ch1-120.cbz
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-[#969087] tabular-nums">
                      120 chapters · Offline · Ad-free
                    </p>
                  </div>
                </div>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
