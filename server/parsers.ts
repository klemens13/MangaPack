import * as cheerio from 'cheerio';
import { safeFetch } from './safeFetch.ts';
import { cleanSeriesTitle, cleanSynopsisText, dedupeAltTitles } from '../src/utils/mangaUtils.ts';

export interface ParsedChapter {
  id: string;
  number: string;
  numericOrder: number;
  title: string;
  volume?: string;
  language: string;
  group?: string;
  pageCount: number;
  publishedAt?: string;
  url: string;
  source: 'mangadex' | 'html' | 'sample';
  externalUrl?: string;
}

export interface ParsedSeries {
  id: string;
  title: string;
  altTitles: string[];
  author: string;
  description: string;
  status: string;
  year?: number | null;
  tags: string[];
  coverUrl: string | null;
  sourceUrl: string;
  source: 'mangadex' | 'html' | 'sample';
  languages: string[];
  chapters: ParsedChapter[];
}

export interface SearchResult {
  id: string;
  title: string;
  author: string;
  description: string;
  status: string;
  year: number | null;
  tags: string[];
  coverUrl: string | null;
  sourceUrl: string;
  latestChapter: string | null;
}

const MANGADEX_API = 'https://api.mangadex.org';
const MANGADEX_UPLOADS = 'https://uploads.mangadex.org';

export function extractMangaDexId(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl.trim());
    if (!/(^|\.)mangadex\.org$/i.test(u.hostname)) return null;
    const match = u.pathname.match(/\/(?:title|manga)\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
    return match ? match[1].toLowerCase() : null;
  } catch {
    return null;
  }
}

function pickLocalizedText(
  map: Record<string, string> | undefined,
  fallback = '',
  preferredLang = ''
): string {
  if (!map) return fallback;
  if (preferredLang && map[preferredLang]?.trim()) return map[preferredLang];
  return (
    map.en ||
    map['en-us'] ||
    map.id ||
    map['ja-ro'] ||
    map['ko-ro'] ||
    map.ja ||
    map.ko ||
    Object.values(map).find((v) => typeof v === 'string' && v.trim().length > 0) ||
    fallback
  );
}

function extractMangaDexAltTitles(
  altTitles: Array<Record<string, string>> | undefined,
  mainTitle: string
): string[] {
  if (!Array.isArray(altTitles) || altTitles.length === 0) return [];
  const langPriority = ['en', 'en-us', 'id', 'ja-ro', 'ko-ro', 'zh-ro', 'ja', 'ko', 'zh', 'zh-hk'];
  const bucketed: string[] = [];

  for (const lang of langPriority) {
    for (const entry of altTitles) {
      if (entry && typeof entry[lang] === 'string' && entry[lang].trim()) {
        bucketed.push(entry[lang]);
      }
    }
  }
  for (const entry of altTitles) {
    if (!entry) continue;
    for (const val of Object.values(entry)) {
      if (typeof val === 'string' && val.trim()) bucketed.push(val);
    }
  }
  return dedupeAltTitles(bucketed, mainTitle, 5);
}

function parseChapterNumber(raw: string | null | undefined, index: number): number {
  if (!raw) return index + 1;
  const n = Number.parseFloat(String(raw).replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? n : index + 1;
}

function proxyImageUrl(rawUrl: string | null): string | null {
  if (!rawUrl) return null;
  return `/api/proxy-image?url=${encodeURIComponent(rawUrl)}`;
}

export async function searchMangaDex(query: string): Promise<SearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    throw new Error('Enter a manga or manhwa title to search.');
  }

  const endpoint =
    `${MANGADEX_API}/manga?title=${encodeURIComponent(trimmed)}` +
    `&limit=16&includes[]=cover_art&includes[]=author&order[relevance]=desc&contentRating[]=safe&contentRating[]=suggestive`;

  const res = await safeFetch(endpoint, {
    allowedContentTypes: ['application/json'],
    maxBytes: 4 * 1024 * 1024,
  });

  const payload = JSON.parse(res.buffer.toString('utf8')) as {
    data?: Array<{
      id: string;
      attributes: {
        title: Record<string, string>;
        description: Record<string, string>;
        status: string;
        year: number | null;
        lastChapter: string | null;
        tags?: Array<{ attributes?: { name?: Record<string, string> } }>;
      };
      relationships?: Array<{ type: string; attributes?: { fileName?: string; name?: string } }>;
    }>;
  };

  return (payload.data || []).map((item) => {
    const coverRel = item.relationships?.find((r) => r.type === 'cover_art');
    const authorRel = item.relationships?.find((r) => r.type === 'author');
    const coverFile = coverRel?.attributes?.fileName;
    const rawCover = coverFile ? `${MANGADEX_UPLOADS}/covers/${item.id}/${coverFile}.256.jpg` : null;

    return {
      id: item.id,
      title: pickLocalizedText(item.attributes.title, 'Untitled Series'),
      author: authorRel?.attributes?.name || 'Unknown Author',
      description: pickLocalizedText(item.attributes.description, '').slice(0, 260),
      status: item.attributes.status || 'ongoing',
      year: item.attributes.year ?? null,
      tags: (item.attributes.tags || [])
        .map((t) => pickLocalizedText(t.attributes?.name, ''))
        .filter(Boolean)
        .slice(0, 4),
      coverUrl: proxyImageUrl(rawCover),
      sourceUrl: `https://mangadex.org/title/${item.id}`,
      latestChapter: item.attributes.lastChapter || null,
    };
  });
}

