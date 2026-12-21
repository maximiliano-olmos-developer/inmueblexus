// PROPERTY ANALYST: análisis determinista con tres escenarios. Reutiliza el motor financiero (finance.ts).
// No es una tasación ni usa un modelo de lenguaje: toda cifra sale de datos y supuestos que el usuario ve y puede cambiar.
// Los impuestos, notaría, registro, gestoría y tasas son ENTRADAS (el motor no incluye tablas fiscales a propósito).
import { acquisitionCost, flipAnalysis, rentalAnalysis, type FlipResult, type LoanInput, type RentalResult } from './finance';

export interface AnalystInput {
  price: number; areaM2: number;
  taxRate: number | null; notary: number | null; registry: number | null; gestoria: number | null; agencyRate?: number;
  reform: number | null; reformContingencyRate: number;
  /** €/m² de mercado (mediana de comparables o dato aportado) y cuántos comparables lo respaldan. */
  marketPricePerM2: number | null; comparablesN: number;
  monthlyRent: number | null; vacancyRate: number | null; fixedOpexAnnual: number | null; variableOpexRate: number | null;
  holdingMonths: number | null; holdingCostMonthly: number | null; saleCostRate: number | null; capitalGainsRate: number | null;
  loan?: LoanInput | null;
}
export interface ScenarioDef { id: 'conservador' | 'realista' | 'optimista'; label: string; salePriceDelta: number; reformOverrun: number; rentDelta: number; vacancyDelta: number; extraMonths: number }
/** Hipótesis de cada escenario: son decisiones de modelización visibles, no previsiones. */
export const SCENARIOS: ScenarioDef[] = [
  { id: 'conservador', label: 'Conservador', salePriceDelta: -0.1, reformOverrun: 0.2, rentDelta: -0.1, vacancyDelta: 0.05, extraMonths: 3 },
  { id: 'realista', label: 'Realista', salePriceDelta: 0, reformOverrun: 0, rentDelta: 0, vacancyDelta: 0, extraMonths: 0 },
  { id: 'optimista', label: 'Optimista', salePriceDelta: 0.08, reformOverrun: -0.05, rentDelta: 0.07, vacancyDelta: -0.03, extraMonths: -1 },
];
export interface ScenarioOut { def: ScenarioDef; salePrice: number | null; flip: FlipResult | null; rental: RentalResult | null; totalInvestment: number | null; assumptions: string[] }
export interface Analysis {
  missing: string[]; risks: string[]; scenarios: ScenarioOut[]; pricePerM2: number; marketDiscount: number | null; estimatedValue: number | null;
  acquisitionTotal: number | null; closingCosts: number | null; disclaimer: string;
}
export const ANALYST_DISCLAIMER = 'Análisis orientativo generado con tus datos y supuestos. No es una tasación oficial, ni asesoramiento financiero, jurídico o fiscal. Verifica cargas, situación posesoria y urbanismo antes de comprar.';
const ok = (n: number | null | undefined): n is number => typeof n === 'number' && Number.isFinite(n);

