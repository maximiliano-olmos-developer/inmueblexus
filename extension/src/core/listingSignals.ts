// Indicios en el TEXTO DEL ANUNCIO sobre la situación del inmueble (banco, ejecución, subasta, herencia, ocupación…).
// Son INDICIOS declarados por el anunciante: nunca prueban titularidad, cargas, deudas ni herencia. Solo el Registro
// (nota simple) y los documentos aportados pueden confirmarlos. Módulo puro y determinista; sin red.
export type SignalKind = 'bank_owned' | 'foreclosure' | 'auction' | 'inheritance' | 'co_ownership' | 'occupied' | 'bare_ownership';

export interface SignalPattern { kind: SignalKind; source: string }
export const SIGNAL_LABEL: Record<SignalKind, string> = {
  bank_owned: 'Posible inmueble de banco o gestora de activos',
  foreclosure: 'Posible origen en ejecución, adjudicación o embargo',
  auction: 'Menciona una subasta',
  inheritance: 'Posible origen en herencia o fallecimiento',
  co_ownership: 'Posible copropiedad o propiedad en proindiviso',
  occupied: 'Posible ocupación o arrendamiento',
  bare_ownership: 'Posible nuda propiedad o usufructo',
};
/** Qué debe comprobarse para confirmar cada indicio (siempre fuera de la extensión). */
export const SIGNAL_CHECK: Record<SignalKind, string> = {
  bank_owned: 'Confirma el titular con la nota simple y pide al vendedor documentación de la operación.',
  foreclosure: 'La nota simple mostrará cargas, anotaciones de embargo y procedimientos abiertos.',
  auction: 'Consulta la ficha oficial de la subasta y la nota simple: la subasta puede dejar cargas anteriores.',
  inheritance: 'La nota simple indicará los titulares; comprueba la aceptación y adjudicación de la herencia y los impuestos asociados.',
  co_ownership: 'La nota simple indicará las cuotas de cada titular; hace falta el consentimiento de todos para vender.',
  occupied: 'Pide información sobre la situación de ocupación y, si hay contrato, una copia.',
  bare_ownership: 'La nota simple mostrará usufructos y su duración.',
};

// Los nombres de gestoras son los que aparecen habitualmente en anuncios; un anunciante gestor NO prueba que el banco sea titular.
export const SIGNAL_PATTERNS: SignalPattern[] = [
  { kind: 'bank_owned', source: '\\b(?:haya\\s+real\\s+estate|solvia|servihabitat|aliseda|altamira|anticipa|sareb|divarian|(?:inmueble|vivienda|piso|casa|activo)s?\\s+(?:inmobiliario\\s+)?(?:de|del)\\s+banco|propiedad\\s+(?:de|del)\\s+banco|entidad\\s+financiera|oportunidad\\s+bancaria)' },
  { kind: 'foreclosure', source: '\\b(?:ejecuci[oó]n\\s+hipotecaria|adjudicad[oa]s?|d[aá]ci[oó]n\\s+en\\s+pago|embargad[oa]s?|procedimiento\\s+judicial)' },
  { kind: 'auction', source: '\\bsubastas?\\b' },
  { kind: 'inheritance', source: '\\b(?:herencias?|herederos?|heredad[oa]s?|comunidad\\s+hereditaria|sucesi[oó]n\\s+hereditaria|por\\s+fallecimiento|fallecid[oa]s?)' },
  { kind: 'co_ownership', source: '\\b(?:proindiviso|copropiedad|participaci[oó]n\\s+indivisa)' },
  { kind: 'occupied', source: '\\b(?:ocupad[oa]s?|okupa(?:d[oa]s?|s)?|ocupaci[oó]n\\s+ilegal|sin\\s+posesi[oó]n|inquilinos?|arrendatari[oa]s?)' },
  { kind: 'bare_ownership', source: '\\b(?:nuda\\s+propiedad|usufructo|usufructuari[oa]s?)' },
];
export const SIGNAL_FLAGS = 'gi';
const CONTEXT = 30;
const NEGATION = /\b(?:no|sin|ni|libre\s+de|ausencia\s+de|nunca)\s+(?:\S+\s+){0,2}$/i;

export interface SignalMatch { id: SignalKind; phrase: string; before: string }
export interface ListingSignal { kind: SignalKind; label: string; phrases: string[]; check: string; foundAt: string; listingUrl: string | null; status: 'declared_by_listing' }
export const SIGNAL_STATUS_LABEL = 'Declarado por el anuncio (sin verificar)';

/** Se ejecuta DENTRO de la pestaña del anuncio (la serializa chrome.scripting): no puede usar nada de este módulo.
 *  Devuelve solo las frases encontradas y hasta 30 caracteres anteriores (para descartar negaciones); nunca el texto de la página. */
export function scanSignalsInPage(patterns: SignalPattern[], flags: string, context: number): SignalMatch[] {
  const text = document.body ? document.body.innerText : '';
  const out: SignalMatch[] = [];
  for (const p of patterns) {
    let n = 0;
    for (const m of text.matchAll(new RegExp(p.source, flags))) {
      const at = m.index ?? 0;
      out.push({ id: p.kind, phrase: m[0].slice(0, 80), before: text.slice(Math.max(0, at - context), at).replace(/\s+/g, ' ') });
      if (++n >= 5) break;
    }
  }
  return out;
}

/** Aplica a las coincidencias el filtro de negaciones («sin ocupación», «no es una herencia») y agrupa por tipo. */
export function signalsFromMatches(matches: unknown, listingUrl: string | null = null, now: string = new Date().toISOString()): ListingSignal[] {
  if (!Array.isArray(matches)) return [];
  const byKind = new Map<SignalKind, string[]>();
  for (const m of matches as Partial<SignalMatch>[]) {
    if (!m || typeof m.phrase !== 'string' || typeof m.id !== 'string' || !(m.id in SIGNAL_LABEL)) continue;
    if (NEGATION.test(typeof m.before === 'string' ? m.before : '')) continue;
    const phrase = m.phrase.replace(/\s+/g, ' ').trim();
    if (!phrase) continue;
    const list = byKind.get(m.id as SignalKind) ?? [];
    if (!list.some((x) => x.toLowerCase() === phrase.toLowerCase()) && list.length < 3) list.push(phrase);
    byKind.set(m.id as SignalKind, list);
  }
  return [...byKind.entries()].map(([kind, phrases]) => ({ kind, label: SIGNAL_LABEL[kind], phrases, check: SIGNAL_CHECK[kind], foundAt: now, listingUrl, status: 'declared_by_listing' as const }));
}

/** Versión para texto ya disponible (pruebas, texto pegado por el usuario). Usa los mismos patrones y el mismo filtro. */
export function detectListingSignals(text: string, listingUrl: string | null = null, now?: string): ListingSignal[] {
  const out: SignalMatch[] = [];
  for (const p of SIGNAL_PATTERNS) {
    let n = 0;
    for (const m of text.matchAll(new RegExp(p.source, SIGNAL_FLAGS))) {
      const at = m.index ?? 0;
      out.push({ id: p.kind, phrase: m[0].slice(0, 80), before: text.slice(Math.max(0, at - CONTEXT), at).replace(/\s+/g, ' ') });
      if (++n >= 5) break;
    }
  }
  return signalsFromMatches(out, listingUrl, now);
}
