// Motor financiero de INMUEBLEXUS: funciones puras y deterministas (sin red, sin IA, sin Date, sin azar).
// Convenciones: importes en euros; las tasas son FRACCIONES (0,07 = 7 %); nada se redondea aquí (usa round2 al mostrar).
// NO hay tablas de impuestos incluidas: ITP, IVA, AJD, notaría, registro, gestoría y plusvalía son ENTRADAS del usuario.
// Cuando una tasa proviene de una fuente, se guarda como Field<number> (core/evidence.ts) y se pasa por requireAssumption().
// No incluido (simplificaciones declaradas): IRPF/IS sobre alquileres, plusvalía municipal, timing intra-anual de flujos.
import type { Field } from './evidence';

export class FinanceInputError extends RangeError {}

const fin = (n: number, name: string): number => {
  if (typeof n !== 'number' || !Number.isFinite(n)) throw new FinanceInputError(`${name}: no es un número finito`);
  return n;
};
const nonneg = (n: number, name: string): number => { fin(n, name); if (n < 0) throw new FinanceInputError(`${name}: no puede ser negativo`); return n; };
const rate = (n: number, name: string, max = 1): number => { nonneg(n, name); if (n > max) throw new FinanceInputError(`${name}: fuera de rango (máx. ${max})`); return n; };

export const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;
const ratio = (a: number, b: number): number | null => (b > 0 ? a / b : null);

// ---------- Supuestos con procedencia ----------
/** Devuelve el valor de un supuesto o lanza error si es desconocido: lo desconocido nunca se convierte en 0. */
export function requireAssumption(f: Field<number>, name: string): number {
  if (f.value === null || f.status === 'unavailable' || f.status === 'not_queried') throw new FinanceInputError(`${name}: supuesto no disponible (introdúcelo manualmente)`);
  return fin(f.value, name);
}
/** Nombres de los supuestos que aún no tienen valor. */
export function missingAssumptions(a: Record<string, Field<number>>): string[] {
  return Object.keys(a).filter((k) => a[k].value === null || a[k].status === 'unavailable' || a[k].status === 'not_queried');
}

// ---------- Adquisición ----------
export interface AcquisitionInput {
  price: number;
  /** ITP, o IVA + AJD, como fracción del precio. Entrada con fuente y fecha; sin valor por defecto. */
  taxRate: number;
  notary: number; registry: number; gestoria: number;
  /** Comisión de agencia a cargo del comprador (fracción del precio). */
  agencyRate?: number;
  other?: number;
}
export interface AcquisitionCost {
  price: number; taxes: number; notary: number; registry: number; gestoria: number; agency: number; other: number;
  /** Todo lo que se paga además del precio. */
  closingCosts: number;
  total: number;
}
export function acquisitionCost(i: AcquisitionInput): AcquisitionCost {
  const price = nonneg(i.price, 'price');
  const taxes = price * rate(i.taxRate, 'taxRate');
  const notary = nonneg(i.notary, 'notary'), registry = nonneg(i.registry, 'registry'), gestoria = nonneg(i.gestoria, 'gestoria');
  const agency = price * rate(i.agencyRate ?? 0, 'agencyRate');
  const other = nonneg(i.other ?? 0, 'other');
  const closingCosts = taxes + notary + registry + gestoria + agency + other;
  return { price, taxes, notary, registry, gestoria, agency, other, closingCosts, total: price + closingCosts };
}

export interface InvestmentInput { acquisition: AcquisitionInput; reform?: number; otherUpfront?: number; loan?: LoanInput }
export interface Investment { acquisition: AcquisitionCost; reform: number; otherUpfront: number; totalInvestment: number; loanPrincipal: number; equity: number }
/** Inversión total = adquisición + reforma + otros gastos iniciales. Capital propio = inversión − préstamo. */
export function totalInvestment(i: InvestmentInput): Investment {
  const acquisition = acquisitionCost(i.acquisition);
  const reform = nonneg(i.reform ?? 0, 'reform'), otherUpfront = nonneg(i.otherUpfront ?? 0, 'otherUpfront');
  const total = acquisition.total + reform + otherUpfront;
  const loanPrincipal = i.loan ? nonneg(i.loan.principal, 'loan.principal') : 0;
  if (loanPrincipal > total) throw new FinanceInputError('loan.principal: el préstamo supera la inversión total');
  return { acquisition, reform, otherUpfront, totalInvestment: total, loanPrincipal, equity: total - loanPrincipal };
}

