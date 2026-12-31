import test from 'node:test';
import assert from 'node:assert/strict';
import * as cheerio from 'cheerio';
import {
  buildComicInfoXml,
  cleanChapterLabel,
  cleanSeriesTitle,
  cleanSynopsisText,
  dedupeAltTitles,
  filterChapters,
  formatArchiveFilename,
  formatBytes,
  formatRangeLabel,
  naturalSortFiles,
  selectChapterIdsByRange,
  selectPresetIds,
  validateSeriesUrlInput,
} from './mangaUtils';
import {
  extractAltTitlesFromHtml,
  extractMangaDexId,
  extractSynopsisFromHtml,
} from '../../server/parsers';
import { isPrivateOrReservedIp, sanitizeFilenameSegment } from '../../server/safeFetch';
import type { ChapterItem } from '../types/manga';

const makeChapters = (count: number): ChapterItem[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `ch-${i + 1}`,
    number: String(i + 1),
    numericOrder: i + 1,
    title: `Episode ${i + 1}`,
    language: i % 5 === 0 ? 'ja' : 'en',
    pageCount: 18,
    url: `https://example.com/ch/${i + 1}`,
    source: 'sample',
  }));

test('selectPresetIds allows selecting all 120+ chapters without any cap', () => {
  const chapters = makeChapters(150);
  const all = selectPresetIds(chapters, 'all', new Set());
  assert.equal(all.length, 150);
  assert.equal(all[0], 'ch-1');
  assert.equal(all[149], 'ch-150');
});

test('selectPresetIds handles first10, first50, next25, latest10, and clear', () => {
  const chapters = makeChapters(120);
  assert.equal(selectPresetIds(chapters, 'first10', new Set()).length, 10);
  assert.equal(selectPresetIds(chapters, 'first50', new Set()).length, 50);
  const latest = selectPresetIds(chapters, 'latest10', new Set());
  assert.equal(latest.length, 10);
  assert.equal(latest[0], 'ch-111');
  assert.equal(latest[9], 'ch-120');

  const next = selectPresetIds(chapters, 'next25', new Set(['ch-1', 'ch-10']));
  assert.equal(next.length, 25);
  assert.equal(next[0], 'ch-11');
  assert.equal(next[24], 'ch-35');

  assert.equal(selectPresetIds(chapters, 'clear', new Set(['ch-1'])).length, 0);
});

test('selectChapterIdsByRange supports reversed and open-ended numeric ranges', () => {
  const chapters = makeChapters(100);
  assert.equal(selectChapterIdsByRange(chapters, '5', '12').length, 8);
  assert.equal(selectChapterIdsByRange(chapters, '20', '15').length, 6);
  assert.equal(selectChapterIdsByRange(chapters, '90', '').length, 11);
});

test('filterChapters filters by language, search query, and sort order', () => {
  const chapters = makeChapters(20);
  const ja = filterChapters(chapters, { language: 'ja', sort: 'asc' });
  assert.equal(ja.length, 4);
  const desc = filterChapters(chapters, { sort: 'desc' });
  assert.equal(desc[0].numericOrder, 20);
  const query = filterChapters(chapters, { query: 'Episode 17' });
  assert.equal(query.length, 1);
  assert.equal(query[0].id, 'ch-17');
});

test('formatArchiveFilename and ComicInfo.xml sanitize and escape safely', () => {
  const name = formatArchiveFilename('My Series: Special / Edition!', [{ number: '1' }, { number: '120' }], 'cbz');
  assert.equal(name, 'My_Series_Special_Edition_Ch1-120.cbz');
  assert.equal(formatArchiveFilename('Solo Work', [{ number: '4' }], 'zip'), 'Solo_Work_Ch4.zip');
  assert.equal(formatRangeLabel([{ number: '1' }, { number: '25' }]), 'Ch. 1 → 25');

  const xml = buildComicInfoXml({
    series: 'Blade & "Shadow"',
    title: '<Prologue>',
    number: '1',
    pageCount: 24,
  });
  assert.ok(xml.includes('Blade &amp; &quot;Shadow&quot;'));
  assert.ok(xml.includes('&lt;Prologue&gt;'));
  assert.ok(xml.includes('<PageCount>24</PageCount>'));
});

test('validateSeriesUrlInput validates empty, invalid, and bare domain inputs', () => {
  assert.equal(validateSeriesUrlInput('').valid, false);
  assert.equal(validateSeriesUrlInput('not a url').valid, false);
  const ok = validateSeriesUrlInput('mangadex.org/title/12345678-1234-1234-1234-1234567890ab');
  assert.equal(ok.valid, true);
  assert.equal(ok.normalized, 'https://mangadex.org/title/12345678-1234-1234-1234-1234567890ab');
});

test('naturalSortFiles orders numbered pages numerically', () => {
  const sorted = naturalSortFiles([{ name: 'page_10.jpg' }, { name: 'page_2.jpg' }, { name: 'page_1.jpg' }]);
  assert.deepEqual(
    sorted.map((s) => s.name),
    ['page_1.jpg', 'page_2.jpg', 'page_10.jpg']
  );
});