export async function parseMangaDexSeries(mangaId: string, preferredLang = ''): Promise<ParsedSeries> {
  const detailUrl = `${MANGADEX_API}/manga/${mangaId}?includes[]=cover_art&includes[]=author&includes[]=artist`;
  const detailRes = await safeFetch(detailUrl, {
    allowedContentTypes: ['application/json'],
    maxBytes: 4 * 1024 * 1024,
  });
  const detailJson = JSON.parse(detailRes.buffer.toString('utf8')) as {
    data?: {
      id: string;
      attributes: {
        title: Record<string, string>;
        altTitles?: Array<Record<string, string>>;
        description: Record<string, string>;
        status: string;
        year: number | null;
        tags?: Array<{ attributes?: { name?: Record<string, string> } }>;
      };
      relationships?: Array<{ type: string; attributes?: { fileName?: string; name?: string } }>;
    };
  };

  if (!detailJson.data) {
    throw new Error('Series not found on MangaDex.');
  }

  const manga = detailJson.data;
  const coverRel = manga.relationships?.find((r) => r.type === 'cover_art');
  const authorRel = manga.relationships?.find((r) => r.type === 'author');
  const artistRel = manga.relationships?.find((r) => r.type === 'artist');
  const coverFile = coverRel?.attributes?.fileName;
  const rawCover = coverFile ? `${MANGADEX_UPLOADS}/covers/${manga.id}/${coverFile}.512.jpg` : null;

  // Paginate through all available chapters (no artificial cap; safety ceiling of 2500 chapters to avoid infinite loops)
  const allChapters: ParsedChapter[] = [];
  const limit = 100;
  let offset = 0;
  let total = Infinity;
  const maxPages = 25;

  for (let page = 0; page < maxPages && offset < total; page++) {
    const langQuery = preferredLang ? `&translatedLanguage[]=${encodeURIComponent(preferredLang)}` : '';
    const feedUrl =
      `${MANGADEX_API}/manga/${manga.id}/feed?limit=${limit}&offset=${offset}` +
      `&order[chapter]=asc&includes[]=scanlation_group` +
      `&contentRating[]=safe&contentRating[]=suggestive&contentRating[]=erotica${langQuery}`;

    const feedRes = await safeFetch(feedUrl, {
      allowedContentTypes: ['application/json'],
      maxBytes: 6 * 1024 * 1024,
    });
    const feedJson = JSON.parse(feedRes.buffer.toString('utf8')) as {
      total?: number;
      data?: Array<{
        id: string;
        attributes: {
          volume?: string | null;
          chapter?: string | null;
          title?: string | null;
          translatedLanguage?: string;
          pages?: number;
          publishAt?: string;
          externalUrl?: string | null;
        };
        relationships?: Array<{ type: string; attributes?: { name?: string } }>;
      }>;
    };

    total = typeof feedJson.total === 'number' ? feedJson.total : 0;
    const rows = feedJson.data || [];
    if (!rows.length) break;

    for (const ch of rows) {
      const groupRel = ch.relationships?.find((r) => r.type === 'scanlation_group');
      const chNum = ch.attributes.chapter ?? '';
      allChapters.push({
        id: ch.id,
        number: chNum || String(allChapters.length + 1),
        numericOrder: parseChapterNumber(chNum, allChapters.length),
        title: ch.attributes.title || '',
        volume: ch.attributes.volume || undefined,
        language: ch.attributes.translatedLanguage || 'en',
        group: groupRel?.attributes?.name || undefined,
        pageCount: ch.attributes.pages ?? 0,
        publishedAt: ch.attributes.publishAt ? ch.attributes.publishAt.slice(0, 10) : undefined,
        url: `https://mangadex.org/chapter/${ch.id}`,
        source: 'mangadex',
        externalUrl: ch.attributes.externalUrl || undefined,
      });
    }

    offset += rows.length;
  }

  // Filter out external-only licensed links without hosted pages if hosted version exists, keeping label info
  const usableChapters = allChapters.filter((ch) => ch.pageCount > 0 || !ch.externalUrl);
  const languages = Array.from(new Set(usableChapters.map((c) => c.language))).sort();

  const author = authorRel?.attributes?.name || artistRel?.attributes?.name || 'Unknown Author';

  const rawTitle = pickLocalizedText(manga.attributes.title, 'Untitled Series', preferredLang);
  const cleanTitle = cleanSeriesTitle(rawTitle, rawTitle || 'Untitled Series');
  const altTitles = extractMangaDexAltTitles(manga.attributes.altTitles, cleanTitle);
  const rawDescription = pickLocalizedText(manga.attributes.description, '', preferredLang);

  return {
    id: manga.id,
    title: cleanTitle,
    altTitles,
    author,
    description: cleanSynopsisText(rawDescription) || 'No synopsis available on the original page.',
    status: manga.attributes.status || 'ongoing',
    year: manga.attributes.year ?? null,
    tags: (manga.attributes.tags || [])
      .map((t) => pickLocalizedText(t.attributes?.name, ''))
      .filter(Boolean)
      .slice(0, 6),
    coverUrl: proxyImageUrl(rawCover),
    sourceUrl: `https://mangadex.org/title/${manga.id}`,
    source: 'mangadex',
    languages,
    chapters: usableChapters.sort((a, b) => a.numericOrder - b.numericOrder),
  };
}

