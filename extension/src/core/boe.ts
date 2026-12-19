// BOE auctions portal (subastas.boe.es) and BOE announcements (boe.es). Pure functions, no network.
// The portal renders label/value tables (th + td) in two tabs per auction: ver=1 (general information) and ver=3 (bienes).
// Markup assumptions come from public descriptions of the portal, NOT from a live capture: every field that is missing stays null.
import { findCadastralReferences } from './extractRc';

export const BOE_AUCTION_ORIGIN = 'https://subastas.boe.es';
export const BOE_ORIGIN = 'https://www.boe.es';
const ID_SUB = /^SUB-[A-Z]{2}-\d{4}-[A-Z0-9]{3,20}$/;
const ID_BOE = /^BOE-[A-Z]-\d{4}-\d{1,6}$/;

export interface BoeRef { kind: 'subasta' | 'anuncio'; id: string; url: string; lot: number | null }

/** Recognises an auction page or a BOE announcement page. Query strings other than the identifier are dropped. */
export function detectBoe(rawUrl: string): BoeRef | null {
  let u: URL;
  try { u = new URL(rawUrl.trim()); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  if (u.hostname === 'subastas.boe.es' && /\/detalleSubasta\.php$/i.test(u.pathname)) {
    const id = (u.searchParams.get('idSub') ?? '').toUpperCase();
    if (!ID_SUB.test(id)) return null;
    const lotRaw = Number(u.searchParams.get('idLote'));
    return { kind: 'subasta', id, url: `${BOE_AUCTION_ORIGIN}/detalleSubasta.php?idSub=${id}`, lot: Number.isInteger(lotRaw) && lotRaw > 0 && lotRaw < 1000 ? lotRaw : null };
  }
  if ((u.hostname === 'www.boe.es' || u.hostname === 'boe.es') && /^\/(diario_boe\/txt\.php|buscar\/doc\.php)$/.test(u.pathname)) {
    const id = (u.searchParams.get('id') ?? '').toUpperCase();
    if (!ID_BOE.test(id)) return null;
    return { kind: 'anuncio', id, url: `${BOE_ORIGIN}${u.pathname}?id=${id}`, lot: null };
  }
  return null;
}
export const auctionTabUrl = (id: string, ver: 1 | 3, lot?: number | null) =>
  `${BOE_AUCTION_ORIGIN}/detalleSubasta.php?idSub=${encodeURIComponent(id)}&ver=${ver}${lot ? `&idLote=${lot}` : ''}`;

// ---------- reading the page ----------
/** [label, value] pairs in document order. Headings are emitted as ['#', text] so the bienes can be told apart. */
export type Pair = [string, string];
export interface PageRead { pairs: Pair[]; lotLinks: number[]; status: string | null }

/**
 * Runs INSIDE the BOE tab (serialised by chrome.scripting) and also on a DOMParser document: it must not use anything from this module.
 * Returns only label/value pairs, headings, lot numbers found in links and the auction status line; never the whole page text.
 */
export function extractPageInPage(root?: ParentNode): PageRead {
  const doc: ParentNode = root ?? document;
  const clean = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();
  const pairs: [string, string][] = [];
  const nodes = doc.querySelectorAll('h2, h3, h4, tr, dt');
  for (const el of Array.from(nodes)) {
    if (pairs.length >= 500) break;
    const tag = el.tagName.toLowerCase();
    if (tag === 'h2' || tag === 'h3' || tag === 'h4') { const t = clean(el.textContent); if (t && t.length <= 160) pairs.push(['#', t]); continue; }
    if (tag === 'dt') { const dd = el.nextElementSibling; if (dd && dd.tagName.toLowerCase() === 'dd') { const l = clean(el.textContent); if (l && l.length <= 80) pairs.push([l, clean(dd.textContent).slice(0, 3000)]); } continue; }
    const cells = Array.from(el.children).filter((c) => /^(th|td)$/i.test(c.tagName));
    if (cells.length < 2) continue;
    const label = clean(cells[0].textContent);
    if (!label || label.length > 80) continue;
    if (el.querySelector('table')) continue; // wrapper row of a nested table
    pairs.push([label, clean(cells.slice(1).map((c) => c.textContent).join(' ')).slice(0, 3000)]);
  }
  const lots: number[] = [];
  for (const a of Array.from(doc.querySelectorAll('a[href*="idLote="]'))) {
    const m = /[?&]idLote=(\d{1,3})(?!\d)/.exec(a.getAttribute('href') ?? '');
    if (m && !lots.includes(Number(m[1])) && lots.length < 60) lots.push(Number(m[1]));
  }
  let status: string | null = null;
  const ST = /(Celebr[aá]ndose|Pr[oó]xima apertura|Suspendida|Cancelada|Concluida|Finalizada|Pendiente de celebraci[oó]n)/i;
  for (const el of Array.from(doc.querySelectorAll('h1, h2, h3, h4, p, strong, b, span, li, td, div'))) {
    const t = clean(el.textContent);
    if (t.length > 160 || !ST.test(t)) continue;
    status = t.slice(0, 140); break;
  }
  return { pairs, lotLinks: lots, status };
}

// ---------- parsing ----------
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[:.\s]+$/g, '').replace(/\s+/g, ' ').trim();
const text = (v: string | undefined) => { const t = (v ?? '').replace(/\s+/g, ' ').trim(); return t && !/^(no consta|-|—|n\/a)$/i.test(t) ? t : null; };

