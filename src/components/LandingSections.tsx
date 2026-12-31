import { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ExternalLink,
  Eye,
  FileArchive,
  Infinity as InfinityIcon,
  Layers,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import { FAQ_ITEMS, GUIDE_ARTICLES, READER_APPS, type GuideArticle } from '../data/content';

interface LandingSectionsProps {
  onJumpToLocal: () => void;
  onJumpToSample: () => void;
}

export function LandingSections({ onJumpToLocal, onJumpToSample }: LandingSectionsProps) {
  const [openFaq, setOpenFaq] = useState<string>(FAQ_ITEMS[0].num);
  const [activeGuide, setActiveGuide] = useState<GuideArticle | null>(null);

  useEffect(() => {
    if (!activeGuide) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveGuide(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeGuide]);

  return (
    <>
      {/* Compatible Manga Reader Apps */}
      <section id="readers" className="border-b border-zinc-200 dark:border-white/[0.08] py-16 sm:py-20 bg-[#f8f7f4] dark:bg-[#050507]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-[#f5f1e8] text-balance">
              Best Free Manga Reader Apps
            </h2>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-[#a8a298]">
              Export standard CBZ archives with embedded ComicInfo.xml and open them offline on any phone, tablet, or desktop.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {READER_APPS.map((app) => (
              <a
                key={app.name}
                href={app.url}
                target="_blank"
                rel="noopener noreferrer"
                className="luxury-card group flex flex-col justify-between rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0d0d13] p-5 hover:border-zinc-400 dark:hover:border-[#d4af63]/35 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 items-center justify-center rounded-lg font-display text-sm font-bold text-white ring-1 ring-white/10"
                        style={{ backgroundColor: app.accent }}
                      >
                        {app.glyph}
                      </span>
                      <div>
                        <h3 className="font-display text-base font-bold text-zinc-950 dark:text-[#f5f1e8]">
                          {app.name}
                        </h3>
                        <p className="text-xs text-zinc-500 dark:text-[#969087]">{app.platform}</p>
                      </div>
                    </div>
                    <ExternalLink className="h-4 w-4 text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-[#d4af63] transition-colors" />
                  </div>
                  <p className="text-sm leading-relaxed text-zinc-600 dark:text-[#b2aca2]">
                    {app.description}
                  </p>
                </div>
                <p className="mt-4 pt-3 border-t border-zinc-200/70 dark:border-white/[0.07] font-mono text-xs text-zinc-500 dark:text-[#847e75]">
                  {app.formats}
                </p>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-b border-zinc-200 dark:border-white/[0.08] py-16 sm:py-20 bg-[#f1efe9] dark:bg-[#08080c]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-[#f5f1e8]">
              How It Works
            </h2>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-[#a8a298]">
              Go from a series URL or folder of images to a clean offline archive in three direct steps.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="luxury-card rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0d0d13] p-6 space-y-3">
              <span className="font-mono text-xs font-semibold text-[#7c5f1f] dark:text-[#d4af63]">01</span>
              <h3 className="font-display text-lg font-bold text-zinc-950 dark:text-[#f5f1e8]">
                Paste URL or Drop Pages
              </h3>
              <p className="text-sm leading-relaxed text-zinc-600 dark:text-[#b2aca2]">
                Paste a MangaDex link, search by title, load a public HTML series page, or drop your own images in Local Files mode.
              </p>
            </div>

            <div className="luxury-card rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0d0d13] p-6 space-y-3">
              <span className="font-mono text-xs font-semibold text-[#7c5f1f] dark:text-[#d4af63]">02</span>
              <h3 className="font-display text-lg font-bold text-zinc-950 dark:text-[#f5f1e8]">
                Pick Any Chapter Range
              </h3>
              <p className="text-sm leading-relaxed text-zinc-600 dark:text-[#b2aca2]">
                Filter by language, preview chapters in the built-in reader, and select 10, 50, or every single chapter at once with zero caps.
              </p>
            </div>

            <div className="luxury-card rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0d0d13] p-6 space-y-3">
              <span className="font-mono text-xs font-semibold text-[#7c5f1f] dark:text-[#d4af63]">03</span>
              <h3 className="font-display text-lg font-bold text-zinc-950 dark:text-[#f5f1e8]">
                Export Unlimited CBZ
              </h3>
              <p className="text-sm leading-relaxed text-zinc-600 dark:text-[#b2aca2]">
                Download as a single merged CBZ, one file per chapter, or plain ZIP — packaged losslessly with ComicInfo.xml ready for your reader.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Powerful Features (Zero Paywall Highlight) */}
      <section className="border-b border-zinc-200 dark:border-white/[0.08] py-16 sm:py-20 bg-[#f8f7f4] dark:bg-[#050507]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-[#f5f1e8]">
                Built Without Limits or Paywalls
              </h2>
              <p className="text-sm sm:text-base text-zinc-600 dark:text-[#a8a298]">
                Every workflow option is open right away — no tiered ranks, daily cooldowns, or upgrade popups.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onJumpToSample}
                className="h-10 rounded-lg border border-zinc-300 dark:border-[#d4af63]/30 dark:bg-[#d4af63]/10 px-4 text-xs font-semibold text-zinc-900 dark:text-[#e5c782] hover:bg-zinc-100 dark:hover:bg-[#d4af63]/20 transition-colors cursor-pointer whitespace-nowrap"
              >
                Load Sample Series
              </button>
              <button
                type="button"
                onClick={onJumpToLocal}
                className="h-10 rounded-lg bg-[#a61c2e] ring-1 ring-[#d4af63]/30 px-4 text-xs font-semibold text-[#fdfaf3] hover:bg-[#8a1525] transition-colors cursor-pointer whitespace-nowrap"
              >
                Pack Local Files
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: InfinityIcon,
                title: 'No Daily or Batch Caps',
                body: 'Select and export all detected chapters in one pass. There is no 2-per-day guest quota or 100-chapter ceiling.',
              },
              {
                icon: FileArchive,
                title: 'CBZ & ZIP with Metadata',
                body: 'Uses lossless STORE packaging so pages keep full resolution alongside embedded ComicInfo.xml series data.',
              },
              {
                icon: Layers,
                title: 'Local Image Packer',
                body: 'Convert your own folders of JPG, PNG, or WebP images into ordered CBZ archives entirely inside the browser.',
              },
              {
                icon: Zap,
                title: 'Parallel Page Fetching',
                body: 'Fetches multiple pages concurrently for faster archive builds and includes Data Saver mode for MangaDex chapters.',
              },
              {
                icon: Eye,
                title: 'Built-in Offline Reader',
                body: 'Inspect any chapter before saving in paged manga mode or continuous vertical scroll mode with arrow-key support.',
              },
              {
                icon: ShieldCheck,
                title: 'No Account or Trackers',
                body: 'Zero sign-up, zero ads, zero upgrade modals. Download history lives strictly in your browser’s local storage.',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="luxury-card rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0d0d13] p-6 space-y-3"
                >
                  <Icon className="h-5 w-5 text-[#a61c2e] dark:text-[#d4af63]" />
                  <h3 className="font-display text-base font-bold text-zinc-950 dark:text-[#f5f1e8]">
                    {feat.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-zinc-600 dark:text-[#b2aca2]">
                    {feat.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section id="faq" className="border-b border-zinc-200 dark:border-white/[0.08] py-16 sm:py-20 bg-[#f1efe9] dark:bg-[#08080c]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4 space-y-3">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-[#f5f1e8]">
                Frequently Asked Questions
              </h2>
              <p className="text-sm leading-relaxed text-zinc-600 dark:text-[#a8a298]">
                Quick answers on unlimited exports, supported sources, local image packing, and offline reader setup.
              </p>
            </div>

            <div className="lg:col-span-8 divide-y divide-zinc-200 dark:divide-white/[0.08] border-t border-b border-zinc-200 dark:border-white/[0.08]">
              {FAQ_ITEMS.map((item) => {
                const isOpen = openFaq === item.num;
                return (
                  <div key={item.num}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? '' : item.num)}
                      className="flex w-full items-center justify-between gap-4 py-5 text-left cursor-pointer group"
                    >
                      <div className="flex items-baseline gap-4">
                        <span className="font-mono text-xs text-zinc-400 dark:text-[#d4af63]/70 tabular-nums">
                          {item.num}
                        </span>
                        <span className="font-display text-base font-semibold text-zinc-950 dark:text-[#f5f1e8] group-hover:text-[#a61c2e] dark:group-hover:text-[#e5c782] transition-colors">
                          {item.question}
                        </span>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#a61c2e] dark:text-[#d4af63]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-5 pl-9 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-[#b2aca2]">
                        {item.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Guides & Format Notes */}
      <section id="guides" className="border-b border-zinc-200 dark:border-white/[0.08] py-16 sm:py-20 bg-[#f8f7f4] dark:bg-[#050507]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-[#f5f1e8]">
              Offline Reading Guides
            </h2>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-[#a8a298]">
              Short practical notes on setting up CBZ readers, choosing archive formats, and organizing large libraries.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {GUIDE_ARTICLES.map((article) => (
              <article
                key={article.id}
                className="luxury-card flex flex-col justify-between rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0d0d13] p-6"
              >
                <div className="space-y-2.5">
                  <p className="text-xs text-zinc-500 dark:text-[#969087]">
                    {article.category} <span aria-hidden="true">·</span> {article.readTime}
                  </p>
                  <h3 className="font-display text-lg font-bold text-zinc-950 dark:text-[#f5f1e8] leading-snug">
                    {article.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-zinc-600 dark:text-[#b2aca2]">
                    {article.excerpt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveGuide(article)}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#7c5f1f] dark:text-[#d4af63] hover:underline self-start cursor-pointer"
                >
                  <BookOpen className="h-4 w-4" />
                  Read guide
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="py-12 bg-[#f8f7f4] dark:bg-[#050507]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12 pb-10 border-b border-zinc-200 dark:border-white/[0.08]">
            <div className="md:col-span-6 space-y-3">
              <a
                href="#downloader"
                className="font-display text-lg font-extrabold tracking-tight text-zinc-950 dark:text-[#f5f1e8]"
              >
                Manga<span className="text-[#a61c2e] dark:text-[#d4af63]">Pack</span>
              </a>
              <p className="max-w-sm text-sm text-zinc-600 dark:text-zinc-400">
                Fast, unlimited CBZ &amp; ZIP manga archiver with built-in offline reading and local file packing. No subscriptions, no accounts, no daily caps.
              </p>
            </div>
            <div className="md:col-span-3 space-y-2.5 text-sm">
              <h3 className="font-semibold text-zinc-950 dark:text-[#f3efe6]">Tools</h3>
              <ul className="space-y-2 text-zinc-600 dark:text-zinc-400">
                <li><a href="#downloader" className="hover:text-zinc-950 dark:hover:text-white">Series Parser</a></li>
                <li><button type="button" onClick={onJumpToLocal} className="hover:text-zinc-950 dark:hover:text-white cursor-pointer">Local Files to CBZ</button></li>
                <li><button type="button" onClick={onJumpToSample} className="hover:text-zinc-950 dark:hover:text-white cursor-pointer">120-Chapter Sample</button></li>
              </ul>
            </div>
            <div className="md:col-span-3 space-y-2.5 text-sm">
              <h3 className="font-semibold text-zinc-950 dark:text-[#f3efe6]">Resources</h3>
              <ul className="space-y-2 text-zinc-600 dark:text-zinc-400">
                <li><a href="#readers" className="hover:text-zinc-950 dark:hover:text-white">Recommended Readers</a></li>
                <li><a href="#how-it-works" className="hover:text-zinc-950 dark:hover:text-white">How It Works</a></li>
                <li><a href="#faq" className="hover:text-zinc-950 dark:hover:text-white">FAQ</a></li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-zinc-500">
            <p>© 2026 MangaPack · Free and unlimited offline archive utility.</p>
            <p>Users are responsible for downloading only from sources that permit it.</p>
          </div>
        </div>
      </footer>

      {/* Guide Reader Dialog */}
      {activeGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeGuide.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[3px]"
          onClick={() => setActiveGuide(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-zinc-200 dark:border-[#d4af63]/20 bg-white dark:bg-[#0d0d13] p-6 sm:p-8 space-y-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {activeGuide.category} <span aria-hidden="true">·</span> {activeGuide.readTime}
                </p>
                <h3 className="font-display text-2xl font-bold text-zinc-950 dark:text-[#f3efe6] leading-tight">
                  {activeGuide.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveGuide(null)}
                aria-label="Close guide"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5">
              {activeGuide.sections.map((section) => (
                <div key={section.heading} className="space-y-1.5">
                  <h4 className="font-display text-base font-bold text-zinc-900 dark:text-[#f3efe6]">
                    {section.heading}
                  </h4>
                  <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {section.body}
                  </p>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveGuide(null)}
                className="h-10 rounded-md bg-zinc-900 dark:bg-zinc-800 px-4 text-xs font-semibold text-white hover:bg-zinc-800 dark:hover:bg-zinc-700 cursor-pointer"
              >
                Close Guide
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
