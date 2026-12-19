// @vitest-environment jsdom
import { expect, test, vi } from 'vitest';
import { auctionTabUrl, detectBoe, extractPageInPage, parseBienes, parseEuros, parseGeneral, splitStreet } from '../src/core/boe';
import { detectPortal } from '../src/core/portals';
import { auctionRecord, BoeSubastasProvider, decodeHtml } from '../src/sources/boeSubastas';
import { findDiscrepancies, newProperty } from '../src/core/property';
import { official } from '../src/core/evidence';
import { BIENES_LIST_MULTILOT, BIENES_NO_RC, BIENES_SINGLE, BIENES_TWO, GENERAL_MULTI, GENERAL_SINGLE, LOT } from './fixtures/boe';

const read = (html: string) => extractPageInPage(new DOMParser().parseFromString(html, 'text/html'));
const resp = (body: string, init: ResponseInit = { status: 200 }) => Promise.resolve(new Response(body, init));

test('detectBoe / detectPortal: auction pages keep only the identifier; announcements keep only the id; junk is rejected', () => {
  expect(detectBoe('https://subastas.boe.es/detalleSubasta.php?idSub=SUB-JA-2026-258124&ver=3&idBus=abc&idLote=2')).toEqual({ kind: 'subasta', id: 'SUB-JA-2026-258124', url: 'https://subastas.boe.es/detalleSubasta.php?idSub=SUB-JA-2026-258124', lot: 2 });
  expect(detectBoe('https://subastas.boe.es/detalleSubasta.php?idSub=SUB-AT-2026-26R2886001022')?.id).toBe('SUB-AT-2026-26R2886001022');
  expect(detectBoe('https://subastas.boe.es/detalleSubasta.php?idSub=SUB-RC-2019-000969B')?.id).toBe('SUB-RC-2019-000969B');
  expect(detectBoe('https://www.boe.es/diario_boe/txt.php?id=BOE-B-2025-31165&foo=1')).toEqual({ kind: 'anuncio', id: 'BOE-B-2025-31165', url: 'https://www.boe.es/diario_boe/txt.php?id=BOE-B-2025-31165', lot: null });
  for (const bad of ['http://subastas.boe.es/detalleSubasta.php?idSub=SUB-JA-2026-1234', 'https://subastas.boe.es/detalleSubasta.php?idSub=x', 'https://subastas.boe.es/busqueda.php', 'https://evil.es/detalleSubasta.php?idSub=SUB-JA-2026-258124', 'https://www.boe.es/boe/dias/2025/09/01/pdfs/BOE-B-2025-31165.pdf', 'nope'])
    expect(detectBoe(bad)).toBeNull();
  expect(detectPortal('https://subastas.boe.es/detalleSubasta.php?idSub=SUB-JA-2026-258124&ver=1')).toEqual({ portal: 'boe', listingUrl: 'https://subastas.boe.es/detalleSubasta.php?idSub=SUB-JA-2026-258124', listingId: 'SUB-JA-2026-258124' });
  expect(detectPortal('https://www.idealista.com/inmueble/123456/')?.portal).toBe('idealista');
  expect(auctionTabUrl('SUB-JA-2026-1234', 3, 2)).toBe('https://subastas.boe.es/detalleSubasta.php?idSub=SUB-JA-2026-1234&ver=3&idLote=2');
});

test('parseEuros understands Spanish money formats and gives null for text', () => {
  expect(parseEuros('199.407,52 €')).toBe(199407.52); expect(parseEuros('9.970,38 €')).toBe(9970.38); expect(parseEuros('1.505,49')).toBe(1505.49);
  expect(parseEuros('82325')).toBe(82325); expect(parseEuros('0,00 €')).toBe(0);
  expect(parseEuros('Sin puja mínima')).toBeNull(); expect(parseEuros('No consta')).toBeNull(); expect(parseEuros(null)).toBeNull();
});

test('general tab: money, dates, status and lots are read by label (accents and case ignored); missing labels stay null', () => {
  const g = parseGeneral(read(GENERAL_SINGLE));
  expect(g).toMatchObject({ type: 'JUDICIAL EN VÍA DE APREMIO', valor: 199407.52, tasacion: 210000, deposit: 9970.38, step: 3988.15, claimed: 135353.97, announcement: 'BOE-B-2026-19427', lotCount: null });
  expect(g.end).toContain('2026-12-16T18:00:00+01:00'); expect(g.status).toMatch(/^Celebrándose/); expect(g.minBid).toBe('Sin puja mínima');
  const m = parseGeneral(read(GENERAL_MULTI)); expect(m.lotCount).toBe(2); expect(m.deposit).toBeNull(); expect(m.tasacion).toBeNull();
});

