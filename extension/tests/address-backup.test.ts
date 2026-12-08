import { describe, expect, it, vi } from 'vitest';
import { CatastroProvider, DNPLOC_URL, dnplocUrl } from '../src/sources/catastro';
import { SourceError } from '../src/sources/errors';
import { backupJson, parseBackup } from '../src/core/store';
import { newProperty } from '../src/core/property';
import { DNPRC_ERROR, DNPRC_PARCEL, DNPRC_PROPERTY } from './fixtures/catastro';

const res = (body: string, status = 200) => ({ ok: status < 400, status, text: async () => body }) as Response;
const prov = (body: string, status = 200) => new CatastroProvider(vi.fn(async () => res(body, status)) as unknown as typeof fetch, () => new Date('2026-12-08T10:00:00Z'));
const Q = { province: ' las palmas ', municipality: 'arrecife', viaType: 'cl', street: 'calle  ejemplo', number: '12' };

describe('address search (synthetic responses, not the live service)', () => {
  it('builds the URL with normalised, upper-case parameters', () => {
    const u = dnplocUrl(Q);
    expect(u.startsWith(`${DNPLOC_URL}?`)).toBe(true);
    expect(u).toContain('Provincia=LAS+PALMAS'); expect(u).toContain('Municipio=ARRECIFE'); expect(u).toContain('Sigla=CL'); expect(u).toContain('Calle=CALLE+EJEMPLO'); expect(u).toContain('Numero=12');
  });
  it('a single property result becomes one candidate', async () => {
    const r = await prov(DNPRC_PROPERTY).searchByAddress(Q);
    expect(r.candidates).toHaveLength(1); expect(r.candidates[0].rc).toHaveLength(20); expect(r.queries[0].ok).toBe(true); expect(r.snapshots).toHaveLength(1);
  });
  it('a list result becomes several candidates', async () => {
    const r = await prov(DNPRC_PARCEL).searchByAddress(Q);
    expect(r.candidates.length).toBeGreaterThan(1);
  });
  it('service error, empty answer and missing input end in SourceError and never in invented data', async () => {
    await expect(prov(DNPRC_ERROR).searchByAddress(Q)).rejects.toMatchObject({ kind: 'service_error', queries: expect.any(Array) });
    await expect(prov('<consulta_dnp><control><cudnp>0</cudnp></control></consulta_dnp>').searchByAddress(Q)).rejects.toMatchObject({ kind: 'not_found' });
    await expect(prov('').searchByAddress({ ...Q, street: ' ' })).rejects.toBeInstanceOf(SourceError);
    await expect(prov('x', 500).searchByAddress(Q)).rejects.toMatchObject({ kind: 'http' });
  });
});

describe('backup file', () => {
  const p = newProperty('abc-123');
  it('round-trips a record', () => {
    const back = parseBackup(backupJson([p]));
    expect(back).toHaveLength(1); expect(back![0].id).toBe('abc-123'); expect(back![0].checklist.length).toBe(p.checklist.length);
  });
  it('rejects foreign, malformed or oversized files and drops bad entries', () => {
    expect(parseBackup('not json')).toBeNull();
    expect(parseBackup(JSON.stringify({ app: 'other', format: 1, properties: [] }))).toBeNull();
    expect(parseBackup(JSON.stringify({ app: 'inmueblexus', format: 2, properties: [] }))).toBeNull();
    expect(parseBackup('x'.repeat(5_000_001))).toBeNull();
    const mixed = JSON.stringify({ app: 'inmueblexus', format: 1, properties: [{ id: 1 }, null, 'x', { ...p, id: 'ok' }] });
    expect(parseBackup(mixed)!.map((x) => x.id)).toEqual(['ok']);
  });
});