export async function fetchMangaDexChapterPages(
  chapterId: string,
  quality: 'data' | 'dataSaver' = 'data'
): Promise<string[]> {
  if (!/^[0-9a-f-]{36}$/i.test(chapterId)) {
    throw new Error('Invalid MangaDex chapter ID.');
  }

  const res = await safeFetch(`${MANGADEX_API}/at-home/server/${chapterId}`, {
    allowedContentTypes: ['application/json'],
    maxBytes: 2 * 1024 * 1024,
  });

  const payload = JSON.parse(res.buffer.toString('utf8')) as {
    baseUrl?: string;
    chapter?: {
      hash?: string;
      data?: string[];
      dataSaver?: string[];
    };
  };

  const baseUrl = payload.baseUrl;
  const hash = payload.chapter?.hash;
  const files = quality === 'dataSaver' ? payload.chapter?.dataSaver : payload.chapter?.data;

  if (!baseUrl || !hash || !files?.length) {
    throw new Error('No page images were returned for this chapter.');
  }

  const folder = quality === 'dataSaver' ? 'data-saver' : 'data';
  return files.map((file) => `${baseUrl}/${folder}/${hash}/${file}`);
}

function isSeoBoilerplate(text: string): boolean {
  return /^(?:read|baca)\s+(?:komik|manga|manhwa|manhua|webtoon)?/i.test(text) &&
    /(?:online|free|gratis|bahasa\s+indonesia|updated\s+daily|latest\s+chapter|terbaru)/i.test(text);
}

const ALT_LABEL_RE =
  /^(?:alternative(?:\s+titles?|\s+names?)?|alt\.?\s*titles?|judul\s+(?:lain|alternatif)|nama\s+lain|other\s+names?|also\s+known\s+as|synonym(?:s)?)\s*[:\-–—]?$/i;

