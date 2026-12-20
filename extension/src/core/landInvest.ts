// Calculadoras de inversión por caso de suelo. Todas las cifras las introduce el usuario: no hay precios ni tasas por defecto.
// Una partida vacía queda como «sin estimar» y se lista aparte: lo desconocido nunca se convierte en 0.
import { totalInvestment, round2, type Investment } from './finance';

export interface Line { id: string; label: string; value: number | null }
export interface ConversionInput {
  price: number | null; taxPct: number | null; notary: number | null; registry: number | null; gestoria: number | null;
  /** Obra / reforma / construcción */ works: number | null;
  /** Proyecto técnico y dirección de obra, honorarios */ fees: number | null;
  /** Tasas e impuestos de licencia y de obra */ licences: number | null;
  /** Agua, luz, saneamiento y acceso a la finca */ utilities: number | null;
  /** Legalización o regularización de lo construido */ legalisation: number | null;
  other: number | null; contingencyPct: number | null;
}
export const EMPTY_CONVERSION: ConversionInput = { price: null, taxPct: null, notary: null, registry: null, gestoria: null, works: null, fees: null, licences: null, utilities: null, legalisation: null, other: null, contingencyPct: null };

export interface ConversionResult {
  lines: Line[]; missing: string[]; complete: boolean;
  /** Suma de lo introducido, sin contar lo que falta */ known: number;
  investment: Investment | null; contingency: number; total: number | null;
}
const LABELS: [keyof ConversionInput, string][] = [['price', 'Precio de compra'], ['taxPct', 'Impuesto de compra (%)'], ['notary', 'Notaría'], ['registry', 'Registro'], ['gestoria', 'Gestoría'], ['works', 'Obra o reforma'], ['fees', 'Proyecto técnico y dirección de obra'], ['licences', 'Licencias y tasas'], ['utilities', 'Acometidas y acceso'], ['legalisation', 'Legalización o regularización'], ['contingencyPct', 'Contingencia (%)']];

export function conversionCost(i: ConversionInput): ConversionResult {
  const missing = LABELS.filter(([k]) => i[k] === null).map(([, l]) => l);
  const n = (v: number | null) => v ?? 0;
  const lines: Line[] = [
    { id: 'price', label: 'Precio de compra', value: i.price }, { id: 'works', label: 'Obra o reforma', value: i.works }, { id: 'fees', label: 'Proyecto técnico y dirección de obra', value: i.fees },
    { id: 'licences', label: 'Licencias y tasas', value: i.licences }, { id: 'utilities', label: 'Acometidas y acceso', value: i.utilities }, { id: 'legalisation', label: 'Legalización o regularización', value: i.legalisation }, { id: 'other', label: 'Otros', value: i.other },
  ];
  let investment: Investment | null = null;
  if (i.price !== null && i.taxPct !== null) {
    investment = totalInvestment({ acquisition: { price: i.price, taxRate: i.taxPct / 100, notary: n(i.notary), registry: n(i.registry), gestoria: n(i.gestoria) }, reform: n(i.works) + n(i.fees) + n(i.licences) + n(i.utilities) + n(i.legalisation), otherUpfront: n(i.other) });
  }
  const works = n(i.works) + n(i.fees) + n(i.licences) + n(i.utilities) + n(i.legalisation) + n(i.other);
  const contingency = i.contingencyPct === null ? 0 : works * (i.contingencyPct / 100);
  const known = (investment?.totalInvestment ?? n(i.price) + works) + contingency;
  const complete = missing.length === 0;
  return { lines, missing, complete, known: round2(known), investment, contingency: round2(contingency), total: complete && investment ? round2(investment.totalInvestment + contingency) : null };
}

// ---------- Explotación agraria ----------
export interface FarmInput { price: number | null; taxPct: number | null; closing: number | null; initialInvestment: number | null; annualRevenue: number | null; annualCosts: number | null; aidsPerYear: number | null }
export const EMPTY_FARM: FarmInput = { price: null, taxPct: null, closing: null, initialInvestment: null, annualRevenue: null, annualCosts: null, aidsPerYear: null };
export interface FarmResult { missing: string[]; invested: number | null; annualNet: number | null; grossYield: number | null; paybackYears: number | null }
const FL: [keyof FarmInput, string][] = [['price', 'Precio de compra'], ['taxPct', 'Impuesto de compra (%)'], ['closing', 'Gastos de cierre'], ['initialInvestment', 'Inversión inicial en la explotación'], ['annualRevenue', 'Ingresos anuales de la actividad'], ['annualCosts', 'Gastos anuales de la actividad']];
/** Rentabilidad simple (sin IRPF, sin amortización, sin financiación). `aidsPerYear` es opcional y NO se asume: solo se suma si lo pones tú. */
export function farmAnalysis(i: FarmInput): FarmResult {
  const missing = FL.filter(([k]) => i[k] === null).map(([, l]) => l);
  if (missing.length) return { missing, invested: null, annualNet: null, grossYield: null, paybackYears: null };
  const invested = i.price! * (1 + i.taxPct! / 100) + i.closing! + i.initialInvestment!;
  const annualNet = i.annualRevenue! + (i.aidsPerYear ?? 0) - i.annualCosts!;
  return { missing, invested: round2(invested), annualNet: round2(annualNet), grossYield: invested > 0 ? annualNet / invested : null, paybackYears: annualNet > 0 && invested > 0 ? round2(invested / annualNet) : null };
}
