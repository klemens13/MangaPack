# MangaPack

**Unlimited manga, manhwa, and webtoon CBZ/ZIP downloader and local archive packer.**

MangaPack is a browser-based utility inspired by modern CBZ downloaders, built with **no daily limits, no chapter caps, no accounts, no ads, and no subscriptions**.

---

## Features

- **No Limits or Subscriptions** — Select and export 1 chapter or 120+ chapters in a single batch with zero daily quotas, cooldowns, or login walls.
- **Series URL Parser** — Supports direct **MangaDex** title URLs (`mangadex.org/title/...`) via the public MangaDex API as well as public HTML series pages with chapter links.
- **MangaDex Catalog Search** — Search series by title directly inside the app and load the full chapter list with language filtering and sorting.
- **Local Files to CBZ Packer** — Drag and drop your own JPG, PNG, WebP, GIF, or AVIF images, reorder pages, set series/chapter metadata, and pack them into `.cbz` or `.zip` archives directly in the browser.
- **Lossless Packaging + `ComicInfo.xml`** — Uses `STORE` mode (no image re-compression) and embeds `ComicInfo.xml` metadata for automatic organization in readers like **Mihon**, **Paperback**, **Panels**, **YACReader**, **ReadEra**, and **Kavita**.
- **Single or Per-Chapter Export** — Download all selected chapters merged into one archive (`Series_Ch1-50.cbz`) or as individual chapter files.
- **Built-in Offline Reader** — Preview any chapter before saving in **Paged (Manga)** or **Vertical Scroll (Webtoon)** mode with keyboard navigation (`←`, `→`, `Space`, `Esc`).
- **Dark & Light Themes** — Persistent theme preference and download history stored locally in `localStorage`.
- **Bundled Sample Series** — Includes **Ashen Horizon** (120 sample chapters with original artwork) to test unlimited selection, the reader, and real CBZ export right away.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, JSZip
- **Backend:** Node.js (Express 4), Cheerio, JSZip
- **Tests:** Node built-in test runner (`node:test`) via `tsx`

---

## Getting Started

### Prerequisites

- **Node.js** `>= 22` (required to run `server.ts` natively with `node server.ts` in production)
- **npm**

### Install & Run Locally

```bash
# Install dependencies
npm install

# Start development server (Express + Vite middleware on http://localhost:3000)
npm run dev
```

### Production Build & Start

```bash
# Build frontend assets into dist/
npm run build

# Start production server
NODE_ENV=production npm start
```

### Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts Express + Vite dev server on port `3000` |
| `npm run build` | Compiles the frontend bundle into `dist/` |
| `npm start` | Runs `node server.ts` (serves `/api/*` and `dist/` in production) |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`) |
| `npm run clean` | Removes `dist/` and `server.js` |

### Running Tests

```bash
npx --yes tsx --test src/utils/mangaUtils.test.ts
```

---

## Environment Variables

Optional environment variables can be configured in your host environment (see `.env.example`):

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `PORT` | `3000` | HTTP port the server listens on |
| `NODE_ENV` | — | Set to `production` to serve built assets from `dist/` |

---

## Project Structure

```text
├── server.ts                  # Express + Vite entry point & CBZ export API
├── server/
│   ├── parsers.ts             # MangaDex public API & HTML chapter parser
│   └── safeFetch.ts           # SSRF-safe fetcher, timeouts, size caps & sanitizers
├── src/
│   ├── App.tsx                # Main app shell, state, API calls & localStorage sync
│   ├── components/
│   │   ├── Header.tsx         # 3-zone top bar with theme toggle & downloads drawer trigger
│   │   ├── HeroSection.tsx    # URL / MangaDex search / Local Files workbench
│   │   ├── LocalPackerPanel.tsx # Drag-and-drop browser-local CBZ/ZIP packer
│   │   ├── ChapterWorkspace.tsx # Unlimited range picker, filters & chapter table
│   │   ├── ReaderModal.tsx    # Paged & vertical scroll offline chapter reader
│   │   ├── DownloadsDrawer.tsx # Live packing progress & persistent history drawer
│   │   └── LandingSections.tsx # Reader apps, How It Works, FAQ, Guides & Footer
│   ├── data/content.ts        # Bundled sample series, reader apps, FAQ & guides
│   ├── types/manga.ts         # Shared TypeScript interfaces
│   └── utils/
│       ├── cbzPacker.ts       # Browser-side JSZip archive builder
│       ├── mangaUtils.ts      # Pure filtering, range selection & XML helpers
│       └── mangaUtils.test.ts # Unit tests (node:test)
└── .env.example
```

---

## API Endpoints

- `GET /api/health` — Health check endpoint (`{ ok: true }`)
- `GET /api/search?q=<title>` — Search the public MangaDex catalog
- `POST /api/parse` — Parse a MangaDex series URL or public HTML series page
- `POST /api/chapter-pages` — Resolve readable image URLs for a chapter
- `GET /api/proxy-image?url=<url>` — Safe image proxy for covers and reader previews
- `POST /api/download-cbz` — Fetch chapter images concurrently and stream a `.cbz`/`.zip` archive with `ComicInfo.xml`

---

## Built-in Safeguards

- Remote requests only allow `http://` and `https://` URLs with no embedded credentials.
- DNS resolution and redirect hops block loopback, private, link-local, multicast, and cloud metadata IP ranges.
- All remote fetches enforce strict timeouts, content-type checks, and response byte limits.
- Archive filenames, ZIP entry paths, and `ComicInfo.xml` fields are sanitized and XML-escaped.

---

## Notes

- MangaPack does **not** host copyrighted content. Download only from permitted sources or pack your own local image files.
- Websites protected by logins, paywalls, bot challenges, or heavy client-side rendering may fail to parse directly; use **MangaDex Search** or the **Local Files** packer in those cases.

## License

Apache-2.0
