import type { SeriesData } from '../types/manga';

export const SAMPLE_COVER_URL = '/src/assets/images/sample_manga_cover_1798722272499.jpg';

export const SAMPLE_PAGE_URLS = [
  '/src/assets/images/sample_manga_page_one_1798722272439.jpg',
  '/src/assets/images/sample_manga_page_two_1798722272326.jpg',
  '/src/assets/images/sample_manga_page_three_1798722274134.jpg',
];

const ARC_TITLES = [
  'The Lantern Bridge',
  'Sunken Gateways',
  'Coastal Watchtower',
  'Salt & Iron',
  'Compass of Brass',
  'Rooftops in Crescent',
  'The Clockwork Archive',
  'Quiet Catwalks',
  'Ash Over the Basin',
  'Night Ferry',
  'Borrowed Maps',
  'Bells Beneath the Mist',
];

export function buildSampleSeries(): SeriesData {
  const totalChapters = 120;
  const chapters = Array.from({ length: totalChapters }, (_, idx) => {
    const num = idx + 1;
    const arcTitle = ARC_TITLES[idx % ARC_TITLES.length];
    const volume = String(Math.floor(idx / 10) + 1);
    const month = String((Math.floor(idx / 10) % 12) + 1).padStart(2, '0');
    const day = String((idx % 28) + 1).padStart(2, '0');
    const year = 2024 + Math.floor(idx / 60);

    return {
      id: `sample-ch-${String(num).padStart(3, '0')}`,
      number: String(num),
      numericOrder: num,
      title: num <= 12 ? arcTitle : `${arcTitle} — Part ${Math.floor(idx / 12) + 1}`,
      volume,
      language: 'en',
      group: 'MangaPack Sample Archive',
      pageCount: SAMPLE_PAGE_URLS.length,
      publishedAt: `${year}-${month}-${day}`,
      url: `sample://ashen-horizon/chapter/${num}`,
      source: 'sample' as const,
    };
  });

  return {
    id: 'sample-ashen-horizon',
    title: 'Ashen Horizon',
    altTitles: ['Haiiro no Chiheisen', 'Cakrawala Kelabu'],
    author: 'Kenji Takahashi (Original Sample)',
    description:
      'A traveler carrying a brass compass lantern crosses a sunken canyon city toward a coastal clockwork archive. Built with bundled original panels so you can test unlimited 120-chapter selection, the offline reader, and real CBZ archive export immediately.',
    status: 'completed',
    year: 2026,
    tags: ['Adventure', 'Seinen', 'Mystery', 'Bundled Sample'],
    coverUrl: SAMPLE_COVER_URL,
    sourceUrl: 'sample://ashen-horizon',
    source: 'sample',
    languages: ['en'],
    chapters,
  };
}

export interface ReaderAppInfo {
  name: string;
  platform: string;
  formats: string;
  description: string;
  url: string;
  accent: string;
  glyph: string;
}

export const READER_APPS: ReaderAppInfo[] = [
  {
    name: 'Mihon',
    platform: 'Android',
    formats: 'CBZ · CBR · Folder',
    description: 'Open-source offline manga reader with clean local library management and RTL paging.',
    url: 'https://mihon.app/',
    accent: '#2563eb',
    glyph: 'M',
  },
  {
    name: 'Paperback',
    platform: 'iOS · iPadOS',
    formats: 'CBZ · ZIP',
    description: 'Refined reader built for iPhone and iPad with crisp Retina page scaling.',
    url: 'https://paperback.moe/',
    accent: '#e11d48',
    glyph: 'P',
  },
  {
    name: 'Panels',
    platform: 'iOS · macOS',
    formats: 'CBZ · CBR · PDF',
    description: 'Smooth comic library app with iCloud sync and double-page spread detection.',
    url: 'https://panels.app/',
    accent: '#f59e0b',
    glyph: 'Pa',
  },
  {
    name: 'YACReader',
    platform: 'Windows · Mac · Linux',
    formats: 'CBZ · CBR · ZIP · PDF',
    description: 'Fast desktop library and full-screen reader with keyboard navigation.',
    url: 'https://www.yacreader.com/',
    accent: '#dc2626',
    glyph: 'Y',
  },
  {
    name: 'ReadEra',
    platform: 'Android · iOS',
    formats: 'CBZ · PDF · EPUB',
    description: 'Ad-free document and comic reader with zero registration required.',
    url: 'https://readera.org/',
    accent: '#16a34a',
    glyph: 'R',
  },
  {
    name: 'Kavita',
    platform: 'Self-Hosted Web',
    formats: 'CBZ · CBR · EPUB · PDF',
    description: 'Personal home-server reader that automatically reads ComicInfo.xml metadata.',
    url: 'https://www.kavitareader.com/',
    accent: '#0891b2',
    glyph: 'K',
  },
];

