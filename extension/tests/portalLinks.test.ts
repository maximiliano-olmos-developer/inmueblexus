import { describe, expect, it } from 'vitest';
import { PORTAL_LINKS, isSafePortalUrl, portalsByGroup } from '../src/core/portalLinks';

describe('portalLinks', () => {
  it('todos los enlaces son https y sin parámetros ni credenciales', () => { expect(PORTAL_LINKS.every((p) => isSafePortalUrl(p.url))).toBe(true); });
  it('ids y hosts únicos', () => {
    expect(new Set(PORTAL_LINKS.map((p) => p.id)).size).toBe(PORTAL_LINKS.length);
    expect(new Set(PORTAL_LINKS.map((p) => new URL(p.url).hostname)).size).toBe(PORTAL_LINKS.length);
  });
  it('rechaza http, credenciales, parámetros y esquemas peligrosos', () => {
    for (const bad of ['http://x.es/', 'https://u:p@x.es/', 'https://x.es/?utm=1', 'https://x.es/#a', 'javascript:alert(1)', 'no es una url']) expect(isSafePortalUrl(bad)).toBe(false);
  });
  it('agrupa en buscadores, subastas y entidades', () => { expect(portalsByGroup().map((g) => g.group)).toEqual(['buscadores', 'subastas', 'entidades']); });
  it('ninguna entidad figura como legible: aún no hay conector', () => { expect(PORTAL_LINKS.filter((p) => p.group === 'entidades').every((p) => !p.analyzable)).toBe(true); });
  it('no incluye URLs sin verificar', () => { expect(PORTAL_LINKS.some((p) => /cabanksrealestate|bancosantander|bbva/.test(p.url))).toBe(false); });
});
