import { beforeEach, describe, expect, it } from 'vitest';
import { newProperty } from '../src/core/property';
import { declared, official } from '../src/core/evidence';
import { assetFromProperty } from '../src/core/radar';
import { assess, comparablesFor, EMPTY_INPUTS, risksFromRecord, toCompareItem, type StoredInputs } from '../src/core/assess';
import { addAlert, getAlerts, getReport, getTags, removeAlert, saveReport, setInputs, getAllInputs, setTag, MAX_ALERTS } from '../src/core/investStore';
import { tagAsset } from '../src/core/radar';

const ev = { sourceId: 'catastro', sourceName: 'Catastro', url: null, queriedAt: '2026-12-19T10:00:00Z', dataUpdatedAt: null };
const mk = (id: string, price: number, area: number, mun = 'Arrecife') => { const p = newProperty(id, '2026-12-19T10:00:00Z'); p.declared.price = declared(price); p.declared.areaM2 = declared(area); p.municipality = official(mun, ev); p.use = official('Residencial', ev); p.listing = { portal: 'idealista', url: `https://www.idealista.com/inmueble/${id}/` }; return p; };
const sample = [1, 2, 3, 4, 5, 6].map((n) => mk(`c${n}`, 100000 + n * 5000, 50));

describe('assess', () => {
  const target = mk('t', 90000, 50); const all = [...sample, target].map((p) => assetFromProperty(p));
  it('comparables: misma zona y categoría, sin contar el propio inmueble ni las subastas', () => {
    const c = comparablesFor(all.at(-1)!, all); expect(c.n).toBe(6); expect(c.ppm).toBeCloseTo(2350, 6);
    expect(comparablesFor({ ...all.at(-1)!, municipality: 'Teguise' }, all).n).toBe(0);
  });
  it('sin supuestos no hay puntuación alta y se explica qué falta', () => {
    const a = assess(target, EMPTY_INPUTS, all); expect(a.analysis!.missing.length).toBeGreaterThan(3); expect(a.opportunity.total).toBeLessThan(60); expect(a.opportunity.parts[0].evaluated).toBe(true);
  });
  const full: StoredInputs = { ...EMPTY_INPUTS, taxPct: 6.5, notary: 900, registry: 600, gestoria: 400, reform: 15000, rent: 650, vacancyPct: 8, fixedOpex: 1100, variablePct: 5, holdingMonths: 8, holdingMonthly: 120, saleCostPct: 3, cgtPct: 19, demand: 4 };
  it('con supuestos completos hay análisis, puntuación y comparación', () => {
    const a = assess(target, full, all); expect(a.analysis!.missing).toEqual([]); expect(a.opportunity.parts.every((p) => p.evaluated || p.criterion === 'ubicacion')).toBe(true);
    const item = toCompareItem(a, 'T', full); expect(item.score).not.toBeNull(); expect(item.netYield).not.toBeNull();
  });
  it('una subasta no tiene análisis de compra (el valor de subasta no es un precio)', () => {
    const p = mk('s', 1, 1); p.listing = { portal: null, url: null }; p.declared.price = { value: null, status: 'not_queried' };
    p.auction = { url: 'https://subastas.boe.es/x', valor: official(80000, ev), tasacion: { value: null, status: 'unavailable' }, address: { value: null, status: 'unavailable' }, locality: { value: null, status: 'unavailable' }, province: { value: null, status: 'unavailable' }, postalCode: { value: null, status: 'unavailable' }, assetType: official('Vivienda', ev), description: { value: null, status: 'unavailable' }, cargas: official('Hipoteca X', ev) } as never;
    expect(assess(p, full, all).analysis).toBeNull(); expect(risksFromRecord(p).join(' ')).toMatch(/cargas/);
  });
  it('riesgos de expediente', () => { const p = mk('r', 1, 1); p.rcOrigin = 'estimated'; const r = risksFromRecord(p).join(' '); expect(r).toMatch(/estimación/); expect(r).toMatch(/Nota simple/); });
});

describe('investStore', () => {
  beforeEach(() => { const m = new Map<string, string>(); (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; });
  it('etiquetas e inputs por inmueble', async () => {
    await setTag('a', tagAsset({ origin: 'banco', seller: 'B', evidence: 'https://banco.example/ficha/1' })); expect((await getTags()).a.origin).toBe('banco'); await setTag('a', null); expect(await getTags()).toEqual({});
    await setInputs('a', { ...EMPTY_INPUTS, rent: 500 }); expect((await getAllInputs()).a.rent).toBe(500);
  });
  it('alertas con límite', async () => {
    const r = (i: number) => ({ id: `r${i}`, name: 'x', municipality: null, categories: [], origins: [], maxPrice: null, minScore: null, createdAt: '' });
    for (let i = 0; i < MAX_ALERTS; i++) expect(await addAlert(r(i))).toBe(true); expect(await addAlert(r(99))).toBe(false); await removeAlert('r0'); expect((await getAlerts()).length).toBe(MAX_ALERTS - 1);
  });
  it('informes: guarda los últimos 10', async () => {
    const ids: string[] = []; for (let i = 0; i < 12; i++) ids.push(await saveReport({ kind: 'stats', data: { i } }));
    expect(await getReport(ids[0])).toBeNull(); expect((await getReport(ids[11]))!.data).toEqual({ i: 11 });
  });
});
