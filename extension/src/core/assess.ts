// Une los expedientes con los módulos de inversión: comparables de la muestra, riesgos del expediente, análisis y puntuación.
import type { PropertyRecord } from './property';
import { assetFromProperty, type AssetTag, type RadarAsset } from './radar';
import { median } from './market';
import { analyzeProperty, type Analysis, type AnalystInput } from './analyst';
import { inputFromRecord, MIN_COMPARABLES, scoreOpportunity, type Opportunity } from './opportunity';
import { rentalAnalysis } from './finance';
import type { CompareItem } from './compare';

/** Datos que el usuario introduce para un inmueble. Los porcentajes se guardan como porcentaje (6,5 = 6,5 %). Vacío = null = desconocido. */
export interface StoredInputs {
  taxPct: number | null; notary: number | null; registry: number | null; gestoria: number | null; agencyPct: number | null;
  reform: number | null; reformContingencyPct: number | null;
  marketPpm: number | null;
  rent: number | null; vacancyPct: number | null; fixedOpex: number | null; variablePct: number | null;
  holdingMonths: number | null; holdingMonthly: number | null; saleCostPct: number | null; cgtPct: number | null;
  demand: number | null; condition: string | null;
}
export const EMPTY_INPUTS: StoredInputs = { taxPct: null, notary: null, registry: null, gestoria: null, agencyPct: null, reform: null, reformContingencyPct: 10, marketPpm: null, rent: null, vacancyPct: null, fixedOpex: null, variablePct: null, holdingMonths: null, holdingMonthly: null, saleCostPct: null, cgtPct: null, demand: null, condition: null };
const pct = (v: number | null) => (v === null ? null : v / 100);

export function comparablesFor(target: RadarAsset, all: RadarAsset[]): { ppm: number | null; n: number; scope: string } {
  const pool = all.filter((a) => a.id !== target.id && a.priceKind !== 'valor_subasta' && a.price && a.areaM2 && a.category === target.category && (target.municipality ? (a.municipality ?? '').toLowerCase() === target.municipality.toLowerCase() : false));
  const v = pool.map((a) => a.price! / a.areaM2!);
  return { ppm: median(v), n: v.length, scope: `${target.municipality ?? 'zona sin indicar'} · misma categoría · tu muestra` };
}
export function risksFromRecord(p: PropertyRecord): string[] {
  const r: string[] = [];
  if (p.rcOrigin === 'estimated') r.push('La referencia catastral es una estimación a partir de una ubicación aproximada.');
  if (p.rc.status !== 'official' && p.rc.status !== 'verified') r.push('Sin referencia catastral oficial.');
  if (!p.checklist.find((c) => c.id === 'nota-simple')?.done) r.push('Nota simple registral pendiente: cargas, titularidad y embargos sin comprobar.');
  if (!p.checklist.find((c) => c.id === 'ocupacion')?.done) r.push('Situación de ocupación sin comprobar.');
  if (p.auction) { if (p.auction.cargas.value) r.push('La subasta publica cargas: texto de la autoridad gestora, sin verificar.'); r.push('En una subasta el precio final depende de las pujas y puede haber plazos y requisitos de consignación.'); }
  if (p.builtAreaM2.value && p.declared.areaM2.value && Math.abs(p.declared.areaM2.value - p.builtAreaM2.value) / p.builtAreaM2.value > 0.1) r.push('La superficie declarada difiere más de un 10 % de la catastral.');
  return r;
}
export function toAnalystInput(a: RadarAsset, s: StoredInputs, comp: { ppm: number | null; n: number }): AnalystInput | null {
  if (!a.price || !a.areaM2 || a.priceKind === 'valor_subasta') return null; // sin precio de compra real no hay análisis de compra
  return {
    price: a.price, areaM2: a.areaM2, taxRate: pct(s.taxPct), notary: s.notary, registry: s.registry, gestoria: s.gestoria, agencyRate: pct(s.agencyPct) ?? 0,
    reform: s.reform, reformContingencyRate: pct(s.reformContingencyPct) ?? 0.1, marketPricePerM2: s.marketPpm ?? comp.ppm, comparablesN: s.marketPpm !== null ? Math.max(comp.n, 0) : comp.n,
    monthlyRent: s.rent, vacancyRate: pct(s.vacancyPct), fixedOpexAnnual: s.fixedOpex, variableOpexRate: pct(s.variablePct),
    holdingMonths: s.holdingMonths, holdingCostMonthly: s.holdingMonthly, saleCostRate: pct(s.saleCostPct), capitalGainsRate: pct(s.cgtPct),
  };
}
export interface Assessment { asset: RadarAsset; analysis: Analysis | null; opportunity: Opportunity; comparables: { ppm: number | null; n: number; scope: string }; verification: CompareItem['verification'] }
export function assess(p: PropertyRecord, s: StoredInputs, all: RadarAsset[], tag?: AssetTag): Assessment {
  const asset = assetFromProperty(p, tag); const comparables = comparablesFor(asset, all);
  const ai = toAnalystInput(asset, s, comparables);
  let analysis: Analysis | null = null; if (ai) { try { analysis = analyzeProperty(ai, risksFromRecord(p)); } catch { analysis = null; } }
  const real = analysis?.scenarios[1];
  const netYield = real?.rental ? ((): number | null => { try { return real.rental!.netYield; } catch { return null; } })() : null;
  const totalCost = real?.totalInvestment ?? null; const estimatedValue = analysis?.estimatedValue ?? null;
  const comparablePricePerM2 = s.marketPpm ?? comparables.ppm; const comparablesN = s.marketPpm !== null ? Math.max(comparables.n, MIN_COMPARABLES) : comparables.n; // un €/m² aportado por el usuario cuenta como base suficiente (lo declara él)
  const opportunity = scoreOpportunity(inputFromRecord(p, asset, { comparablePricePerM2, comparablesN, netYield, totalCost, estimatedValue, demandRating: s.demand }));
  const verification = opportunity.parts.find((x) => x.criterion === 'datos')!.points >= 11 ? 'alta' : opportunity.parts.find((x) => x.criterion === 'datos')!.points >= 6 ? 'media' : 'baja';
  return { asset, analysis, opportunity, comparables, verification };
}
export function toCompareItem(a: Assessment, name: string, s: StoredInputs): CompareItem {
  const real = a.analysis?.scenarios[1];
  return { id: a.asset.id, name, price: a.asset.priceKind === 'valor_subasta' ? null : a.asset.price, areaM2: a.asset.areaM2, zone: a.asset.municipality, condition: s.condition, reformCost: s.reform, totalCost: real?.totalInvestment ?? null, estimatedValue: a.analysis?.estimatedValue ?? null, netYield: real?.rental?.netYield ?? null, risks: a.analysis?.risks ?? [], verification: a.verification, score: a.opportunity.completeness >= 0.5 ? a.opportunity.total : null };
}
export { rentalAnalysis };
