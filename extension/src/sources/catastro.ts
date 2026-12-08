// Catastro "datos no protegidos" connector (no titularidad, no valor catastral).
// Endpoints come from the Catastro's own documentation. The XML parsing follows the documented element names but has NOT yet been
// validated against live responses: see documentation/DATA_SOURCES.md. Any structure mismatch ends in SourceError('parse'), never in made-up data.
import { XMLParser } from 'fast-xml-parser';
import { official, unavailable, type Evidence } from '../core/evidence';
import { newProperty, type Coordinates, type PropertyRecord, type SourceQuery } from '../core/property';
import { parseRc } from '../core/rc';
import { SourceError } from './errors';
import type { GovernmentDataProvider, SourceMetadata } from './provider';

export const CATASTRO_ORIGIN = 'https://ovc.catastro.meh.es';
const BASE = `${CATASTRO_ORIGIN}/ovcservweb`;
export const DNPRC_URL = `${BASE}/OVCSWLocalizacionRC/OVCCallejero.asmx/Consulta_DNPRC`;
export const CPMRC_URL = `${BASE}/OVCSWLocalizacionRC/OVCCoordenadas.asmx/Consulta_CPMRC`;
export const DNPLOC_URL = `${BASE}/OVCSWLocalizacionRC/OVCCallejero.asmx/Consulta_DNPLOC`;
export const PROVINCES_URL = `${BASE}/ovcswlocalizacionrc/ovccallejerocodigos.asmx/ConsultaProvincia`;
const TIMEOUT_MS = 20_000;
const MAX_SNAPSHOT = 100_000;

const parser = new XMLParser({ removeNSPrefix: true, ignoreAttributes: true, parseTagValue: false, trimValues: true, isArray: (n) => ['rcdnp', 'cons', 'err', 'coord'].includes(n) });
type X = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const s = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : v != null && typeof v !== 'object' ? String(v) : null);
const num = (v: unknown): number | null => { const n = Number(String(v ?? '').replace(',', '.')); return String(v ?? '').trim() !== '' && Number.isFinite(n) ? n : null; };
const joinRc = (rc: X) => ['pc1', 'pc2', 'car', 'cc1', 'cc2'].map((k) => s(rc?.[k]) ?? '').join('');

export interface CatastroProperty {
  rc: string; classification: 'urbano' | 'rustico' | null; province: string | null; municipality: string | null; postalCode: string | null;
  address: string | null; use: string | null; builtAreaM2: number | null; year: number | null;
}
export type DnprcParsed =
  | { kind: 'property'; property: CatastroProperty }
  | { kind: 'parcel'; candidates: { rc: string; address: string | null }[] }
  | { kind: 'error'; code: string | null; message: string | null }
  | { kind: 'empty' };

function addressOf(dt: X): string | null {
  const urb = dt?.locs?.lous?.lourb; const rus = dt?.locs?.lors;
  if (urb) {
    const d = urb.dir ?? {}; const li = urb.loint ?? {};
    const street = [s(d.tv), s(d.nv), [s(d.pnp), s(d.snp)].filter(Boolean).join('-')].filter(Boolean).join(' ');
    const inner = [['Es', li.es], ['Pl', li.pt], ['Pt', li.pu]].map(([k, v]) => (s(v) ? `${k}:${s(v)}` : '')).filter(Boolean).join(' ');
    return [street, inner].filter(Boolean).join(' ') || null;
  }
  if (rus) {
    const p = rus.cpp ?? {};
    return [s(p.cpo) ? `Polígono ${s(p.cpo)}` : '', s(p.cpa) ? `Parcela ${s(p.cpa)}` : '', s(rus.npa) ?? ''].filter(Boolean).join(' ') || null;
  }
  return null;
}

export function parseDnprc(xml: string): DnprcParsed {
  let j: X;
  try { j = parser.parse(xml); } catch { throw new SourceError('parse'); }
  const root = j?.consulta_dnp;
  if (!root || typeof root !== 'object') throw new SourceError('parse');
  if (Number(root.control?.cuerr ?? 0) > 0) {
    const e = root.lerr?.err?.[0];
    return { kind: 'error', code: s(e?.cod), message: s(e?.des) };
  }
  const bi = root.bico?.bi;
  if (bi) {
    const cn = s(bi.idbi?.cn);
    const dt = bi.dt ?? {};
    return { kind: 'property', property: {
      rc: joinRc(bi.idbi?.rc), classification: cn === 'UR' ? 'urbano' : cn === 'RU' ? 'rustico' : null,
      province: s(dt.np), municipality: s(dt.nm), postalCode: s(dt.locs?.lous?.lourb?.dp), address: addressOf(dt),
      use: s(bi.debi?.luso), builtAreaM2: num(bi.debi?.sfc), year: num(bi.debi?.ant),
    } };
  }
  const list = root.lrcdnp?.rcdnp;
  if (Array.isArray(list) && list.length) return { kind: 'parcel', candidates: list.map((r: X) => ({ rc: joinRc(r.rc), address: addressOf(r.dt) })).filter((c) => c.rc) };
  return { kind: 'empty' };
}

