// Bank Radar: modelo de activo, clasificación con procedencia, filtros geográficos y deduplicación.
// Regla de oro: ningún activo figura como bancario, de SAREB, de fondo o de servicer sin una EVIDENCIA aportada (texto o URL).
// Sin evidencia, un anuncio es «anuncio sin verificar» y una subasta del BOE es «subasta pública».
import type { PropertyRecord } from './property';
import { haversineM, pointInRing, type LonLat } from './geometry';

export type AssetCategory = 'vivienda' | 'local' | 'terreno' | 'edificio' | 'garaje' | 'industrial' | 'otro';
export const CATEGORY_LABEL: Record<AssetCategory, string> = { vivienda: 'Vivienda', local: 'Local comercial', terreno: 'Terreno', edificio: 'Edificio', garaje: 'Garaje', industrial: 'Inmueble industrial', otro: 'Otro / sin clasificar' };
export type AssetOrigin = 'subasta_boe' | 'banco' | 'sareb' | 'fondo' | 'servicer' | 'anuncio' | 'sin_verificar';
export const ORIGIN_LABEL: Record<AssetOrigin, string> = { subasta_boe: 'Subasta pública (BOE)', banco: 'Activo bancario', sareb: 'Activo SAREB', fondo: 'Fondo de inversión', servicer: 'Servicer', anuncio: 'Inmueble anunciado (sin verificar procedencia)', sin_verificar: 'Registro pendiente de verificar' };
export const ORIGIN_COLOR: Record<AssetOrigin, string> = { subasta_boe: '#7c3aed', banco: '#1d4ed8', sareb: '#b91c1c', fondo: '#0e7490', servicer: '#b45309', anuncio: '#475569', sin_verificar: '#94a3b8' };
/** Orígenes que afirman quién comercializa o posee el activo: exigen evidencia. */
export const CLAIMING_ORIGINS: AssetOrigin[] = ['banco', 'sareb', 'fondo', 'servicer'];

export interface AssetTag { origin: AssetOrigin; seller: string | null; evidence: string; category?: AssetCategory; taggedAt: string }
export type PriceKind = 'anuncio' | 'valor_subasta' | 'declarado';
export interface RadarAsset {
  id: string; origin: AssetOrigin; category: AssetCategory; categoryKnown: boolean;
  seller: string | null; evidence: string | null;
  rc: string | null; rcEstimated: boolean; address: string | null; municipality: string | null; province: string | null; postalCode: string | null;
  lat: number | null; lon: number | null; price: number | null; priceKind: PriceKind | null; areaM2: number | null;
  sourceUrl: string | null; sourceName: string; consultedAt: string; rcVerified: boolean;
}

export function tagAsset(t: Omit<AssetTag, 'taggedAt'>, now = new Date().toISOString()): AssetTag {
  if (CLAIMING_ORIGINS.includes(t.origin) && t.evidence.trim().length < 8) throw new RangeError(`«${ORIGIN_LABEL[t.origin]}» exige una evidencia (enlace al anuncio o texto de la fuente).`);
  return { ...t, evidence: t.evidence.trim().slice(0, 500), seller: t.seller?.trim().slice(0, 120) || null, taggedAt: now };
}

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function categoryFromText(...texts: (string | null | undefined)[]): { category: AssetCategory; known: boolean } {
  const t = norm(texts.filter(Boolean).join(' | '));
  const has = (re: RegExp) => re.test(t);
  if (has(/\b(garaje|aparcamiento|plaza de (garaje|aparcamiento)|trastero)\b/)) return { category: 'garaje', known: true };
  if (has(/\b(industrial|nave|almacen|taller|fabrica)\b/)) return { category: 'industrial', known: true };
  if (has(/\b(suelo|solar|terreno|rustic|parcela|finca rustica|sin edificar)\b/)) return { category: 'terreno', known: true };
  if (has(/\b(edificio|bloque de viviendas)\b/)) return { category: 'edificio', known: true };
  if (has(/\b(local|comercial|oficina|despacho|hostel|hotel)\b/)) return { category: 'local', known: true };
  if (has(/\b(vivienda|residencial|piso|apartamento|casa|chalet|duplex|atico|estudio|unifamiliar)\b/)) return { category: 'vivienda', known: true };
  return { category: 'otro', known: false };
}

