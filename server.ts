import express from 'express';
import fs from 'node:fs';
import JSZip from 'jszip';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  extractGenericChapterImages,
  extractMangaDexId,
  fetchMangaDexChapterPages,
  parseGenericHtmlSeries,
  parseMangaDexSeries,
  searchMangaDex,
} from './server/parsers.ts';
import { guessImageExtension, safeFetch, sanitizeFilenameSegment } from './server/safeFetch.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildComicInfoXml(meta: {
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

function resolveImageReferer(imgUrl: string, hintUrl?: string): string | undefined {
  if (hintUrl) {
    try {
      const u = new URL(hintUrl);
      if (u.protocol === 'http:' || u.protocol === 'https:') {
        return `${u.origin}/`;
      }
    } catch {
      // fall through
    }
  }
  try {
    const parsed = new URL(imgUrl);
    if (/(^|\.)pstatic\.net$/i.test(parsed.hostname)) {
      return 'https://www.webtoons.com/';
    }
    return `${parsed.origin}/`;
  } catch {
    return undefined;
  }
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/search', async (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const results = await searchMangaDex(q);
      res.json({ results });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Search failed.';
      res.status(400).json({ error: message });
    }
  });

  app.post('/api/parse', async (req, res) => {
    try {
      const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
      const language = typeof req.body?.language === 'string' ? req.body.language.trim() : '';

      if (!rawUrl) {
        res.status(400).json({ error: 'Please paste a manga series URL first.' });
        return;
      }

      const mangaDexId = extractMangaDexId(rawUrl);
      if (mangaDexId) {
        const series = await parseMangaDexSeries(mangaDexId, language);
        res.json({ series });
        return;
      }

      const series = await parseGenericHtmlSeries(rawUrl);
      res.json({ series });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to parse series URL.';
      res.status(400).json({ error: message });
    }
  });

  app.post('/api/chapter-pages', async (req, res) => {
    try {
      const source = req.body?.source;
      const id = typeof req.body?.id === 'string' ? req.body.id : '';
      const url = typeof req.body?.url === 'string' ? req.body.url : '';
      const quality = req.body?.quality === 'dataSaver' ? 'dataSaver' : 'data';

      let rawPages: string[];
      if (source === 'mangadex') {
        rawPages = await fetchMangaDexChapterPages(id, quality);
      } else if (source === 'html' && url) {
        rawPages = await extractGenericChapterImages(url);
      } else {
        res.status(400).json({ error: 'Invalid chapter source.' });
        return;
      }

      const refParam = source === 'html' && url ? `&ref=${encodeURIComponent(url)}` : '';
      const pages = rawPages.map((imgUrl, index) => ({
        index: index + 1,
        url: `/api/proxy-image?url=${encodeURIComponent(imgUrl)}${refParam}`,
        rawUrl: imgUrl,
      }));

      res.json({ pages });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not fetch chapter pages.';
      res.status(400).json({ error: message });
    }
  });

  app.get('/api/proxy-image', async (req, res) => {
    try {
      const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
      const rawRef = typeof req.query.ref === 'string' ? req.query.ref : undefined;
      if (!rawUrl) {
        res.status(400).send('Missing image URL.');
        return;
      }

      const referer = resolveImageReferer(rawUrl, rawRef);

      const fetched = await safeFetch(rawUrl, {
        allowedContentTypes: ['image/'],
        maxBytes: 12 * 1024 * 1024,
        timeoutMs: 12_000,
        headers: referer ? { Referer: referer } : undefined,
      });

      res.setHeader('Content-Type', fetched.contentType || 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(fetched.buffer);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Image fetch failed.';
      res.status(502).send(message);
    }
  });

  // Pack a chapter or batch of chapters into a real CBZ / ZIP file with ComicInfo.xml
  app.post('/api/download-cbz', async (req, res) => {
    try {
      const seriesTitle = typeof req.body?.seriesTitle === 'string' ? req.body.seriesTitle : 'Manga';
      const author = typeof req.body?.author === 'string' ? req.body.author : '';
      const format = req.body?.format === 'zip' ? 'zip' : 'cbz';
      const quality = req.body?.quality === 'dataSaver' ? 'dataSaver' : 'data';
      const chapters = Array.isArray(req.body?.chapters) ? req.body.chapters : [];

      if (!chapters.length) {
        res.status(400).json({ error: 'Select at least one chapter to export.' });
        return;
      }

      const zip = new JSZip();
      let totalPages = 0;

      for (let i = 0; i < chapters.length; i++) {
        const ch = chapters[i] as {
          id?: string;
          number?: string;
          title?: string;
          url?: string;
          language?: string;
          source?: string;
        };

        const chLabel = `Ch_${sanitizeFilenameSegment(String(ch.number || i + 1), String(i + 1)).padStart(3, '0')}`;
        let pageUrls: string[] = [];

        if (ch.source === 'mangadex' && ch.id) {
          pageUrls = await fetchMangaDexChapterPages(ch.id, quality);
        } else if (ch.source === 'html' && ch.url) {
          pageUrls = await extractGenericChapterImages(ch.url);
        }

        if (!pageUrls.length) continue;

        const targetFolder = chapters.length > 1 ? zip.folder(chLabel) : zip;
        if (!targetFolder) continue;

        // Fetch pages in parallel batches of 4 for fast packing
        const concurrency = 4;
        for (let p = 0; p < pageUrls.length; p += concurrency) {
          const slice = pageUrls.slice(p, p + concurrency);
          const fetched = await Promise.all(
            slice.map(async (imgUrl, localIdx) => {
              try {
                const referer = resolveImageReferer(imgUrl, ch.url);
                const img = await safeFetch(imgUrl, {
                  allowedContentTypes: ['image/'],
                  maxBytes: 12 * 1024 * 1024,
                  timeoutMs: 15_000,
                  headers: referer ? { Referer: referer } : undefined,
                });
                const ext = guessImageExtension(img.contentType, imgUrl);
                const pageNum = String(p + localIdx + 1).padStart(3, '0');
                return { filename: `${pageNum}.${ext}`, buffer: img.buffer };
              } catch {
                return null;
              }
            })
          );

          for (const item of fetched) {
            if (item) {
              targetFolder.file(item.filename, item.buffer, { compression: 'STORE' });
              totalPages++;
            }
          }
        }

        if (chapters.length === 1) {
          zip.file(
            'ComicInfo.xml',
            buildComicInfoXml({
              series: seriesTitle,
              title: ch.title,
              number: ch.number,
              writer: author,
              pageCount: totalPages,
              language: ch.language || 'en',
            })
          );
        }
      }

      if (totalPages === 0) {
        res.status(502).json({
          error: 'Could not download page images from the selected source (the remote host may block automated requests).',
        });
        return;
      }

      if (chapters.length > 1) {
        const firstNum = String((chapters[0] as { number?: string }).number || '1');
        const lastNum = String((chapters[chapters.length - 1] as { number?: string }).number || String(chapters.length));
        zip.file(
          'ComicInfo.xml',
          buildComicInfoXml({
            series: seriesTitle,
            title: `Chapters ${firstNum}-${lastNum}`,
            writer: author,
            pageCount: totalPages,
          })
        );
      }

      const firstCh = sanitizeFilenameSegment(String((chapters[0] as { number?: string }).number || '1'));
      const lastCh = sanitizeFilenameSegment(
        String((chapters[chapters.length - 1] as { number?: string }).number || firstCh)
      );
      const safeTitle = sanitizeFilenameSegment(seriesTitle, 'manga');
      const rangeSuffix = chapters.length === 1 ? `Ch${firstCh}` : `Ch${firstCh}-${lastCh}`;
      const downloadName = `${safeTitle}_${rangeSuffix}.${format}`;

      const archive = await zip.generateAsync({ type: 'nodebuffer', compression: 'STORE' });
      res.setHeader(
        'Content-Type',
        format === 'cbz' ? 'application/vnd.comicbook+zip' : 'application/zip'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Total-Pages', String(totalPages));
      res.send(archive);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to build CBZ archive.';
      res.status(400).json({ error: message });
    }
  });

  const distPath = path.resolve(__dirname, 'dist');
  const hasDist = fs.existsSync(path.join(distPath, 'index.html'));
  const isProd = process.env.NODE_ENV === 'production';

  let viteAttached = false;
  if (!isProd) {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
      viteAttached = true;
    } catch (err) {
      if (!hasDist) {
        throw err;
      }
      console.warn('Vite unavailable, serving static production build from dist/.');
    }
  }

  if (!viteAttached) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`MangaPack server running at http://localhost:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
