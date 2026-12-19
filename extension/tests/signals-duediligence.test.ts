import { afterEach, describe, expect, test } from 'vitest';
import { detectListingSignals, scanSignalsInPage, signalsFromMatches, SIGNAL_FLAGS, SIGNAL_PATTERNS, SIGNAL_STATUS_LABEL } from '../src/core/listingSignals';
import { DD_STATE_LABEL, NOTA_SIMPLE_URL, dueDiligence } from '../src/core/dueDiligence';
import { newProperty } from '../src/core/property';

// TEXTOS SINTÉTICOS escritos para las pruebas; no proceden de anuncios reales.
const kinds = (t: string) => detectListingSignals(t).map((s) => s.kind).sort();

describe('indicios en el texto del anuncio', () => {
  test('banco / gestora', () => {
    const s = detectListingSignals('Piso de banco gestionado por Haya Real Estate.', 'https://x.test/1', '2026-12-19T00:00:00Z');
    expect(s).toHaveLength(1); expect(s[0].kind).toBe('bank_owned');
    expect(s[0].phrases.map((p) => p.toLowerCase())).toEqual(expect.arrayContaining(['piso de banco', 'haya real estate']));
    expect(s[0].status).toBe('declared_by_listing'); expect(s[0].listingUrl).toBe('https://x.test/1'); expect(s[0].foundAt).toBe('2026-12-19T00:00:00Z');
    expect(SIGNAL_STATUS_LABEL).toContain('sin verificar');
  });
  test('ejecución, subasta, herencia, copropiedad, ocupación y nuda propiedad', () => {
    expect(kinds('Adjudicado tras ejecución hipotecaria')).toEqual(['foreclosure']);
    expect(kinds('Venta en subasta pública')).toEqual(['auction']);
    expect(kinds('Se vende por herencia, los herederos quieren cerrar')).toEqual(['inheritance']);
    expect(kinds('Vivienda en proindiviso')).toEqual(['co_ownership']);
    expect(kinds('Actualmente ocupada, con inquilinos')).toEqual(['occupied']);
    expect(kinds('Venta de la nuda propiedad con usufructo vitalicio')).toEqual(['bare_ownership']);
  });
  test('las negaciones cercanas descartan el indicio', () => {
    expect(kinds('Vivienda libre de inquilinos y sin ocupación ilegal')).toEqual([]);
    expect(kinds('No es una herencia ni una subasta')).toEqual([]);
    expect(kinds('Sin embargo la vivienda está ocupada')).toEqual(['occupied']);
  });
  test('no confunde palabras parecidas ni texto vacío', () => {
    expect(kinds('Desocupada y lista para entrar. Chimenea de leña.')).toEqual([]);
    expect(detectListingSignals('')).toEqual([]);
    expect(signalsFromMatches(null)).toEqual([]);
    expect(signalsFromMatches([{ id: 'otro', phrase: 'x', before: '' }, null, { id: 'auction' }])).toEqual([]);
  });
  test('sin duplicados y como mucho 3 frases por tipo', () => {
    const s = detectListingSignals('herencia. HERENCIA. herederos, heredada, fallecido, comunidad hereditaria');
    expect(s).toHaveLength(1); expect(s[0].phrases.length).toBeLessThanOrEqual(3);
    expect(new Set(s[0].phrases.map((p) => p.toLowerCase())).size).toBe(s[0].phrases.length);
  });
  test('el escáner de página devuelve solo frases y contexto corto, nunca el texto completo', () => {
    const body = 'x'.repeat(5000) + ' Venta por herencia urgente ' + 'y'.repeat(5000);
    (globalThis as { document?: unknown }).document = { body: { innerText: body } };
    const r = scanSignalsInPage(SIGNAL_PATTERNS, SIGNAL_FLAGS, 30);
    expect(r).toHaveLength(1); expect(r[0].id).toBe('inheritance'); expect(r[0].phrase.toLowerCase()).toBe('herencia');
    expect(r[0].before.length).toBeLessThanOrEqual(30); expect(JSON.stringify(r).length).toBeLessThan(200);
    expect(signalsFromMatches(r)[0].kind).toBe('inheritance');
  });
  afterEach(() => { delete (globalThis as { document?: unknown }).document; });
});

describe('due diligence con tres estados', () => {
  test('por defecto todo PENDIENTE; marcar un documento lo pasa a VERIFICADO (por el usuario)', () => {
    const p = newProperty('a'); p.checklist[0].done = true;
    const dd = dueDiligence(p.checklist, undefined);
    expect(dd[0].state).toBe('verified'); expect(dd.slice(1).every((x) => x.state === 'pending')).toBe(true);
    expect(DD_STATE_LABEL).toEqual({ verified: 'VERIFICADO', pending: 'PENDIENTE DE VERIFICACIÓN', alert: 'ALERTA' });
  });
  test('un indicio convierte en ALERTA los puntos afectados, con la frase y qué comprobar', () => {
    const p = newProperty('b'); const sig = detectListingSignals('Venta en subasta. Actualmente ocupada.');
    const dd = dueDiligence(p.checklist, sig); const by = (id: string) => dd.find((x) => x.id === id)!;
    expect(by('nota-simple').state).toBe('alert'); expect(by('ocupacion').state).toBe('alert');
    expect(by('nota-simple').reasons.join(' ')).toContain('subasta'); expect(by('ibi').state).toBe('pending');
  });
  test('con el documento aportado deja de ser alerta; el indicio nunca confirma nada', () => {
    const p = newProperty('c'); p.checklist.find((c) => c.id === 'nota-simple')!.done = true;
    const dd = dueDiligence(p.checklist, detectListingSignals('Se vende por herencia'));
    expect(dd.find((x) => x.id === 'nota-simple')).toMatchObject({ state: 'verified', reasons: [] });
  });
  test('datos corruptos no rompen', () => {
    expect(() => dueDiligence(newProperty('d').checklist, 'x' as never)).not.toThrow();
  });
});

describe('enlace a la nota simple', () => {
  test('apunta al dominio oficial de la sede de Registradores por https', () => {
    const u = new URL(NOTA_SIMPLE_URL); expect(u.protocol).toBe('https:'); expect(u.hostname).toBe('sede.registradores.org');
  });
});
