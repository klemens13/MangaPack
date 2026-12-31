import type { ChapterItem, ExportFormat } from '../types/manga';

export function validateSeriesUrlInput(raw: string): { valid: boolean; normalized: string; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, normalized: '', error: 'Paste a manga or manhwa series URL to continue.' };
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, normalized: '', error: 'Only http:// and https:// URLs are supported.' };
    }
    if (!parsed.hostname.includes('.')) {
      return { valid: false, normalized: '', error: 'Enter a complete website address (e.g. mangadex.org/title/...).' };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return { valid: false, normalized: '', error: 'That does not look like a valid URL.' };
  }
}

export function filterChapters(
  chapters: ChapterItem[],
  options: { language?: string; query?: string; sort?: 'asc' | 'desc' }
): ChapterItem[] {
  const lang = options.language?.trim().toLowerCase() || '';
  const q = options.query?.trim().toLowerCase() || '';

  const filtered = chapters.filter((ch) => {
    if (lang && lang !== 'all' && ch.language.toLowerCase() !== lang) return false;
    if (q) {
      const hay = `${ch.number} ${ch.title} ${ch.group || ''} ${ch.volume || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (a.numericOrder !== b.numericOrder) {
      return a.numericOrder - b.numericOrder;
    }
    return a.id.localeCompare(b.id);
  });

  return options.sort === 'desc' ? sorted.reverse() : sorted;
}

export function selectChapterIdsByRange(
  chapters: ChapterItem[],
  fromInput: string,
  toInput: string
): string[] {
  const fromVal = Number.parseFloat(fromInput);
  const toVal = Number.parseFloat(toInput);

  const min = Number.isFinite(fromVal) ? fromVal : -Infinity;
  const max = Number.isFinite(toVal) ? toVal : Infinity;
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);

  return chapters
    .filter((ch) => ch.numericOrder >= lo && ch.numericOrder <= hi)
    .map((ch) => ch.id);
}

export function selectPresetIds(
  chapters: ChapterItem[],
  preset: 'first10' | 'first50' | 'next25' | 'latest10' | 'all' | 'clear',
  currentSelected: Set<string>
): string[] {
  const asc = [...chapters].sort((a, b) => a.numericOrder - b.numericOrder);
  if (preset === 'clear') return [];
  if (preset === 'all') return asc.map((c) => c.id);
  if (preset === 'first10') return asc.slice(0, 10).map((c) => c.id);
  if (preset === 'first50') return asc.slice(0, 50).map((c) => c.id);
  if (preset === 'latest10') return asc.slice(-10).map((c) => c.id);

  // next25: pick 25 chapters starting after the highest currently selected chapter
  let maxSelected = -Infinity;
  for (const ch of asc) {
    if (currentSelected.has(ch.id) && ch.numericOrder > maxSelected) {
      maxSelected = ch.numericOrder;
    }
  }
  const startIdx =
    maxSelected === -Infinity
      ? 0
      : asc.findIndex((ch) => ch.numericOrder > maxSelected);
  if (startIdx < 0) return Array.from(currentSelected);
  return asc.slice(startIdx, startIdx + 25).map((c) => c.id);
}

export function sanitizeSlug(input: string, fallback = 'manga'): string {
  const cleaned = input
    .normalize('NFKD')
    .replace(/[^\w\s.\-()]/g, '')
    .replace(/\.{2,}/g, '.')
    .replace(/\s+/g, '_')
    .replace(/^[_.-]+|[_.-]+$/g, '')
    .slice(0, 80);
  return cleaned || fallback;
}

export function formatArchiveFilename(
  seriesTitle: string,
  chapters: Array<{ number: string }>,
  format: ExportFormat
): string {
  const safeTitle = sanitizeSlug(seriesTitle, 'manga');
  if (!chapters.length) return `${safeTitle}.${format}`;
  const first = sanitizeSlug(chapters[0].number, '1');
  const last = sanitizeSlug(chapters[chapters.length - 1].number, first);
  const range = chapters.length === 1 ? `Ch${first}` : `Ch${first}-${last}`;
  return `${safeTitle}_${range}.${format}`;
}

export function formatRangeLabel(chapters: Array<{ number: string }>): string {
  if (!chapters.length) return 'None';
  if (chapters.length === 1) return `Ch. ${chapters[0].number}`;
  return `Ch. ${chapters[0].number} → ${chapters[chapters.length - 1].number}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildComicInfoXml(meta: {
  series: string;
  title?: string;
  number?: string;
  writer?: string;
  summary?: string;
  pageCount: number;
  language?: string;
}): string {
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<ComicInfo xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">',
    `  <Series>${escapeXml(meta.series)}</Series>`,
    meta.title ? `  <Title>${escapeXml(meta.title)}</Title>` : '',
    meta.number ? `  <Number>${escapeXml(meta.number)}</Number>` : '',
    meta.writer ? `  <Writer>${escapeXml(meta.writer)}</Writer>` : '',
    meta.summary ? `  <Summary>${escapeXml(meta.summary.slice(0, 600))}</Summary>` : '',
    `  <PageCount>${meta.pageCount}</PageCount>`,
    meta.language ? `  <LanguageISO>${escapeXml(meta.language)}</LanguageISO>` : '',
    '  <Manga>YesAndRightToLeft</Manga>',
    '</ComicInfo>',
  ]
    .filter(Boolean)
    .join('\n');
}

export function naturalSortFiles<T extends { name: string }>(items: T[]): T[] {
  return [...items].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
  );
}

const RELATIVE_UPLOAD_TIME_RE =
  /(?:[\s\-–—·•|,:]+)?\b(?:\d+\s*(?:years?|yrs?|months?|mos?|weeks?|wks?|days?|hours?|hrs?|minutes?|mins?|seconds?|secs?|tahun|bulan|minggu|hari|jam|menit|detik)\s*(?:ago|yang\s+lalu|lalu)|just\s+now|yesterday|today|kemarin|hari\s+ini|baru\s+saja)\b.*$/i;

export function cleanChapterLabel(rawTitle: string | undefined | null, chapterNumber: string): string {
  const fallback = `Chapter ${chapterNumber}`;
  if (!rawTitle) return fallback;

  const stripped = rawTitle
    .replace(/\s+/g, ' ')
    .replace(RELATIVE_UPLOAD_TIME_RE, '')
    .replace(/[\s\-–—·•|,:]+$/, '')
    .trim();

  if (!stripped || /^\d+(?:\.\d+)?$/.test(stripped)) {
    return fallback;
  }

  return stripped;
}

export function cleanSeriesTitle(raw: string | undefined | null, fallback = 'Untitled Series'): string {
  if (!raw) return fallback;

  let cleaned = raw.replace(/\s+/g, ' ').trim();

  // Strip site suffixes separated by |, —, –, or " - " when the right side looks like a site/mode label
  const segments = cleaned.split(/\s+(?:\||—|–|-)\s+/);
  if (segments.length > 1) {
    cleaned = segments[0].trim();
  }

  // Strip leading verbs / category prefixes ("Read", "Baca Komik", "Komik", "Manga", "Manhwa", "Webtoon")
  cleaned = cleaned.replace(
    /^(?:read|baca)(?:\s+(?:komik|manga|manhwa|manhua|webtoon|comic))?\s+/i,
    ''
  );
  cleaned = cleaned.replace(/^(?:komik|manga|manhwa|manhua|webtoon)\s+(?=[a-z0-9])/i, '');

  // Strip trailing SEO / scan / language / chapter range fluff
  cleaned = cleaned
    .replace(
      /\s*(?:\[[^\]]*(?:end|completed|ongoing|raw|indo|en|english|bahasa|update|color|full)[^\]]*\]|\([^)]*(?:end|completed|ongoing|raw|indo|en|english|bahasa|sub|dub|official|webtoon|manhwa|manga|komik)[^)]*\))+$/i,
      ''
    )
    .replace(/\s+(?:chapter|chap|ch\.?|episode|ep\.?)\s*\d+(?:\s*[-–—to]+\s*\d+)?.*$/i, '')
    .replace(
      /\s+(?:manga|manhwa|manhua|webtoon|komik|comic)(?:\s+(?:online|free|gratis|terbaru|lengkap|sub\s+indo|bahasa\s+indonesia|eng\s+sub|english|raw|pdf|cbz))*$/i,
      ''
    )
    .replace(
      /(?:\s+(?:online\s+free|free\s+online|bahasa\s+indonesia|sub\s+indo|eng\s+sub|english|terbaru|lengkap|gratis|full\s+chapter|all\s+chapters))+$/i,
      ''
    )
    .replace(/[\s\-–—·•|,:]+$/, '')
    .trim();

  return cleaned || raw.trim() || fallback;
}

