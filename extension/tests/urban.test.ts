import { describe, expect, it } from 'vitest';
import { CITATIONS, citation } from '../src/core/citations';
import { analyze, OBJECTIVES } from '../src/core/objectives';
import { townHallRequest } from '../src/core/townHallRequest';

const base = { landCase: 'rustica_vivienda' as const, ccaaName: 'Canarias', municipality: 'Arrecife' };
describe('citas', () => {
  it('ninguna cita se marca verificada sin fuente oficial; sin fuente = no verificada', () => {
    for (const c of CITATIONS) { if (c.verification === 'verificado') expect(c.sources.some((s) => s.kind === 'oficial')).toBe(true); if (!c.sources.length) expect(c.verification).toBe('no_verificado'); }
  });
  it('la STS dice su alcance y que no está leída en CENDOJ', () => {
    const s = citation('sts-1917-2024')!; expect(s.verification).toBe('parcialmente_verificado'); expect(s.limits).toMatch(/camping/i); expect(s.limits).toMatch(/CENDOJ/);
  });
  it('la Ley 4/2017 no afirma una fecha de última modificación', () => { expect(citation('ley-4-2017-canarias')!.lastModifiedChecked).toBeNull(); });
});
describe('objetivos', () => {
  it('sin datos de planeamiento nunca devuelve PERMITIDO ni NO_PERMITIDO', () => {
    for (const o of OBJECTIVES) { const a = analyze({ ...base, objective: o.id }); expect(['PERMITIDO', 'NO_PERMITIDO', 'PERMITIDO_CON_CONDICIONES']).not.toContain(a.use); }
  });
  it('mobile home: requiere autorización, cita la STS y avisa de que no es una concesión', () => {
    const a = analyze({ ...base, objective: 'mobile_home' }); expect(a.authorization).toBe('requiere'); expect(a.use).toBe('REQUIERE_AUTORIZACION'); expect(a.citationIds).toContain('sts-1917-2024');
    expect(a.notes.join(' ')).toMatch(/no significa que se vaya a conceder/i); expect(a.notes.join(' ')).toMatch(/ruedas/);
  });
  it('tiny house: no se presume nada por las ruedas y queda NO_DETERMINADO', () => {
    for (const id of ['tiny_ruedas', 'tiny_sin_ruedas'] as const) { const a = analyze({ ...base, objective: id }); expect(a.use).toBe('NO_DETERMINADO'); expect(a.notes.join(' ')).toMatch(/ruedas/); }
  });
  it('un dato de planeamiento verificado sí fija la conclusión; uno no verificado, no', () => {
    const p = { source: 'Certificado urbanístico', documentDate: '2026-12-01', allowsUse: 'no' as const };
    expect(analyze({ ...base, objective: 'vivienda', planning: { ...p, verified: true } }).use).toBe('NO_PERMITIDO');
    expect(analyze({ ...base, objective: 'vivienda', planning: { ...p, verified: false } }).use).toBe('NO_DETERMINADO');
  });
  it('siempre pide nota simple y certificado urbanístico', () => { for (const o of OBJECTIVES) expect(analyze({ ...base, objective: o.id }).documents.join(' ')).toMatch(/Nota simple.*urbanístico|urbanístico/s); });
});
describe('solicitud al ayuntamiento', () => {
  it('lleva los datos de la parcela, las preguntas y no presenta nada ni pide DNI', () => {
    const a = analyze({ ...base, objective: 'mobile_home' });
    const t = townHallRequest({ municipality: 'Arrecife', province: 'LAS PALMAS', rc: '1234567AB1234C0001XX', address: null, objective: 'mobile_home', analysis: a, date: '20 de diciembre de 2026' });
    expect(t).toContain('AYUNTAMIENTO DE ARRECIFE'); expect(t).toContain('1234567AB1234C0001XX'); expect(t).toContain('mobile home'); expect(t).toContain('[A RELLENAR POR EL SOLICITANTE]'); expect(t).toMatch(/No ha sido presentado/); expect(t).toMatch(/no supone la solicitud de licencia/);
  });
  it('sin datos usa marcadores, no inventa', () => {
    const t = townHallRequest({ municipality: null, province: null, rc: null, address: null, objective: 'saber', analysis: analyze({ ...base, objective: 'saber' }), date: 'x' });
    expect(t).toContain('[MUNICIPIO]'); expect(t).toContain('[IDENTIFICACIÓN DE LA PARCELA]');
  });
});