test('bienes tab: one lot per "Bien N" heading; reference from the field (hyphens, spaces) or from the description; vehicles are not properties', () => {
  const one = parseBienes(read(BIENES_SINGLE));
  expect(one).toHaveLength(1);
  expect(one[0]).toMatchObject({ isProperty: true, assetType: 'Inmueble (Vivienda)', rcs: ['6998203VK4669H0011DJ'], locality: 'MADRID', province: 'Madrid', postalCode: '28031', cargas: 'Libre de cargas', idufir: '28106000567218', habitual: 'Sí' });
  const two = parseBienes(read(BIENES_TWO));
  expect(two.map((l) => [l.assetType, l.isProperty, l.rcs])).toEqual([['Inmueble (Garaje)', true, ['6214006VK8061S0001AM']], ['Inmueble (Trastero)', true, ['6214006VK8061S0002QR']], ['Vehículo (Turismo)', false, []]]);
  const none = parseBienes(read(BIENES_NO_RC)); expect(none[0].rcs).toEqual([]); expect(none[0].address).toBe('C/ LEON Y CASTILLO 45, 2º A');
  expect(parseBienes(read('<html><body><p>nada</p></body></html>'))).toEqual([]);
});

test('splitStreet turns a BOE address into the Catastro form fields', () => {
  expect(splitStreet('CALLE MARTIN MUÑOZ DE POSADAS 8 Pl:01 Pt:I')).toEqual({ viaType: 'CL', street: 'MARTIN MUÑOZ DE POSADAS', number: '8' });
  expect(splitStreet('C/ LEON Y CASTILLO 45, 2º A')).toEqual({ viaType: 'CL', street: 'LEON Y CASTILLO', number: '45' });
  expect(splitStreet('AV. DEL MAR 12')).toEqual({ viaType: 'AV', street: 'DEL MAR', number: '12' });
  expect(splitStreet('PLAZA MAYOR, S/N')).toEqual({ viaType: 'PZ', street: 'MAYOR', number: '' });
  expect(splitStreet(null)).toBeNull(); expect(splitStreet('  ')).toBeNull();
});

test('loadAuction: single lot reads the general and bienes tabs and logs both queries', async () => {
  const f = vi.fn((url: string) => resp(url.includes('ver=1') ? GENERAL_SINGLE : BIENES_SINGLE)) as unknown as typeof fetch;
  const prov = new BoeSubastasProvider(f, () => new Date('2026-12-14T10:00:00Z'), undefined, 0);
  const load = await prov.loadAuction(detectBoe('https://subastas.boe.es/detalleSubasta.php?idSub=SUB-JA-2026-000001')!);
  expect(f).toHaveBeenCalledTimes(2); expect(load.queries.map((q) => q.ok)).toEqual([true, true]); expect(load.lots).toHaveLength(1);
  const rec = auctionRecord(load, 0);
  expect(rec.valor).toMatchObject({ value: 199407.52, status: 'official' }); expect(rec.deposit.value).toBe(9970.38); expect(rec.rcCount).toBe(1);
  expect(rec.valor.evidence?.sourceId).toBe('boe-subastas'); expect(rec.finca.value).toBe('28106000567218'); expect(rec.possession.value).toBe('Sin datos');
});

test('loadAuction: multi-lot walks every idLote link; the general tab money is NOT attributed to a single lot', async () => {
  const lots: Record<string, string> = { '1': LOT('1116303VK3611N0010QJ', 'CALLE A 1', '120.000,00 €'), '2': LOT('1116303VK3611N0011WK', 'CALLE A 1', '180.000,00 €') };
  const f = vi.fn((url: string) => {
    if (url.includes('ver=1')) return resp(GENERAL_MULTI);
    const n = /idLote=(\d)/.exec(url)?.[1]; return resp(n ? lots[n] : BIENES_LIST_MULTILOT);
  }) as unknown as typeof fetch;
  const load = await new BoeSubastasProvider(f, () => new Date('2026-12-14T10:00:00Z'), undefined, 0).loadAuction(detectBoe('https://subastas.boe.es/detalleSubasta.php?idSub=SUB-JA-2026-000002')!);
  expect(load.lots.map((l) => [l.lotNumber, l.rcs[0], l.valor])).toEqual([[1, '1116303VK3611N0010QJ', 120000], [2, '1116303VK3611N0011WK', 180000]]);
  const r1 = auctionRecord(load, 0); expect(r1.valor.value).toBe(120000); expect(r1.lot).toBe(1); expect(r1.lotCount).toBe(2); expect(r1.deposit.status).toBe('unavailable');
  expect(f).toHaveBeenCalledTimes(4);
});

