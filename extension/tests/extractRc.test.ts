import { expect, test } from 'vitest';
import { findCadastralReferences as find, refsFromMatches } from '../src/core/extractRc';

test('finds a 20-character urban reference inside a sentence', () => {
  expect(find('Ref. catastral: 9872023VH5797S0001WX. Muy luminoso')).toEqual(['9872023VH5797S0001WX']);
});
test('accepts spaces, lower case and hyphens', () => {
  expect(find('9872023 VH5797S 0001 WX')).toEqual(['9872023VH5797S0001WX']);
  expect(find('9872023vh5797s0001wx')).toEqual(['9872023VH5797S0001WX']);
  expect(find('9872023-VH5797S-0001-WX')).toEqual(['9872023VH5797S0001WX']);
});
test('finds rustic references and 14-character parcels', () => {
  expect(find('rústica 13077A018000030000FP')).toEqual(['13077A018000030000FP']);
  expect(find('parcela 35042A00300456 en venta')).toEqual(['35042A00300456']);
});
test('prefers the 20-character reference over its own parcel', () => {
  expect(find('Parcela 9872023VH5797S y finca 9872023VH5797S0001WX')).toEqual(['9872023VH5797S0001WX']);
});
test('returns nothing for ordinary listing text or embedded tokens', () => {
  expect(find('Casa de 75 m2 en Corralejo, 1200 m2 de parcela, 89000 euros, 2 hab.')).toEqual([]);
  expect(find('XX9872023VH5797S0001WXYY')).toEqual([]);
  expect(find('')).toEqual([]);
});
test('respects the maximum number of results', () => {
  const t = Array.from({ length: 8 }, (_, i) => `${9872023 + i}VH5797S0001WX`).join(' ');
  expect(find(t, 3)).toHaveLength(3);
});

test('refsFromMatches validates, normalises and ignores anything that is not a reference', () => {
  expect(refsFromMatches(['9872023 VH5797S 0001 WX', 'nada', 5, null, '9872023VH5797S0001WX'])).toEqual(['9872023VH5797S0001WX']);
  expect(refsFromMatches(['x'.repeat(60)])).toEqual([]);
});
