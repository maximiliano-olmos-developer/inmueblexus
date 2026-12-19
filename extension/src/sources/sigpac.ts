// SIGPAC connector: WMS GetFeatureInfo sobre la capa de recintos. Probado con respuestas reales (19/12/2026), no verificado en Chrome.
// El servicio falla a ratos con «502 Proxy Error»: se reintenta con espera creciente y, si sigue fallando, se informa sin inventar datos.
import { official, type Field } from '../core/evidence';
import type { Coordinates, SourceQuery } from '../core/property';
import { parseSigpacJson, type SigpacRecinto } from '../core/sigpac';
import { SourceError } from './errors';

export const SIGPAC_ORIGIN = 'https://wms.mapa.gob.es';
export const SIGPAC_URL = `${SIGPAC_ORIGIN}/sigpac/ows`; // OnlineResource que declara el propio GetCapabilities
export const SIGPAC_LAYER = 'AU.Sigpac:recinto';
const TIMEOUT_MS = 20_000;

/** GetFeatureInfo URL for a point. WMS 1.3.0 with EPSG:4326 uses lat,lon axis order (verified against the live service). */
export function sigpacUrl(c: Coordinates, half = 0.0005): string {
  const q = new URLSearchParams({ SERVICE: 'WMS', VERSION: '1.3.0', REQUEST: 'GetFeatureInfo', LAYERS: SIGPAC_LAYER, QUERY_LAYERS: SIGPAC_LAYER, STYLES: '', CRS: 'EPSG:4326',
    BBOX: `${c.lat - half},${c.lon - half},${c.lat + half},${c.lon + half}`, WIDTH: '101', HEIGHT: '101', I: '50', J: '50', INFO_FORMAT: 'application/json', FEATURE_COUNT: '1' });
  return `${SIGPAC_URL}?${q}`;
}

export interface SigpacResult { field: Field<SigpacRecinto>; query: SourceQuery }
interface Opts { fetchImpl?: typeof fetch; retries?: number; delayMs?: number; now?: () => Date }
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function fetchSigpac(c: Coordinates, o: Opts = {}): Promise<SigpacResult> {
  if (!Number.isFinite(c?.lat) || !Number.isFinite(c?.lon)) throw new SourceError('invalid_input');
  const f = o.fetchImpl ?? fetch; const retries = o.retries ?? 4; const delay = o.delayMs ?? 1500;
  const url = sigpacUrl(c); const at = (o.now?.() ?? new Date()).toISOString();
  const fail = (e: SourceError) => Object.assign(e, { queries: [{ sourceId: 'sigpac', url, at, ok: false, error: e.kind + (e.status ? ` ${e.status}` : '') } satisfies SourceQuery] });
  let last: SourceError = new SourceError('network');
  for (let i = 1; i <= retries; i++) {
    try {
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), TIMEOUT_MS);
      let res: Response; try { res = await f(url, { signal: ctl.signal }); } finally { clearTimeout(to); }
      if ([502, 503, 504].includes(res.status)) { last = new SourceError('http', res.status); }
      else if (res.status === 429) throw fail(new SourceError('rate_limit', 429));
      else if (!res.ok) throw fail(new SourceError('http', res.status));
      else {
        let recinto: SigpacRecinto; try { recinto = parseSigpacJson(await res.text()); } catch (e) { throw fail(e instanceof SourceError ? e : new SourceError('parse')); }
        const query: SourceQuery = { sourceId: 'sigpac', url, at, ok: true };
        return { query, field: official(recinto, { sourceId: 'sigpac', sourceName: 'SIGPAC (Ministerio de Agricultura, Pesca y Alimentación)', url, queriedAt: at, dataUpdatedAt: null }) };
      }
    } catch (e) {
      if (e instanceof SourceError) throw e; // already final (4xx, parse…)
      last = new SourceError((e as { name?: string })?.name === 'AbortError' ? 'timeout' : 'network');
    }
    if (i < retries) await sleep(delay * i);
  }
  throw fail(last);
}
