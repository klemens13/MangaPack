import { Download, Moon, Sun } from 'lucide-react';

interface HeaderProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  activeJobsCount: number;
  totalHistoryCount: number;
  onOpenDownloads: () => void;
  onSelectLocalTab: () => void;
}

export function Header({
  theme,
  onToggleTheme,
  activeJobsCount,
  totalHistoryCount,
  onOpenDownloads,
  onSelectLocalTab,
}: HeaderProps) {
  const count = activeJobsCount > 0 ? activeJobsCount : totalHistoryCount;

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 dark:border-white/[0.08] bg-[#f8f7f4]/90 dark:bg-[#050507]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#downloader"
          className="font-display text-lg font-extrabold tracking-tight text-zinc-950 dark:text-[#f5f1e8] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af63] rounded-sm"
        >
          Manga<span className="text-[#a61c2e] dark:text-[#d4af63]">Pack</span>
        </a>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600 dark:text-[#a8a298]">
          <a
            href="#downloader"
            className="hover:text-zinc-950 dark:hover:text-[#f5f1e8] transition-colors whitespace-nowrap shrink-0"
          >
            Downloader
          </a>
          <a
            href="#downloader"
            onClick={onSelectLocalTab}
            className="hover:text-zinc-950 dark:hover:text-[#f5f1e8] transition-colors whitespace-nowrap shrink-0"
          >
            Local CBZ
          </a>
          <a
            href="#how-it-works"
            className="hover:text-zinc-950 dark:hover:text-[#f5f1e8] transition-colors whitespace-nowrap shrink-0"
          >
            How It Works
          </a>
          <a
            href="#readers"
            className="hover:text-zinc-950 dark:hover:text-[#f5f1e8] transition-colors whitespace-nowrap shrink-0"
          >
            Readers
          </a>
          <a
            href="#faq"
            className="hover:text-zinc-950 dark:hover:text-[#f5f1e8] transition-colors whitespace-nowrap shrink-0"
          >
            FAQ
          </a>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 dark:border-white/[0.1] text-zinc-700 dark:text-[#d4af63] hover:bg-zinc-200/70 dark:hover:bg-white/[0.06] dark:hover:border-[#d4af63]/35 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af63]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenDownloads}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#a61c2e] ring-1 ring-[#d4af63]/30 px-4 text-sm font-semibold text-[#fdfaf3] hover:bg-[#8a1525] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af63] tabular-nums"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>{count > 0 ? `Downloads (${count})` : 'Downloads'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