export function extractAltTitlesFromHtml($: cheerio.CheerioAPI, mainTitle: string): string[] {
  const candidates: string[] = [];

  // 1. JSON-LD alternateName
  const jsonLdScripts = $('script[type="application/ld+json"]');
  for (let i = 0; i < jsonLdScripts.length; i++) {
    const rawJson = $(jsonLdScripts[i]).html();
    if (!rawJson) continue;
    try {
      const parsed = JSON.parse(rawJson) as unknown;
      const queue: unknown[] = [parsed];
      while (queue.length > 0) {
        const node = queue.shift();
        if (!node || typeof node !== 'object') continue;
        if (Array.isArray(node)) {
          queue.push(...node);
          continue;
        }
        const rec = node as Record<string, unknown>;
        if (typeof rec.alternateName === 'string') {
          candidates.push(rec.alternateName);
        } else if (Array.isArray(rec.alternateName)) {
          for (const item of rec.alternateName) {
            if (typeof item === 'string') candidates.push(item);
          }
        }
        if (rec['@graph']) queue.push(rec['@graph']);
      }
    } catch {
      // ignore malformed JSON-LD
    }
  }

  // 2. Common manga/webtoon alternative title selectors
  const altSelectors = [
    '.seriestualt',
    '.alternative',
    '.alt-title',
    '.alter',
    '.wd-full .alternative',
    '.infox .alter',
    '.tsinfo .alt',
    '.other-name',
    '.sub-title',
    '[itemprop="alternateName"]',
    '.komik_info-content-body-title-alt',
    '.jjudul',
  ];
  for (const sel of altSelectors) {
    $(sel).each((_, el) => {
      const txt = $(el).text().replace(/\s+/g, ' ').trim();
      if (txt) {
        candidates.push(
          txt.replace(
            /^(?:alternative(?:\s+titles?|\s+names?)?|alt\.?\s*titles?|judul\s+(?:lain|alternatif)|nama\s+lain|other\s+names?|also\s+known\s+as|synonym(?:s)?)\s*[:\-–—]\s*/i,
            ''
          )
        );
      }
    });
  }

  // 3. Key-value table / definition list / metadata blocks (Madara, Manganelo, Komiku, etc.)
  $('tr').each((_, tr) => {
    const label = $(tr).find('th, td.table-label, td:first-child').first().text().replace(/\s+/g, ' ').trim();
    if (ALT_LABEL_RE.test(label)) {
      const val = $(tr).find('td').last().text().replace(/\s+/g, ' ').trim();
      if (val && val !== label) candidates.push(val);
    }
  });

  $('.post-content_item, .meta-item, .info-item').each((_, row) => {
    const heading = $(row).find('.summary-heading, h5, h4, strong, b, span:first-child').first().text().replace(/\s+/g, ' ').trim();
    if (ALT_LABEL_RE.test(heading)) {
      const val = $(row).find('.summary-content, .value, div:last-child').last().text().replace(/\s+/g, ' ').trim();
      if (val && val !== heading) candidates.push(val);
    }
  });

  $('dt').each((_, dt) => {
    const label = $(dt).text().replace(/\s+/g, ' ').trim();
    if (ALT_LABEL_RE.test(label)) {
      const val = $(dt).next('dd').text().replace(/\s+/g, ' ').trim();
      if (val) candidates.push(val);
    }
  });

  return dedupeAltTitles(candidates, mainTitle, 5);
}

