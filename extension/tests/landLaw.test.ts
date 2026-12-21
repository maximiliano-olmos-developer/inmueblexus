import { describe, expect, it } from 'vitest';
import { CCAA, ccaaOfProvince, defaultCase, nextSteps, rulesFor, STATE_RULES, viability } from '../src/core/landLaw';
import { conversionCost, EMPTY_CONVERSION, farmAnalysis, EMPTY_FARM } from '../src/core/landInvest';

describe('comunidades', () => {
  it('reconoce provincias con acentos, cooficiales y barra', () => {
    expect(ccaaOfProvince('LUGO')?.id).toBe('GAL'); expect(ccaaOfProvince('A CORUÑA')?.id).toBe('GAL');
    expect(ccaaOfProvince('Málaga')?.id).toBe('AND'); expect(ccaaOfProvince('ALACANT')?.id).toBe('VAL'); expect(ccaaOfProvince('VALENCIA/VALÈNCIA')?.id).toBe('VAL');
    expect(ccaaOfProvince('LAS PALMAS')?.id).toBe('CAN'); expect(ccaaOfProvince('ARABA/ÁLAVA')?.id).toBe('PVA'); expect(ccaaOfProvince('ILLES BALEARS')?.id).toBe('BAL');
  });
  it('no adivina: desconocida o vacía = null', () => { expect(ccaaOfProvince('Atlantis')).toBeNull(); expect(ccaaOfProvince('')).toBeNull(); expect(ccaaOfProvince(null)).toBeNull(); });
  it('resuelve las 50 provincias y Ceuta y Melilla; sin duplicados', () => {
    const all = CCAA.flatMap((c) => c.provinces); expect(new Set(all).size).toBe(all.length);
    const P = ['Almería','Cádiz','Córdoba','Granada','Huelva','Jaén','Málaga','Sevilla','Huesca','Teruel','Zaragoza','Asturias','Illes Balears','Las Palmas','Santa Cruz de Tenerife','Cantabria','Ávila','Burgos','León','Palencia','Salamanca','Segovia','Soria','Valladolid','Zamora','Albacete','Ciudad Real','Cuenca','Guadalajara','Toledo','Barcelona','Girona','Lleida','Tarragona','Alicante','Castellón','Valencia','Badajoz','Cáceres','A Coruña','Lugo','Ourense','Pontevedra','Madrid','Murcia','Navarra','Álava','Bizkaia','Gipuzkoa','La Rioja','Ceuta','Melilla'];
    expect(P.length).toBe(52); for (const p of P) expect(ccaaOfProvince(p), p).not.toBeNull();
  });
});
describe('reglas y casos', () => {
  it('ninguna regla se marca verificada ni lleva URL inventada', () => { for (const r of STATE_RULES) { expect(r.status).toBe('supuesto'); expect(r.url).toBeNull(); expect(r.checkedAt).toBeNull(); } });
  it('el caso por defecto sale del Catastro y la intención', () => {
    expect(defaultCase('urbano')).toBe('urbana'); expect(defaultCase('rustico')).toBe('rustica_explotacion'); expect(defaultCase('rustico', true)).toBe('rustica_vivienda');
  });
  it('cada caso tiene reglas y pasos; el rústico para vivir nunca es viable por defecto', () => {
    for (const c of ['urbana', 'rustica_explotacion', 'rustica_vivienda'] as const) { expect(rulesFor(c).length).toBeGreaterThan(0); expect(nextSteps(c).length).toBeGreaterThan(1); }
    expect(viability('rustica_vivienda').level).toBe('incierta'); expect(viability('urbana').level).toBe('comprobar');
  });
});
describe('calculadora rústico → residencial', () => {
  it('lo vacío queda como faltante, no como 0, y no da total', () => {
    const r = conversionCost({ ...EMPTY_CONVERSION, price: 50000, taxPct: 8 });
    expect(r.complete).toBe(false); expect(r.total).toBeNull(); expect(r.missing).toContain('Obra o reforma'); expect(r.known).toBeGreaterThan(50000);
  });
  it('suma compra, impuestos, obra y contingencia', () => {
    const r = conversionCost({ price: 100000, taxPct: 10, notary: 1000, registry: 500, gestoria: 500, works: 80000, fees: 5000, licences: 3000, utilities: 12000, legalisation: 0, other: 0, contingencyPct: 10 });
    expect(r.complete).toBe(true); expect(r.investment!.acquisition.taxes).toBe(10000);
    expect(r.contingency).toBe(10000); expect(r.total).toBe(100000 + 10000 + 2000 + 100000 + 10000);
  });
});
describe('explotación agraria', () => {
  it('sin datos no calcula', () => { const r = farmAnalysis(EMPTY_FARM); expect(r.annualNet).toBeNull(); expect(r.missing.length).toBe(6); });
  it('rentabilidad simple; las ayudas solo cuentan si las pones', () => {
    const b = { price: 100000, taxPct: 10, closing: 2000, initialInvestment: 8000, annualRevenue: 15000, annualCosts: 9000, aidsPerYear: null };
    const r = farmAnalysis(b); expect(r.invested).toBe(120000); expect(r.annualNet).toBe(6000); expect(r.paybackYears).toBe(20);
    expect(farmAnalysis({ ...b, aidsPerYear: 1000 }).annualNet).toBe(7000);
  });
});