export function analyzeProperty(i: AnalystInput, risksIn: string[] = []): Analysis {
  if (!(i.price > 0) || !(i.areaM2 > 0)) throw new RangeError('Indica precio y superficie.');
  const missing: string[] = []; const risks = [...risksIn];
  const need = (k: string, v: unknown) => { if (!ok(v as number)) missing.push(k); };
  need('Tipo de impuesto de compra (ITP o IVA+AJD)', i.taxRate); need('Notaría', i.notary); need('Registro', i.registry); need('Gestoría', i.gestoria);
  need('Coste de reforma', i.reform); need('Precio de mercado por m² (comparables)', i.marketPricePerM2); need('Renta mensual esperada', i.monthlyRent);
  const pricePerM2 = i.price / i.areaM2;
  const estimatedValue = ok(i.marketPricePerM2) ? i.marketPricePerM2 * i.areaM2 : null;
  const marketDiscount = ok(i.marketPricePerM2) ? 1 - pricePerM2 / i.marketPricePerM2 : null;
  if (ok(i.marketPricePerM2) && i.comparablesN < 5) risks.push(`El precio de mercado se apoya en solo ${i.comparablesN} comparable(s): poca base estadística.`);
  if (marketDiscount !== null && marketDiscount > 0.4) risks.push('El precio es más de un 40 % inferior al de mercado: comprueba si hay cargas, ocupación, problemas estructurales o un dato mal leído.');
  if (marketDiscount !== null && marketDiscount < -0.1) risks.push('El precio supera en más de un 10 % al de mercado de referencia.');
  let acq: ReturnType<typeof acquisitionCost> | null = null;
  const canAcq = ok(i.taxRate) && ok(i.notary) && ok(i.registry) && ok(i.gestoria);
  if (canAcq) acq = acquisitionCost({ price: i.price, taxRate: i.taxRate!, notary: i.notary!, registry: i.registry!, gestoria: i.gestoria!, agencyRate: i.agencyRate });
  const scenarios: ScenarioOut[] = SCENARIOS.map((def) => {
    const as: string[] = [`Precio de venta ${fmt(def.salePriceDelta)}`, `Sobrecoste de reforma ${fmt(def.reformOverrun)} (se suma a la contingencia)`, `Renta ${fmt(def.rentDelta)}`, `Vacancia ${def.vacancyDelta >= 0 ? '+' : ''}${(def.vacancyDelta * 100).toFixed(0)} pp`, `Plazo ${def.extraMonths >= 0 ? '+' : ''}${def.extraMonths} meses`];
    const out: ScenarioOut = { def, salePrice: null, flip: null, rental: null, totalInvestment: null, assumptions: as };
    if (!acq || !ok(i.reform)) return out;
    const acquisition = { price: i.price, taxRate: i.taxRate!, notary: i.notary!, registry: i.registry!, gestoria: i.gestoria!, agencyRate: i.agencyRate };
    const contingency = Math.max(0, i.reformContingencyRate + def.reformOverrun);
    out.totalInvestment = acq.total + i.reform * (1 + contingency);
    const principal = i.loan?.principal ?? 0;
    if (estimatedValue !== null && ok(i.holdingMonths) && ok(i.holdingCostMonthly) && ok(i.saleCostRate) && ok(i.capitalGainsRate)) {
      out.salePrice = estimatedValue * (1 + def.salePriceDelta);
      try { out.flip = flipAnalysis({ acquisition, reform: i.reform, reformContingencyRate: contingency, holdingMonths: Math.max(0, i.holdingMonths + def.extraMonths), holdingCostMonthly: i.holdingCostMonthly, salePrice: out.salePrice, saleCostRate: i.saleCostRate, capitalGainsRate: i.capitalGainsRate, loanPrincipal: principal }); } catch (e) { risks.push(`Reventa (${def.label}): ${(e as Error).message}`); }
    } else if (def.id === 'realista') for (const [k, v] of [['Valor de mercado', estimatedValue], ['Meses de tenencia', i.holdingMonths], ['Gasto mensual de tenencia', i.holdingCostMonthly], ['Gastos de venta (fracción)', i.saleCostRate], ['Tipo sobre la ganancia', i.capitalGainsRate]] as const) if (!ok(v as number | null)) missing.push(`Reventa: ${k}`);
    if (ok(i.monthlyRent) && ok(i.vacancyRate) && ok(i.fixedOpexAnnual) && ok(i.variableOpexRate)) {
      try {
        const inv = { acquisition, reform: i.reform * (1 + contingency), loan: i.loan ?? undefined };
        out.rental = rentalAnalysis(inv, { monthlyRent: i.monthlyRent * (1 + def.rentDelta), vacancyRate: Math.min(1, Math.max(0, i.vacancyRate + def.vacancyDelta)), fixedOpexAnnual: i.fixedOpexAnnual, variableOpexRate: i.variableOpexRate }, i.loan ?? undefined);
      } catch (e) { risks.push(`Alquiler (${def.label}): ${(e as Error).message}`); }
    } else if (def.id === 'realista') for (const [k, v] of [['Vacancia', i.vacancyRate], ['Gastos fijos anuales del alquiler', i.fixedOpexAnnual], ['Gastos variables (fracción de la renta)', i.variableOpexRate]] as const) if (ok(i.monthlyRent) && !ok(v)) missing.push(`Alquiler: ${k}`);
    return out;
  });
  const real = scenarios[1];
  if (real.flip && real.flip.netProfit < 0) risks.push('En el escenario realista la reventa da pérdida.');
  if (real.rental && real.rental.cashFlow < 0) risks.push('En el escenario realista el alquiler no cubre gastos y cuota.');
  return { missing: [...new Set(missing)], risks: [...new Set(risks)], scenarios, pricePerM2, marketDiscount, estimatedValue, acquisitionTotal: acq?.total ?? null, closingCosts: acq?.closingCosts ?? null, disclaimer: ANALYST_DISCLAIMER };
}
const fmt = (d: number) => `${d >= 0 ? '+' : ''}${(d * 100).toFixed(0)} %`;