// ---------- Préstamo (amortización francesa, cuota constante) ----------
export interface LoanInput { principal: number; annualRate: number; years: number }
const loanCheck = (l: LoanInput) => {
  nonneg(l.principal, 'loan.principal'); rate(l.annualRate, 'loan.annualRate'); fin(l.years, 'loan.years');
  if (l.years <= 0) throw new FinanceInputError('loan.years: debe ser mayor que 0');
};
export function monthlyPayment(l: LoanInput): number {
  loanCheck(l);
  const n = Math.round(l.years * 12), r = l.annualRate / 12;
  if (l.principal === 0) return 0;
  return r === 0 ? l.principal / n : (l.principal * r) / (1 - Math.pow(1 + r, -n));
}
export const annualDebtService = (l: LoanInput): number => monthlyPayment(l) * 12;
/** Capital pendiente tras `monthsPaid` cuotas (limitado al plazo del préstamo). */
export function loanBalance(l: LoanInput, monthsPaid: number): number {
  loanCheck(l); nonneg(monthsPaid, 'monthsPaid');
  const n = Math.round(l.years * 12), k = Math.min(monthsPaid, n), r = l.annualRate / 12, m = monthlyPayment(l);
  if (k >= n) return 0;
  const b = r === 0 ? l.principal - m * k : l.principal * Math.pow(1 + r, k) - (m * (Math.pow(1 + r, k) - 1)) / r;
  return Math.max(0, b);
}
/** Intereses pagados durante los primeros `months` meses. */
export function interestPaid(l: LoanInput, months: number): number {
  loanCheck(l); nonneg(months, 'months');
  const k = Math.min(months, Math.round(l.years * 12));
  return monthlyPayment(l) * k - (l.principal - loanBalance(l, k));
}

// ---------- Cálculos numéricos ----------
export function npv(annualRate: number, flows: number[]): number {
  return flows.reduce((s, f, t) => s + f / Math.pow(1 + annualRate, t), 0);
}
/** TIR por bisección en [−99 %, 1000 %]. null si no hay cambio de signo (no existe o no es única en el rango). */
export function irr(flows: number[]): number | null {
  flows.forEach((f, i) => fin(f, `flows[${i}]`));
  let lo = -0.99, hi = 10, fLo = npv(lo, flows), fHi = npv(hi, flows);
  if (fLo === 0) return lo; if (fHi === 0) return hi;
  if (fLo * fHi > 0) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2, fm = npv(mid, flows);
    if (Math.abs(fm) < 1e-9) return mid;
    if (fLo * fm < 0) { hi = mid; fHi = fm; } else { lo = mid; fLo = fm; }
  }
  return (lo + hi) / 2;
}

// ---------- Alquiler (estrategia C: buy to rent) ----------
export interface RentalInput {
  monthlyRent: number;
  /** Fracción del año sin cobrar. */
  vacancyRate: number;
  /** IBI, comunidad, seguro, mantenimiento fijo… (€/año). */
  fixedOpexAnnual: number;
  /** Gastos proporcionales a la renta cobrada (gestión, etc.). */
  variableOpexRate: number;
}
export interface RentalResult {
  potentialRent: number; collectedRent: number; opex: number; noi: number;
  debtService: number; cashFlow: number;
  /** Renta bruta anual / precio de compra. */
  grossYield: number | null;
  /** NOI / inversión total (incluye impuestos, gastos y reforma). */
  netYield: number | null;
  /** NOI / precio de compra (convención de esta app). */
  capRate: number | null;
  /** Cash flow anual / capital propio. null si el capital propio es 0. */
  cashOnCash: number | null;
  /** Ocupación necesaria para cash flow = 0 (>1 significa que ni al 100 % se cubre). */
  breakEvenOccupancy: number | null;
  /** Renta mensual necesaria para cash flow = 0 con la vacancia indicada. */
  breakEvenMonthlyRent: number | null;
}
export function rentalAnalysis(inv: InvestmentInput, r: RentalInput, loan?: LoanInput): RentalResult {
  const i = totalInvestment({ ...inv, loan: loan ?? inv.loan });
  const L = loan ?? inv.loan;
  const rent = nonneg(r.monthlyRent, 'monthlyRent'), vac = rate(r.vacancyRate, 'vacancyRate'), fixed = nonneg(r.fixedOpexAnnual, 'fixedOpexAnnual'), vr = rate(r.variableOpexRate, 'variableOpexRate');
  const potentialRent = rent * 12, collectedRent = potentialRent * (1 - vac);
  const opex = fixed + collectedRent * vr, noi = collectedRent - opex;
  const debtService = L && L.principal > 0 ? annualDebtService(L) : 0;
  const cashFlow = noi - debtService;
  const netCollectFactor = (1 - vac) * (1 - vr);
  return {
    potentialRent, collectedRent, opex, noi, debtService, cashFlow,
    grossYield: ratio(potentialRent, i.acquisition.price),
    netYield: ratio(noi, i.totalInvestment),
    capRate: ratio(noi, i.acquisition.price),
    cashOnCash: ratio(cashFlow, i.equity),
    breakEvenOccupancy: potentialRent * (1 - vr) > 0 ? (fixed + debtService) / (potentialRent * (1 - vr)) : null,
    breakEvenMonthlyRent: netCollectFactor > 0 ? (fixed + debtService) / (12 * netCollectFactor) : null,
  };
}

