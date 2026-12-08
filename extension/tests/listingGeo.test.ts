import { expect, test, vi } from 'vitest';
import { coordsFromMatches, inSpain, samplePoints } from '../src/core/listingGeo';
import { estimateParcels } from '../src/sources/catastroEstimate';
import { findDiscrepancies, newProperty } from '../src/core/property';
import { SourceError } from '../src/sources/errors';

test('coordsFromMatches keeps only locations in Spain, swaps lon/lat, drops duplicates and junk', () => {
  expect(coordsFromMatches([[28.7295, -13.8668]])).toEqual([{ lat: 28.7295, lon: -13.8668 }]);
  expect(coordsFromMatches([[-13.8668, 28.7295]])).toEqual([{ lat: 28.7295, lon: -13.8668 }]); // swapped
  expect(coordsFromMatches([[48.8566, 2.3522], [0, 0], ['x', 1], [1], null, 'no'])).toEqual([]);   // Paris, null island, junk
  expect(coordsFromMatches([[43.0, -7.5], [43.00001, -7.50001], [42.0, -8.0]])).toHaveLength(2);     // ~1 m apart = duplicate
  expect(coordsFromMatches('nope')).toEqual([]);
  expect(inSpain({ lat: 28.1, lon: -15.4 })).toBe(true); expect(inSpain({ lat: 40.4, lon: -3.7 })).toBe(true);
});

test('samplePoints: centre first, then N/S/E/O about the requested distance away', () => {
  const pts = samplePoints({ lat: 28.7, lon: -13.8 }, 25);
  expect(pts.map((p) => p.label)).toEqual(['centro', 'N', 'S', 'E', 'O']);
  expect(pts[0].point).toEqual({ lat: 28.7, lon: -13.8 });
  expect(pts[1].point.lat - 28.7).toBeCloseTo(25 / 111320, 7); expect(pts[3].point.lon).toBeGreaterThan(-13.8);
});

// SYNTHETIC response written from the documented structure; NOT captured from the real service.
const xml = (pc1: string, pc2: string, ldt: string) => `<consulta_coordenadas><control><cucoor>1</cucoor></control><coordenadas><coord><pc><pc1>${pc1}</pc1><pc2>${pc2}</pc2></pc><ldt>${ldt}</ldt></coord></coordenadas></consulta_coordenadas>`;
const ok = (b: string) => Promise.resolve(new Response(b, { status: 200 }));

test('estimateParcels groups the 5 samples by parcel, centre first, and logs every query', async () => {
  const seq = [xml('9872023', 'VH5797S', 'CL A 1'), xml('9872023', 'VH5797S', 'CL A 1'), xml('9872024', 'VH5797S', 'CL B 2'), xml('9872023', 'VH5797S', 'CL A 1'), '<x/>'];
  const f = vi.fn(() => ok(seq.shift()!)) as unknown as typeof fetch;
  const r = await estimateParcels({ lat: 28.7295, lon: -13.8668 }, f, () => new Date('2026-12-08T10:00:00Z'));
  expect(f).toHaveBeenCalledTimes(5);
  expect(r.estimates.map((e) => [e.rc14, e.hits, e.atCenter])).toEqual([['9872023VH5797S', 3, true], ['9872024VH5797S', 1, false]]);
  expect(r.queries).toHaveLength(5); expect(r.queries.filter((q) => q.ok)).toHaveLength(4); expect(r.queries[4].error).toBe('sin_parcela');
});

test('estimateParcels: all-network-failure and rate limit raise SourceError carrying the query log; empty answer is not an error', async () => {
  const down = vi.fn(() => Promise.reject(new Error('x'))) as unknown as typeof fetch;
  await expect(estimateParcels({ lat: 28.7, lon: -13.8 }, down)).rejects.toMatchObject({ kind: 'network', queries: expect.any(Array) });
  const limited = vi.fn(() => Promise.resolve(new Response('', { status: 429 }))) as unknown as typeof fetch;
  const e = await estimateParcels({ lat: 28.7, lon: -13.8 }, limited).catch((x) => x);
  expect(e).toBeInstanceOf(SourceError); expect(e.kind).toBe('rate_limit');
  const none = vi.fn(() => ok('<x/>')) as unknown as typeof fetch;
  expect((await estimateParcels({ lat: 28.7, lon: -13.8 }, none)).estimates).toEqual([]);
});

test('an estimated reference always shows a warning; other origins do not', () => {
  const p = { ...newProperty('a'), rcOrigin: 'estimated' as const };
  expect(findDiscrepancies(p).some((d) => d.id === 'rc-estimated' && d.severity === 'warning')).toBe(true);
  expect(findDiscrepancies({ ...p, rcOrigin: 'listing_text' }).some((d) => d.id === 'rc-estimated')).toBe(false);
  expect(findDiscrepancies(newProperty('b')).some((d) => d.id === 'rc-estimated')).toBe(false);
});
