export type ExportFormat = 'cbz' | 'zip';
export type ArchiveMode = 'merged' | 'individual';
export type ImageQuality = 'data' | 'dataSaver';
export type InputMode = 'url' | 'search' | 'local';

export interface ChapterItem {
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

export interface SeriesData {
  id: string;
  title: string;
  altTitles?: string[];
  author: string;
  description: string;
  status: string;
  year?: number | null;
  tags: string[];
  coverUrl: string | null;
  sourceUrl: string;
  source: 'mangadex' | 'html' | 'sample';
  languages: string[];
  chapters: ChapterItem[];
}

export interface SearchResultItem {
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

export interface DownloadJob {
  id: string;
  seriesTitle: string;
  filename: string;
  format: ExportFormat;
  chapterRange: string;
  chapterCount: number;
  pageCount: number;
  sizeBytes: number;
  progress: number;
  status: 'queued' | 'downloading' | 'packing' | 'completed' | 'failed';
  error?: string;
  createdAt: string;
  source: 'mangadex' | 'html' | 'sample' | 'local';
}

export interface LocalPageFile {
  id: string;
  name: string;
  size: number;
  previewUrl: string;
  file: File;
}
