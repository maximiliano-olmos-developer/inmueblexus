// Due diligence documental: tres estados por punto (VERIFICADO / PENDIENTE DE VERIFICACIÓN / ALERTA).
// La extensión NO consulta titularidad, cargas ni deudas: son datos protegidos o registrales. Solo organiza qué hay que pedir.
import type { ChecklistItem } from './property';
import type { ListingSignal, SignalKind } from './listingSignals';

/** Sede electrónica del Colegio de Registradores, donde se tramita la nota simple (URL citada en resoluciones del BOE).
 *  El precio y los requisitos vigentes se consultan allí: no se guardan en la app. */
export const NOTA_SIMPLE_URL = 'https://sede.registradores.org/site/home';
export const NOTA_SIMPLE_HELP = 'La nota simple se solicita en la sede del Colegio de Registradores. Hace falta indicar interés legítimo y datos de identificación; tiene un coste que se muestra allí. Es información registral sin valor de certificación.';

export type DDState = 'verified' | 'pending' | 'alert';
export const DD_STATE_LABEL: Record<DDState, string> = { verified: 'VERIFICADO', pending: 'PENDIENTE DE VERIFICACIÓN', alert: 'ALERTA' };
export interface DDItem { id: string; label: string; state: DDState; reasons: string[] }

/** Qué puntos del expediente afecta cada tipo de indicio. */
const AFFECTS: Record<SignalKind, string[]> = {
  bank_owned: ['nota-simple', 'ocupacion'],
  foreclosure: ['nota-simple', 'ocupacion'],
  auction: ['nota-simple', 'ocupacion'],
  inheritance: ['nota-simple'],
  co_ownership: ['nota-simple'],
  occupied: ['ocupacion'],
  bare_ownership: ['nota-simple', 'ocupacion'],
};

/** done = el usuario ha marcado que dispone del documento (no lo revisa la app) → VERIFICADO por el usuario.
 *  Sin documento: ALERTA si algún indicio del anuncio lo hace especialmente relevante; si no, PENDIENTE. */
export function dueDiligence(checklist: ChecklistItem[], signals: ListingSignal[] | undefined): DDItem[] {
  const sig = Array.isArray(signals) ? signals : [];
  return checklist.map((c) => {
    const hits = sig.filter((s) => AFFECTS[s.kind]?.includes(c.id));
    const reasons = hits.map((s) => `${s.label}: «${s.phrases.join('», «')}». ${s.check}`);
    return { id: c.id, label: c.label, state: c.done ? 'verified' : hits.length ? 'alert' : 'pending', reasons: c.done ? [] : reasons };
  });
}
