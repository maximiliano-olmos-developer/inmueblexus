// INVESTMENT OPPORTUNITY SCANNER. Puntuación 0–100 con desglose fijo: Precio 25 · Ubicación 20 · Rentabilidad 25 · Estado y reforma 15 · Calidad de datos 15.
// La incertidumbre penaliza: un criterio que no se puede evaluar con datos puntúa 0 (nunca un valor intermedio «por defecto») y se explica.
import type { PropertyRecord } from './property';
import type { RadarAsset } from './radar';

export const MAX = { precio: 25, ubicacion: 20, rentabilidad: 25, reforma: 15, datos: 15 } as const;
export type Criterion = keyof typeof MAX;
export interface Part { criterion: Criterion; label: string; points: number; max: number; evaluated: boolean; reason: string }
export interface OpportunityInput {
  price: number | null; areaM2: number | null;
  /** €/m² mediano de comparables (de la muestra del usuario o introducido). */
  comparablePricePerM2: number | null; comparablesN: number;
  /** Rentabilidad neta anual (fracción) calculada con el motor financiero y una renta aportada por el usuario. */
  netYield: number | null;
  /** Coste total (adquisición + reforma) y valor estimado de venta, aportados o calculados. */
  totalCost: number | null; estimatedValue: number | null;
  /** Valoración de demanda de la zona (0–5) aportada por el usuario: no hay fuente automática de demanda. */
  demandRating: number | null;
  rcStatus: 'official' | 'verified' | 'estimated' | 'missing'; coordsOfficial: boolean; areaOfficial: boolean; hasSourceUrl: boolean; checklistDone: number; checklistTotal: number; priceDeclared: boolean;
}
export interface Opportunity { total: number; parts: Part[]; completeness: number; grade: 'alta' | 'media' | 'baja' | 'insuficiente'; notes: string[] }
export const MIN_COMPARABLES = 5;
const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const r1 = (n: number) => Math.round(n * 10) / 10;

export function scoreOpportunity(i: OpportunityInput): Opportunity {
  const parts: Part[] = []; const notes: string[] = [];
  // Precio (25): descuento frente a la mediana de comparables. Exige una muestra mínima.
  if (i.price && i.areaM2 && i.comparablePricePerM2 && i.comparablesN >= MIN_COMPARABLES) {
    const disc = 1 - i.price / i.areaM2 / i.comparablePricePerM2; const pts = clamp(disc / 0.25) * MAX.precio;
    parts.push({ criterion: 'precio', label: 'Precio', points: r1(pts), max: MAX.precio, evaluated: true, reason: `${(disc * 100).toFixed(0)} % ${disc >= 0 ? 'por debajo' : 'por encima'} de la mediana de ${i.comparablesN} comparables (25 % o más de descuento = máximo).` });
    if (disc > 0.5) notes.push('Un descuento superior al 50 % suele indicar un dato mal leído, una carga importante o un inmueble distinto: verifica antes de fiarte.');
  } else parts.push({ criterion: 'precio', label: 'Precio', points: 0, max: MAX.precio, evaluated: false, reason: i.comparablesN < MIN_COMPARABLES ? `Sin comparables suficientes (${i.comparablesN} de ${MIN_COMPARABLES} necesarios): puntúa 0.` : 'Falta precio o superficie: puntúa 0.' });
  // Ubicación (20): demanda declarada (hasta 12) + geolocalización precisa (hasta 8).
  const geo = i.coordsOfficial ? (i.rcStatus === 'official' || i.rcStatus === 'verified' ? 8 : 4) : 0;
  const dem = i.demandRating !== null ? clamp(i.demandRating / 5) * 12 : 0;
  parts.push({ criterion: 'ubicacion', label: 'Ubicación', points: r1(geo + dem), max: MAX.ubicacion, evaluated: i.demandRating !== null || geo > 0,
    reason: `${i.demandRating !== null ? `Demanda valorada por ti en ${i.demandRating}/5. ` : 'Sin valoración de demanda (no hay fuente automática): 0 de 12. '}${geo ? `Ubicación oficial: ${geo}/8.` : 'Sin ubicación oficial: 0 de 8.'}` });
  // Rentabilidad (25): rentabilidad neta entre 2 % (0) y 8 % (máx).
  if (i.netYield !== null) parts.push({ criterion: 'rentabilidad', label: 'Potencial de rentabilidad', points: r1(clamp((i.netYield - 0.02) / 0.06) * MAX.rentabilidad), max: MAX.rentabilidad, evaluated: true, reason: `Rentabilidad neta ${(i.netYield * 100).toFixed(1)} % sobre la inversión total (2 % = 0 puntos, 8 % o más = máximo). Depende de la renta que has supuesto.` });
  else parts.push({ criterion: 'rentabilidad', label: 'Potencial de rentabilidad', points: 0, max: MAX.rentabilidad, evaluated: false, reason: 'Sin renta ni costes introducidos: puntúa 0.' });
  // Estado y reforma (15): margen entre valor estimado y coste total.
  if (i.totalCost && i.estimatedValue) { const m = (i.estimatedValue - i.totalCost) / i.estimatedValue; parts.push({ criterion: 'reforma', label: 'Estado y reforma', points: r1(clamp(m / 0.3) * MAX.reforma), max: MAX.reforma, evaluated: true, reason: `Margen del ${(m * 100).toFixed(0)} % entre valor estimado y coste total con reforma (30 % o más = máximo).` }); }
  else parts.push({ criterion: 'reforma', label: 'Estado y reforma', points: 0, max: MAX.reforma, evaluated: false, reason: 'Sin coste de reforma o valor estimado: puntúa 0.' });
  // Calidad y verificabilidad (15).
  const rcPts = i.rcStatus === 'verified' ? 4 : i.rcStatus === 'official' ? 3 : 0; // una referencia estimada no suma
  const dq = rcPts + (i.coordsOfficial ? 2 : 0) + (i.areaOfficial ? 3 : 0) + (i.priceDeclared || i.price ? 1 : 0) + (i.hasSourceUrl ? 2 : 0) + (i.checklistTotal ? clamp(i.checklistDone / i.checklistTotal) * 3 : 0);
  parts.push({ criterion: 'datos', label: 'Calidad y verificabilidad', points: r1(Math.min(MAX.datos, dq)), max: MAX.datos, evaluated: true, reason: `Referencia ${i.rcStatus === 'estimated' ? 'estimada (no suma)' : i.rcStatus}; ${i.coordsOfficial ? 'coordenadas oficiales' : 'sin coordenadas oficiales'}; ${i.areaOfficial ? 'superficie catastral' : 'sin superficie catastral'}; documentación: ${i.checklistDone}/${i.checklistTotal}.` });
  const total = r1(parts.reduce((s, p) => s + p.points, 0));
  const evalMax = parts.filter((p) => p.evaluated).reduce((s, p) => s + p.max, 0); const completeness = evalMax / 100;
  const grade = completeness < 0.5 ? 'insuficiente' : total >= 70 && completeness >= 0.8 ? 'alta' : total >= 45 ? 'media' : 'baja';
  if (completeness < 0.8) notes.push(`Solo se han podido evaluar ${Math.round(completeness * 100)} puntos de 100: la puntuación no puede ser alta con información incompleta.`);
  return { total, parts, completeness, grade, notes };
}

