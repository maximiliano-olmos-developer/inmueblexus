import { describe, expect, it, vi } from 'vitest';
import { placeFromTitle } from '../src/core/listingGeo';
import { geocodePlace, geocodeUrl, parseGeocode } from '../src/sources/geocoder';
import { SourceError } from '../src/sources/errors';

describe('placeFromTitle (generic heuristic for Spanish portal titles)', () => {
  it('extracts the place after the last " en " and drops the portal suffix and "s/n"', () => {
    expect(placeFromTitle('Casa rural en venta en San Miguel de Presqueiras s/n, Forcarei - idealista')).toBe('San Miguel de Presqueiras, Forcarei');
    expect(placeFromTitle('Chalet pareado en venta en Calle Mayor, 5, Vilalba | Fotocasa')).toBe('Calle Mayor, 5, Vilalba');
  });
  it('returns null when there is nothing usable', () => {
    expect(placeFromTitle('idealista')).toBeNull(); expect(placeFromTitle('')).toBeNull(); expect(placeFromTitle(42)).toBeNull(); expect(placeFromTitle(null)).toBeNull();
    expect(placeFromTitle('Casa en venta en ' + 'x'.repeat(200))).toBeNull();
  });
});

// SYNTHETIC shapes written from memory; the real service has not been checked.
describe('parseGeocode (tolerant)', () => {
  it('finds lat/lng in an array, in nested objects and as strings', () => {
    expect(parseGeocode([{ address: 'FORCAREI', lat: 42.5, lng: -8.3 }])).toEqual({ coords: { lat: 42.5, lon: -8.3 }, label: 'FORCAREI' });
    expect(parseGeocode({ result: { items: [{ latitude: '42,5', longitude: '-8,3', title: 'X' }] } })?.coords).toEqual({ lat: 42.5, lon: -8.3 });
  });
  it('ignores places outside Spain, junk and missing coordinates', () => {
    expect(parseGeocode([{ lat: 48.85, lng: 2.35 }])).toBeNull(); expect(parseGeocode({})).toBeNull(); expect(parseGeocode('x')).toBeNull(); expect(parseGeocode(null)).toBeNull();
  });
});

describe('geocodePlace', () => {
  const json = (b: unknown, status = 200) => ({ ok: status < 400, status, json: async () => b }) as Response;
  it('returns coordinates and a logged query; null when nothing matches', async () => {
    const ok = vi.fn(async () => json([{ lat: 42.5, lng: -8.3, address: 'FORCAREI' }])) as unknown as typeof fetch;
    const r = await geocodePlace('Forcarei', ok, () => new Date('2026-12-08T10:00:00Z'));
    expect(r?.coords).toEqual({ lat: 42.5, lon: -8.3 }); expect(r?.query).toMatchObject({ sourceId: 'cartociudad', ok: true, url: geocodeUrl('Forcarei') });
    expect(await geocodePlace('x', vi.fn(async () => json([])) as unknown as typeof fetch)).toBeNull();
  });
  it('turns HTTP, parse and network failures into SourceError with the query log', async () => {
    await expect(geocodePlace('x', vi.fn(async () => json({}, 500)) as unknown as typeof fetch)).rejects.toMatchObject({ kind: 'http', queries: expect.any(Array) });
    await expect(geocodePlace('x', vi.fn(async () => ({ ok: true, status: 200, json: async () => { throw new Error('bad'); } }) as unknown as Response) as unknown as typeof fetch)).rejects.toMatchObject({ kind: 'parse' });
    const e = await geocodePlace('x', vi.fn(async () => { throw new Error('down'); }) as unknown as typeof fetch).catch((x) => x);
    expect(e).toBeInstanceOf(SourceError); expect(e.kind).toBe('network');
  });
});