// ---------- Compra, reforma y venta (estrategia B: fix & flip) ----------
export interface FlipInput {
  acquisition: AcquisitionInput;
  reform: number;
  /** Sobrecoste previsto de la reforma (fracción de `reform`). */
  reformContingencyRate: number;
  holdingMonths: number;
  /** IBI, comunidad, suministros, seguro… por mes de tenencia. */
  holdingCostMonthly: number;
  /** Coste financiero total estimado (intereses + comisiones); calcúlalo con interestPaid() si hay préstamo. */
  financingCost?: number;
  /** Importe financiado (solo reduce el capital propio invertido; no altera el beneficio). */
  loanPrincipal?: number;
  salePrice: number;
  /** Agencia, certificados, etc. (fracción del precio de venta). */
  saleCostRate: number;
  /** Tipo sobre la ganancia positiva. Simplificación: la fiscalidad real (IRPF/IS) la fija el usuario. */
  capitalGainsRate: number;
}
export interface FlipResult {
  acquisition: AcquisitionCost; reformTotal: number; holdingCosts: number; financingCost: number;
  /** Adquisición + reforma + tenencia + financiación. */
  projectCost: number;
  saleCosts: number; netSaleProceeds: number;
  /** Venta − (adquisición + reforma), antes de tenencia, gastos de venta e impuestos. */
  grossMargin: number;
  preTaxProfit: number; tax: number; netProfit: number;
  /** Beneficio neto / precio de venta. */
  netMarginOnSale: number | null;
  /** Capital propio puesto: coste del proyecto − préstamo. */
  cashInvested: number;
  /** Beneficio neto / capital propio. */
  roi: number | null;
  /** ROI anualizado compuesto según los meses de tenencia. */
  annualizedRoi: number | null;
  /** Precio de venta mínimo con beneficio neto = 0. */
  breakEvenSalePrice: number | null;
}
export function flipAnalysis(f: FlipInput): FlipResult {
  const acquisition = acquisitionCost(f.acquisition);
  const reformTotal = nonneg(f.reform, 'reform') * (1 + rate(f.reformContingencyRate, 'reformContingencyRate', 10));
  const months = nonneg(f.holdingMonths, 'holdingMonths');
  const holdingCosts = nonneg(f.holdingCostMonthly, 'holdingCostMonthly') * months;
  const financingCost = nonneg(f.financingCost ?? 0, 'financingCost');
  const projectCost = acquisition.total + reformTotal + holdingCosts + financingCost;
  const salePrice = nonneg(f.salePrice, 'salePrice'), scr = rate(f.saleCostRate, 'saleCostRate'), cgr = rate(f.capitalGainsRate, 'capitalGainsRate');
  const saleCosts = salePrice * scr, netSaleProceeds = salePrice - saleCosts;
  const preTaxProfit = netSaleProceeds - projectCost;
  const tax = Math.max(0, preTaxProfit) * cgr, netProfit = preTaxProfit - tax;
  const loan = nonneg(f.loanPrincipal ?? 0, 'loanPrincipal');
  if (loan > acquisition.total + reformTotal) throw new FinanceInputError('loanPrincipal: supera adquisición + reforma');
  const cashInvested = projectCost - loan;
  const roi = ratio(netProfit, cashInvested);
  const annualizedRoi = roi !== null && roi > -1 && months > 0 ? Math.pow(1 + roi, 12 / months) - 1 : null;
  // Venta mínima: S·(1−scr) = projectCost  (con beneficio 0 no hay impuesto)
  const breakEvenSalePrice = scr < 1 ? projectCost / (1 - scr) : null;
  return {
    acquisition, reformTotal, holdingCosts, financingCost, projectCost, saleCosts, netSaleProceeds,
    grossMargin: salePrice - (acquisition.total + reformTotal), preTaxProfit, tax, netProfit,
    netMarginOnSale: ratio(netProfit, salePrice), cashInvested, roi, annualizedRoi, breakEvenSalePrice,
  };
}

