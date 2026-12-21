import { describe, expect, it } from 'vitest';
import { newProperty, type PropertyRecord } from '../src/core/property';
import { declared, official, unavailable } from '../src/core/evidence';
import type { AuctionRecord } from '../src/core/auction';
import { assetFromProperty, categoryFromText, clusterAssets, dedupeAssets, filterAssets, tagAsset, type RadarAsset } from '../src/core/radar';
import { assetsCsv, compareZones, heatGrid, marketStats, median, statsCsv } from '../src/core/market';
import { DEFAULT_ITEMS, reformAllLevels, reformEstimate } from '../src/core/reform';
import { matchesAlert, rank, scoreOpportunity, MAX, type OpportunityInput, type Scored } from '../src/core/opportunity';
import { analyzeProperty, type AnalystInput } from '../src/core/analyst';
import { compareItems, type CompareItem } from '../src/core/compare';
import { sourceState } from '../src/core/sourceStatus';
import { SOURCES } from '../src/sources/registry';

const ev = { sourceId: 'x', sourceName: 'X', url: null, queriedAt: '2026-12-19T10:00:00Z', dataUpdatedAt: null };
const prop = (id: string, o: Partial<{ price: number; area: number; mun: string; lat: number; lon: number; rc: string; portal: 'idealista' | null; use: string; url: string }> = {}): PropertyRecord => {
  const p = newProperty(id, '2026-12-19T10:00:00Z');
  if (o.price) p.declared.price = declared(o.price); if (o.area) p.declared.areaM2 = declared(o.area);
  if (o.mun) p.municipality = official(o.mun, ev); if (o.lat !== undefined && o.lon !== undefined) p.coordinates = official({ lat: o.lat, lon: o.lon }, ev);
  if (o.rc) p.rc = official(o.rc, ev); if (o.use) p.use = official(o.use, ev);
  p.listing = { portal: o.portal === undefined ? 'idealista' : o.portal, url: o.url ?? `https://www.idealista.com/inmueble/${id}/` };
  return p;
};

