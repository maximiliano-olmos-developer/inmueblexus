// Map maths and service URLs for the parcel map. Pure functions (no DOM, no network).
// Layer names, parameters and the response format of the services were written from memory and are NOT verified
// against the live services: the map shows visible warnings when tiles fail, and parseRccoor is tolerant on purpose.
import { normalizeRc, parseRc } from './rc';

export const TILE = 256;
const R = 6378137;
const ORIGIN = Math.PI * R;

export function clampLat(lat: number): number { return Math.max(-85.05112878, Math.min(85.05112878, lat)); }

export function lonLatToWorld(lon: number, lat: number, z: number): { x: number; y: number } {
  const scale = TILE * 2 ** z; const s = Math.sin((clampLat(lat) * Math.PI) / 180);
  return { x: ((lon + 180) / 360) * scale, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * scale };
}
export function worldToLonLat(x: number, y: number, z: number): { lon: number; lat: number } {
  const scale = TILE * 2 ** z; const n = Math.PI - (2 * Math.PI * y) / scale;
  return { lon: (x / scale) * 360 - 180, lat: (180 / Math.PI) * Math.atan(Math.sinh(n)) };
}
export function tileBounds4326(x: number, y: number, z: number) {
  const nw = worldToLonLat(x * TILE, y * TILE, z); const se = worldToLonLat((x + 1) * TILE, (y + 1) * TILE, z);
  return { minLon: nw.lon, maxLat: nw.lat, maxLon: se.lon, minLat: se.lat };
}
export function tileBounds3857(x: number, y: number, z: number) {
  const size = (2 * ORIGIN) / 2 ** z; const minX = -ORIGIN + x * size; const maxY = ORIGIN - y * size;
  return { minX, minY: maxY - size, maxX: minX + size, maxY };
}

export interface WmsLayer { id: 'catastro' | 'pnoa'; base: string; layers: string; srs: 'EPSG:4326' | 'EPSG:3857'; format: 'image/png' | 'image/jpeg'; transparent: boolean }

export const CATASTRO_PARCELS: WmsLayer = { id: 'catastro', base: 'https://ovc.catastro.meh.es/Cartografia/WMS/ServidorWMS.aspx', layers: 'Catastro', srs: 'EPSG:4326', format: 'image/png', transparent: true };
export const PNOA_BASE: WmsLayer = { id: 'pnoa', base: 'https://www.ign.es/wms-inspire/pnoa-ma', layers: 'OI.OrthoimageCoverage', srs: 'EPSG:3857', format: 'image/jpeg', transparent: false };
export const MAP_ATTRIBUTION = 'Parcelas: Dirección General del Catastro. Ortofoto: Instituto Geográfico Nacional (PNOA).';

export function wmsTileUrl(l: WmsLayer, x: number, y: number, z: number): string {
  let bbox: number[]; let dec: number;
  if (l.srs === 'EPSG:3857') { const b = tileBounds3857(x, y, z); bbox = [b.minX, b.minY, b.maxX, b.maxY]; dec = 3; }
  else { const b = tileBounds4326(x, y, z); bbox = [b.minLon, b.minLat, b.maxLon, b.maxLat]; dec = 7; }
  const p = new URLSearchParams({ SERVICE: 'WMS', REQUEST: 'GetMap', VERSION: '1.1.1', LAYERS: l.layers, STYLES: '', SRS: l.srs,
    BBOX: bbox.map((n) => n.toFixed(dec)).join(','), WIDTH: String(TILE), HEIGHT: String(TILE), FORMAT: l.format, TRANSPARENT: l.transparent ? 'TRUE' : 'FALSE' });
  return `${l.base}?${p.toString()}`;
}

export const RCCOOR_URL = 'https://ovc.catastro.meh.es/ovcservweb/OVCSWLocalizacionRC/OVCCoordenadas.asmx/Consulta_RCCOOR';
export function rccoorUrl(lon: number, lat: number): string {
  return `${RCCOOR_URL}?SRS=EPSG:4326&Coordenada_X=${lon.toFixed(7)}&Coordenada_Y=${lat.toFixed(7)}`;
}

export type RccoorResult = { ok: true; rc14: string; address: string | null } | { ok: false; reason: 'none' | 'error'; detail: string | null };

/** Tolerant parser: looks for the tags it needs instead of depending on the whole document structure. */
export function parseRccoor(xml: string): RccoorResult {
  const tag = (name: string) => xml.match(new RegExp(`<${name}>\\s*([^<]*?)\\s*</${name}>`, 'i'))?.[1] ?? null;
  const pc1 = tag('pc1'); const pc2 = tag('pc2');
  if (pc1 && pc2) {
    const rc = normalizeRc(pc1 + pc2);
    if (rc.length === 14 && parseRc(rc).ok) return { ok: true, rc14: rc, address: tag('ldt') || null };
  }
  const des = tag('des');
  if (des) return { ok: false, reason: 'error', detail: des };
  return { ok: false, reason: 'none', detail: null };
}
