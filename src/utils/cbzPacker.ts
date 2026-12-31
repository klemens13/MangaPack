import JSZip from 'jszip';
import type { ChapterItem, ExportFormat, LocalPageFile } from '../types/manga';
import { buildComicInfoXml, formatArchiveFilename, sanitizeSlug } from './mangaUtils';

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function packSampleChaptersToArchive(options: {
  seriesTitle: string;
  author: string;
  chapters: ChapterItem[];
  pageUrls: string[];
  format: ExportFormat;
  onProgress?: (percent: number, stage: 'downloading' | 'packing') => void;
}): Promise<{ blob: Blob; filename: string; pageCount: number }> {
  const zip = new JSZip();
  const buffers: Array<{ ext: string; data: ArrayBuffer }> = [];

  for (let i = 0; i < options.pageUrls.length; i++) {
    const res = await fetch(options.pageUrls[i]);
    if (!res.ok) continue;
    const data = await res.arrayBuffer();
    const ext = options.pageUrls[i].toLowerCase().endsWith('.png') ? 'png' : 'jpg';
    buffers.push({ ext, data });
    options.onProgress?.(Math.round(((i + 1) / options.pageUrls.length) * 35), 'downloading');
  }

  let totalPages = 0;
  for (let c = 0; c < options.chapters.length; c++) {
    const ch = options.chapters[c];
    const folder =
      options.chapters.length > 1
        ? zip.folder(`Ch_${sanitizeSlug(ch.number, String(c + 1)).padStart(3, '0')}`)
        : zip;
    if (!folder) continue;

    for (let p = 0; p < buffers.length; p++) {
      const name = `${String(p + 1).padStart(3, '0')}.${buffers[p].ext}`;
      folder.file(name, buffers[p].data, { compression: 'STORE' });
      totalPages++;
    }

    const pct = 35 + Math.round(((c + 1) / options.chapters.length) * 45);
    options.onProgress?.(pct, 'packing');
  }

  zip.file(
    'ComicInfo.xml',
    buildComicInfoXml({
      series: options.seriesTitle,
      title:
        options.chapters.length === 1
          ? options.chapters[0].title
          : `Chapters ${options.chapters[0].number}-${options.chapters[options.chapters.length - 1].number}`,
      number: options.chapters.length === 1 ? options.chapters[0].number : undefined,
      writer: options.author,
      pageCount: totalPages,
      language: 'en',
    })
  );

  const blob = await zip.generateAsync(
    {
      type: 'blob',
      compression: 'STORE',
      mimeType: options.format === 'cbz' ? 'application/vnd.comicbook+zip' : 'application/zip',
    },
    (meta) => {
      options.onProgress?.(80 + Math.round(meta.percent * 0.2), 'packing');
    }
  );

  const filename = formatArchiveFilename(options.seriesTitle, options.chapters, options.format);
  return { blob, filename, pageCount: totalPages };
}

export async function packLocalFilesToArchive(options: {
  seriesTitle: string;
  chapterNumber: string;
  chapterTitle: string;
  author: string;
  files: LocalPageFile[];
  format: ExportFormat;
  onProgress?: (percent: number) => void;
}): Promise<{ blob: Blob; filename: string; pageCount: number }> {
  const zip = new JSZip();

  for (let i = 0; i < options.files.length; i++) {
    const item = options.files[i];
    const buf = await item.file.arrayBuffer();
    const extMatch = item.name.toLowerCase().match(/\.(jpg|jpeg|png|webp|gif|avif)$/);
    const ext = extMatch ? (extMatch[1] === 'jpeg' ? 'jpg' : extMatch[1]) : 'jpg';
    const filename = `${String(i + 1).padStart(3, '0')}.${ext}`;
    zip.file(filename, buf, { compression: 'STORE' });
    options.onProgress?.(Math.round(((i + 1) / options.files.length) * 65));
  }

  zip.file(
    'ComicInfo.xml',
    buildComicInfoXml({
      series: options.seriesTitle || 'Untitled Series',
      title: options.chapterTitle || undefined,
      number: options.chapterNumber || '1',
      writer: options.author || undefined,
      pageCount: options.files.length,
      language: 'en',
    })
  );

  const blob = await zip.generateAsync(
    {
      type: 'blob',
      compression: 'STORE',
      mimeType: options.format === 'cbz' ? 'application/vnd.comicbook+zip' : 'application/zip',
    },
    (meta) => {
      options.onProgress?.(65 + Math.round(meta.percent * 0.35));
    }
  );

  const filename = formatArchiveFilename(
    options.seriesTitle || 'Untitled_Series',
    [{ number: options.chapterNumber || '1' }],
    options.format
  );

  return { blob, filename, pageCount: options.files.length };
}
