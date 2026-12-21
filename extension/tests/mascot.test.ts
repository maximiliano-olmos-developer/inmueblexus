import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { CAPY_ALT, capySrc, type CapyVariant } from '../src/components/Capybara';

describe('CAPYBARA_BRAND_ASSETS', () => {
  const variants = Object.keys(CAPY_ALT) as CapyVariant[];
  it('cada variante tiene sus dos tamaños y un texto alternativo', () => {
    for (const v of variants) for (const w of [240, 480] as const) { const f = new URL(`../public/${capySrc(v, w).slice(2)}`, import.meta.url); expect(existsSync(f), `${v} ${w}`).toBe(true); }
    for (const v of variants) expect(CAPY_ALT[v].length).toBeGreaterThan(20);
  });
  it('el peso total de la mascota en la extensión se mantiene bajo (≤ 250 KB)', () => {
    const total = variants.flatMap((v) => [240, 480].map((w) => statSync(new URL(`../public/${capySrc(v, w as 240 | 480).slice(2)}`, import.meta.url)).size)).reduce((a, b) => a + b, 0);
    expect(total).toBeLessThan(250_000);
  });
  it('los originales se conservan en el repo y el listado de assets (assets.json) es válido', () => {
    for (const f of ['capibara-llave-logotipo', 'capibara-subasta', 'capibara-subasta-extasiado', 'capibara-hoja-modelo']) expect(existsSync(new URL(`../../assets/mascot/capybara-original/${f}.png`, import.meta.url)), f).toBe(true);
    const m = JSON.parse(readFileSync(new URL('../public/mascot/assets.json', import.meta.url), 'utf8')); expect(Object.keys(m.assets)).toEqual(expect.arrayContaining(['llave', 'puja', 'puja-extasiado']));
  });
});