export function parseCpmrc(xml: string): Coordinates | null {
  let j: X;
  try { j = parser.parse(xml); } catch { throw new SourceError('parse'); }
  const root = j?.consulta_coordenadas;
  if (!root || typeof root !== 'object') throw new SourceError('parse');
  if (Number(root.control?.cuerr ?? 0) > 0) return null;
  const geo = root.coordenadas?.coord?.[0]?.geo;
  const lon = num(geo?.xcen); const lat = num(geo?.ycen);
  return lat !== null && lon !== null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

export interface AddressQuery { province: string; municipality: string; viaType: string; street: string; number: string }
export interface AddressSearch { candidates: { rc: string; address: string | null }[]; queries: SourceQuery[]; snapshots: { sourceId: string; queriedAt: string; xml: string }[] }
const clean = (v: string) => v.trim().replace(/\s+/g, ' ').toUpperCase();
/** Parameter names follow the documented Consulta_DNPLOC; NOT verified against the live service (see scripts/check-catastro-direccion.sh). */
export function dnplocUrl(q: AddressQuery): string {
  const p = new URLSearchParams({ Provincia: clean(q.province), Municipio: clean(q.municipality), Sigla: clean(q.viaType) || 'CL', Calle: clean(q.street), Numero: q.number.trim(), Bloque: '', Escalera: '', Planta: '', Puerta: '' });
  return `${DNPLOC_URL}?${p.toString()}`;
}

export interface CatastroLookup {
  kind: 'property' | 'parcel'; property: CatastroProperty | null; candidates: { rc: string; address: string | null }[];
  coordinates: Coordinates | null; queries: SourceQuery[]; snapshots: { sourceId: string; queriedAt: string; xml: string }[];
}

export class CatastroProvider implements GovernmentDataProvider<CatastroLookup> {
  constructor(private fetchImpl: typeof fetch = (...a) => fetch(...a), private now: () => Date = () => new Date()) {}

  validateConfiguration() { return { ok: true, problems: [] as string[] }; } // no key or credentials needed
  getSourceMetadata(): SourceMetadata { return { id: 'catastro-callejero', name: 'Catastro: datos no protegidos', organization: 'Dirección General del Catastro', url: 'https://www.sedecatastro.gob.es/' }; }
  getLimitations() { return ['Sin titularidad ni valor catastral.', 'No es una certificación ni tiene validez legal.', 'No cubre País Vasco ni Navarra.']; }
  async getLastUpdated(): Promise<string | null> { return null; } // the service does not expose a data date
  async search(): Promise<CatastroLookup[]> { throw new SourceError('not_implemented', undefined, 'Búsqueda por dirección pendiente'); }
  normalize(raw: unknown): CatastroLookup { throw new SourceError('not_implemented', undefined, `normalize(${typeof raw})`); }

  /** Address search: returns candidate references (parcel or property level). The user picks one; it is then looked up as usual. */
  async searchByAddress(q: AddressQuery): Promise<AddressSearch> {
    if (!clean(q.province) || !clean(q.municipality) || !clean(q.street)) throw new SourceError('invalid_input');
    const url = dnplocUrl(q); const at = this.now().toISOString(); const queries: SourceQuery[] = [];
    let xml: string;
    try { xml = await this.fetchXml(url); }
    catch (e) { queries.push({ sourceId: 'catastro-callejero', url, at, ok: false, error: (e as SourceError).kind }); throw Object.assign(e as Error, { queries }); }
    const snapshots = [{ sourceId: 'catastro-callejero', queriedAt: at, xml: xml.slice(0, MAX_SNAPSHOT) }];
    const parsed = parseDnprc(xml);
    if (parsed.kind === 'error') { queries.push({ sourceId: 'catastro-callejero', url, at, ok: false, error: parsed.message ?? 'service_error' }); throw Object.assign(new SourceError('service_error', undefined, parsed.message ?? undefined), { queries }); }
    if (parsed.kind === 'empty') { queries.push({ sourceId: 'catastro-callejero', url, at, ok: false, error: 'not_found' }); throw Object.assign(new SourceError('not_found'), { queries }); }
    queries.push({ sourceId: 'catastro-callejero', url, at, ok: true });
    const candidates = parsed.kind === 'property' ? [{ rc: parsed.property.rc, address: parsed.property.address }] : parsed.candidates;
    return { candidates: candidates.slice(0, 50), queries, snapshots };
  }

  async checkAvailability() {
    const checkedAt = this.now().toISOString();
    try { const r = await this.get(PROVINCES_URL); return { available: r.ok, checkedAt, detail: r.ok ? undefined : `HTTP ${r.status}` }; }
    catch (e) { return { available: false, checkedAt, detail: e instanceof SourceError ? e.kind : 'error' }; }
  }

  private async get(url: string): Promise<Response> {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try { return await this.fetchImpl(url, { headers: { Accept: 'application/xml, text/xml' }, signal: ctrl.signal }); }
    catch (e) { throw new SourceError((e as Error)?.name === 'AbortError' ? 'timeout' : 'network'); }
    finally { clearTimeout(t); }
  }
  private async fetchXml(url: string): Promise<string> {
    const res = await this.get(url);
    if (res.status === 429) throw new SourceError('rate_limit', 429);
    if (!res.ok) throw new SourceError('http', res.status);
    return res.text();
  }

  /** Looks up a 14-char (parcel) or 20-char (property) reference. Coordinates are best effort: their failure never fails the lookup. */
  async getByIdentifier(id: string): Promise<CatastroLookup> {
    const p = parseRc(id);
    if (!p.ok) throw new SourceError('invalid_input');
    const queries: SourceQuery[] = []; const snapshots: CatastroLookup['snapshots'] = [];
    const url = `${DNPRC_URL}?Provincia=&Municipio=&RC=${encodeURIComponent(p.rc)}`;
    const at = this.now().toISOString();
    let xml: string;
    try { xml = await this.fetchXml(url); }
    catch (e) { queries.push({ sourceId: 'catastro-callejero', url, at, ok: false, error: (e as SourceError).kind }); throw Object.assign(e as Error, { queries }); }
    snapshots.push({ sourceId: 'catastro-callejero', queriedAt: at, xml: xml.slice(0, MAX_SNAPSHOT) });
    const parsed = parseDnprc(xml);
    if (parsed.kind === 'error') { queries.push({ sourceId: 'catastro-callejero', url, at, ok: false, error: parsed.message ?? 'service_error' }); throw Object.assign(new SourceError('service_error', undefined, parsed.message ?? undefined), { queries }); }
    if (parsed.kind === 'empty') { queries.push({ sourceId: 'catastro-callejero', url, at, ok: false, error: 'not_found' }); throw Object.assign(new SourceError('not_found'), { queries }); }
    queries.push({ sourceId: 'catastro-callejero', url, at, ok: true });
    if (parsed.kind === 'parcel') return { kind: 'parcel', property: null, candidates: parsed.candidates, coordinates: null, queries, snapshots };

    let coordinates: Coordinates | null = null;
    const curl = `${CPMRC_URL}?Provincia=&Municipio=&SRS=EPSG:4326&RC=${encodeURIComponent(p.rc.slice(0, 14))}`;
    const cat = this.now().toISOString();
    try {
      const cxml = await this.fetchXml(curl);
      snapshots.push({ sourceId: 'catastro-coordenadas', queriedAt: cat, xml: cxml.slice(0, MAX_SNAPSHOT) });
      coordinates = parseCpmrc(cxml);
      queries.push({ sourceId: 'catastro-coordenadas', url: curl, at: cat, ok: coordinates !== null, error: coordinates ? undefined : 'sin_coordenadas' });
    } catch (e) { queries.push({ sourceId: 'catastro-coordenadas', url: curl, at: cat, ok: false, error: e instanceof SourceError ? e.kind : 'error' }); }
    return { kind: 'property', property: parsed.property, candidates: [], coordinates, queries, snapshots };
  }
}

/** Turns a lookup into a PropertyRecord where every datum carries its evidence; missing values stay 'unavailable'. */
export function applyLookup(base: PropertyRecord | null, id: string, lookup: CatastroLookup): PropertyRecord {
  const p = base ?? newProperty(id);
  if (lookup.kind !== 'property' || !lookup.property) return { ...p, queries: [...p.queries, ...lookup.queries], snapshots: [...p.snapshots, ...lookup.snapshots] };
  const c = lookup.property;
  const q = lookup.queries.find((x) => x.sourceId === 'catastro-callejero')!;
  const ev: Evidence = { sourceId: 'catastro-callejero', sourceName: 'Catastro (datos no protegidos)', url: q.url, queriedAt: q.at, dataUpdatedAt: null };
  const cq = lookup.queries.find((x) => x.sourceId === 'catastro-coordenadas');
  const cev: Evidence | null = cq ? { sourceId: 'catastro-coordenadas', sourceName: 'Catastro (coordenadas)', url: cq.url, queriedAt: cq.at, dataUpdatedAt: null } : null;
  const f = <T,>(v: T | null) => (v === null || v === undefined ? unavailable<T>('La fuente no devolvió este dato') : official(v, ev));
  return {
    ...p, updatedAt: q.at,
    rc: f(c.rc || null), classification: f(c.classification), address: f(c.address), municipality: f(c.municipality), province: f(c.province),
    postalCode: f(c.postalCode), use: f(c.use), builtAreaM2: f(c.builtAreaM2), year: f(c.year),
    coordinates: lookup.coordinates && cev ? official(lookup.coordinates, cev) : unavailable('No se obtuvieron coordenadas de la fuente'),
    queries: [...p.queries, ...lookup.queries], snapshots: [...p.snapshots, ...lookup.snapshots],
  };
}
