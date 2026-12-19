import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { adjacentParcels, bboxAround, centroid, haversineM, parcelGraphicAreaM2, parseParcels, pointInParcel } from '../src/core/geometry';
import { matchPoint } from '../src/core/catastroMatch';
import { bboxUrl, InspireParcelProvider, refcatUrl } from '../src/sources/inspire';
import { SourceError } from '../src/sources/errors';

const fx = (n: string) => readFileSync(new URL(`./fixtures/inspire/${n}`, import.meta.url), 'utf8');
const arr = parseParcels(fx('arrecife-cp-bbox.xml'));
const ref = parseParcels(fx('arrecife-cp-refcat.xml'));
const resp = (text: string, status = 200) => ({ ok: status < 400, status, text: async () => text }) as Response;

describe('parseParcels con respuestas reales del Catastro', () => {
  it('Arrecife: 5 parcelas con referencia válida y geometría', () => {
    expect(arr.parcels.map((p) => p.refcat)).toEqual(['1645506DS4014N', '1645508DS4014N', '1645523FT4014N', '1646208DS4014N', '1646803DS4014N']);
    expect(arr.numberReturned).toBe(27); /* la muestra guardada está truncada a 5 parcelas de 27 */ expect(arr.timeStamp).toMatch(/^2026-12-19/);
    for (const p of arr.parcels) { expect(p.outer[0].length).toBeGreaterThan(3); expect(p.outer[0][0][1]).toBeGreaterThan(28.9); expect(p.outer[0][0][0]).toBeLessThan(-13.4); }
  });
  it('la parcela 1746209DS4014N: superficie 101 m² del Catastro y superficie gráfica coherente', () => {
    const p = ref.parcels[0]; expect(p.refcat).toBe('1746209DS4014N'); expect(p.areaM2).toBe(101);
    const g = parcelGraphicAreaM2(p); expect(g).toBeGreaterThan(80); expect(g).toBeLessThan(125);
  });
  it('orden lat/lon: el centroide cae en Arrecife (Lanzarote) y dentro de su parcela', () => {
    const p = ref.parcels[0]; const c = centroid(p);
    expect(c[1]).toBeCloseTo(28.963, 2); expect(c[0]).toBeCloseTo(-13.5476, 2);
    expect(pointInParcel(p.referencePoint!, p)).toBe(true);
  });
  it('Madrid y Vilalba (rural) también se leen', () => {
    expect(parseParcels(fx('madrid-cp-bbox.xml')).parcels.map((p) => p.refcat)).toEqual(['0444101VK4704C']);
    expect(parseParcels(fx('vilalba-cp-bbox.xml')).parcels).toHaveLength(5);
  });
  it('ExceptionReport: sin parcelas y con mensaje, sin lanzar', () => {
    const s = parseParcels(`<?xml version='1.0'?><ExceptionReport xmlns="http://www.opengis.net/ows/1.1"><Exception exceptionCode="X"><ExceptionText><![CDATA[Parameter TYPENAMES not supported]]></ExceptionText></Exception></ExceptionReport>`);
    expect(s.parcels).toEqual([]); expect(s.exception).toBe('Parameter TYPENAMES not supported');
  });
  it('descarta referencias inválidas y basura', () => {
    expect(parseParcels('<x/>').parcels).toEqual([]);
    expect(parseParcels(fx('arrecife-cp-refcat.xml').replace('1746209DS4014N</cp:nationalCadastralReference>', 'XX</cp:nationalCadastralReference>')).parcels).toEqual([]);
  });
  it('vecinas: las parcelas de una manzana comparten borde y una lejana no', () => {
    const all = arr.parcels; const some = all.flatMap((p) => adjacentParcels(p, all, 1).map((q) => q.refcat));
    expect(some.length).toBeGreaterThan(0);
    const far = { ...all[0], refcat: '9999999AA0000A', outer: [all[0].outer[0].map(([x, y]) => [x + 0.01, y] as [number, number])] };
    expect(adjacentParcels(far, all, 1)).toEqual([]);
  });
  it('haversine y bbox', () => {
    expect(haversineM([0, 0], [0, 1])).toBeGreaterThan(111000); expect(haversineM([0, 0], [0, 1])).toBeLessThan(111400);
    const b = bboxAround([-13.5476, 28.963], 100); expect(haversineM([b.minLon, 28.963], [b.maxLon, 28.963])).toBeCloseTo(200, -1);
  });
});