export function assetFromProperty(p: PropertyRecord, tag?: AssetTag): RadarAsset {
  const a = p.auction;
  const cat = tag?.category ? { category: tag.category, known: true } : categoryFromText(a?.assetType.value, a?.description.value, p.use.value);
  const origin: AssetOrigin = tag?.origin ?? (a ? 'subasta_boe' : p.listing.portal ? 'anuncio' : 'sin_verificar');
  const price = a ? (a.valor.value ?? a.tasacion.value ?? null) : p.declared.price.value ?? null;
  const priceKind: PriceKind | null = price === null ? null : a ? 'valor_subasta' : p.listing.portal ? 'anuncio' : 'declarado';
  return {
    id: p.id, origin, category: cat.category, categoryKnown: cat.known, seller: tag?.seller ?? null, evidence: tag?.evidence ?? (a ? `BOE: ${a.url}` : null),
    rc: p.rc.value, rcEstimated: p.rcOrigin === 'estimated', rcVerified: p.rc.status === 'verified',
    address: p.address.value ?? a?.address.value ?? null, municipality: p.municipality.value ?? a?.locality.value ?? null, province: p.province.value ?? a?.province.value ?? null, postalCode: p.postalCode.value ?? a?.postalCode.value ?? null,
    lat: p.coordinates.value?.lat ?? null, lon: p.coordinates.value?.lon ?? null, price, priceKind,
    areaM2: p.builtAreaM2.value ?? p.declared.areaM2.value ?? null,
    sourceUrl: a?.url ?? p.listing.url, sourceName: a ? 'BOE · Portal de Subastas' : p.listing.portal ? `Anuncio (${p.listing.portal})` : 'Expediente local', consultedAt: p.updatedAt,
  };
}

// ---------- Filtros ----------
export interface RadarFilter {
  origins?: AssetOrigin[]; categories?: AssetCategory[]; text?: string;
  radius?: { center: LonLat; meters: number }; polygon?: LonLat[]; maxPrice?: number | null;
}
export function filterAssets(list: RadarAsset[], f: RadarFilter): RadarAsset[] {
  const q = f.text ? norm(f.text).trim() : '';
  const poly = f.polygon && f.polygon.length >= 3 ? [...f.polygon, f.polygon[0]] : null;
  return list.filter((a) => {
    if (f.origins?.length && !f.origins.includes(a.origin)) return false;
    if (f.categories?.length && !f.categories.includes(a.category)) return false;
    if (f.maxPrice != null && (a.price === null || a.price > f.maxPrice)) return false;
    if (q && !norm([a.address, a.municipality, a.province, a.postalCode, a.rc].filter(Boolean).join(' ')).includes(q)) return false;
    if (f.radius || poly) {
      if (a.lat === null || a.lon === null) return false; // sin coordenadas no se puede afirmar que esté dentro de una zona
      if (f.radius && haversineM(f.radius.center, [a.lon, a.lat]) > f.radius.meters) return false;
      if (poly && !pointInRing([a.lon, a.lat], poly)) return false;
    }
    return true;
  });
}

// ---------- Deduplicación ----------
const urlKey = (u: string) => { try { const x = new URL(u); return (x.hostname + x.pathname).replace(/\/+$/, '').toLowerCase(); } catch { return u.toLowerCase(); } };
/** Agrupa por referencia catastral de 14 caracteres (si no es estimada) o por URL de origen. Conserva el registro con más procedencia acreditada. */
export function dedupeAssets(list: RadarAsset[]): { unique: RadarAsset[]; duplicates: { keep: string; drop: string }[] } {
  const rank = (a: RadarAsset) => (a.origin === 'sin_verificar' ? 0 : a.origin === 'anuncio' ? 1 : 2) + (a.evidence ? 1 : 0) + (a.rcVerified ? 1 : 0);
  const by = new Map<string, RadarAsset>(); const dup: { keep: string; drop: string }[] = [];
  for (const a of list) {
    const key = a.rc && !a.rcEstimated ? `rc:${a.rc.slice(0, 14)}:${a.origin === 'subasta_boe' ? a.sourceUrl ?? '' : ''}` : a.sourceUrl ? `url:${urlKey(a.sourceUrl)}` : `id:${a.id}`;
    const cur = by.get(key);
    if (!cur) by.set(key, a);
    else if (rank(a) > rank(cur)) { dup.push({ keep: a.id, drop: cur.id }); by.set(key, a); } else dup.push({ keep: cur.id, drop: a.id });
  }
  return { unique: [...by.values()], duplicates: dup };
}

// ---------- Agrupación de marcadores ----------
export interface Cluster { lat: number; lon: number; ids: string[] }
/** Agrupa activos con coordenadas en celdas de `cellDeg` grados (el llamador la deriva del zoom). */
export function clusterAssets(list: RadarAsset[], cellDeg: number): Cluster[] {
  const cells = new Map<string, Cluster>();
  for (const a of list) {
    if (a.lat === null || a.lon === null) continue;
    const k = `${Math.floor(a.lat / cellDeg)}:${Math.floor(a.lon / cellDeg)}`; const c = cells.get(k);
    if (!c) cells.set(k, { lat: a.lat, lon: a.lon, ids: [a.id] });
    else { const n = c.ids.length; c.lat = (c.lat * n + a.lat) / (n + 1); c.lon = (c.lon * n + a.lon) / (n + 1); c.ids.push(a.id); }
  }
  return [...cells.values()];
}
