// Turns a place name (taken from the listing title) into an approximate location with the IGN's CartoCiudad geocoder.
// A locality is NOT precise enough to estimate a parcel: the result is only used to orient the user on the map.
// The response format was written from memory and is NOT verified: the parser is tolerant and returns null instead of guessing.
import { inSpain } from '../core/listingGeo';
import type { Coordinates, SourceQuery } from '../core/property';
import { SourceError } from './errors';

export const CARTOCIUDAD_ORIGIN = 'https://www.cartociudad.es';
export const GEOCODER_SOURCE_ID = 'cartociudad';
export const geocodeUrl = (q: string) => `${CARTOCIUDAD_ORIGIN}/geocoder/api/geocoder/candidates?q=${encodeURIComponent(q)}&limit=3`;

const numOf = (v: unknown): number | null => { const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v.replace(',', '.')) : NaN; return Number.isFinite(n) ? n : null; };

/** Looks for the first object (depth <= 4) with a latitude and a longitude that fall in Spain. */
export function parseGeocode(json: unknown): { coords: Coordinates; label: string | null } | null {
  const visit = (n: unknown, depth: number): { coords: Coordinates; label: string | null } | null => {
    if (!n || typeof n !== 'object' || depth > 4) return null;
    if (Array.isArray(n)) { for (const x of n.slice(0, 10)) { const r = visit(x, depth + 1); if (r) return r; } return null; }
    const o = n as Record<string, unknown>;
    const lat = numOf(o.lat ?? o.latitude ?? o.latitud); const lon = numOf(o.lng ?? o.lon ?? o.long ?? o.longitude ?? o.longitud);
    if (lat !== null && lon !== null && inSpain({ lat, lon })) {
      const label = [o.address, o.title, o.name].find((x) => typeof x === 'string' && x.trim());
      return { coords: { lat, lon }, label: typeof label === 'string' ? label.trim().slice(0, 160) : null };
    }
    for (const v of Object.values(o)) { const r = visit(v, depth + 1); if (r) return r; }
    return null;
  };
  return visit(json, 0);
}

export async function geocodePlace(place: string, fetchImpl: typeof fetch = (...a) => fetch(...a), now: () => Date = () => new Date()): Promise<{ coords: Coordinates; label: string | null; query: SourceQuery } | null> {
  const url = geocodeUrl(place); const at = now().toISOString();
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 15_000);
  try {
    const res = await fetchImpl(url, { headers: { Accept: 'application/json' }, signal: ctrl.signal });
    if (!res.ok) throw Object.assign(new SourceError('http', res.status), { queries: [{ sourceId: GEOCODER_SOURCE_ID, url, at, ok: false, error: `http_${res.status}` }] });
    let json: unknown; try { json = await res.json(); } catch { throw Object.assign(new SourceError('parse'), { queries: [{ sourceId: GEOCODER_SOURCE_ID, url, at, ok: false, error: 'parse' }] }); }
    const r = parseGeocode(json);
    return r ? { ...r, query: { sourceId: GEOCODER_SOURCE_ID, url, at, ok: true } } : null;
  } catch (e) {
    if (e instanceof SourceError) throw e;
    throw Object.assign(new SourceError((e as Error)?.name === 'AbortError' ? 'timeout' : 'network'), { queries: [{ sourceId: GEOCODER_SOURCE_ID, url, at, ok: false, error: 'network' }] });
  } finally { clearTimeout(t); }
}

// ---- Candidatos (v0.8.0): formato verificado con una respuesta real de CartoCiudad del 19/12/2026 (lista de objetos con lat, lng, muni, province, postalCode, type y refCatastral en los portales).
export interface GeoCandidate { label: string; type: string | null; municipality: string | null; province: string | null; postalCode: string | null; lat: number; lon: number; refCatastral: string | null }
export function parseCandidates(json: unknown): GeoCandidate[] {
  if (!Array.isArray(json)) return [];
  const out: GeoCandidate[] = [];
  for (const o of json.slice(0, 15) as Record<string, unknown>[]) {
    if (!o || typeof o !== 'object') continue;
    const lat = numOf(o.lat), lon = numOf(o.lng ?? o.lon); if (lat === null || lon === null || !inSpain({ lat, lon })) continue;
    const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 160) : null);
    const rc = typeof o.refCatastral === 'string' && /^[0-9A-Za-z]{14}$/.test(o.refCatastral) ? o.refCatastral.toUpperCase() : null;
    out.push({ label: str(o.address) ?? [str(o.muni), str(o.province)].filter(Boolean).join(', '), type: str(o.type), municipality: str(o.muni), province: str(o.province), postalCode: str(o.postalCode), lat, lon, refCatastral: rc });
  }
  return out;
}
export const candidatesUrl = (q: string, limit = 8) => `${CARTOCIUDAD_ORIGIN}/geocoder/api/geocoder/candidates?q=${encodeURIComponent(q)}&limit=${limit}`;
export async function geocodeCandidates(q: string, fetchImpl: typeof fetch = (...a) => fetch(...a), now: () => Date = () => new Date()): Promise<{ candidates: GeoCandidate[]; query: SourceQuery }> {
  const url = candidatesUrl(q); const at = now().toISOString(); const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 15_000);
  try {
    const res = await fetchImpl(url, { headers: { Accept: 'application/json' }, signal: ctrl.signal });
    if (!res.ok) throw Object.assign(new SourceError('http', res.status), { queries: [{ sourceId: GEOCODER_SOURCE_ID, url, at, ok: false, error: `http_${res.status}` }] });
    let json: unknown; try { json = await res.json(); } catch { throw Object.assign(new SourceError('parse'), { queries: [{ sourceId: GEOCODER_SOURCE_ID, url, at, ok: false, error: 'parse' }] }); }
    return { candidates: parseCandidates(json), query: { sourceId: GEOCODER_SOURCE_ID, url, at, ok: true } };
  } catch (e) {
    if (e instanceof SourceError) throw e;
    throw Object.assign(new SourceError((e as Error)?.name === 'AbortError' ? 'timeout' : 'network'), { queries: [{ sourceId: GEOCODER_SOURCE_ID, url, at, ok: false, error: 'network' }] });
  } finally { clearTimeout(t); }
}
