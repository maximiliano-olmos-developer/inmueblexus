// Connector for the BOE auctions portal (subastas.boe.es). It reads the same public pages a person sees:
// ver=1 (general information) and ver=3 (bienes, one request per lot). No API key; the portal has no official API.
// NOT verified against the live portal from the build environment (see scripts/check-boe.sh and documentation/DATA_SOURCES.md).
import { boeField, type AuctionRecord } from '../core/auction';
import { auctionTabUrl, extractPageInPage, parseBienes, parseGeneral, type BoeGeneral, type BoeLot, type BoeRef, type PageRead } from '../core/boe';
import type { Evidence } from '../core/evidence';
import type { SourceQuery } from '../core/property';
import { SourceError } from './errors';

export const BOE_SOURCE_ID = 'boe-subastas';
const TIMEOUT_MS = 20_000;
const MAX_BYTES = 3_000_000;
const MAX_LOTS = 25;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface AuctionLoad { ref: BoeRef; general: BoeGeneral | null; lots: BoeLot[]; queries: SourceQuery[]; at: string; notes: string[]; viaTab: boolean }

/** UTF-8 first; if the page declares ISO-8859-1 / windows-1252 (header or meta) and UTF-8 produced replacement characters, decode as latin1. */
export function decodeHtml(buf: ArrayBuffer, contentType: string | null): string {
  const utf8 = new TextDecoder('utf-8').decode(buf);
  const declared = /charset\s*=\s*["']?([\w-]+)/i.exec(contentType ?? '')?.[1] ?? /<meta[^>]+charset\s*=\s*["']?([\w-]+)/i.exec(utf8.slice(0, 4000))?.[1] ?? '';
  if (/iso-8859-1|latin1|windows-1252/i.test(declared) && utf8.includes('\uFFFD')) return new TextDecoder('windows-1252').decode(buf);
  return utf8;
}

export class BoeSubastasProvider {
  constructor(
    private fetchImpl: typeof fetch = (...a) => fetch(...a),
    private now: () => Date = () => new Date(),
    private parseHtml: (html: string) => Document = (h) => new DOMParser().parseFromString(h, 'text/html'),
    private pauseMs = 250,
  ) {}

  private async page(url: string, queries: SourceQuery[]): Promise<PageRead> {
    const at = this.now().toISOString(); const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    const fail = (kind: ConstructorParameters<typeof SourceError>[0], status?: number): never => {
      queries.push({ sourceId: BOE_SOURCE_ID, url, at, ok: false, error: status ? `http_${status}` : kind });
      throw new SourceError(kind, status);
    };
    try {
      const res = await this.fetchImpl(url, { headers: { Accept: 'text/html' }, signal: ctrl.signal, credentials: 'omit' });
      if (res.status === 429) return fail('rate_limit', 429);
      if (!res.ok) return fail('http', res.status);
      const buf = await res.arrayBuffer();
      if (buf.byteLength > MAX_BYTES) return fail('parse');
      const read = extractPageInPage(this.parseHtml(decodeHtml(buf, res.headers.get('content-type'))));
      queries.push({ sourceId: BOE_SOURCE_ID, url, at, ok: true });
      return read;
    } catch (e) {
      if (e instanceof SourceError) throw e;
      return fail((e as Error)?.name === 'AbortError' ? 'timeout' : 'network');
    } finally { clearTimeout(t); }
  }

  /** Loads an auction from the portal. Throws SourceError (with `queries` attached) when not even one lot could be read. */
  async loadAuction(ref: BoeRef): Promise<AuctionLoad> {
    if (ref.kind !== 'subasta') throw new SourceError('invalid_input');
    const queries: SourceQuery[] = []; const notes: string[] = []; const at = this.now().toISOString();
    let general: BoeGeneral | null = null; let lots: BoeLot[] = [];
    try { general = parseGeneral(await this.page(auctionTabUrl(ref.id, 1), queries)); } catch { notes.push('No se pudo leer la pestaña de información general (valor, depósito, fechas).'); }
    try {
      const first = await this.page(auctionTabUrl(ref.id, 3, ref.lot), queries);
      const nums = first.lotLinks.length > 1 && !ref.lot ? first.lotLinks.slice(0, MAX_LOTS) : [];
      if (first.lotLinks.length > MAX_LOTS && !ref.lot) notes.push(`La subasta tiene más de ${MAX_LOTS} lotes: se leen solo los primeros ${MAX_LOTS}.`);
      if (nums.length) {
        for (const n of nums) {
          try { await sleep(this.pauseMs); lots.push(...parseBienes(await this.page(auctionTabUrl(ref.id, 3, n), queries), n)); }
          catch { notes.push(`No se pudo leer el lote ${n}.`); }
        }
      } else lots = parseBienes(first, ref.lot ?? first.lotLinks[0] ?? null);
    } catch (e) {
      if (!lots.length) throw Object.assign(e instanceof SourceError ? e : new SourceError('network'), { queries });
    }
    lots = lots.map((l, i) => ({ ...l, index: i }));
    if (!lots.length) throw Object.assign(new SourceError('parse', undefined, 'sin bienes'), { queries });
    return { ref, general, lots, queries, at, notes, viaTab: false };
  }

  /** Same result from pages already read inside the user's tab (fallback when the portal cannot be fetched). */
  fromTab(ref: BoeRef, read: PageRead, queries: SourceQuery[] = []): AuctionLoad {
    const lots = parseBienes(read, ref.lot).map((l, i) => ({ ...l, index: i }));
    const general = parseGeneral(read);
    const hasGeneral = Object.entries(general).some(([k, v]) => k !== 'status' && v !== null);
    return { ref, general: hasGeneral ? general : null, lots, queries, at: this.now().toISOString(), notes: [], viaTab: true };
  }
}

/** Builds the record stored with the expediente for one lot. */
export function auctionRecord(load: AuctionLoad, lotIdx: number): AuctionRecord {
  const lot = load.lots[lotIdx]; const g = load.general;
  // In multi-lot auctions the general tab does not describe one lot, so its money fields are only used for single-lot auctions.
  const one = load.lots.length === 1 && !((g?.lotCount ?? 1) > 1); const url = load.queries.find((q) => q.ok)?.url ?? load.ref.url;
  const ev: Evidence = { sourceId: BOE_SOURCE_ID, sourceName: 'BOE · Portal de Subastas', url, queriedAt: load.at, dataUpdatedAt: null };
  const f = <T,>(v: T | null | undefined) => boeField(v, ev);
  return {
    id: load.ref.id, url: load.ref.url, lot: lot.lotNumber, lotCount: g?.lotCount ?? (load.lots.length > 1 ? load.lots.length : null), rcCount: lot.rcs.length,
    assetType: f(lot.assetType), type: f(g?.type), status: f(g?.status), start: f(g?.start), end: f(g?.end),
    valor: f(lot.valor ?? (one ? g?.valor : null)), tasacion: f(one ? g?.tasacion : null), deposit: f(one ? g?.deposit : null), claimed: f(g?.claimed), step: f(one ? g?.step : null), minBid: f(one ? g?.minBid : null),
    description: f(lot.description), address: f(lot.address), locality: f(lot.locality), province: f(lot.province), postalCode: f(lot.postalCode),
    cargas: f(lot.cargas), possession: f(lot.possession), finca: f(lot.finca ?? lot.idufir), announcement: f(g?.announcement),
  };
}
