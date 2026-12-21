// Geometría de parcelas INSPIRE (GML 3.2) y matemáticas geográficas. Funciones puras (sin red ni DOM).
// Formato verificado con respuestas reales del WFS del Catastro (19/12/2026): posList en orden LATITUD LONGITUD (EPSG:4326).
// Internamente se trabaja en [lon, lat].
import { parseRc } from './rc';

export type LonLat = [number, number];
export interface Parcel {
  refcat: string; areaM2: number | null;
  /** Anillo exterior de cada parte (MultiSurface), en [lon, lat]. */
  outer: LonLat[][];
  /** Huecos (anillos interiores). */
  holes: LonLat[][];
  referencePoint: LonLat | null; label: string | null; beginLifespan: string | null;
}
export interface ParcelSet { parcels: Parcel[]; timeStamp: string | null; numberMatched: number | null; numberReturned: number | null; exception: string | null }

const unesc = (s: string) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const tag = (xml: string, name: string) => xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>\\s*([^<]*?)\\s*</${name}>`))?.[1] ?? null;

export function parsePosList(txt: string): LonLat[] | null {
  const n = txt.trim().split(/\s+/).map(Number);
  if (n.length < 8 || n.length % 2 !== 0 || n.some((v) => !Number.isFinite(v))) return null;
  const out: LonLat[] = [];
  for (let i = 0; i < n.length; i += 2) {
    const lat = n[i], lon = n[i + 1];
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
    out.push([lon, lat]);
  }
  return out;
}

/** Lee una respuesta GetFeature de CadastralParcel. Nunca lanza: lo que no entiende se omite y se informa en `exception`. */
export function parseParcels(xml: string): ParcelSet {
  const exception = /<ExceptionReport/.test(xml) ? (xml.match(/<ExceptionText>\s*(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?\s*<\/ExceptionText>/)?.[1]?.trim() ?? 'ExceptionReport') : null;
  const head = xml.match(/<FeatureCollection[^>]*>/)?.[0] ?? '';
  const attr = (n: string) => { const v = head.match(new RegExp(`${n}="(\\d+)"`))?.[1]; return v === undefined ? null : Number(v); };
  const timeStamp = head.match(/timeStamp="([^"]+)"/)?.[1] ?? null;
  const parcels: Parcel[] = [];
  for (const m of xml.matchAll(/<cp:CadastralParcel\b[\s\S]*?<\/cp:CadastralParcel>/g)) {
    const b = m[0];
    const refcat = (tag(b, 'cp:nationalCadastralReference') ?? '').toUpperCase();
    if (!parseRc(refcat).ok || refcat.length !== 14) continue;
    const outer: LonLat[][] = []; const holes: LonLat[][] = [];
    for (const e of b.matchAll(/<gml:exterior>[\s\S]*?<gml:posList[^>]*>([^<]*)<\/gml:posList>/g)) { const r = parsePosList(e[1]); if (r) outer.push(r); }
    for (const e of b.matchAll(/<gml:interior>[\s\S]*?<gml:posList[^>]*>([^<]*)<\/gml:posList>/g)) { const r = parsePosList(e[1]); if (r) holes.push(r); }
    if (!outer.length) continue;
    const a = Number(tag(b, 'cp:areaValue')); const pos = tag(b, 'gml:pos');
    const pp = pos ? parsePosList(`${pos} ${pos} ${pos + ' ' + pos}`)?.[0] ?? null : null;
    parcels.push({ refcat, areaM2: Number.isFinite(a) ? a : null, outer, holes, referencePoint: pp, label: tag(b, 'cp:label'), beginLifespan: tag(b, 'cp:beginLifespanVersion') });
  }
  return { parcels, timeStamp, numberMatched: attr('numberMatched'), numberReturned: attr('numberReturned'), exception: exception ? unesc(exception) : null };
}

// ---------- Geometría ----------
const R = 6371008.8;
const rad = (d: number) => (d * Math.PI) / 180;
export function haversineM(a: LonLat, b: LonLat): number {
  const dLat = rad(b[1] - a[1]), dLon = rad(b[0] - a[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
/** Ray casting. Los puntos sobre el borde pueden caer a cualquier lado: usa distanceToRingM para tratarlos. */
export function pointInRing(p: LonLat, ring: LonLat[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
export function pointInParcel(p: LonLat, parcel: Parcel): boolean {
  return parcel.outer.some((r) => pointInRing(p, r)) && !parcel.holes.some((h) => pointInRing(p, h));
}
/** Proyección local plana (metros) alrededor de un punto: suficiente para distancias de decenas de metros. */
const toLocal = (p: LonLat, o: LonLat): [number, number] => [rad(p[0] - o[0]) * R * Math.cos(rad(o[1])), rad(p[1] - o[1]) * R];
export function distanceToRingM(p: LonLat, ring: LonLat[]): number {
  let best = Infinity; const q = toLocal(p, p); // (0,0)
  for (let i = 0; i < ring.length - 1; i++) {
    const a = toLocal(ring[i], p), b = toLocal(ring[i + 1], p);
    const dx = b[0] - a[0], dy = b[1] - a[1]; const l2 = dx * dx + dy * dy;
    const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l2));
    best = Math.min(best, Math.hypot(a[0] + t * dx - q[0], a[1] + t * dy - q[1]));
  }
  return best;
}
export const distanceToParcelM = (p: LonLat, parcel: Parcel): number => Math.min(...parcel.outer.map((r) => distanceToRingM(p, r)));
export function ringAreaM2(ring: LonLat[]): number {
  if (ring.length < 4) return 0; const o = ring[0]; let s = 0;
  for (let i = 0; i < ring.length - 1; i++) { const a = toLocal(ring[i], o), b = toLocal(ring[i + 1], o); s += a[0] * b[1] - b[0] * a[1]; }
  return Math.abs(s) / 2;
}
/** Superficie gráfica calculada desde la geometría (no es la superficie registral ni la construida). */
export const parcelGraphicAreaM2 = (p: Parcel): number => Math.max(0, p.outer.reduce((s, r) => s + ringAreaM2(r), 0) - p.holes.reduce((s, r) => s + ringAreaM2(r), 0));
export function centroid(p: Parcel): LonLat {
  const pts = p.outer.flat(); const n = Math.max(1, pts.length - p.outer.length);
  let x = 0, y = 0; for (const r of p.outer) for (let i = 0; i < r.length - 1; i++) { x += r[i][0]; y += r[i][1]; }
  return [x / n, y / n];
}
export function bboxAround(c: LonLat, radiusM: number): { minLon: number; minLat: number; maxLon: number; maxLat: number } {
  const dLat = (radiusM / R) * (180 / Math.PI), dLon = dLat / Math.cos(rad(c[1]));
  return { minLon: c[0] - dLon, minLat: c[1] - dLat, maxLon: c[0] + dLon, maxLat: c[1] + dLat };
}
/** Parcelas que comparten borde (distancia entre geometrías ≤ tolMetros) con la indicada. */
export function adjacentParcels(target: Parcel, all: Parcel[], tolM = 0.5): Parcel[] {
  return all.filter((o) => o.refcat !== target.refcat && target.outer.some((r) => r.some((v) => distanceToParcelM(v, o) <= tolM)));
}
