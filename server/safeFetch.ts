import dns from 'node:dns/promises';
import net from 'node:net';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'metadata.google.internal',
  'metadata.internal',
  'kubernetes.default.svc',
]);

export function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.replace(/^\[|\]$/g, '').toLowerCase();

  // IPv4-mapped IPv6 addresses (e.g. ::ffff:127.0.0.1)
  if (clean.startsWith('::ffff:')) {
    const mapped = clean.slice(7);
    if (net.isIPv4(mapped)) {
      return isPrivateOrReservedIp(mapped);
    }
  }

  if (net.isIPv4(clean)) {
    const parts = clean.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // Multicast & reserved
    return false;
  }

  if (net.isIPv6(clean)) {
    if (clean === '::' || clean === '::1') return true;
    if (clean.startsWith('fc') || clean.startsWith('fd')) return true; // ULA
    if (clean.startsWith('fe80') || clean.startsWith('fe9') || clean.startsWith('fea') || clean.startsWith('feb')) {
      return true; // Link-local
    }
    if (clean.startsWith('ff')) return true; // Multicast
    return false;
  }

  return true;
}

export async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Please enter a valid URL starting with http:// or https://');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are allowed.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('URLs containing embedded credentials are not allowed.');
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!hostname || BLOCKED_HOSTNAMES.has(hostname) || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
    throw new Error('Access to local or internal hosts is blocked.');
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new Error('Access to private or reserved IP addresses is blocked.');
    }
    return parsed;
  }

  let records: Array<{ address: string }>;
  try {
    records = await dns.lookup(hostname, { all: true });
  } catch {
    throw new Error(`Could not resolve hostname "${hostname}".`);
  }

  if (!records.length) {
    throw new Error(`No DNS records found for "${hostname}".`);
  }

  for (const rec of records) {
    if (isPrivateOrReservedIp(rec.address)) {
      throw new Error('Destination resolves to a blocked private or internal network address.');
    }
  }

  return parsed;
}

export interface SafeFetchOptions {
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
  headers?: Record<string, string>;
  allowedContentTypes?: string[];
}

export interface SafeFetchResult {
  finalUrl: string;
  contentType: string;
  status: number;
  buffer: Buffer;
}

export async function safeFetch(rawUrl: string, options: SafeFetchOptions = {}): Promise<SafeFetchResult> {
  const timeoutMs = options.timeoutMs ?? 12_000;
  const maxBytes = options.maxBytes ?? 15 * 1024 * 1024;
  const maxRedirects = options.maxRedirects ?? 3;

  let currentUrl = rawUrl;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const validated = await assertSafePublicUrl(currentUrl);
    const res = await fetch(validated.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        'User-Agent': 'MangaPack/1.0 (https://mangapack.local; personal offline reader tool)',
        Accept: options.allowedContentTypes?.join(', ') ?? '*/*',
        ...options.headers,
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) {
        throw new Error(`Redirect response (${res.status}) missing Location header.`);
      }
      if (hop === maxRedirects) {
        throw new Error('Too many redirects while fetching the URL.');
      }
      currentUrl = new URL(location, validated.toString()).toString();
      continue;
    }

    if (!res.ok) {
      throw new Error(`Remote server returned HTTP ${res.status} for ${validated.hostname}.`);
    }

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (options.allowedContentTypes?.length) {
      const ok = options.allowedContentTypes.some((prefix) => contentType.includes(prefix));
      if (!ok) {
        throw new Error(`Unexpected content type "${contentType || 'unknown'}" from remote host.`);
      }
    }

    const contentLength = Number(res.headers.get('content-length') || 0);
    if (contentLength > maxBytes) {
      throw new Error(`Remote file exceeds the ${(maxBytes / 1024 / 1024).toFixed(0)} MB safety limit.`);
    }

    const reader = res.body?.getReader();
    if (!reader) {
      return {
        finalUrl: validated.toString(),
        contentType,
        status: res.status,
        buffer: Buffer.alloc(0),
      };
    }

    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel();
          throw new Error(`Remote response exceeded the ${(maxBytes / 1024 / 1024).toFixed(0)} MB safety limit.`);
        }
        chunks.push(value);
      }
    }

    return {
      finalUrl: validated.toString(),
      contentType,
      status: res.status,
      buffer: Buffer.concat(chunks),
    };
  }

  throw new Error('Failed to fetch URL within redirect limit.');
}

export function sanitizeFilenameSegment(input: string, fallback = 'manga'): string {
  const cleaned = input
    .normalize('NFKD')
    .replace(/[^\w\s.\-()]/g, '')
    .replace(/\.{2,}/g, '.')
    .replace(/\s+/g, '_')
    .replace(/^[_.-]+|[_.-]+$/g, '')
    .slice(0, 80);
  return cleaned || fallback;
}

export function guessImageExtension(contentType: string, urlStr: string): string {
  if (contentType.includes('image/png')) return 'png';
  if (contentType.includes('image/webp')) return 'webp';
  if (contentType.includes('image/gif')) return 'gif';
  if (contentType.includes('image/avif')) return 'avif';
  if (contentType.includes('image/jpeg') || contentType.includes('image/jpg')) return 'jpg';

  try {
    const pathname = new URL(urlStr).pathname.toLowerCase();
    const match = pathname.match(/\.(jpg|jpeg|png|webp|gif|avif)$/);
    if (match) {
      return match[1] === 'jpeg' ? 'jpg' : match[1];
    }
  } catch {
    // ignore
  }
  return 'jpg';
}