describe('matchPoint: nunca devuelve una referencia solo por cercanía', () => {
  const p = ref.parcels[0]; const inside = p.referencePoint!;
  it('punto preciso dentro de una parcela única → exacta', () => {
    const m = matchPoint(inside, [p], { pointQuality: 'precise' }); expect(m.level).toBe('exact'); expect(m.refcat).toBe(p.refcat); expect(m.needsConfirmation).toBe(false);
  });
  it('punto aproximado de anuncio dentro de una parcela → probable, pide confirmación', () => {
    const m = matchPoint(inside, [p], { pointQuality: 'approximate' }); expect(m.level).toBe('probable'); expect(m.needsConfirmation).toBe(true);
  });
  it('punto fuera de todas pero cercano → ambiguo SIN referencia', () => {
    const out: [number, number] = [inside[0] + 0.0002, inside[1]];
    const m = matchPoint(out, [p], { pointQuality: 'precise' }); expect(pointInParcel(out, p)).toBe(false);
    expect(m.level).toBe('ambiguous'); expect(m.refcat).toBeNull(); expect(m.candidates[0].refcat).toBe(p.refcat);
  });
  it('punto lejano → sin resultados', () => { expect(matchPoint([-3.7, 40.4], [p], { pointQuality: 'precise' }).level).toBe('none'); expect(matchPoint(inside, [], { pointQuality: 'precise' }).level).toBe('none'); });
  it('dos geometrías que contienen el punto → ambiguo', () => {
    const m = matchPoint(inside, [p, { ...p, refcat: '1746210DS4014N' }], { pointQuality: 'precise' }); expect(m.level).toBe('ambiguous'); expect(m.refcat).toBeNull();
  });
  it('municipio que no coincide rebaja a ambiguo', () => {
    const m = matchPoint(inside, [p], { pointQuality: 'precise', expectedMunicipality: 'Teguise', cadastreMunicipality: 'Arrecife' }); expect(m.level).toBe('ambiguous');
    expect(matchPoint(inside, [p], { pointQuality: 'precise', expectedMunicipality: 'ARRECIFE', cadastreMunicipality: 'Arrecife' }).level).toBe('exact');
  });
  it('borde compartido (≤1 m de otra parcela) → ambiguo', () => {
    const q = { ...p, refcat: '1746211DS4014N', outer: [p.outer[0].map(([x, y]) => [x + 0.000005, y] as [number, number])] };
    const a = parseParcels(fx('arrecife-cp-refcat.xml')).parcels[0]; const m = matchPoint(a.referencePoint!, [a, { ...q, outer: [[[a.referencePoint![0] + 0.000004, a.referencePoint![1] - 1], [a.referencePoint![0] + 0.000004, a.referencePoint![1] + 1], [a.referencePoint![0] + 1, a.referencePoint![1] + 1], [a.referencePoint![0] + 1, a.referencePoint![1] - 1], [a.referencePoint![0] + 0.000004, a.referencePoint![1] - 1]]] }], { pointQuality: 'precise' });
    expect(m.level).toBe('ambiguous');
  });
});

