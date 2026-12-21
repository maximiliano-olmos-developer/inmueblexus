// MARKET INTELLIGENCE: estadísticas sobre la MUESTRA que el usuario ha reunido. Nunca se presentan como estadísticas del mercado completo.
import { CATEGORY_LABEL, ORIGIN_LABEL, type RadarAsset } from './radar';

export interface Dist { key: string; label: string; count: number }
export interface MarketStats {
  scope: string; generatedAt: string;
  coverage: { sampleSize: number; withPrice: number; withPriceAndArea: number; sources: string[]; oldest: string | null; newest: string | null; caveat: string };
  counts: { total: number; bancarios: number; subastas: number; terrenos: number; viviendas: number; pendientes: number };
  /** Solo precios de anuncio y declarados; el valor de subasta NO es un precio de mercado y se excluye. */
  listedPrice: { mean: number | null; median: number | null; n: number };
  pricePerM2: { mean: number | null; median: number | null; n: number };
  areaM2: { mean: number | null; n: number };
  byCategory: Dist[]; byOrigin: Dist[]; bySeller: Dist[];
}
export const CAVEAT = 'Estadística calculada solo con los inmuebles que has analizado o guardado en este dispositivo. No representa el mercado completo ni todas las fuentes. Cobertura, fecha y tamaño de la muestra se indican arriba.';
const mean = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
export const median = (v: number[]): number | null => { if (!v.length) return null; const s = [...v].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const dist = <K extends string>(items: (K | null)[], label: (k: K) => string): Dist[] => { const m = new Map<K, number>(); for (const k of items) if (k) m.set(k, (m.get(k) ?? 0) + 1); return [...m].map(([key, count]) => ({ key, label: label(key), count })).sort((a, b) => b.count - a.count); };

export function marketStats(assets: RadarAsset[], scope: string, now = new Date().toISOString()): MarketStats {
  const priced = assets.filter((a) => a.price !== null && a.price > 0 && a.priceKind !== 'valor_subasta');
  const withArea = priced.filter((a) => a.areaM2 && a.areaM2 > 0);
  const ppm = withArea.map((a) => a.price! / a.areaM2!);
  const dates = assets.map((a) => a.consultedAt).sort();
  const areas = assets.map((a) => a.areaM2).filter((x): x is number => !!x && x > 0);
  return {
    scope, generatedAt: now,
    coverage: { sampleSize: assets.length, withPrice: priced.length, withPriceAndArea: withArea.length, sources: [...new Set(assets.map((a) => a.sourceName))], oldest: dates[0] ?? null, newest: dates.at(-1) ?? null, caveat: CAVEAT },
    counts: {
      total: assets.length, bancarios: assets.filter((a) => a.origin === 'banco' || a.origin === 'sareb' || a.origin === 'fondo' || a.origin === 'servicer').length,
      subastas: assets.filter((a) => a.origin === 'subasta_boe').length, terrenos: assets.filter((a) => a.category === 'terreno').length,
      viviendas: assets.filter((a) => a.category === 'vivienda').length, pendientes: assets.filter((a) => a.origin === 'sin_verificar' || !a.categoryKnown).length,
    },
    listedPrice: { mean: mean(priced.map((a) => a.price!)), median: median(priced.map((a) => a.price!)), n: priced.length },
    pricePerM2: { mean: mean(ppm), median: median(ppm), n: ppm.length },
    areaM2: { mean: mean(areas), n: areas.length },
    byCategory: dist(assets.map((a) => a.category), (k) => CATEGORY_LABEL[k]), byOrigin: dist(assets.map((a) => a.origin), (k) => ORIGIN_LABEL[k]),
    bySeller: dist(assets.map((a) => (a.seller ? a.seller : null)), (k) => k),
  };
}

/** Mapa de calor: densidad de activos por celda de ~cellM metros. Devuelve solo celdas con activos. */
export function heatGrid(assets: RadarAsset[], cellM = 250): { lat: number; lon: number; count: number }[] {
  const dLat = cellM / 111_320; const cells = new Map<string, { lat: number; lon: number; count: number }>();
  for (const a of assets) {
    if (a.lat === null || a.lon === null) continue;
    const dLon = dLat / Math.cos((a.lat * Math.PI) / 180); const i = Math.floor(a.lat / dLat), j = Math.floor(a.lon / dLon); const k = `${i}:${j}`;
    const c = cells.get(k) ?? { lat: (i + 0.5) * dLat, lon: (j + 0.5) * dLon, count: 0 }; c.count += 1; cells.set(k, c);
  }
  return [...cells.values()];
}

/** Compara dos zonas (listas ya filtradas) sin extrapolar: devuelve ambas muestras con su tamaño. */
export const compareZones = (a: { name: string; assets: RadarAsset[] }, b: { name: string; assets: RadarAsset[] }, now?: string) => [marketStats(a.assets, a.name, now), marketStats(b.assets, b.name, now)] as const;

// ---------- CSV (con protección frente a inyección de fórmulas) ----------
const cell = (v: unknown): string => { let s = v === null || v === undefined ? '' : String(v); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function statsCsv(s: MarketStats): string {
  const rows: unknown[][] = [
    ['INMUEBLEXUS · Market Intelligence'], ['Ámbito', s.scope], ['Generado', s.generatedAt], ['Tamaño de la muestra', s.coverage.sampleSize], ['Con precio', s.coverage.withPrice], ['Con precio y superficie', s.coverage.withPriceAndArea],
    ['Fuentes', s.coverage.sources.join(' / ')], ['Registro más antiguo', s.coverage.oldest], ['Registro más reciente', s.coverage.newest], ['Aviso', s.coverage.caveat], [],
    ['Indicador', 'Valor', 'n'], ['Precio anunciado medio (€)', s.listedPrice.mean?.toFixed(0), s.listedPrice.n], ['Precio anunciado mediano (€)', s.listedPrice.median?.toFixed(0), s.listedPrice.n],
    ['Precio medio por m² (€)', s.pricePerM2.mean?.toFixed(0), s.pricePerM2.n], ['Precio mediano por m² (€)', s.pricePerM2.median?.toFixed(0), s.pricePerM2.n], ['Superficie media (m²)', s.areaM2.mean?.toFixed(0), s.areaM2.n], [],
    ['Distribución', 'Grupo', 'Registros'], ...s.byCategory.map((d) => ['Tipo', d.label, d.count]), ...s.byOrigin.map((d) => ['Procedencia', d.label, d.count]), ...s.bySeller.map((d) => ['Entidad (con evidencia)', d.label, d.count]),
  ];
  return '\ufeff' + rows.map((r) => r.map(cell).join(';')).join('\r\n');
}
export function assetsCsv(list: RadarAsset[]): string {
  const head = ['id', 'procedencia', 'entidad', 'categoria', 'direccion', 'municipio', 'provincia', 'cp', 'referencia_catastral', 'rc_estimada', 'lat', 'lon', 'precio', 'tipo_precio', 'superficie_m2', 'fuente', 'url', 'consultado'];
  return '\ufeff' + [head, ...list.map((a) => [a.id, ORIGIN_LABEL[a.origin], a.seller, CATEGORY_LABEL[a.category], a.address, a.municipality, a.province, a.postalCode, a.rc, a.rcEstimated ? 'sí' : 'no', a.lat, a.lon, a.price, a.priceKind, a.areaM2, a.sourceName, a.sourceUrl, a.consultedAt])].map((r) => r.map(cell).join(';')).join('\r\n');
}
