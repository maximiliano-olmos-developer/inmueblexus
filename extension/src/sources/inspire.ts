// Conector Catastro INSPIRE · parcelas (WFS 2.0, wfsCP.aspx). Probado con respuestas reales del 19/12/2026 (Arrecife, Madrid, Vilalba):
// GetCapabilities, GetFeature por bbox (typenames=cp:CadastralParcel) y por referencia. EPSG:4326 con orden latitud,longitud.
// Edificios (BU) y direcciones (AD) NO usan typenames (el servicio responde «Parameter TYPENAMES not supported»): requieren consultas almacenadas y no están integrados.
import { bboxAround, parseParcels, type LonLat, type Parcel, type ParcelSet } from '../core/geometry';
import { parseRc } from '../core/rc';
import type { SourceQuery } from '../core/property';
import { SourceError } from './errors';

export const INSPIRE_CP_URL = 'https://ovc.catastro.meh.es/INSPIRE/wfsCP.aspx';
export const INSPIRE_SOURCE_ID = 'catastro-inspire-cp';
const TIMEOUT_MS = 20_000;
export const MAX_RADIUS_M = 300; // radio máximo por consulta: evita descargas enormes y respeta el servicio
export const MIN_INTERVAL_MS = 400;

export const bboxUrl = (c: LonLat, radiusM: number) => {
  const b = bboxAround(c, Math.min(MAX_RADIUS_M, Math.max(10, radiusM)));
  const q = new URLSearchParams({ service: 'wfs', version: '2.0.0', request: 'GetFeature', typenames: 'cp:CadastralParcel', srsname: 'urn:ogc:def:crs:EPSG::4326', bbox: `${b.minLat.toFixed(6)},${b.minLon.toFixed(6)},${b.maxLat.toFixed(6)},${b.maxLon.toFixed(6)},urn:ogc:def:crs:EPSG::4326` });
  return `${INSPIRE_CP_URL}?${q.toString()}`;
};
export const refcatUrl = (rc14: string) => `${INSPIRE_CP_URL}?${new URLSearchParams({ service: 'wfs', version: '2.0.0', request: 'GetFeature', STOREDQUERIE_ID: 'GetParcel', refcat: rc14, srsname: 'urn:ogc:def:crs:EPSG::4326' }).toString()}`;
export const neighbourUrl = (rc14: string) => `${INSPIRE_CP_URL}?${new URLSearchParams({ service: 'wfs', version: '2.0.0', request: 'GetFeature', STOREDQUERIE_ID: 'GetNeighbourParcel', refcat: rc14, srsname: 'urn:ogc:def:crs:EPSG::4326' }).toString()}`;
export const capabilitiesUrl = `${INSPIRE_CP_URL}?service=wfs&version=2.0.0&request=GetCapabilities`;

export interface InspireResult { set: ParcelSet; query: SourceQuery }
type F = typeof fetch;

export class InspireParcelProvider {
  private last = 0;
  constructor(private fetchImpl: F = (...a) => fetch(...a), private now: () => Date = () => new Date(), private sleep: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms))) {}

  validateConfiguration() { return { ok: true, problems: [] as string[] }; }
  getLimitations() { return ['Parcelas catastrales: no son viviendas en venta ni acreditan titularidad.', 'Precisión nominal de la escala de captura de la cartografía.', 'Consulta por bbox limitada a ' + MAX_RADIUS_M + ' m de radio.', 'Sin edificios (BU) ni direcciones (AD): requieren consultas almacenadas no integradas.'] as const; }
  async checkAvailability(): Promise<{ available: boolean; checkedAt: string; detail?: string }> {
    const checkedAt = this.now().toISOString();
    try { const r = await this.get(capabilitiesUrl); return { available: /WFS_Capabilities/.test(r.text) && !/ExceptionReport/.test(r.text), checkedAt }; }
    catch (e) { return { available: false, checkedAt, detail: e instanceof SourceError ? e.kind : 'network' }; }
  }
  async parcelsAround(c: LonLat, radiusM = 60): Promise<InspireResult> { return this.run(bboxUrl(c, radiusM)); }
  async byRefcat(raw: string): Promise<InspireResult> {
    const p = parseRc(raw); if (!p.ok) throw new SourceError('invalid_input');
    const r = await this.run(refcatUrl(p.rc.slice(0, 14)));
    if (!r.set.parcels.some((x) => x.refcat === p.rc.slice(0, 14))) throw Object.assign(new SourceError('not_found'), { queries: [r.query] });
    return r;
  }
  async neighbours(raw: string): Promise<InspireResult> {
    const p = parseRc(raw); if (!p.ok) throw new SourceError('invalid_input');
    return this.run(neighbourUrl(p.rc.slice(0, 14)));
  }

  private async run(url: string): Promise<InspireResult> {
    const at = this.now().toISOString();
    try {
      const { text } = await this.get(url);
      const set = parseParcels(text);
      if (set.exception) throw Object.assign(new SourceError('service_error', undefined, set.exception), { queries: [{ sourceId: INSPIRE_SOURCE_ID, url, at, ok: false, error: set.exception.slice(0, 120) }] });
      return { set, query: { sourceId: INSPIRE_SOURCE_ID, url, at, ok: true } };
    } catch (e) {
      if (e instanceof SourceError) throw (e as SourceError & { queries?: SourceQuery[] }).queries ? e : Object.assign(e, { queries: [{ sourceId: INSPIRE_SOURCE_ID, url, at, ok: false, error: e.kind }] });
      throw e;
    }
  }
  private async get(url: string): Promise<{ text: string }> {
    const wait = this.last + MIN_INTERVAL_MS - Date.now(); if (wait > 0) await this.sleep(wait); this.last = Date.now();
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await this.fetchImpl(url, { headers: { Accept: 'application/xml, text/xml' }, signal: ctrl.signal });
      if (res.status === 429) throw new SourceError('rate_limit', 429);
      if (!res.ok) throw new SourceError('http', res.status);
      return { text: await res.text() };
    } catch (e) {
      if (e instanceof SourceError) throw e;
      throw new SourceError((e as Error)?.name === 'AbortError' ? 'timeout' : 'network');
    } finally { clearTimeout(t); }
  }
}
export type { Parcel };