export function inputFromRecord(p: PropertyRecord, a: RadarAsset, ctx: { comparablePricePerM2: number | null; comparablesN: number; netYield?: number | null; totalCost?: number | null; estimatedValue?: number | null; demandRating?: number | null }): OpportunityInput {
  const price = a.priceKind === 'valor_subasta' ? null : a.price; // el valor de subasta no es un precio de compra
  return {
    price, areaM2: a.areaM2, comparablePricePerM2: ctx.comparablePricePerM2, comparablesN: ctx.comparablesN, netYield: ctx.netYield ?? null, totalCost: ctx.totalCost ?? null, estimatedValue: ctx.estimatedValue ?? null, demandRating: ctx.demandRating ?? null,
    rcStatus: !p.rc.value ? 'missing' : p.rcOrigin === 'estimated' ? 'estimated' : p.rc.status === 'verified' ? 'verified' : p.rc.status === 'official' ? 'official' : 'estimated',
    coordsOfficial: p.coordinates.status === 'official' || p.coordinates.status === 'verified', areaOfficial: p.builtAreaM2.status === 'official' || p.builtAreaM2.status === 'verified',
    hasSourceUrl: !!a.sourceUrl, checklistDone: p.checklist.filter((c) => c.done).length, checklistTotal: p.checklist.length, priceDeclared: p.declared.price.value !== null,
  };
}

// ---------- Rankings ----------
export interface Scored { asset: RadarAsset; opp: Opportunity }
export type RankKind = 'municipio' | 'bancarias' | 'terrenos' | 'reforma' | 'alquiler';
export const RANK_LABEL: Record<RankKind, string> = { municipio: 'Mejores por municipio', bancarias: 'Mejores oportunidades bancarias', terrenos: 'Mejores terrenos', reforma: 'Mejores para reforma', alquiler: 'Mejores para alquiler' };
export function rank(list: Scored[], kind: RankKind, municipality?: string | null, limit = 5): Scored[] {
  const bank = ['banco', 'sareb', 'fondo', 'servicer'];
  const by = (f: (s: Scored) => number) => [...list].filter((s) => s.opp.grade !== 'insuficiente').sort((a, b) => f(b) - f(a)).slice(0, limit);
  const part = (s: Scored, c: Criterion) => s.opp.parts.find((p) => p.criterion === c)?.points ?? 0;
  switch (kind) {
    case 'municipio': return by((s) => s.opp.total).filter((s) => !municipality || (s.asset.municipality ?? '').toLowerCase() === municipality.toLowerCase());
    case 'bancarias': return by((s) => s.opp.total).filter((s) => bank.includes(s.asset.origin));
    case 'terrenos': return by((s) => s.opp.total).filter((s) => s.asset.category === 'terreno');
    case 'reforma': return by((s) => part(s, 'reforma'));
    case 'alquiler': return by((s) => part(s, 'rentabilidad'));
  }
}

// ---------- Alertas (reglas locales; se evalúan al abrir el panel, sin segundo plano ni permisos nuevos) ----------
export interface AlertRule { id: string; name: string; municipality: string | null; categories: RadarAsset['category'][]; origins: RadarAsset['origin'][]; maxPrice: number | null; minScore: number | null; createdAt: string }
export function matchesAlert(r: AlertRule, s: Scored): boolean {
  const a = s.asset;
  if (r.municipality && (a.municipality ?? '').toLowerCase() !== r.municipality.toLowerCase()) return false;
  if (r.categories.length && !r.categories.includes(a.category)) return false;
  if (r.origins.length && !r.origins.includes(a.origin)) return false;
  if (r.maxPrice !== null && (a.price === null || a.price > r.maxPrice)) return false;
  if (r.minScore !== null && s.opp.total < r.minScore) return false;
  return true;
}