export function extractSynopsisFromHtml($: cheerio.CheerioAPI): string {
  // 1. Check JSON-LD structured data description
  const jsonLdScripts = $('script[type="application/ld+json"]');
  for (let i = 0; i < jsonLdScripts.length; i++) {
    const rawJson = $(jsonLdScripts[i]).html();
    if (!rawJson) continue;
    try {
      const parsed = JSON.parse(rawJson) as unknown;
      const queue: unknown[] = [parsed];
      while (queue.length > 0) {
        const node = queue.shift();
        if (!node || typeof node !== 'object') continue;
        if (Array.isArray(node)) {
          queue.push(...node);
          continue;
        }
        const rec = node as Record<string, unknown>;
        if (typeof rec.description === 'string') {
          const cleaned = cleanSynopsisText(rec.description);
          if (cleaned.length >= 40 && !isSeoBoilerplate(cleaned)) {
            return cleaned;
          }
        }
        if (rec['@graph']) queue.push(rec['@graph']);
      }
    } catch {
      // ignore malformed JSON-LD
    }
  }

  // 2. Check common manga / manhwa / webtoon / Indonesian synopsis DOM selectors
  const selectors = [
    '[itemprop="description"]',
    '.komik_info-description-sinopsis',
    '.sinopsis-komik',
    '.series-synops',
    '.summary__content',
    '.seriestuhead .entry-content',
    '.seriestucon .entry-content',
    '.entry-content[itemprop="description"]',
    '.infox .entry-content',
    '.bixbox .entry-content',
    '#synopsis',
    '.synopsis',
    '#sinopsis',
    '.sinopsis',
    '.synops',
    '.series-desc',
    '.panel-story-info-description',
    '.story-info-right-extent',
    '.detail_info .summary',
    '.detail_body .summary',
    '.summary_detail',
    '.summary_text',
    'p.summary',
    '.jdesc',
    '.desc_text',
    '.desc',
    '[data-testid="synopsis"]',
    '[class*="synopsis" i]',
    '[class*="sinopsis" i]',
    '[id*="synopsis" i]',
    '[id*="sinopsis" i]',
    '[class*="summary" i]',
    '[id*="description" i]',
  ];

  for (const sel of selectors) {
    const nodes = $(sel);
    for (let i = 0; i < nodes.length; i++) {
      const el = $(nodes[i]).clone();
      el.find('script, style, button, .show-more, .read-more, h1, h2, h3, h4').remove();

      const paragraphs = el
        .find('p')
        .map((_, p) => $(p).text().replace(/\s+/g, ' ').trim())
        .get()
        .filter((line) => line.length > 0 && !/^(?:show more|read more|see more|selengkapnya)$/i.test(line));

      const rawText = paragraphs.length > 0 ? paragraphs.join('\n\n') : el.text().replace(/\s+/g, ' ').trim();
      const cleaned = cleanSynopsisText(rawText);

      if (cleaned.length >= 30 && !isSeoBoilerplate(cleaned)) {
        return cleaned;
      }
    }
  }

  // 3. Fallback to og:description / meta description
  const metaDesc = cleanSynopsisText(
    $('meta[property="og:description"]').attr('content') ||
      $('meta[name="description"]').attr('content') ||
      ''
  );

  if (metaDesc && !isSeoBoilerplate(metaDesc)) {
    return metaDesc;
  }

  return metaDesc || 'No synopsis found on the original page.';
}

const IGNORED_CHAPTER_URL_RE = /(?:[?&](?:sort|page|order)=|\/(?:search|login|register|genre|genres|tag|tags|bookmark|author|artist|account|user)\b)/i;
const IGNORED_CHAPTER_TEXT_RE = /^(?:from\s+(?:ep|ch|chapter)|read\s+(?:first|latest|new)|first\s+(?:chapter|ep)|latest\s+(?:chapter|ep)|mulai\s+baca|chapter\s+awal|chapter\s+terbaru|next|prev|previous|sebelumnya|selanjutnya)\b/i;
const PLACEHOLDER_IMG_RE = /(?:bg_transparency|transparent|blank\.(?:gif|png)|spacer\.(?:gif|png)|loading\.(?:gif|png)|pixel\.(?:gif|png)|avatar|logo|icon|banner|sponsor|ad-|emoji|1x1)/i;