describe('Bank Radar: procedencia y evidencia', () => {
  it('un anuncio nunca es bancario sin evidencia', () => {
    expect(assetFromProperty(prop('a')).origin).toBe('anuncio');
    expect(assetFromProperty(prop('b', { portal: null })).origin).toBe('sin_verificar');
    expect(() => tagAsset({ origin: 'banco', seller: 'Banco X', evidence: '' })).toThrow(/evidencia/);
    expect(() => tagAsset({ origin: 'sareb', seller: null, evidence: 'corto' })).toThrow();
    expect(tagAsset({ origin: 'servicer', seller: 'Solvia', evidence: 'https://www.solvia.es/ficha/123' }).origin).toBe('servicer');
    expect(tagAsset({ origin: 'anuncio', seller: null, evidence: '' }).origin).toBe('anuncio');
  });
  it('con etiqueta con evidencia el activo pasa a esa procedencia', () => {
    const a = assetFromProperty(prop('a'), tagAsset({ origin: 'fondo', seller: 'Fondo Y', evidence: 'Ficha del fondo: https://f.example/1', category: 'vivienda' }));
    expect(a.origin).toBe('fondo'); expect(a.seller).toBe('Fondo Y'); expect(a.evidence).toContain('f.example');
  });
  it('categorías por texto', () => {
    expect(categoryFromText('Residencial').category).toBe('vivienda'); expect(categoryFromText('Suelo sin edificar').category).toBe('terreno');
    expect(categoryFromText('Almacén industrial').category).toBe('industrial'); expect(categoryFromText('Plaza de garaje').category).toBe('garaje');
    expect(categoryFromText('Local comercial').category).toBe('local'); expect(categoryFromText(null, '')).toEqual({ category: 'otro', known: false });
  });
  it('subasta del BOE: origen subasta y valor de subasta no es precio de anuncio', () => {
    const p = prop('s', { portal: null }); const u = () => unavailable<never>();
    p.auction = { id: 'SUB-1', url: 'https://subastas.boe.es/detalleSubasta.php?idSub=SUB-1', lot: null, lotCount: null, rcCount: 1, assetType: official('Vivienda', ev), type: u(), status: u(), start: u(), end: u(), valor: official(90000, ev), tasacion: u(), deposit: u(), claimed: u(), step: u(), minBid: u(), description: u(), address: u(), locality: u(), province: u(), postalCode: u(), cargas: u(), possession: u(), finca: u(), announcement: u() } as AuctionRecord;
    const a = assetFromProperty(p); expect(a.origin).toBe('subasta_boe'); expect(a.priceKind).toBe('valor_subasta'); expect(a.price).toBe(90000);
    expect(marketStats([a], 't').listedPrice.n).toBe(0);
  });
  it('filtros geográficos: radio, polígono y sin coordenadas', () => {
    const l = [assetFromProperty(prop('1', { lat: 28.963, lon: -13.5476, mun: 'Arrecife' })), assetFromProperty(prop('2', { lat: 28.9, lon: -13.5, mun: 'Arrecife' })), assetFromProperty(prop('3', { mun: 'Arrecife' }))];
    expect(filterAssets(l, { radius: { center: [-13.5476, 28.963], meters: 200 } }).map((a) => a.id)).toEqual(['1']);
    expect(filterAssets(l, { polygon: [[-13.6, 28.8], [-13.4, 28.8], [-13.4, 29.0], [-13.6, 29.0]] }).map((a) => a.id)).toEqual(['1', '2']);
    expect(filterAssets(l, { text: 'arrecife' })).toHaveLength(3); expect(filterAssets(l, { text: 'madrid' })).toHaveLength(0);
  });
  it('deduplica por referencia catastral y por URL; no fusiona referencias estimadas', () => {
    const a = assetFromProperty(prop('1', { rc: '1746209DS4014N', url: 'https://x.es/a' })); const b = assetFromProperty(prop('2', { rc: '1746209DS4014N', url: 'https://x.es/b' }));
    const c = assetFromProperty(prop('3', { url: 'https://x.es/c/?utm=1' })); const d = assetFromProperty(prop('4', { url: 'https://x.es/c' }));
    expect(dedupeAssets([a, b, c, d]).unique).toHaveLength(2);
    const e1 = { ...a, id: 'e1', rcEstimated: true, sourceUrl: 'https://z/1' }, e2 = { ...a, id: 'e2', rcEstimated: true, sourceUrl: 'https://z/2' };
    expect(dedupeAssets([e1, e2]).unique).toHaveLength(2);
  });
  it('agrupación de marcadores', () => {
    const l = [assetFromProperty(prop('1', { lat: 28.9630, lon: -13.5476 })), assetFromProperty(prop('2', { lat: 28.9631, lon: -13.5475 })), assetFromProperty(prop('3', { lat: 28.5, lon: -13.9 }))];
    expect(clusterAssets(l, 0.01).map((c) => c.ids.length).sort()).toEqual([1, 2]);
  });
});

describe('Market Intelligence', () => {
  const mk = (n: number, price: number, area: number) => assetFromProperty(prop(`m${n}`, { price, area, mun: 'Arrecife', use: 'Residencial', lat: 28.96 + n / 1e4, lon: -13.54 }));
  it('estadísticas con cobertura, tamaño de muestra y aviso', () => {
    const s = marketStats([mk(1, 100000, 50), mk(2, 150000, 75), mk(3, 300000, 100), assetFromProperty(prop('x', { portal: null }))], 'Arrecife', '2026-12-19T12:00:00Z');
    expect(s.coverage.sampleSize).toBe(4); expect(s.coverage.withPriceAndArea).toBe(3); expect(s.pricePerM2.median).toBe(2000); expect(s.pricePerM2.n).toBe(3);
    expect(s.counts.viviendas).toBe(3); expect(s.counts.pendientes).toBe(1); expect(s.coverage.caveat).toMatch(/no representa el mercado completo/i);
  });
  it('muestra vacía: todo null, sin inventar', () => {
    const s = marketStats([], 'Puerto del Rosario'); expect(s.listedPrice.mean).toBeNull(); expect(s.pricePerM2.median).toBeNull(); expect(s.coverage.sampleSize).toBe(0);
    expect(median([])).toBeNull(); expect(median([3, 1, 2, 10])).toBe(2.5);
  });
  it('mapa de calor y comparación de zonas', () => {
    expect(heatGrid([mk(1, 1, 1), mk(2, 1, 1)], 500).reduce((s, c) => s + c.count, 0)).toBe(2);
    const [a, b] = compareZones({ name: 'A', assets: [mk(1, 1, 1)] }, { name: 'B', assets: [] }); expect(a.coverage.sampleSize).toBe(1); expect(b.coverage.sampleSize).toBe(0);
  });
  it('CSV: protege contra fórmulas y escapa', () => {
    const a = { ...mk(1, 1, 1), address: '=HYPERLINK("http://evil")', municipality: 'Teguise; "Lanzarote"' };
    const csv = assetsCsv([a]); expect(csv).toContain("'=HYPERLINK"); expect(csv).toContain('"Teguise; ""Lanzarote"""'); expect(csv.startsWith('\ufeff')).toBe(true);
    expect(statsCsv(marketStats([mk(1, 100, 10)], '=SUMA(A1)'))).toContain("'=SUMA(A1)");
  });
});

