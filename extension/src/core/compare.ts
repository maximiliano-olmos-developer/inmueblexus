// COMPARADOR: hasta cinco inmuebles. La recomendación siempre va con su justificación y sus reservas; nunca una conclusión sin explicar.
export const MAX_COMPARE = 5;
export interface CompareItem {
  id: string; name: string; price: number | null; areaM2: number | null; zone: string | null; condition: string | null;
  reformCost: number | null; totalCost: number | null; estimatedValue: number | null; netYield: number | null;
  risks: string[]; verification: 'alta' | 'media' | 'baja'; score: number | null;
}
export interface CompareRow { id: string; pricePerM2: number | null; margin: number | null }
export interface CompareResult {
  rows: CompareRow[]; winners: { criterion: string; id: string; text: string }[];
  recommendation: { id: string | null; text: string; reasons: string[]; caveats: string[] };
}
const ppm = (c: CompareItem) => (c.price && c.areaM2 ? c.price / c.areaM2 : null);
export function compareItems(items: CompareItem[]): CompareResult {
  if (items.length < 2) throw new RangeError('Selecciona al menos dos inmuebles.');
  if (items.length > MAX_COMPARE) throw new RangeError(`Máximo ${MAX_COMPARE} inmuebles.`);
  const rows = items.map((c) => ({ id: c.id, pricePerM2: ppm(c), margin: c.totalCost && c.estimatedValue ? (c.estimatedValue - c.totalCost) / c.estimatedValue : null }));
  const nm = (id: string) => items.find((c) => c.id === id)!.name;
  const best = (crit: string, vals: (number | null)[], dir: 1 | -1, text: (v: number) => string) => {
    const c = vals.map((v, k) => ({ v, id: items[k].id })).filter((x): x is { v: number; id: string } => x.v !== null);
    if (c.length < 2) return null; // un único dato no permite comparar
    const w = c.reduce((a, b) => (b.v * dir > a.v * dir ? b : a)); return { criterion: crit, id: w.id, text: `${nm(w.id)}: ${text(w.v)}` };
  };
  const winners = [
    best('Precio por m²', rows.map((r) => r.pricePerM2), -1, (v) => `${Math.round(v).toLocaleString('es-ES')} €/m²`),
    best('Margen valor–coste', rows.map((r) => r.margin), 1, (v) => `${(v * 100).toFixed(0)} % de margen`),
    best('Rentabilidad neta', items.map((c) => c.netYield), 1, (v) => `${(v * 100).toFixed(1)} %`),
    best('Menor coste total', items.map((c) => c.totalCost), -1, (v) => `${Math.round(v).toLocaleString('es-ES')} €`),
    best('Puntuación de oportunidad', items.map((c) => c.score), 1, (v) => `${v.toFixed(0)}/100`),
  ].filter((w): w is NonNullable<typeof w> => w !== null);
  const scored = items.filter((c) => c.score !== null);
  if (scored.length < 2) return { rows, winners, recommendation: { id: null, text: 'No hay datos suficientes para recomendar: faltan puntuaciones en al menos dos inmuebles.', reasons: [], caveats: ['Completa precio, superficie, comparables, renta y reforma de cada inmueble.'] } };
  const top = scored.reduce((a, b) => (b.score! > a.score! ? b : a)); const second = scored.filter((c) => c.id !== top.id).reduce((a, b) => (b.score! > a.score! ? b : a));
  const gap = top.score! - second.score!;
  const reasons = [`${top.name} obtiene la mayor puntuación de oportunidad (${top.score!.toFixed(0)}/100) frente a ${second.name} (${second.score!.toFixed(0)}/100).`, ...winners.filter((w) => w.id === top.id && w.criterion !== 'Puntuación de oportunidad').map((w) => `Lidera en ${w.criterion.toLowerCase()} (${w.text.split(': ')[1]}).`)];
  const caveats: string[] = [];
  if (gap < 5) caveats.push(`La diferencia con ${second.name} es de solo ${gap.toFixed(0)} puntos: no es concluyente.`);
  if (top.verification === 'baja') caveats.push(`${top.name} tiene un nivel de verificación bajo: la puntuación se apoya en datos poco contrastados.`);
  if (top.risks.length) caveats.push(`Riesgos de ${top.name}: ${top.risks.slice(0, 3).join(' · ')}`);
  caveats.push('La puntuación depende de los supuestos introducidos (renta, reforma, comparables). Revisa cada uno antes de decidir.');
  return { rows, winners, recommendation: { id: top.id, text: `Con los datos actuales, ${top.name} es la opción mejor puntuada, no una compra aconsejada.`, reasons, caveats } };
}
