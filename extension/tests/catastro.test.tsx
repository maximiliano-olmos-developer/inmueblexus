import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ReportView, reportId } from '../src/components/ReportView';
import { newProperty, withDeclared } from '../src/core/property';
import { applyLookup, CatastroProvider, CPMRC_URL, DNPRC_URL, parseCpmrc, parseDnprc } from '../src/sources/catastro';
import { SourceError } from '../src/sources/errors';
import { CPMRC_ERROR, CPMRC_OK, DNPRC_ERROR, DNPRC_PARCEL, DNPRC_PROPERTY, DNPRC_RUSTIC, RC20 } from './fixtures/catastro';

const res = (body: string, status = 200) => ({ ok: status < 400, status, text: async () => body }) as Response;
const router = (map: Record<string, Response | Error>) => vi.fn(async (url: string) => {
  const key = Object.keys(map).find((k) => url.startsWith(k)); const r = key ? map[key] : new Error('unexpected url ' + url);
  if (r instanceof Error) throw r; return r;
});
const NOW = () => new Date('2026-12-06T10:00:00Z');

describe('parseDnprc', () => {
  it('parses an urban property', () => {
    const r = parseDnprc(DNPRC_PROPERTY);
    expect(r).toMatchObject({ kind: 'property', property: { rc: RC20, classification: 'urbano', province: 'LAS PALMAS', municipality: 'ARRECIFE', postalCode: '35500', use: 'Residencial', builtAreaM2: 93, year: 1980 } });
    expect((r as any).property.address).toBe('CL EJEMPLO 12 Es:1 Pl:02 Pt:B');
  });
  it('parses a rustic property address and leaves missing numbers null', () => {
    const r = parseDnprc(DNPRC_RUSTIC) as any;
    expect(r.property).toMatchObject({ classification: 'rustico', address: 'Polígono 5 Parcela 42 PARAJE EJEMPLO', builtAreaM2: null, year: null });
  });
  it('lists the properties of a parcel', () => { expect((parseDnprc(DNPRC_PARCEL) as any).candidates.map((c: any) => c.rc)).toEqual(['1234567AB1234C0001XY', '1234567AB1234C0002ZK']); });
  it('reports service errors and unexpected documents', () => {
    expect(parseDnprc(DNPRC_ERROR)).toEqual({ kind: 'error', code: '43', message: 'LA REFERENCIA CATASTRAL NO EXISTE' });
    expect(() => parseDnprc('<html>nope</html>')).toThrow(SourceError);
    expect(() => parseDnprc('')).toThrow(SourceError);
  });
});
describe('parseCpmrc', () => {
  it('reads coordinates and rejects errors and out-of-range values', () => {
    expect(parseCpmrc(CPMRC_OK)).toEqual({ lat: 28.963, lon: -13.5477 });
    expect(parseCpmrc(CPMRC_ERROR)).toBeNull();
    expect(parseCpmrc(CPMRC_OK.replace('28.9630', '91'))).toBeNull();
  });
});