describe('Reform Cost Estimator', () => {
  const base = { areaM2: 80, rooms: 3, baths: 2, windows: 8, level: 'integral' as const };
  it('integral > media > básica y coste por m²', () => {
    const P = Object.fromEntries(DEFAULT_ITEMS.map((x) => [x.id, 100])); const [b, m, i] = reformAllLevels({ ...base, facadeM2: 90, roofM2: 80, prices: P }); expect(b.total).toBeLessThan(m.total); expect(m.total).toBeLessThan(i.total); expect(i.perM2).toBeCloseTo(i.total / 80, 6);
  });
  it('cálculo exacto de una partida y de la contingencia', () => {
    const r = reformEstimate({ areaM2: 100, rooms: 0, baths: 2, level: 'basica', contingencyRate: 0.1, prices: { pintura: 14, banos: 4500 } }); // pintura 100·14 + 2 baños·4500
    expect(r.subtotal).toBe(1400 + 9000); expect(r.contingency).toBeCloseTo(1040, 6); expect(r.total).toBeCloseTo(11440, 6); expect(r.status).toBe('estimate');
  });
  it('partidas sin cantidad quedan pendientes, no a cero', () => {
    const P = Object.fromEntries(DEFAULT_ITEMS.map((x) => [x.id, 100])); const r = reformEstimate({ ...base, windows: undefined, prices: P }); expect(r.pending.map((p) => p.id)).toEqual(expect.arrayContaining(['ventanas', 'fachada', 'cubierta'])); expect(r.lines.find((l) => l.id === 'ventanas')).toBeUndefined();
    expect(reformEstimate({ ...base, facadeM2: 90, roofM2: 80, prices: P }).pending).toHaveLength(0);
    expect(reformEstimate({ ...base, facadeM2: 90, roofM2: 80 }).lines).toHaveLength(0); // sin precios no se estima nada
  });
  it('precios editables e inclusión manual', () => {
    const r = reformEstimate({ ...base, level: 'basica', prices: { pintura: 20, cocina: 1 }, includeOverride: { cocina: true }, contingencyRate: 0 }); expect(r.lines.find((l) => l.id === 'pintura')!.subtotal).toBe(1600); expect(r.lines.some((l) => l.id === 'cocina')).toBe(true);
    expect(DEFAULT_ITEMS.length).toBe(10);
  });
  it('entradas inválidas', () => { expect(() => reformEstimate({ ...base, areaM2: 0 })).toThrow(); expect(() => reformEstimate({ ...base, contingencyRate: 2 })).toThrow(); expect(() => reformEstimate({ ...base, prices: { pintura: -1 } })).toThrow(); });
});

