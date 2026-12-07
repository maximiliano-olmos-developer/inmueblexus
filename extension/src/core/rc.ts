// Cadastral reference (referencia catastral). Only the format is checked; the check letters are NOT validated here.
export type RcKind = 'parcel' | 'property';
export type RcResult = { ok: true; rc: string; kind: RcKind } | { ok: false; reason: 'empty' | 'length' | 'chars' | 'format' };

export const normalizeRc = (raw: string) => raw.replace(/[\s.-]/g, '').toUpperCase();

export function parseRc(raw: string): RcResult {
  const rc = normalizeRc(raw);
  if (!rc) return { ok: false, reason: 'empty' };
  if (!/^[0-9A-Z]+$/.test(rc)) return { ok: false, reason: 'chars' };
  if (rc.length === 14) return { ok: true, rc, kind: 'parcel' };
  if (rc.length === 20) return /^[0-9A-Z]{14}[0-9]{4}[A-Z]{2}$/.test(rc) ? { ok: true, rc, kind: 'property' } : { ok: false, reason: 'format' };
  return { ok: false, reason: 'length' };
}
export const RC_ERROR_ES: Record<'empty' | 'length' | 'chars' | 'format', string> = {
  empty: 'Introduce una referencia catastral.',
  length: 'La referencia catastral tiene 14 caracteres (parcela) o 20 (inmueble).',
  chars: 'La referencia catastral solo contiene letras y números.',
  format: 'Los 20 caracteres no siguen el formato habitual: 14 de parcela, 4 de cargo (números) y 2 letras de control.',
};