describe('InspireParcelProvider', () => {
  const t = () => new Date('2026-12-19T12:00:00Z'); const noSleep = async () => {};
  it('URL de bbox y de referencia correctas', () => {
    const u = new URL(bboxUrl([-13.5476, 28.963], 60)); expect(u.searchParams.get('typenames')).toBe('cp:CadastralParcel');
    const [a, b] = u.searchParams.get('bbox')!.split(',').map(Number); expect(a).toBeCloseTo(28.9625, 3); expect(b).toBeCloseTo(-13.5482, 3);
    expect(new URL(refcatUrl('1746209DS4014N')).searchParams.get('STOREDQUERIE_ID')).toBe('GetParcel');
    expect(new URL(bboxUrl([0, 40], 99999)).searchParams.get('bbox')).toBeTruthy();
  });
  it('parcelsAround devuelve parcelas y registra la consulta', async () => {
    const p = new InspireParcelProvider(async () => resp(fx('arrecife-cp-bbox.xml')), t, noSleep);
    const r = await p.parcelsAround([-13.5476, 28.963]); expect(r.set.parcels).toHaveLength(5); expect(r.query.ok).toBe(true); expect(r.query.sourceId).toBe('catastro-inspire-cp');
  });
  it('byRefcat: valida la entrada, encuentra y distingue not_found', async () => {
    const p = new InspireParcelProvider(async () => resp(fx('arrecife-cp-refcat.xml')), t, noSleep);
    expect((await p.byRefcat('1746209DS4014N')).set.parcels[0].areaM2).toBe(101);
    await expect(p.byRefcat('123')).rejects.toMatchObject({ kind: 'invalid_input' });
    await expect(p.byRefcat('0444101VK4704C')).rejects.toMatchObject({ kind: 'not_found' });
  });
  it('errores: 429, 500, red y ExceptionReport', async () => {
    await expect(new InspireParcelProvider(async () => resp('', 429), t, noSleep).parcelsAround([0, 0])).rejects.toMatchObject({ kind: 'rate_limit' });
    await expect(new InspireParcelProvider(async () => resp('', 500), t, noSleep).parcelsAround([0, 0])).rejects.toMatchObject({ kind: 'http', status: 500 });
    await expect(new InspireParcelProvider(async () => { throw new TypeError('x'); }, t, noSleep).parcelsAround([0, 0])).rejects.toBeInstanceOf(SourceError);
    await expect(new InspireParcelProvider(async () => resp('<ExceptionReport><ExceptionText>boom</ExceptionText></ExceptionReport>'), t, noSleep).parcelsAround([0, 0])).rejects.toMatchObject({ kind: 'service_error' });
  });
  it('checkAvailability', async () => {
    expect((await new InspireParcelProvider(async () => resp('<WFS_Capabilities/>'), t, noSleep).checkAvailability()).available).toBe(true);
    expect((await new InspireParcelProvider(async () => resp('', 503), t, noSleep).checkAvailability()).available).toBe(false);
  });
});

import { reconcileWithGeocoder } from '../src/core/catastroMatch';
import { parseCandidates } from '../src/sources/geocoder';
describe('reconcileWithGeocoder y candidatos de CartoCiudad (respuesta real)', () => {
  const p = ref.parcels[0]; const m = matchPoint(p.referencePoint!, [p], { pointQuality: 'approximate' });
  it('coincidencia → exacta; discrepancia → ambigua sin referencia; sin dato → igual', () => {
    expect(reconcileWithGeocoder(m, p.refcat).level).toBe('exact'); const d = reconcileWithGeocoder(m, '0444101VK4704C'); expect(d.level).toBe('ambiguous'); expect(d.refcat).toBeNull(); expect(reconcileWithGeocoder(m, null)).toBe(m);
  });
  it('parseCandidates con la muestra real (Puerta del Sol, Madrid)', () => {
    const c = parseCandidates(JSON.parse(fx('cartociudad-candidates.json'))); expect(c).toHaveLength(3); expect(c[0]).toMatchObject({ municipality: 'Madrid', province: 'Madrid', postalCode: '28014', refCatastral: '0644301VK4704D', type: 'portal' });
    expect(c[0].lat).toBeCloseTo(40.4169, 3); expect(parseCandidates({})).toEqual([]); expect(parseCandidates([{ lat: 0, lng: 0 }])).toEqual([]); expect(parseCandidates([{ lat: 40, lng: -3, refCatastral: 'xx' }])[0].refCatastral).toBeNull();
  });
});