const oppBase: OpportunityInput = { price: 150000, areaM2: 100, comparablePricePerM2: 2000, comparablesN: 8, netYield: 0.08, totalCost: 190000, estimatedValue: 270000, demandRating: 5, rcStatus: 'official', coordsOfficial: true, areaOfficial: true, hasSourceUrl: true, checklistDone: 8, checklistTotal: 8, priceDeclared: true };
describe('Opportunity Scanner', () => {
  it('desglose 25/20/25/15/15 y total ≤ 100', () => {
    expect(Object.values(MAX).reduce((a, b) => a + b, 0)).toBe(100);
    const o = scoreOpportunity(oppBase); expect(o.parts.map((p) => p.max)).toEqual([25, 20, 25, 15, 15]); expect(o.total).toBeLessThanOrEqual(100); expect(o.total).toBeGreaterThan(90); expect(o.grade).toBe('alta');
  });
  it('la falta de información penaliza: sin comparables, renta ni reforma no hay puntuación alta', () => {
    const o = scoreOpportunity({ ...oppBase, comparablesN: 2, netYield: null, totalCost: null, estimatedValue: null, demandRating: null });
    expect(o.parts[0].points).toBe(0); expect(o.parts[2].points).toBe(0); expect(o.parts[3].points).toBe(0); expect(o.total).toBeLessThan(25); expect(['baja', 'insuficiente']).toContain(o.grade);
  });
  it('referencia estimada no suma en calidad de datos', () => {
    expect(scoreOpportunity({ ...oppBase, rcStatus: 'estimated' }).parts[4].points).toBeLessThan(scoreOpportunity(oppBase).parts[4].points);
  });
  it('descuento absurdo genera advertencia', () => { expect(scoreOpportunity({ ...oppBase, price: 50000 }).notes.join(' ')).toMatch(/50 %/); });
  it('el precio por encima de mercado puntúa 0', () => { expect(scoreOpportunity({ ...oppBase, price: 300000 }).parts[0].points).toBe(0); });
  const a = (id: string, o: Partial<RadarAsset>): RadarAsset => ({ ...assetFromProperty(prop(id, { mun: 'Arrecife', price: 100000, area: 50 })), ...o });
  const sc = (id: string, total: number, o: Partial<RadarAsset> = {}, grade: Scored['opp']['grade'] = 'media'): Scored => ({ asset: a(id, o), opp: { total, grade, completeness: 1, notes: [], parts: [{ criterion: 'rentabilidad', label: '', points: total / 4, max: 25, evaluated: true, reason: '' }, { criterion: 'reforma', label: '', points: 15 - total / 10, max: 15, evaluated: true, reason: '' }] } });
  it('rankings y alertas', () => {
    const l = [sc('1', 80, { origin: 'banco' }), sc('2', 60, { category: 'terreno' }), sc('3', 90, {}, 'insuficiente')];
    expect(rank(l, 'bancarias').map((s) => s.asset.id)).toEqual(['1']); expect(rank(l, 'terrenos').map((s) => s.asset.id)).toEqual(['2']); expect(rank(l, 'municipio', 'Arrecife').map((s) => s.asset.id)).toEqual(['1', '2']);
    const rule = { id: 'r', name: 'n', municipality: 'arrecife', categories: [], origins: ['banco' as const], maxPrice: 120000, minScore: 70, createdAt: '' };
    expect(matchesAlert(rule, l[0])).toBe(true); expect(matchesAlert(rule, l[1])).toBe(false); expect(matchesAlert({ ...rule, origins: [], maxPrice: 50000 }, l[0])).toBe(false);
  });
});

const aIn: AnalystInput = { price: 120000, areaM2: 80, taxRate: 0.065, notary: 900, registry: 600, gestoria: 400, reform: 20000, reformContingencyRate: 0.1, marketPricePerM2: 2200, comparablesN: 7, monthlyRent: 750, vacancyRate: 0.08, fixedOpexAnnual: 1200, variableOpexRate: 0.05, holdingMonths: 8, holdingCostMonthly: 150, saleCostRate: 0.03, capitalGainsRate: 0.19 };
describe('Property Analyst', () => {
  it('tres escenarios ordenados y con hipótesis visibles', () => {
    const r = analyzeProperty(aIn); expect(r.scenarios.map((s) => s.def.id)).toEqual(['conservador', 'realista', 'optimista']);
    const [c, re, o] = r.scenarios; expect(c.flip!.netProfit).toBeLessThan(re.flip!.netProfit); expect(re.flip!.netProfit).toBeLessThan(o.flip!.netProfit);
    expect(c.rental!.cashFlow).toBeLessThan(o.rental!.cashFlow); expect(re.assumptions.length).toBe(5); expect(r.missing).toEqual([]); expect(r.disclaimer).toMatch(/no es una tasación/i);
    expect(r.estimatedValue).toBe(176000); expect(r.marketDiscount).toBeCloseTo(1 - 1500 / 2200, 6);
  });
  it('cifras coherentes con el motor financiero', () => {
    const r = analyzeProperty(aIn); expect(r.acquisitionTotal).toBeCloseTo(120000 * 1.065 + 1900, 6); expect(r.scenarios[1].totalInvestment).toBeCloseTo(120000 * 1.065 + 1900 + 22000, 6);
  });
  it('lo que falta se lista y no se inventa', () => {
    const r = analyzeProperty({ ...aIn, taxRate: null, marketPricePerM2: null, monthlyRent: null });
    expect(r.missing).toEqual(expect.arrayContaining(['Tipo de impuesto de compra (ITP o IVA+AJD)', 'Precio de mercado por m² (comparables)', 'Renta mensual esperada'])); expect(r.scenarios.every((s) => s.flip === null && s.rental === null)).toBe(true);
  });
  it('riesgos: pocos comparables y precio sospechosamente bajo', () => {
    const r = analyzeProperty({ ...aIn, price: 60000, comparablesN: 2 }); expect(r.risks.join(' ')).toMatch(/solo 2 comparable/); expect(r.risks.join(' ')).toMatch(/40 %/);
  });
  it('entradas inválidas', () => { expect(() => analyzeProperty({ ...aIn, price: 0 })).toThrow(); });
});

