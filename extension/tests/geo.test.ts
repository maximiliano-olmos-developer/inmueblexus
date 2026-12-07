import { expect, test } from 'vitest';
import { CATASTRO_PARCELS, PNOA_BASE, lonLatToWorld, parseRccoor, rccoorUrl, tileBounds3857, tileBounds4326, wmsTileUrl, worldToLonLat } from '../src/core/geo';

test('projection round trip and known tile bounds', () => {
  const w = lonLatToWorld(-13.8668, 28.7295, 17); const b = worldToLonLat(w.x, w.y, 17);
  expect(b.lon).toBeCloseTo(-13.8668, 6); expect(b.lat).toBeCloseTo(28.7295, 6);
  const t0 = tileBounds3857(0, 0, 0); expect(t0.minX).toBeCloseTo(-20037508.342789244, 3); expect(t0.maxY).toBeCloseTo(20037508.342789244, 3);
  const g = tileBounds4326(0, 0, 1); expect(g.minLon).toBeCloseTo(-180, 6); expect(g.maxLon).toBeCloseTo(0, 6); expect(g.maxLat).toBeCloseTo(85.0511287798, 6); expect(g.minLat).toBeCloseTo(0, 6);
});

test('WMS tile URLs carry the expected parameters', () => {
  const u = wmsTileUrl(CATASTRO_PARCELS, 0, 0, 1);
  expect(u.startsWith('https://ovc.catastro.meh.es/Cartografia/WMS/ServidorWMS.aspx?')).toBe(true);
  expect(u).toContain('REQUEST=GetMap'); expect(u).toContain('LAYERS=Catastro'); expect(u).toContain('SRS=EPSG%3A4326'); expect(u).toContain('WIDTH=256'); expect(u).toContain('TRANSPARENT=TRUE');
  const p = wmsTileUrl(PNOA_BASE, 0, 0, 0);
  expect(p).toContain('SRS=EPSG%3A3857'); expect(p).toContain('FORMAT=image%2Fjpeg'); expect(p).toContain('TRANSPARENT=FALSE');
});

test('rccoorUrl format', () => {
  expect(rccoorUrl(-13.8668, 28.7295)).toBe('https://ovc.catastro.meh.es/ovcservweb/OVCSWLocalizacionRC/OVCCoordenadas.asmx/Consulta_RCCOOR?SRS=EPSG:4326&Coordenada_X=-13.8668000&Coordenada_Y=28.7295000');
});

// SYNTHETIC responses written from memory of the documented structure; NOT captured from the real service.
const OK = '<?xml version="1.0" encoding="utf-8"?><consulta_coordenadas xmlns="http://www.catastro.meh.es/"><control><cucoor>1</cucoor></control><coordenadas><coord><pc><pc1>9872023</pc1><pc2>VH5797S</pc2></pc><geo><xcen>-13.8668</xcen><ycen>28.7295</ycen><srs>EPSG:4326</srs></geo><ldt>CL EJEMPLO 1 LA OLIVA (LAS PALMAS)</ldt></coord></coordenadas></consulta_coordenadas>';
const ERR = '<consulta_coordenadas xmlns="http://www.catastro.meh.es/"><control><cucoor>0</cucoor><cuerr>1</cuerr></control><lerr><err><cod>43</cod><des>LA COORDENADA NO ES VALIDA</des></err></lerr></consulta_coordenadas>';

test('parseRccoor: reference, error and no result', () => {
  expect(parseRccoor(OK)).toEqual({ ok: true, rc14: '9872023VH5797S', address: 'CL EJEMPLO 1 LA OLIVA (LAS PALMAS)' });
  expect(parseRccoor(ERR)).toEqual({ ok: false, reason: 'error', detail: 'LA COORDENADA NO ES VALIDA' });
  expect(parseRccoor('<x/>')).toEqual({ ok: false, reason: 'none', detail: null });
  expect(parseRccoor('<pc1>12</pc1><pc2>AB</pc2>')).toEqual({ ok: false, reason: 'none', detail: null });
});