test('formatBytes renders human readable sizes', () => {
  assert.equal(formatBytes(0), '0 KB');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2.0 KB');
  assert.equal(formatBytes(3 * 1024 * 1024), '3.00 MB');
});

test('SSRF guards block loopback, private, link-local, and metadata IPs', () => {
  assert.equal(isPrivateOrReservedIp('127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('10.0.0.5'), true);
  assert.equal(isPrivateOrReservedIp('172.16.10.2'), true);
  assert.equal(isPrivateOrReservedIp('192.168.1.25'), true);
  assert.equal(isPrivateOrReservedIp('169.254.169.254'), true);
  assert.equal(isPrivateOrReservedIp('::1'), true);
  assert.equal(isPrivateOrReservedIp('::ffff:127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('93.184.216.34'), false);
  assert.equal(sanitizeFilenameSegment('../../etc/passwd'), 'etcpasswd');
});

test('extractMangaDexId matches valid MangaDex title URLs only', () => {
  assert.equal(
    extractMangaDexId('https://mangadex.org/title/a96676e5-8ae2-425e-b549-7f15dd34a6d8/komi-san'),
    'a96676e5-8ae2-425e-b549-7f15dd34a6d8'
  );
  assert.equal(extractMangaDexId('https://example.com/title/a96676e5-8ae2-425e-b549-7f15dd34a6d8'), null);
});

test('cleanChapterLabel removes relative upload timestamps in English and Indonesian', () => {
  assert.equal(cleanChapterLabel('Chapter 42 - 3 months ago', '42'), 'Chapter 42');
  assert.equal(cleanChapterLabel('Chapter 108 5 bulan lalu', '108'), 'Chapter 108');
  assert.equal(cleanChapterLabel('Ch. 7 · 2 days ago', '7'), 'Ch. 7');
  assert.equal(cleanChapterLabel('The Lantern Bridge', '1'), 'The Lantern Bridge');
  assert.equal(cleanChapterLabel('', '9'), 'Chapter 9');
});

test('cleanSeriesTitle removes SEO prefixes, site suffixes, and labels', () => {
  assert.equal(cleanSeriesTitle('Read Solo Leveling Manga Online Free - MangaSite'), 'Solo Leveling');
  assert.equal(cleanSeriesTitle('Baca Komik Lookism Bahasa Indonesia Terbaru - Komiku'), 'Lookism');
  assert.equal(cleanSeriesTitle('Tower of God | WEBTOON'), 'Tower of God');
  assert.equal(cleanSeriesTitle('Omniscient Reader [Completed]'), 'Omniscient Reader');
  assert.equal(cleanSeriesTitle('Ashen Horizon'), 'Ashen Horizon');
});

test('cleanSynopsisText strips heading labels, markdown links, and trailing credit blocks', () => {
  const cleaned = cleanSynopsisText(
    'Synopsis: A hero rises from [the abyss](https://example.com).\n\n---\n**Links:** Official'
  );
  assert.equal(cleaned, 'A hero rises from the abyss.');
});

test('dedupeAltTitles splits delimiters, removes duplicates, and excludes the main title', () => {
  const alts = dedupeAltTitles(
    ['Solo Leveling', 'Na Honjaman Level Up / I Level Up Alone; n/a', 'I Level Up Alone', '俺だけレベルアップな件'],
    'Solo Leveling',
    5
  );
  assert.deepEqual(alts, ['Na Honjaman Level Up', 'I Level Up Alone', '俺だけレベルアップな件']);
});

test('extractAltTitlesFromHtml and extractSynopsisFromHtml read structured and DOM blocks', () => {
  const $ = cheerio.load(`
    <html>
      <head>
        <meta name="description" content="Baca komik terbaru gratis online di situs kami." />
        <script type="application/ld+json">
          {"@type":"ComicSeries","alternateName":["Chronicle of Dawn","Akatsuki no Kioku"]}
        </script>
      </head>
      <body>
        <h1 class="entry-title">Dawn Chronicle</h1>
        <table class="info">
          <tr><th>Judul Lain</th><td>Kisah Fajar; Chronicle of Dawn</td></tr>
        </table>
        <div class="komik_info-description-sinopsis">
          <p>Seorang pembuat peta muda menemukan pintu kuno di bawah laut.</p>
          <p>Perjalanannya membuka rahasia kota tenggelam.</p>
        </div>
      </body>
    </html>
  `);

  assert.deepEqual(extractAltTitlesFromHtml($, 'Dawn Chronicle'), [
    'Chronicle of Dawn',
    'Akatsuki no Kioku',
    'Kisah Fajar',
  ]);
  assert.equal(
    extractSynopsisFromHtml($),
    'Seorang pembuat peta muda menemukan pintu kuno di bawah laut.\n\nPerjalanannya membuka rahasia kota tenggelam.'
  );
});


