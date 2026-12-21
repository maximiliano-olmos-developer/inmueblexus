// REFORM COST ESTIMATOR. NO incluye precios unitarios: el usuario los introduce (de presupuestos o tarifas que él elija). Sin precio, la partida queda pendiente.
// Nada se inventa. Una partida sin cantidad no se estima ni se cuenta como 0: se lista como pendiente.
export type ReformLevel = 'basica' | 'media' | 'integral';
export const LEVEL_LABEL: Record<ReformLevel, string> = { basica: 'Reforma básica', media: 'Reforma media', integral: 'Reforma integral' };
export type Basis = 'm2' | 'ud' | 'm2_manual';
export interface ReformItem { id: string; label: string; basis: Basis; unitPrice: number | null; levels: ReformLevel[]; unitLabel: string }

export const DEFAULT_ITEMS: ReformItem[] = [
  { id: 'pintura', label: 'Pintura', basis: 'm2', unitPrice: null, levels: ['basica', 'media', 'integral'], unitLabel: '€/m² útil' },
  { id: 'suelos', label: 'Suelos', basis: 'm2', unitPrice: null, levels: ['media', 'integral'], unitLabel: '€/m² útil' },
  { id: 'electricidad', label: 'Electricidad', basis: 'm2', unitPrice: null, levels: ['integral'], unitLabel: '€/m² útil' },
  { id: 'fontaneria', label: 'Fontanería', basis: 'm2', unitPrice: null, levels: ['integral'], unitLabel: '€/m² útil' },
  { id: 'cocina', label: 'Cocina', basis: 'ud', unitPrice: null, levels: ['media', 'integral'], unitLabel: '€/cocina' },
  { id: 'banos', label: 'Baños', basis: 'ud', unitPrice: null, levels: ['basica', 'media', 'integral'], unitLabel: '€/baño' },
  { id: 'carpinteria', label: 'Carpintería interior (puertas)', basis: 'ud', unitPrice: null, levels: ['media', 'integral'], unitLabel: '€/puerta' },
  { id: 'ventanas', label: 'Ventanas', basis: 'ud', unitPrice: null, levels: ['integral'], unitLabel: '€/ventana' },
  { id: 'fachada', label: 'Fachada', basis: 'm2_manual', unitPrice: null, levels: ['integral'], unitLabel: '€/m² de fachada' },
  { id: 'cubierta', label: 'Cubierta', basis: 'm2_manual', unitPrice: null, levels: ['integral'], unitLabel: '€/m² de cubierta' },
];
export type ConditionKey = 'bueno' | 'regular' | 'malo';
export interface ReformInput {
  areaM2: number; rooms: number; baths: number; windows?: number; kitchens?: number; level: ReformLevel;
  /** Superficies que no se deducen de la superficie útil: sin ellas fachada y cubierta quedan pendientes. */
  facadeM2?: number; roofM2?: number;
  /** Estado actual: ajusta la contingencia sugerida, no los precios. */
  condition?: ConditionKey;
  /** Partidas incluidas por el usuario (anula el nivel). */
  includeOverride?: Record<string, boolean>;
  /** Precios unitarios modificados por el usuario. */
  prices?: Record<string, number>;
  contingencyRate?: number; extraRate?: number;
}
export interface ReformLine { id: string; label: string; quantity: number; unitPrice: number; unitLabel: string; subtotal: number }
export interface ReformResult {
  level: ReformLevel; lines: ReformLine[]; pending: { id: string; label: string; reason: string }[];
  subtotal: number; contingencyRate: number; contingency: number; extraRate: number; extra: number; total: number; perM2: number | null;
  status: 'estimate'; disclaimer: string;
}
export const REFORM_DISCLAIMER = 'Estimación orientativa calculada con los precios unitarios que has introducido. Contrasta siempre con presupuestos de profesionales antes de decidir.';
export const SUGGESTED_CONTINGENCY: Record<ConditionKey, number> = { bueno: 0.1, regular: 0.15, malo: 0.2 };

const nonneg = (n: number | undefined, name: string) => { if (n === undefined) return 0; if (!Number.isFinite(n) || n < 0) throw new RangeError(`${name}: valor no válido`); return n; };
export function reformEstimate(i: ReformInput, items: ReformItem[] = DEFAULT_ITEMS): ReformResult {
  const area = nonneg(i.areaM2, 'areaM2'); if (area <= 0) throw new RangeError('areaM2: indica la superficie');
  const cont = i.contingencyRate ?? SUGGESTED_CONTINGENCY[i.condition ?? 'regular']; const extraRate = i.extraRate ?? 0;
  if (cont < 0 || cont > 1 || extraRate < 0 || extraRate > 1) throw new RangeError('porcentajes fuera de rango');
  const lines: ReformLine[] = []; const pending: ReformResult['pending'] = [];
  for (const it of items) {
    const on = i.includeOverride?.[it.id] ?? it.levels.includes(i.level); if (!on) continue;
    const rawPrice = i.prices?.[it.id] ?? it.unitPrice; const price = rawPrice === null ? null : nonneg(rawPrice, `precio ${it.id}`);
    let q: number | null = null; let reason = '';
    if (it.basis === 'm2') q = area;
    else if (it.id === 'banos') q = nonneg(i.baths, 'baths') || null, reason = 'Indica el número de baños.';
    else if (it.id === 'cocina') { q = i.kitchens ?? 1; reason = 'Indica el número de cocinas.'; }
    else if (it.id === 'carpinteria') { q = i.rooms > 0 || i.baths > 0 ? nonneg(i.rooms, 'rooms') + nonneg(i.baths, 'baths') + 1 : null; reason = 'Indica habitaciones y baños (se cuenta una puerta por estancia más la de entrada).'; }
    else if (it.id === 'ventanas') { q = i.windows && i.windows > 0 ? i.windows : null; reason = 'Indica el número de ventanas.'; }
    else if (it.id === 'fachada') { q = i.facadeM2 && i.facadeM2 > 0 ? i.facadeM2 : null; reason = 'Indica los m² de fachada.'; }
    else if (it.id === 'cubierta') { q = i.roofM2 && i.roofM2 > 0 ? i.roofM2 : null; reason = 'Indica los m² de cubierta.'; }
    if (price === null) { pending.push({ id: it.id, label: it.label, reason: 'Introduce el precio unitario (€).' }); continue; }
    if (q === null || q === 0) { pending.push({ id: it.id, label: it.label, reason: reason || 'Falta la cantidad.' }); continue; }
    lines.push({ id: it.id, label: it.label, quantity: q, unitPrice: price, unitLabel: it.unitLabel, subtotal: q * price });
  }
  const subtotal = lines.reduce((s, l) => s + l.subtotal, 0); const contingency = subtotal * cont; const extra = subtotal * extraRate;
  const total = subtotal + contingency + extra;
  return { level: i.level, lines, pending, subtotal, contingencyRate: cont, contingency, extraRate, extra, total, perM2: total / area, status: 'estimate', disclaimer: REFORM_DISCLAIMER };
}
/** Las tres reformas de referencia con los mismos datos, para comparar niveles. */
export const reformAllLevels = (i: Omit<ReformInput, 'level'>, items?: ReformItem[]) => (['basica', 'media', 'integral'] as ReformLevel[]).map((level) => reformEstimate({ ...i, level }, items));
