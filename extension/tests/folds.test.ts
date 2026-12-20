import { describe, expect, it } from 'vitest';
import { foldIsOpen, foldSet, sanitizeFolds } from '../src/core/folds';
import { followCurrent } from '../src/core/listingSwitch';

describe('folds', () => {
  it('usa el valor por defecto si no hay estado recordado', () => {
    expect(foldIsOpen({}, 'a', true)).toBe(true);
    expect(foldIsOpen({}, 'a', false)).toBe(false);
  });
  it('el estado recordado gana al valor por defecto', () => {
    expect(foldIsOpen({ a: false }, 'a', true)).toBe(false);
    expect(foldIsOpen({ a: true }, 'a', false)).toBe(true);
  });
  it('solo guarda lo que difiere del valor por defecto y no muta el original', () => {
    const base = { x: true };
    const s1 = foldSet(base, 'a', false, true);
    expect(s1).toEqual({ x: true, a: false });
    expect(base).toEqual({ x: true });
    expect(foldSet(s1, 'a', true, true)).toEqual({ x: true });
  });
  it('descarta basura procedente del almacenamiento', () => {
    expect(sanitizeFolds(null)).toEqual({});
    expect(sanitizeFolds([true])).toEqual({});
    expect(sanitizeFolds({ a: true, b: 'sí', c: 1, ['x'.repeat(81)]: true })).toEqual({ a: true });
  });
});

describe('followCurrent (Suelo y ley sigue al expediente en curso)', () => {
  it('salta al expediente nuevo cuando aparece en la lista', () => {
    expect(followCurrent(['new', 'old'], 'old', 'new', 'old')).toBe('new');
  });
  it('no cambia si ya está seleccionado', () => {
    expect(followCurrent(['new', 'old'], 'new', 'new', null)).toBeNull();
  });
  it('respeta la elección manual del usuario una vez seguido el actual', () => {
    expect(followCurrent(['new', 'old'], 'old', 'new', 'new')).toBeNull();
  });
  it('si el expediente en curso aún no está en la lista (sin referencia catastral), no toca la selección válida', () => {
    expect(followCurrent(['old'], 'old', 'new', null)).toBeNull();
  });
  it('si lo elegido desaparece, pasa al primero', () => {
    expect(followCurrent(['a', 'b'], 'gone', undefined, null)).toBe('a');
    expect(followCurrent([], 'gone', undefined, null)).toBe('');
  });
});
