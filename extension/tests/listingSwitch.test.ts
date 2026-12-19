import { afterEach, describe, expect, it, vi } from 'vitest';
import { decideSwitch, findSavedFor, hasWork, isFreshStamp, isOtherListing, scanStamp } from '../src/core/listingSwitch';
import { declared } from '../src/core/evidence';
import { newProperty } from '../src/core/property';

const empty = { price: '', area: '', rooms: '', notes: '' };
const A = 'https://www.idealista.com/inmueble/109697309/';
const B = 'https://www.idealista.com/inmueble/109700001/';
const withListing = (url: string | null) => { const p = newProperty('x'); p.listing = { portal: url ? 'idealista' : null, url }; return p; };

describe('hasWork', () => {
  it('is false for a brand-new dossier', () => expect(hasWork(newProperty('x'), empty)).toBe(false));
  it('is true once the Catastro answered a reference', () => { const p = newProperty('x'); p.rc = declared('33015A007001230000AO', '2026-12-13T00:00:00Z'); expect(hasWork(p, empty)).toBe(true); });
  it('is true when the user typed a price, an area, rooms or notes', () => {
    for (const k of ['price', 'area', 'rooms', 'notes'] as const) expect(hasWork(newProperty('x'), { ...empty, [k]: '12' })).toBe(true);
  });
  it('ignores whitespace-only fields', () => expect(hasWork(newProperty('x'), { ...empty, notes: '   ' })).toBe(false));
  it('is true when a checklist item was ticked', () => { const p = newProperty('x'); p.checklist[0].done = true; expect(hasWork(p, empty)).toBe(true); });
});

describe('isOtherListing', () => {
  it('detects another listing id', () => expect(isOtherListing(A, B)).toBe(true));
  it('ignores query string and hash', () => expect(isOtherListing(A, `${A}?xtmc=1#fotos`)).toBe(false));
  it('is false when the dossier has no listing yet', () => { expect(isOtherListing(null, A)).toBe(false); expect(isOtherListing(undefined, A)).toBe(false); });
});

describe('decideSwitch', () => {
  it('switches automatically when the dossier belongs to another listing, even in auto mode', () => {
    expect(decideSwitch(withListing(A), empty, B, true)).toBe('switch');
    expect(decideSwitch(withListing(A), empty, B, false)).toBe('switch');
  });
  it('proceeds on the same listing', () => expect(decideSwitch(withListing(A), empty, `${A}?x=1`, true)).toBe('proceed'));
  it('proceeds when there is nothing to lose', () => expect(decideSwitch(withListing(null), empty, A, true)).toBe('proceed'));
  it('asks (auto) or switches (explicit click) when a manual dossier has work', () => {
    const p = withListing(null); p.rc = declared('33015A007001230000AO', '2026-12-13T00:00:00Z');
    expect(decideSwitch(p, empty, A, true)).toBe('ask');
    expect(decideSwitch(p, empty, A, false)).toBe('switch');
  });
});

describe('findSavedFor', () => {
  const rec = (url: string | null, updatedAt: string) => ({ listing: { url }, updatedAt });
  it('finds the saved dossier of the same listing, ignoring query and hash', () => expect(findSavedFor([rec(B, '2026-12-01'), rec(A, '2026-12-02')], `${A}?x=1#y`)).toEqual(rec(A, '2026-12-02')));
  it('picks the most recently updated one when there are several', () => expect(findSavedFor([rec(A, '2026-12-01'), rec(A, '2026-12-09')], A)?.updatedAt).toBe('2026-12-09'));
  it('returns null when no dossier belongs to that listing or none has a listing', () => { expect(findSavedFor([rec(B, '2026-12-01'), rec(null, '2026-12-02')], A)).toBeNull(); expect(findSavedFor([], A)).toBeNull(); });
});

describe('isFreshStamp', () => {
  const stamp = (path: string, title: string) => ({ path, title });
  it('rejects a missing stamp', () => expect(isFreshStamp(undefined, B, null)).toBe(false));
  it('rejects a page that still shows the previous address', () => expect(isFreshStamp(stamp('/inmueble/109697309/', 'Casa A'), B, 'Casa A')).toBe(false));
  it('rejects the new address with the previous listing\'s title (content not rendered yet)', () => expect(isFreshStamp(stamp('/inmueble/109700001/', 'Casa A'), B, 'Casa A')).toBe(false));
  it('accepts the new address with a different title', () => expect(isFreshStamp(stamp('/inmueble/109700001/', 'Casa B'), B, 'Casa A')).toBe(true));
  it('accepts the new address when there is no previous title to compare', () => expect(isFreshStamp(stamp('/inmueble/109700001/', 'Casa A'), B, null)).toBe(true));
  it('rejects an invalid tab address', () => expect(isFreshStamp(stamp('/x', 't'), 'no-url', null)).toBe(false));
});

describe('scanStamp (injected into the tab)', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('returns only the address path and the title (simulated page)', () => {
    vi.stubGlobal('location', { pathname: '/inmueble/109700001/', href: 'https://www.idealista.com/inmueble/109700001/?secret=1', search: '?secret=1' });
    vi.stubGlobal('document', { title: 'Casa rural en venta', body: { innerText: 'texto privado que no debe salir' } });
    expect(scanStamp()).toEqual({ path: '/inmueble/109700001/', title: 'Casa rural en venta' });
  });
  it('trims very long titles to 200 characters and tolerates an empty one', () => {
    vi.stubGlobal('location', { pathname: '/x' });
    vi.stubGlobal('document', { title: 'a'.repeat(500) });
    expect(scanStamp().title).toHaveLength(200);
    vi.stubGlobal('document', { title: '' });
    expect(scanStamp().title).toBe('');
  });
});