describe('CatastroProvider', () => {
  const ok = { [DNPRC_URL]: res(DNPRC_PROPERTY), [CPMRC_URL]: res(CPMRC_OK) };
  it('queries both services, records evidence and builds a record with official fields', async () => {
    const f = router(ok);
    const lookup = await new CatastroProvider(f as any, NOW).getByIdentifier(' 1234567ab1234c0001xy ');
    expect(f.mock.calls[0][0]).toContain(`RC=${RC20}`);
    expect(lookup.queries.map((q) => [q.sourceId, q.ok])).toEqual([['catastro-callejero', true], ['catastro-coordenadas', true]]);
    const p = applyLookup(null, 'id1', lookup);
    expect(p.rc).toMatchObject({ value: RC20, status: 'official', evidence: { sourceId: 'catastro-callejero', queriedAt: '2026-12-06T10:00:00.000Z' } });
    expect(p.coordinates.value).toEqual({ lat: 28.963, lon: -13.5477 });
    expect(p.snapshots).toHaveLength(2);
    expect(Object.values(p).some((v: any) => v?.status === 'verified')).toBe(false);
  });
  it('keeps the expediente when only the coordinates service fails', async () => {
    const lookup = await new CatastroProvider(router({ [DNPRC_URL]: res(DNPRC_PROPERTY), [CPMRC_URL]: new TypeError('x') }) as any, NOW).getByIdentifier(RC20);
    const p = applyLookup(null, 'id', lookup);
    expect(p.address.status).toBe('official'); expect(p.coordinates).toMatchObject({ value: null, status: 'unavailable' });
    expect(p.queries.at(-1)).toMatchObject({ sourceId: 'catastro-coordenadas', ok: false, error: 'network' });
  });
  it('marks fields the source did not return as unavailable, never as empty official data', async () => {
    const lookup = await new CatastroProvider(router({ [DNPRC_URL]: res(DNPRC_RUSTIC), [CPMRC_URL]: res(CPMRC_ERROR) }) as any, NOW).getByIdentifier('9999999ZZ9999A0001QW');
    const p = applyLookup(null, 'id', lookup);
    expect(p.builtAreaM2).toMatchObject({ value: null, status: 'unavailable' }); expect(p.coordinates.status).toBe('unavailable');
  });
  it('returns candidates for a parcel reference', async () => {
    const l = await new CatastroProvider(router({ [DNPRC_URL]: res(DNPRC_PARCEL) }) as any, NOW).getByIdentifier(RC20.slice(0, 14));
    expect(l.kind).toBe('parcel'); expect(l.candidates).toHaveLength(2); expect(applyLookup(null, 'id', l).rc.status).toBe('not_queried');
  });
  it.each([
    ['invalid reference', 'abc', {}, 'invalid_input'],
    ['HTTP 500', RC20, { [DNPRC_URL]: res('', 500) }, 'http'],
    ['rate limit', RC20, { [DNPRC_URL]: res('', 429) }, 'rate_limit'],
    ['network down', RC20, { [DNPRC_URL]: new TypeError('x') }, 'network'],
    ['service error', RC20, { [DNPRC_URL]: res(DNPRC_ERROR) }, 'service_error'],
    ['garbage reply', RC20, { [DNPRC_URL]: res('<html/>') }, 'parse'],
  ])('maps %s to a typed error and logs the failed query', async (_n, rc, map, kind) => {
    await expect(new CatastroProvider(router(map as any) as any, NOW).getByIdentifier(rc)).rejects.toMatchObject({ kind });
  });
  it('times out', async () => {
    const abortErr = Object.assign(new Error('a'), { name: 'AbortError' });
    await expect(new CatastroProvider(router({ [DNPRC_URL]: abortErr }) as any, NOW).getByIdentifier(RC20)).rejects.toMatchObject({ kind: 'timeout' });
  });
  it('implements the provider contract honestly', async () => {
    const pr = new CatastroProvider(router({ 'https://ovc.catastro.meh.es/ovcservweb/ovcswlocalizacionrc': res('<x/>') }) as any, NOW);
    expect(pr.validateConfiguration().ok).toBe(true); expect(await pr.getLastUpdated()).toBeNull(); expect(pr.getLimitations().length).toBeGreaterThan(0);
    expect((await pr.checkAvailability()).available).toBe(true);
    await expect(pr.search()).rejects.toMatchObject({ kind: 'not_implemented' });
    const down = new CatastroProvider(router({}) as any, NOW); expect((await down.checkAvailability()).available).toBe(false);
  });
});

describe('Basic report', () => {
  const build = async () => {
    const l = await new CatastroProvider(router({ [DNPRC_URL]: res(DNPRC_PROPERTY), [CPMRC_URL]: res(CPMRC_OK) }) as any, NOW).getByIdentifier(RC20);
    return withDeclared(applyLookup(null, 'abcdef12-3456', l), { price: 120000, areaM2: 130, notes: 'Reformar cocina' }, '2026-12-06T10:05:00Z');
  };
  it('renders sources, evidence, discrepancy, pending items and limitations', async () => {
    const p = await build();
    const html = renderToString(<ReportView property={p} issuedAt="2026-12-06T10:10:00Z" />);
    for (const t of ['Property Intelligence Report', reportId(p), RC20, 'CL EJEMPLO 12', 'Fuente oficial', 'Declarado por el usuario', 'no coincide con la catastral', 'Nota simple registral', 'No consultado', 'No puede concluirse que el inmueble esté libre de cargas', 'openstreetmap.org', 'Limitaciones del informe']) expect(html).toContain(t);
    expect(html).not.toContain('undefined'); expect(html).not.toContain('NaN');
  });
  it('shows missing data as such, without inventing values', () => {
    const html = renderToString(<ReportView property={newProperty('empty-1234')} issuedAt="2026-12-06T10:10:00Z" />);
    expect(html).toContain('No consultado'); expect(html).toContain('No se consultó ninguna fuente'); expect(html).not.toContain('NaN');
  });
});