/** "199.407,52 €" -> 199407.52; "Sin puja mínima" / "No consta" -> null. */
export function parseEuros(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const m = /-?\d+(?:\.\d{3})+(?:,\d+)?|-?\d+(?:,\d+)?/.exec(raw);
  if (!m) return null;
  const n = Number(m[0].replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

export interface BoeLot {
  index: number; lotNumber: number | null; heading: string | null; assetType: string | null; isProperty: boolean;
  description: string | null; address: string | null; postalCode: string | null; locality: string | null; province: string | null;
  rcs: string[]; cargas: string | null; possession: string | null; finca: string | null; idufir: string | null;
  habitual: string | null; visitable: string | null; valor: number | null;
}
export interface BoeGeneral {
  type: string | null; status: string | null; start: string | null; end: string | null; claimed: number | null; valor: number | null; tasacion: number | null;
  minBid: string | null; step: number | null; deposit: number | null; lotCount: number | null; authority: string | null; announcement: string | null; expediente: string | null;
}
const LABELS: Record<keyof BoeGeneral, string[]> = {
  type: ['tipo de subasta'], status: [], start: ['fecha de inicio'], end: ['fecha de conclusion'], claimed: ['cantidad reclamada'],
  valor: ['valor subasta', 'valor de subasta'], tasacion: ['tasacion', 'valor de tasacion'], minBid: ['puja minima'], step: ['tramos entre pujas', 'tramos'],
  deposit: ['importe del deposito', 'deposito'], lotCount: ['lotes'], authority: ['autoridad gestora', 'organo'], announcement: ['anuncio boe', 'anuncio'], expediente: ['numero de expediente', 'expediente', 'cuenta expediente'],
};
const find = (pairs: Pair[], names: string[]) => { for (const n of names) { const hit = pairs.find(([l, v]) => l !== '#' && norm(l) === n && text(v)); if (hit) return text(hit[1]); } return null; };

export function parseGeneral(read: PageRead): BoeGeneral {
  const p = read.pairs;
  const lots = find(p, LABELS.lotCount); const lotN = lots ? Number(/\d+/.exec(lots)?.[0]) : NaN;
  return {
    type: find(p, LABELS.type), status: read.status, start: find(p, LABELS.start), end: find(p, LABELS.end), claimed: parseEuros(find(p, LABELS.claimed)),
    valor: parseEuros(find(p, LABELS.valor)), tasacion: parseEuros(find(p, LABELS.tasacion)), minBid: find(p, LABELS.minBid), step: parseEuros(find(p, LABELS.step)),
    deposit: parseEuros(find(p, LABELS.deposit)), lotCount: Number.isFinite(lotN) && lotN > 0 && lotN < 1000 ? lotN : null,
    authority: find(p, LABELS.authority), announcement: find(p, LABELS.announcement), expediente: find(p, LABELS.expediente),
  };
}

/** Splits the bienes tab into one lot per "Bien N" heading (or a single lot when there are no headings). */
export function parseBienes(read: PageRead, lotNumber: number | null = null): BoeLot[] {
  const groups: { heading: string | null; pairs: Pair[] }[] = [];
  let cur: { heading: string | null; pairs: Pair[] } | null = null;
  for (const pr of read.pairs) {
    if (pr[0] === '#') { if (/^bien\b/i.test(pr[1].trim())) { cur = { heading: pr[1].trim(), pairs: [] }; groups.push(cur); } continue; }
    if (!cur) { cur = { heading: null, pairs: [] }; groups.push(cur); }
    cur.pairs.push(pr);
  }
  return groups.filter((g) => g.pairs.length).map((g, i): BoeLot => {
    const p = g.pairs;
    const type = /-\s*(.+)$/.exec(g.heading ?? '')?.[1]?.trim() ?? find(p, ['tipo de bien']);
    const description = find(p, ['descripcion']);
    const refCell = find(p, ['referencia catastral']);
    const rcs = findCadastralReferences([refCell ?? '', description ?? ''].join(' \n '), 12);
    return {
      index: i, lotNumber, heading: g.heading, assetType: type ?? null, isProperty: type ? /inmueble|vivienda|local|garaje|solar|finca|rustic|urban|trastero/i.test(type) : rcs.length > 0 || !!find(p, ['direccion']),
      description, address: find(p, ['direccion']), postalCode: find(p, ['codigo postal']), locality: find(p, ['localidad']), province: find(p, ['provincia']),
      rcs, cargas: find(p, ['cargas']), possession: find(p, ['situacion posesoria']), finca: find(p, ['inscripcion registral', 'referencia registral', 'numero de finca']),
      idufir: find(p, ['idufir', 'codigo registral unico']), habitual: find(p, ['vivienda habitual']), visitable: find(p, ['visitable']), valor: parseEuros(find(p, ['valor subasta', 'valor de subasta', 'valor de tasacion', 'tasacion'])),
    };
  });
}

// ---------- address -> Catastro form ----------
const VIA: [RegExp, string][] = [
  [/^(?:c\/\s*|c\.\s+|calle\s+|cl\.?\s+)/i, 'CL'], [/^(?:avda\.?\s+|av\.?\s+|avenida\s+)/i, 'AV'], [/^(?:plaza\s+|pza\.?\s+|pz\.?\s+|pl\.\s+)/i, 'PZ'],
  [/^(?:paseo\s+|pso\.?\s+|ps\.?\s+)/i, 'PS'], [/^(?:carretera\s+|ctra\.?\s+|cr\.?\s+)/i, 'CR'], [/^(?:camino\s+|cmno\.?\s+|cm\.?\s+)/i, 'CM'],
  [/^(?:ronda\s+|rda\.?\s+|rd\.?\s+)/i, 'RD'], [/^(?:travesia\s+|trav\.?\s+|tr\.?\s+)/i, 'TR'], [/^(?:urbanizacion\s+|urb\.?\s+|ur\.?\s+)/i, 'UR'],
  [/^(?:poligono\s+|pol\.?\s+|pg\.?\s+)/i, 'PG'], [/^(?:glorieta\s+|gta\.?\s+)/i, 'GL'], [/^(?:barrio\s+|bo\.?\s+)/i, 'BO'],
];
export interface StreetParts { viaType: string; street: string; number: string }
/** "CALLE MARTIN MUÑOZ DE POSADAS 8(C) Pl:01" -> { CL, "MARTIN MUÑOZ DE POSADAS", "8" }. A hint to prefill the Catastro form, never a certainty. */
export function splitStreet(addr: string | null): StreetParts | null {
  if (!addr) return null;
  let t = addr.normalize('NFC').replace(/\s+/g, ' ').trim();
  let viaType = 'CL';
  const plain = t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); // same length as t for precomposed text; used only to recognise the prefix
  for (const [re, code] of VIA) { const m = re.exec(plain); if (m) { viaType = code; t = t.slice(m[0].length); break; } }
  t = t.replace(/\b(pl|pt|esc|bl)\s*:\s*\S+/gi, '').replace(/[,;].*$/, '').trim();
  const m = /^(\D.*?)[\s,]*(?:n[ºo°.]?\s*)?(\d{1,4})\b/i.exec(t);
  const street = (m ? m[1] : t).replace(/[\s,.-]+$/g, '').trim();
  if (!street) return null;
  return { viaType, street: street.toUpperCase(), number: m ? m[2] : '' };
}
export const sameName = (a: string | null | undefined, b: string | null | undefined) => !!a && !!b && norm(a).replace(/[^a-z0-9]/g, '') === norm(b).replace(/[^a-z0-9]/g, '');