export interface FaqEntry {
  num: string;
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqEntry[] = [
  {
    num: '01',
    question: 'Are there any download limits or paid subscriptions?',
    answer:
      'No. MangaPack removes every daily cap, monthly quota, chapter-per-batch limit, login wall, and subscription tier. You can select 1 chapter or 500+ chapters in a single batch and pack as many CBZ files as you like.',
  },
  {
    num: '02',
    question: 'Do I need to create an account or sign in?',
    answer:
      'Never. There are no accounts, no passwords, no API keys to paste, and no ads or popups. Your download history and theme preference are saved locally in your browser.',
  },
  {
    num: '03',
    question: 'Which sources and URLs work with MangaPack?',
    answer:
      'Series URLs and title searches work directly against the official public MangaDex API, and the generic parser reads public HTML series pages with direct chapter links. You can also drop local image files directly from your device in the Local Files tab.',
  },
  {
    num: '04',
    question: 'What file formats are exported?',
    answer:
      'You can export standard CBZ (Comic Book ZIP) archives or plain ZIP archives. Every archive includes a ComicInfo.xml file containing the series name, chapter number, writer, and page count so readers like Mihon, Kavita, and YACReader organize them automatically.',
  },
  {
    num: '05',
    question: 'Why might a third-party website fail to parse?',
    answer:
      'Websites behind bot-protection challenges, logins, paywalls, or heavy JavaScript rendering block automated server requests. In those cases, try searching the series on MangaDex or packing images you have already saved using the Local Files tool.',
  },
  {
    num: '06',
    question: 'Can I preview chapters before downloading them?',
    answer:
      'Yes. Click the Read button on any chapter row to open the built-in reader with both Manga (page-by-page) and Webtoon (vertical scroll) reading modes, plus keyboard arrow navigation.',
  },
];

export interface GuideArticle {
  id: string;
  category: string;
  title: string;
  excerpt: string;
  readTime: string;
  sections: Array<{ heading: string; body: string }>;
}

export const GUIDE_ARTICLES: GuideArticle[] = [
  {
    id: 'android-mihon',
    category: 'Tutorial',
    title: 'Reading CBZ Manga on Android with Mihon (No Downloader App)',
    excerpt:
      'Save a CBZ straight from your browser, drop it into your Local folder, and read offline with clean volume sorting.',
    readTime: '3 min read',
    sections: [
      {
        heading: '1. Save the CBZ file',
        body: 'Pick any chapter range in MangaPack and export as CBZ. Merged archives store each chapter in its own padded folder (Ch_001, Ch_002) alongside ComicInfo.xml metadata.',
      },
      {
        heading: '2. Move it to your Local source folder',
        body: 'In Mihon, open More → Settings → Storage and create a folder named Local inside your configured library directory. Place one subfolder per series and drop your CBZ files inside.',
      },
      {
        heading: '3. Refresh and read offline',
        body: 'Open Browse → Sources → Local source. Pull down to refresh and your series, chapter order, and cover thumbnail appear automatically with zero ads.',
      },
    ],
  },
  {
    id: 'cbz-vs-zip-vs-pdf',
    category: 'Format Guide',
    title: 'CBZ vs ZIP vs PDF: Choosing the Best Archive Format',
    excerpt:
      'A practical breakdown of image quality, file size, compression speed, and cross-device reader support.',
    readTime: '4 min read',
    sections: [
      {
        heading: 'Why CBZ is the default',
        body: 'A CBZ file is simply a standard ZIP archive with a .cbz extension and ComicInfo.xml metadata. Because MangaPack uses STORE mode (zero re-compression), your images remain pixel-exact and archives build much faster.',
      },
      {
        heading: 'When to pick ZIP',
        body: 'Choose ZIP if you want to extract raw image files directly on Windows, macOS, or mobile without renaming the extension.',
      },
      {
        heading: 'What about PDF?',
        body: 'PDF works well for long-strip webtoons on tablets that lack comic apps, though CBZ offers faster page flipping and better metadata support across dedicated manga readers.',
      },
    ],
  },
  {
    id: 'comicinfo-xml',
    category: 'Metadata',
    title: 'How ComicInfo.xml Keeps Large Libraries Organized',
    excerpt:
      'Every archive exported by MangaPack embeds clean ComicInfo.xml fields recognized by Kavita, Komga, and YACReader.',
    readTime: '2 min read',
    sections: [
      {
        heading: 'Zero manual tagging',
        body: 'When you import dozens of chapters into self-hosted servers like Kavita or Komga, ComicInfo.xml populates the series title, chapter number, writer, page count, and right-to-left reading flag automatically.',
      },
      {
        heading: 'Works with local file packing too',
        body: 'Even when packing your own scanned pages or saved webtoon strips in the Local Files tab, MangaPack writes a fresh ComicInfo.xml inside the resulting CBZ archive.',
      },
    ],
  },
  {
    id: 'desktop-readers',
    category: 'Comparison',
    title: 'Best Desktop Readers for Windows, macOS, and Linux',
    excerpt:
      'Pair unlimited CBZ batches with YACReader, Kavita, or Calibre for crisp wide-monitor double-page spreads.',
    readTime: '3 min read',
    sections: [
      {
        heading: 'YACReader for local folders',
        body: 'YACReader opens large CBZ collections instantly with hardware-accelerated scaling, smooth manga page transitions, and built-in double-page spread detection.',
      },
      {
        heading: 'Kavita for syncing across devices',
        body: 'If you read across a desktop, tablet, and phone, hosting Kavita on a home PC lets you point it at your MangaPack folder and sync reading progress over your local network.',
      },
    ],
  },
];
