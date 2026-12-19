import { describe, expect, it, vi } from 'vitest';
import { isNonAgricultural, parseSigpacJson } from '../src/core/sigpac';
import { fetchSigpac, sigpacUrl, SIGPAC_URL } from '../src/sources/sigpac';
import { SourceError } from '../src/sources/errors';
import { PASTIZAL_PS, URBANA_ZU, VIALES_CA } from './fixtures/sigpac';

// Fixtures = respuestas REALES de wms.mapa.gob.es del 19/12/2026 (Vilalba, Lugo), incluida su plantilla sin rellenar en «altitud».
const fx = (n: 'pastizal-ps' | 'viales-ca' | 'urbana-zu') => ({ 'pastizal-ps': PASTIZAL_PS, 'viales-ca': VIALES_CA, 'urbana-zu': URBANA_ZU })[n];
const C = { lat: 43.3175, lon: -7.6597 };
const resp = (body: string, status = 200) => ({ ok: status >= 200 && status < 300, status, text: async () => body }) as Response;

describe('parseSigpacJson (respuestas reales)', () => {
  it('lee un pastizal con incidencias, aunque el servicio devuelva JSON inválido en «altitud»', () => {
    expect(() => JSON.parse(fx('pastizal-ps'))).toThrow(); // el JSON real NO es válido: por eso se sanea
    const r = parseSigpacJson(fx('pastizal-ps'));
    expect(r).toMatchObject({ province: '27 - LUGO', municipality: '65 - VILALBA', polygon: 62, parcel: 299, enclosure: 1, areaHa: 0.4563, slopePct: 2.8, irrigationCoef: 0, admissibility: 100, use: 'PS - PASTIZAL', region: '18' });
    expect(r.incidences).toEqual(['199 - Recinto inactivo', '227 - Prado susceptible de siega']);
  });
  it('trata null y cadenas vacías como «no disponible», no como 0', () => {
    const r = parseSigpacJson(fx('viales-ca'));
    expect(r).toMatchObject({ polygon: 131, parcel: 9045, areaHa: 3.0528, slopePct: 22.5, irrigationCoef: null, admissibility: null, region: null, use: 'CA - VIALES' });
    expect(r.incidences).toEqual([]);
  });
  it('detecta recintos no agrícolas (zona urbana, viales)', () => {
    expect(isNonAgricultural(parseSigpacJson(fx('urbana-zu')))).toBe(true);
    expect(isNonAgricultural(parseSigpacJson(fx('viales-ca')))).toBe(true);
    expect(isNonAgricultural(parseSigpacJson(fx('pastizal-ps')))).toBe(false);
  });
  it('no devuelve datos si no hay recinto, si la respuesta es XML de error o si faltan los identificadores', () => {
    expect(() => parseSigpacJson('{"type":"FeatureCollection","features":[]}')).toThrowError(expect.objectContaining({ kind: 'not_found' }));
    const exc = '<?xml version="1.0"?><ServiceExceptionReport><ServiceException code="ForbiddenFormat">no</ServiceException></ServiceExceptionReport>';
    expect(() => parseSigpacJson(exc)).toThrowError(expect.objectContaining({ kind: 'service_error', detail: 'ForbiddenFormat' }));
    expect(() => parseSigpacJson('<html><title>502 Proxy Error</title></html>')).toThrowError(expect.objectContaining({ kind: 'parse' }));
    expect(() => parseSigpacJson('{"features":[{"properties":{"provincia":"27 - LUGO"}}]}')).toThrowError(expect.objectContaining({ kind: 'parse' }));
    expect(() => parseSigpacJson('')).toThrow(SourceError);
  });
});

describe('sigpacUrl', () => {
  it('usa la URL declarada por el servicio, JSON y orden lat,lon (WMS 1.3.0 + EPSG:4326)', () => {
    const u = new URL(sigpacUrl(C));
    expect(`${u.origin}${u.pathname}`).toBe(SIGPAC_URL);
    expect(u.searchParams.get('INFO_FORMAT')).toBe('application/json');
    expect(u.searchParams.get('BBOX')!.split(',').map(Number)[0]).toBeCloseTo(C.lat - 0.0005, 6);
    expect(u.searchParams.get('QUERY_LAYERS')).toBe('AU.Sigpac:recinto');
  });
});

describe('fetchSigpac', () => {
  const o = { delayMs: 0, now: () => new Date('2026-12-19T09:00:00Z') };
  it('devuelve el recinto como dato oficial con fuente, fecha y URL', async () => {
    const f = vi.fn().mockResolvedValue(resp(fx('pastizal-ps')));
    const r = await fetchSigpac(C, { ...o, fetchImpl: f });
    expect(r.field.status).toBe('official'); expect(r.field.value?.use).toBe('PS - PASTIZAL');
    expect(r.field.evidence).toMatchObject({ sourceId: 'sigpac', queriedAt: '2026-12-19T09:00:00.000Z', dataUpdatedAt: null });
    expect(r.query).toMatchObject({ sourceId: 'sigpac', ok: true });
  });
  it('reintenta ante 502 (fallo real e intermitente del servicio) y acaba devolviendo el dato', async () => {
    const f = vi.fn().mockResolvedValueOnce(resp('<html>502 Proxy Error</html>', 502)).mockResolvedValueOnce(resp('', 502)).mockResolvedValue(resp(fx('viales-ca')));
    expect((await fetchSigpac(C, { ...o, fetchImpl: f })).field.value?.parcel).toBe(9045);
    expect(f).toHaveBeenCalledTimes(3);
  });
  it('si el 502 persiste, falla con error de fuente y deja constancia de la consulta, sin inventar datos', async () => {
    const f = vi.fn().mockResolvedValue(resp('<html>502</html>', 502));
    const err = await fetchSigpac(C, { ...o, fetchImpl: f, retries: 3 }).catch((e) => e);
    expect(err).toBeInstanceOf(SourceError); expect(err).toMatchObject({ kind: 'http', status: 502 });
    expect(err.queries[0]).toMatchObject({ sourceId: 'sigpac', ok: false }); expect(f).toHaveBeenCalledTimes(3);
  });
  it('no reintenta ante respuestas definitivas (404, 429) ni ante una respuesta ilegible', async () => {
    const f404 = vi.fn().mockResolvedValue(resp('', 404));
    await expect(fetchSigpac(C, { ...o, fetchImpl: f404 })).rejects.toMatchObject({ kind: 'http', status: 404 }); expect(f404).toHaveBeenCalledTimes(1);
    const f429 = vi.fn().mockResolvedValue(resp('', 429));
    await expect(fetchSigpac(C, { ...o, fetchImpl: f429 })).rejects.toMatchObject({ kind: 'rate_limit' });
    const fbad = vi.fn().mockResolvedValue(resp('no es json'));
    await expect(fetchSigpac(C, { ...o, fetchImpl: fbad })).rejects.toMatchObject({ kind: 'parse' }); expect(fbad).toHaveBeenCalledTimes(1);
  });
  it('rechaza coordenadas no numéricas sin llamar a la red', async () => {
    const f = vi.fn();
    await expect(fetchSigpac({ lat: NaN, lon: 0 }, { fetchImpl: f })).rejects.toMatchObject({ kind: 'invalid_input' }); expect(f).not.toHaveBeenCalled();
  });
});
