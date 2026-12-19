// Estado de una fuente en DATA SOURCES. «INTEGRADA» exige conexión funcional PROBADA; «OPERATIVA» exige además una comprobación de disponibilidad reciente y correcta.
import type { SourceRecord } from '../sources/registry';
export type SourceState = 'INTEGRADA' | 'OPERATIVA' | 'SINCRONIZANDO' | 'SIN VERIFICAR' | 'NO DISPONIBLE' | 'ERROR';
export interface Health { checkedAt: string; available: boolean; detail?: string; running?: boolean; records?: number | null }
export const HEALTH_TTL_MS = 10 * 60_000;
export function sourceState(s: SourceRecord, h: Health | undefined, now = Date.now()): SourceState {
  if (h?.running) return 'SINCRONIZANDO';
  if (s.implementation === 'not_implemented') return h && !h.available ? 'NO DISPONIBLE' : 'SIN VERIFICAR';
  if (s.verification !== 'live_tested') return h?.available === false ? 'ERROR' : 'SIN VERIFICAR';
  if (!h) return 'INTEGRADA';
  if (!h.available) return 'ERROR';
  return now - new Date(h.checkedAt).getTime() <= HEALTH_TTL_MS ? 'OPERATIVA' : 'INTEGRADA';
}
