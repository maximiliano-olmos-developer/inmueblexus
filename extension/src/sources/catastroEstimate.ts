// Estimates which parcel a listing refers to from its (approximate) coordinates, using the Catastro's own "reference by coordinates"
// service (Consulta_RCCOOR, already used by the map). The result is an ESTIMATE: it is never presented as the listing's reference.
import { parseRccoor, rccoorUrl } from '../core/geo';
import { samplePoints } from '../core/listingGeo';
import type { Coordinates, SourceQuery } from '../core/property';
import { SourceError } from './errors';

export interface ParcelEstimate { rc14: string; address: string | null; hits: number; atCenter: boolean }
export interface EstimateResult { estimates: ParcelEstimate[]; queries: SourceQuery[]; origin: Coordinates; radiusM: number }
const TIMEOUT_MS = 15_000;
export const SOURCE_ID = 'catastro-rccoor';

export async function estimateParcels(origin: Coordinates, fetchImpl: typeof fetch = (...a) => fetch(...a), now: () => Date = () => new Date(), radiusM = 25, max = 4): Promise<EstimateResult> {
  const queries: SourceQuery[] = []; const byRc = new Map<string, ParcelEstimate>(); let networkFailures = 0; let rateLimited = false;
  const pts = samplePoints(origin, radiusM);
  for (const { point, label } of pts) {
    const url = rccoorUrl(point.lon, point.lat); const at = now().toISOString();
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetchImpl(url, { headers: { Accept: 'application/xml, text/xml' }, signal: ctrl.signal });
      if (res.status === 429) { rateLimited = true; queries.push({ sourceId: SOURCE_ID, url, at, ok: false, error: 'rate_limit' }); break; }
      if (!res.ok) { queries.push({ sourceId: SOURCE_ID, url, at, ok: false, error: `http_${res.status}` }); continue; }
      const parsed = parseRccoor(await res.text());
      if (!parsed.ok) { queries.push({ sourceId: SOURCE_ID, url, at, ok: false, error: parsed.reason === 'error' ? (parsed.detail ?? 'service_error') : 'sin_parcela' }); continue; }
      queries.push({ sourceId: SOURCE_ID, url, at, ok: true });
      const cur = byRc.get(parsed.rc14);
      if (cur) { cur.hits += 1; cur.atCenter = cur.atCenter || label === 'centro'; if (!cur.address) cur.address = parsed.address; }
      else byRc.set(parsed.rc14, { rc14: parsed.rc14, address: parsed.address, hits: 1, atCenter: label === 'centro' });
    } catch { networkFailures += 1; queries.push({ sourceId: SOURCE_ID, url, at, ok: false, error: 'network' }); }
    finally { clearTimeout(t); }
  }
  if (byRc.size === 0 && rateLimited) throw Object.assign(new SourceError('rate_limit', 429), { queries });
  if (byRc.size === 0 && networkFailures === pts.length) throw Object.assign(new SourceError('network'), { queries });
  const estimates = [...byRc.values()].sort((a, b) => Number(b.atCenter) - Number(a.atCenter) || b.hits - a.hits).slice(0, max);
  return { estimates, queries, origin, radiusM };
}