test('loadAuction: errors carry the query log; a failed general tab alone does not fail the load', async () => {
  const ref = detectBoe('https://subastas.boe.es/detalleSubasta.php?idSub=SUB-JA-2026-000001')!;
  const down = vi.fn(() => Promise.reject(new Error('x'))) as unknown as typeof fetch;
  await expect(new BoeSubastasProvider(down, undefined, undefined, 0).loadAuction(ref)).rejects.toMatchObject({ kind: 'network', queries: expect.any(Array) });
  const limited = vi.fn(() => resp('', { status: 429 })) as unknown as typeof fetch;
  await expect(new BoeSubastasProvider(limited, undefined, undefined, 0).loadAuction(ref)).rejects.toMatchObject({ kind: 'rate_limit' });
  const empty = vi.fn(() => resp('<html><body>vacío</body></html>')) as unknown as typeof fetch;
  await expect(new BoeSubastasProvider(empty, undefined, undefined, 0).loadAuction(ref)).rejects.toMatchObject({ kind: 'parse' });
  const half = vi.fn((u: string) => (u.includes('ver=1') ? resp('', { status: 500 }) : resp(BIENES_SINGLE))) as unknown as typeof fetch;
  const load = await new BoeSubastasProvider(half, undefined, undefined, 0).loadAuction(ref);
  expect(load.general).toBeNull(); expect(load.lots).toHaveLength(1); expect(load.notes[0]).toMatch(/información general/); expect(auctionRecord(load, 0).valor.status).toBe('unavailable');
});

test('fromTab builds the same result from pages read inside the user tab', () => {
  const prov = new BoeSubastasProvider(undefined, () => new Date('2026-12-14T10:00:00Z'));
  const load = prov.fromTab(detectBoe('https://subastas.boe.es/detalleSubasta.php?idSub=SUB-JA-2026-000001&ver=3')!, read(BIENES_SINGLE));
  expect(load.viaTab).toBe(true); expect(load.lots[0].rcs).toEqual(['6998203VK4669H0011DJ']); expect(load.general).toBeNull();
});

test('decodeHtml falls back to windows-1252 only when declared and UTF-8 fails', () => {
  const latin = new Uint8Array([...'<meta charset="iso-8859-1">Descripci'].map((c) => c.charCodeAt(0)).concat([0xf3, 0x6e])).buffer;
  expect(decodeHtml(latin, 'text/html; charset=ISO-8859-1')).toContain('Descripción');
  const utf = new TextEncoder().encode('Descripción').buffer; expect(decodeHtml(utf, 'text/html; charset=utf-8')).toBe('Descripción');
});

test('discrepancies for auctions: municipality mismatch warns, several references inform, cargas notice is always there', () => {
  const load = new BoeSubastasProvider(undefined, () => new Date('2026-12-14T10:00:00Z')).fromTab(detectBoe('https://subastas.boe.es/detalleSubasta.php?idSub=SUB-JA-2026-000001&ver=3')!, read(BIENES_SINGLE));
  const rec = auctionRecord(load, 0);
  const ev = { sourceId: 'catastro-callejero', sourceName: 'Catastro', url: null, queriedAt: 'x', dataUpdatedAt: null };
  const base = { ...newProperty('a'), auction: rec, rcOrigin: 'boe' as const };
  const ok = findDiscrepancies({ ...base, municipality: official('MADRID', ev) }).map((d) => d.id);
  expect(ok).toContain('boe-cargas'); expect(ok).not.toContain('boe-municipio');
  expect(findDiscrepancies({ ...base, municipality: official('SEVILLA', ev) }).map((d) => d.id)).toContain('boe-municipio');
  expect(findDiscrepancies({ ...base, auction: { ...rec, rcCount: 3 } }).map((d) => d.id)).toContain('boe-varios');
  expect(findDiscrepancies(newProperty('b')).map((d) => d.id)).not.toContain('boe-cargas');
});

test('extractPageInPage is self-contained: it still works when serialised (as chrome.scripting does) and run with only `document`', () => {
  const doc = new DOMParser().parseFromString(BIENES_SINGLE, 'text/html');
  const serialised = new Function('document', `return (${extractPageInPage.toString()})();`) as (d: Document) => ReturnType<typeof extractPageInPage>;
  const r = serialised(doc);
  expect(r.pairs.find(([l]) => l === 'Referencia catastral')?.[1]).toBe('6998203VK4669H0011DJ');
  expect(parseBienes(r)[0].rcs).toEqual(['6998203VK4669H0011DJ']);
});