export function cleanSynopsisText(raw: string | undefined | null): string {
  if (!raw) return '';

  const text = raw
    // Convert markdown links [text](url) -> text
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1')
    // Remove markdown bold/italic markers
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    // Drop trailing horizontal-rule external links block common on MangaDex
    .replace(/\n\s*---+\s*[\s\S]*$/m, '')
    // Normalize whitespace while preserving paragraph breaks
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    // Strip leading heading label like "Synopsis:", "Sinopsis:", "Description:"
    .replace(/^(?:synopsis|sinopsis|summary|description|ringkasan|cerita)\s*[:\-–—]?\s*/i, '')
    .trim();

  return text.slice(0, 2000);
}

export function dedupeAltTitles(
  rawList: Array<string | undefined | null>,
  mainTitle?: string | null,
  limit = 5
): string[] {
  const mainNorm = (mainTitle || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const seen = new Set<string>();
  const out: string[] = [];

  for (const raw of rawList) {
    if (!raw) continue;
    const parts = raw
      .split(/\s*(?:;|\/|\|)\s*/)
      .map((s) => s.replace(/\s+/g, ' ').replace(/^[\s\-–—·•,:]+|[\s\-–—·•,:]+$/g, '').trim())
      .filter(Boolean);

    for (const part of parts) {
      if (part.length < 2 || part.length > 140) continue;
      if (/^(?:n\/a|none|unknown|tidak ada|-)$/i.test(part)) continue;
      const key = part.toLowerCase();
      if (mainNorm && key === mainNorm) continue;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(part);
      if (out.length >= limit) return out;
    }
  }

  return out;
}