/**
 * Precio de compra máximo para que el beneficio neto ≥ `targetReturn` × coste del proyecto (sin apalancamiento).
 * Resolución cerrada: con C = coste del proyecto, N = venta neta, K = objetivo/(1−impuesto): C = N/(1+K).
 * Devuelve null si ningún precio ≥ 0 cumple el objetivo.
 */
export function maxPurchasePriceForFlip(f: Omit<FlipInput, 'acquisition' | 'loanPrincipal'> & { acquisition: Omit<AcquisitionInput, 'price'>; targetReturn: number }): number | null {
  const target = nonneg(f.targetReturn, 'targetReturn');
  const tax = rate(f.acquisition.taxRate, 'taxRate'), agency = rate(f.acquisition.agencyRate ?? 0, 'agencyRate');
  const fixedClosing = nonneg(f.acquisition.notary, 'notary') + nonneg(f.acquisition.registry, 'registry') + nonneg(f.acquisition.gestoria, 'gestoria') + nonneg(f.acquisition.other ?? 0, 'other');
  const reformTotal = nonneg(f.reform, 'reform') * (1 + rate(f.reformContingencyRate, 'reformContingencyRate', 10));
  const holding = nonneg(f.holdingCostMonthly, 'holdingCostMonthly') * nonneg(f.holdingMonths, 'holdingMonths');
  const financing = nonneg(f.financingCost ?? 0, 'financingCost');
  const cgr = rate(f.capitalGainsRate, 'capitalGainsRate');
  if (cgr >= 1) return null;
  const N = nonneg(f.salePrice, 'salePrice') * (1 - rate(f.saleCostRate, 'saleCostRate'));
  const K = target / (1 - cgr);
  const C = N / (1 + K);
  const price = (C - fixedClosing - reformTotal - holding - financing) / (1 + tax + agency);
  return price >= 0 ? price : null;
}

// ---------- Compra y mantenimiento (estrategia A: buy & hold) ----------
export interface HoldInput {
  investment: InvestmentInput;
  rental: RentalInput;
  loan?: LoanInput;
  /** Años enteros ≥ 1. */
  years: number;
  /** Revalorización anual del inmueble (puede ser negativa). Supuesto del usuario. */
  appreciationRate: number;
  rentGrowthRate: number;
  opexGrowthRate: number;
  /** Gastos de venta al final (fracción del valor). */
  saleCostRate: number;
}
export interface HoldYear { year: number; collectedRent: number; opex: number; noi: number; debtService: number; cashFlow: number; loanBalance: number }
export interface HoldResult {
  equity: number; years: HoldYear[]; cumulativeCashFlow: number;
  finalValue: number; finalLoanBalance: number; netSaleProceeds: number;
  /** Cash flows acumulados + venta neta − capital propio inicial. */
  totalReturn: number; roi: number | null; irr: number | null; flows: number[];
}
export function holdAnalysis(h: HoldInput): HoldResult {
  const years = fin(h.years, 'years');
  if (!Number.isInteger(years) || years < 1) throw new FinanceInputError('years: entero ≥ 1');
  const loan = h.loan ?? h.investment.loan;
  const inv = totalInvestment({ ...h.investment, loan });
  const a = fin(h.appreciationRate, 'appreciationRate'), g = fin(h.rentGrowthRate, 'rentGrowthRate'), og = fin(h.opexGrowthRate, 'opexGrowthRate');
  if (a <= -1 || g <= -1 || og <= -1) throw new FinanceInputError('las tasas de crecimiento deben ser > −100 %');
  const sc = rate(h.saleCostRate, 'saleCostRate');
  const rent = nonneg(h.rental.monthlyRent, 'monthlyRent'), vac = rate(h.rental.vacancyRate, 'vacancyRate');
  const fixed = nonneg(h.rental.fixedOpexAnnual, 'fixedOpexAnnual'), vr = rate(h.rental.variableOpexRate, 'variableOpexRate');
  const ds = loan && loan.principal > 0 ? annualDebtService(loan) : 0, loanMonths = loan ? Math.round(loan.years * 12) : 0;
  const rows: HoldYear[] = [];
  for (let y = 1; y <= years; y++) {
    const collectedRent = rent * 12 * Math.pow(1 + g, y - 1) * (1 - vac);
    const opex = fixed * Math.pow(1 + og, y - 1) + collectedRent * vr, noi = collectedRent - opex;
    const monthsThisYear = Math.max(0, Math.min(12, loanMonths - (y - 1) * 12));
    const debtService = (ds / 12) * monthsThisYear;
    rows.push({ year: y, collectedRent, opex, noi, debtService, cashFlow: noi - debtService, loanBalance: loan ? loanBalance(loan, y * 12) : 0 });
  }
  const cumulativeCashFlow = rows.reduce((s, r) => s + r.cashFlow, 0);
  const finalValue = inv.acquisition.price * Math.pow(1 + a, years), finalLoanBalance = rows[rows.length - 1].loanBalance;
  const netSaleProceeds = finalValue * (1 - sc) - finalLoanBalance;
  const flows = [-inv.equity, ...rows.map((r, i) => r.cashFlow + (i === rows.length - 1 ? netSaleProceeds : 0))];
  const totalReturn = cumulativeCashFlow + netSaleProceeds - inv.equity;
  return { equity: inv.equity, years: rows, cumulativeCashFlow, finalValue, finalLoanBalance, netSaleProceeds, totalReturn, roi: ratio(totalReturn, inv.equity), irr: inv.equity > 0 ? irr(flows) : null, flows };
}

