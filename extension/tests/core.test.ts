import { beforeEach, describe, expect, it } from 'vitest';
import { declared, official, STATUS_LABEL } from '../src/core/evidence';
import { detectPortal } from '../src/core/portals';
import { findDiscrepancies, newProperty, withDeclared } from '../src/core/property';
import { normalizeRc, parseRc } from '../src/core/rc';
import { deleteProperty, getProperty, listProperties, MAX_PROPERTIES, saveProperty } from '../src/core/store';
import { RC20 } from './fixtures/catastro';

describe('cadastral reference', () => {
  it('normalizes and classifies 14 and 20 character references', () => {
    expect(normalizeRc(' 1234567ab1234c-0001 xy ')).toBe(RC20);
    expect(parseRc(RC20)).toEqual({ ok: true, rc: RC20, kind: 'property' });
    expect(parseRc(RC20.slice(0, 14))).toMatchObject({ ok: true, kind: 'parcel' });
  });
  it('rejects bad input with a reason', () => {
    expect(parseRc('')).toEqual({ ok: false, reason: 'empty' });
    expect(parseRc('12345')).toEqual({ ok: false, reason: 'length' });
    expect(parseRc('1234567AB1234C!')).toEqual({ ok: false, reason: 'chars' });
    expect(parseRc('1234567AB1234C00011Y')).toEqual({ ok: false, reason: 'format' });
    expect(parseRc("1'; DROP TABLE x;--")).toMatchObject({ ok: false });
  });
});

describe('portal detection', () => {
  it('recognizes supported portals, drops tracking parameters and extracts the Idealista id', () => {
    expect(detectPortal('https://www.idealista.com/inmueble/12345678/?utm_source=x#foto')).toEqual({ portal: 'idealista', listingUrl: 'https://www.idealista.com/inmueble/12345678/', listingId: '12345678' });
    expect(detectPortal('https://www.fotocasa.es/es/comprar/vivienda/x/1/d?a=1')?.portal).toBe('fotocasa');
    expect(detectPortal('https://www.habitaclia.com/comprar-piso-x.htm')?.portal).toBe('habitaclia');
    expect(detectPortal('https://www.pisos.com/comprar/x/')?.portal).toBe('pisos');
  });
  it('rejects unknown hosts, look-alike domains, non-https and garbage', () => {
    for (const u of ['https://example.com/x', 'https://idealista.com.evil.io/inmueble/1', 'http://www.idealista.com/inmueble/1', 'not a url', 'javascript:alert(1)']) expect(detectPortal(u)).toBeNull();
  });
});

describe('evidence and discrepancies', () => {
  const ev = { sourceId: 's', sourceName: 'S', url: 'https://x', queriedAt: '2026-12-06T10:00:00Z', dataUpdatedAt: null };
  it('official data is never marked as verified automatically', () => { expect(official(1, ev).status).toBe('official'); expect(declared(1).status).toBe('declared'); });
  it('has a label for each of the 7 states', () => { expect(Object.keys(STATUS_LABEL)).toHaveLength(7); });
  it('flags area differences above tolerance as pending indications, not conclusions', () => {
    const p = withDeclared({ ...newProperty('a'), builtAreaM2: official(100, ev) }, { areaM2: 130 });
    const d = findDiscrepancies(p);
    expect(d.find((x) => x.id === 'area')?.detail).toMatch(/confirmar/);
    expect(findDiscrepancies(withDeclared({ ...newProperty('a'), builtAreaM2: official(100, ev) }, { areaM2: 105 })).find((x) => x.id === 'area')).toBeUndefined();
  });
  it('does not compare when a value is missing', () => { expect(findDiscrepancies(withDeclared(newProperty('a'), { areaM2: 80 }))).toEqual([]); });
  it('withDeclared ignores empty or invalid values', () => {
    const p = withDeclared(newProperty('a'), { price: NaN, areaM2: null, rooms: 3, notes: '  ' });
    expect(p.declared.price.status).toBe('not_queried'); expect(p.declared.rooms).toMatchObject({ value: 3, status: 'declared' }); expect(p.declared.notes.status).toBe('not_queried');
  });
});

describe('local store', () => {
  const mem = new Map<string, string>();
  beforeEach(() => { mem.clear(); (globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) }; });
  it('saves, updates in place, lists and deletes', async () => {
    const p = newProperty('p1'); expect(await saveProperty(p)).toBe(true);
    await saveProperty({ ...p, updatedAt: 'later' }); expect(await listProperties()).toHaveLength(1);
    expect((await getProperty('p1'))?.updatedAt).toBe('later');
    await deleteProperty('p1'); expect(await getProperty('p1')).toBeNull();
  });
  it('refuses new records beyond the local limit but still updates existing ones', async () => {
    for (let i = 0; i < MAX_PROPERTIES; i++) await saveProperty(newProperty(`p${i}`));
    expect(await saveProperty(newProperty('extra'))).toBe(false);
    expect(await saveProperty(newProperty('p0'))).toBe(true);
  });
});