describe('Comparador', () => {
  const c = (id: string, o: Partial<CompareItem> = {}): CompareItem => ({ id, name: id, price: 100000, areaM2: 50, zone: 'Arrecife', condition: null, reformCost: 10000, totalCost: 120000, estimatedValue: 160000, netYield: 0.05, risks: [], verification: 'media', score: 60, ...o });
  it('mínimo 2 y máximo 5', () => { expect(() => compareItems([c('a')])).toThrow(); expect(() => compareItems(['a', 'b', 'c', 'd', 'e', 'f'].map((x) => c(x)))).toThrow(); });
  it('recomendación explicada con reservas', () => {
    const r = compareItems([c('a', { score: 80, netYield: 0.07, verification: 'baja', risks: ['Cargas pendientes'] }), c('b', { score: 78 })]);
    expect(r.recommendation.id).toBe('a'); expect(r.recommendation.reasons.length).toBeGreaterThan(0); expect(r.recommendation.caveats.join(' ')).toMatch(/no es concluyente/); expect(r.recommendation.caveats.join(' ')).toMatch(/verificación bajo/); expect(r.recommendation.text).toMatch(/no una compra aconsejada/);
  });
  it('sin puntuaciones no recomienda', () => { expect(compareItems([c('a', { score: null }), c('b', { score: null })]).recommendation.id).toBeNull(); });
  it('un único dato no genera ganador', () => { expect(compareItems([c('a', { netYield: 0.05 }), c('b', { netYield: null })]).winners.some((w) => w.criterion === 'Rentabilidad neta')).toBe(false); });
});

describe('Estado de fuentes', () => {
  const s = (id: string) => SOURCES.find((x) => x.id === id)!;
  const now = Date.parse('2026-12-19T12:00:00Z');
  it('INTEGRADA solo con conexión probada; OPERATIVA con comprobación reciente', () => {
    expect(sourceState(s('catastro-inspire-cp'), undefined, now)).toBe('INTEGRADA');
    expect(sourceState(s('catastro-inspire-cp'), { checkedAt: '2026-12-19T11:55:00Z', available: true }, now)).toBe('OPERATIVA');
    expect(sourceState(s('catastro-inspire-cp'), { checkedAt: '2026-12-19T09:00:00Z', available: true }, now)).toBe('INTEGRADA');
    expect(sourceState(s('catastro-inspire-cp'), { checkedAt: '2026-12-19T11:59:00Z', available: false }, now)).toBe('ERROR');
    expect(sourceState(s('catastro-inspire-cp'), { checkedAt: '', available: true, running: true }, now)).toBe('SINCRONIZANDO');
  });
  it('lo no integrado nunca figura como integrado', () => {
    for (const id of ['sareb', 'santander', 'bbva', 'servihabitat', 'solvia', 'catastro-inspire-bu-ad'].map((x) => (x === 'solvia' ? 'sabadell-solvia' : x))) { expect(s(id).implementation).toBe('not_implemented'); expect(['SIN VERIFICAR', 'NO DISPONIBLE']).toContain(sourceState(s(id), undefined, now)); }
    expect(sourceState(s('boe-subastas'), undefined, now)).toBe('SIN VERIFICAR'); // implementada pero sin contrastar con el portal real
  });
  it('ninguna fuente sin conector declara verificación en vivo falsa', () => { for (const x of SOURCES) if (x.implementation === 'not_implemented' && x.endpoint === null) expect(x.verification).toBe('unverified'); });
});