function cleanParsedChapterTitle(rawText: string, numStr: string): string {
  const cleaned = rawText
    .replace(/\s+/g, ' ')
    .replace(
      /(?:[\s\-–—·•|,:]+)?\b(?:\d+\s*(?:years?|yrs?|months?|mos?|weeks?|wks?|days?|hours?|hrs?|minutes?|mins?|seconds?|secs?|tahun|bulan|minggu|hari|jam|menit|detik)\s*(?:ago|yang\s+lalu|lalu)|just\s+now|yesterday|today|kemarin|hari\s+ini|baru\s+saja)\b.*$/i,
      ''
    )
    // Strip Webtoon/list metadata noise like "Dec 29, 2024 like31,798 #644" or "12 Jan 2025"
    .replace(/\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|mei|agt|agu|okt|des)[a-z]*\s+\d{1,2},?\s+\d{4}.*$/i, '')
    .replace(/\s+\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|mei|agt|agu|okt|des)[a-z]*\s+\d{4}.*$/i, '')
    .replace(/\s+like[\d,.\skm+]+(?:#\d+)?$/i, '')
    .replace(/\s+#\d+$/, '')
    .replace(/[\s\-–—·•|,:]+$/, '')
    .trim();

  return cleaned.length > 0 && cleaned.length <= 90 ? cleaned : `Chapter ${numStr}`;
}

function collectChaptersFromHtml(
  $: cheerio.CheerioAPI,
  pageUrl: URL,
  isWebtoonHost: boolean
): ParsedChapter[] {
  const seenUrls = new Set<string>();
  const chapters: ParsedChapter[] = [];
  const chapterPattern = /(?:chapter|chap|ch|episode|ep|bab)[\s._\-/]*(\d+(?:\.\d+)?)/i;
  const selfNoHash = pageUrl.toString().split('#')[0];

  $('a[href]').each((_, el) => {
    const href = $(el).attr('href');
    if (!href || href.startsWith('#') || href.startsWith('javascript:')) return;

    let absUrl: URL;
    try {
      absUrl = new URL(href, pageUrl.toString());
    } catch {
      return;
    }
    if (absUrl.protocol !== 'http:' && absUrl.protocol !== 'https:') return;

    const normalized = absUrl.toString().split('#')[0];
    if (seenUrls.has(normalized) || normalized === selfNoHash) return;

    // On Webtoons, only accept actual viewer episode links (skip ?sort=oldest, pagination, etc.)
    if (isWebtoonHost && !/\/viewer(?:\?|$)/i.test(absUrl.pathname + absUrl.search)) {
      return;
    }
    if (!isWebtoonHost && IGNORED_CHAPTER_URL_RE.test(absUrl.pathname + absUrl.search)) {
      return;
    }

    const linkText = $(el).text().replace(/\s+/g, ' ').trim();
    if (IGNORED_CHAPTER_TEXT_RE.test(linkText)) return;

    let numStr = '';
    if (isWebtoonHost) {
      const epNo = absUrl.searchParams.get('episode_no');
      const epMatch = `${linkText} ${absUrl.pathname}`.match(chapterPattern);
      if (epMatch) {
        numStr = epMatch[1];
      } else if (epNo && /^\d+$/.test(epNo)) {
        numStr = epNo;
      } else {
        return;
      }
    } else {
      const match = `${linkText} ${absUrl.pathname}`.match(chapterPattern);
      if (!match) return;
      numStr = match[1];
    }

    const numVal = Number.parseFloat(numStr);
    if (!Number.isFinite(numVal)) return;

    const cleanedTitle = cleanParsedChapterTitle(linkText, numStr);
    const wtEpNo = isWebtoonHost ? absUrl.searchParams.get('episode_no') : null;
    const stableId =
      wtEpNo && /^\d+$/.test(wtEpNo)
        ? `html-ep-${wtEpNo}`
        : `html-${Buffer.from(normalized).toString('base64url').slice(-12)}-${numStr}`;

    seenUrls.add(normalized);
    chapters.push({
      id: stableId,
      number: numStr,
      numericOrder: wtEpNo && /^\d+$/.test(wtEpNo) ? Number.parseInt(wtEpNo, 10) : numVal,
      title: cleanedTitle,
      language: isWebtoonHost && /^\/id\//i.test(pageUrl.pathname) ? 'id' : 'en',
      pageCount: 0,
      url: normalized,
      source: 'html',
    });
  });

  return chapters;
}

export async function parseGenericHtmlSeries(rawUrl: string): Promise<ParsedSeries> {
  const res = await safeFetch(rawUrl, {
    allowedContentTypes: ['text/html', 'application/xhtml+xml'],
    maxBytes: 6 * 1024 * 1024,
    headers: {
      Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
    },
  });

  const html = res.buffer.toString('utf8');
  const $ = cheerio.load(html);
  const pageUrl = new URL(res.finalUrl);
  const isWebtoonHost = /(^|\.)webtoons\.com$/i.test(pageUrl.hostname);

  // Prefer series heading element (cleanest manga/webtoon title without site SEO suffix)
  const rawTitle =
    $('h1.entry-title, h1.series-title, h1.subj, h1[itemprop="name"], .post-title h1, h1').first().text() ||
    $('meta[property="og:title"]').attr('content') ||
    $('title').text() ||
    pageUrl.hostname;
  const title = cleanSeriesTitle(rawTitle, pageUrl.hostname);
  const altTitles = extractAltTitlesFromHtml($, title);
  const description = extractSynopsisFromHtml($);

  const rawCover =
    $('meta[property="og:image"]').attr('content') ||
    $('img[class*="cover"], img[alt*="cover" i]').first().attr('src') ||
    null;

  let resolvedCover: string | null = null;
  if (rawCover) {
    try {
      const u = new URL(rawCover, pageUrl.toString());
      if (u.protocol === 'http:' || u.protocol === 'https:') {
        resolvedCover = proxyImageUrl(u.toString());
      }
    } catch {
      resolvedCover = null;
    }
  }

  let chapters = collectChaptersFromHtml($, pageUrl, isWebtoonHost);

  // For Webtoons series pages, also fetch the oldest-first list so episodes start from Ep. 1
  if (isWebtoonHost && /\/list(?:\?|$)/i.test(pageUrl.pathname + pageUrl.search)) {
    const hasEp1 = chapters.some((c) => c.numericOrder === 1);
    if (!hasEp1) {
      try {
        const oldestUrl = new URL(pageUrl.toString());
        oldestUrl.searchParams.set('sort', 'oldest');
        oldestUrl.searchParams.delete('page');
        const oldRes = await safeFetch(oldestUrl.toString(), {
          allowedContentTypes: ['text/html', 'application/xhtml+xml'],
          maxBytes: 6 * 1024 * 1024,
          headers: { Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8' },
        });
        const old$ = cheerio.load(oldRes.buffer.toString('utf8'));
        const oldestChapters = collectChaptersFromHtml(old$, new URL(oldRes.finalUrl), true);
        if (oldestChapters.length > 0) {
          chapters = [...oldestChapters, ...chapters];
        }
      } catch {
        // Keep page 1 chapters if oldest-first fetch fails
      }
    }
  }

  if (!chapters.length) {
    throw new Error(
      'No chapter links were detected on that page. Sites that require JavaScript, logins, or bot protection cannot be parsed directly — try searching on MangaDex or packing local files.'
    );
  }

  // Deduplicate by numeric chapter number so duplicate anchors don't repeat
  const byChapterNum = new Map<number, ParsedChapter>();
  for (const ch of chapters) {
    const existing = byChapterNum.get(ch.numericOrder);
    if (!existing) {
      byChapterNum.set(ch.numericOrder, ch);
    }
  }

  const dedupedChapters = Array.from(byChapterNum.values()).sort((a, b) => a.numericOrder - b.numericOrder);
  const lang = isWebtoonHost && /^\/id\//i.test(pageUrl.pathname) ? 'id' : 'en';

  return {
    id: `html-${Buffer.from(pageUrl.toString()).toString('base64url').slice(0, 16)}`,
    title,
    altTitles,
    author: pageUrl.hostname,
    description,
    status: 'parsed',
    year: null,
    tags: [],
    coverUrl: resolvedCover,
    sourceUrl: res.finalUrl,
    source: 'html',
    languages: [lang],
    chapters: dedupedChapters,
  };
}

export async function extractGenericChapterImages(rawUrl: string): Promise<string[]> {
  const res = await safeFetch(rawUrl, {
    allowedContentTypes: ['text/html', 'application/xhtml+xml'],
    maxBytes: 6 * 1024 * 1024,
  });

  const $ = cheerio.load(res.buffer.toString('utf8'));
  const baseUrl = new URL(res.finalUrl);
  const seen = new Set<string>();
  const images: string[] = [];

  // Scope to dedicated manga/webtoon reader containers when present so UI icons/placeholders are skipped
  const readerSelectors = [
    '#_imageList img',
    '#readerarea img',
    '#Baca_Komik img',
    '.reading-content img',
    '.container-chapter-reader img',
    '.page-break img',
    '.chapter-content img',
    '.viewer-cnt img',
  ];

  const matchedSelector = readerSelectors.find((sel) => $(sel).length > 0);
  const targetImgs = $(matchedSelector || 'img');

  targetImgs.each((_, el) => {
    const src =
      $(el).attr('data-url') ||
      $(el).attr('data-src') ||
      $(el).attr('data-lazy-src') ||
      $(el).attr('data-original') ||
      $(el).attr('src');
    if (!src || src.startsWith('data:')) return;

    const alt = ($(el).attr('alt') || '').toLowerCase();
    const cls = ($(el).attr('class') || '').toLowerCase();
    if (PLACEHOLDER_IMG_RE.test(`${src.toLowerCase()} ${alt} ${cls}`)) {
      return;
    }

    try {
      const abs = new URL(src, baseUrl.toString());
      if (abs.protocol !== 'http:' && abs.protocol !== 'https:') return;
      const key = abs.toString();
      if (seen.has(key)) return;
      seen.add(key);
      images.push(key);
    } catch {
      // ignore invalid src
    }
  });

  if (!images.length) {
    throw new Error('No direct manga page images were found on this chapter URL.');
  }

  return images;
}