// ---------- Escenarios de riesgo ----------
/** Perturbación aplicada a un caso base. Todas las magnitudes las elige quien llama (no hay valores por defecto). */
export interface Shock {
  label: string;
  /** Variación relativa del precio de venta (−0,1 = −10 %). */
  salePriceDelta?: number;
  /** Variación relativa del precio de compra. */
  purchasePriceDelta?: number;
  /** Sobrecoste adicional de la reforma (fracción de la reforma base, se suma a la contingencia). */
  reformOverrunRate?: number;
  extraHoldingMonths?: number;
  /** Variación relativa de la renta mensual. */
  rentDelta?: number;
  /** Puntos absolutos de vacancia que se suman. */
  vacancyDelta?: number;
}
export function applyFlipShock(base: FlipInput, s: Shock): FlipInput {
  return {
    ...base,
    acquisition: { ...base.acquisition, price: base.acquisition.price * (1 + (s.purchasePriceDelta ?? 0)) },
    salePrice: base.salePrice * (1 + (s.salePriceDelta ?? 0)),
    reformContingencyRate: base.reformContingencyRate + (s.reformOverrunRate ?? 0),
    holdingMonths: base.holdingMonths + (s.extraHoldingMonths ?? 0),
  };
}
export function flipScenarios(base: FlipInput, shocks: Shock[]): { label: string; result: FlipResult }[] {
  return [{ label: 'Base', result: flipAnalysis(base) }, ...shocks.map((s) => ({ label: s.label, result: flipAnalysis(applyFlipShock(base, s)) }))];
}
export function applyRentalShock(inv: InvestmentInput, r: RentalInput, s: Shock): { investment: InvestmentInput; rental: RentalInput } {
  return {
    investment: { ...inv, acquisition: { ...inv.acquisition, price: inv.acquisition.price * (1 + (s.purchasePriceDelta ?? 0)) } },
    rental: { ...r, monthlyRent: r.monthlyRent * (1 + (s.rentDelta ?? 0)), vacancyRate: Math.min(1, r.vacancyRate + (s.vacancyDelta ?? 0)) },
  };
}
export function rentalScenarios(inv: InvestmentInput, r: RentalInput, loan: LoanInput | undefined, shocks: Shock[]): { label: string; result: RentalResult }[] {
  return [
    { label: 'Base', result: rentalAnalysis(inv, r, loan) },
    ...shocks.map((s) => { const x = applyRentalShock(inv, r, s); return { label: s.label, result: rentalAnalysis(x.investment, x.rental, loan) }; }),
  ];
}

// ---------- Estrategias ----------
/** A = comprar y mantener (proyección con revalorización y salida); B = comprar, reformar y vender; C = comprar para alquilar (régimen anual). */
export type StrategyId = 'A_buy_and_hold' | 'B_fix_and_flip' | 'C_buy_to_rent';
export const STRATEGY_LABEL: Record<StrategyId, string> = {
  A_buy_and_hold: 'A · Comprar y mantener',
  B_fix_and_flip: 'B · Comprar, reformar y vender',
  C_buy_to_rent: 'C · Comprar para alquilar',
};
