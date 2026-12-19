import { declared, notQueried, type Field } from './evidence';
import type { PortalId } from './portals';
import type { ListingSignal } from './listingSignals';
import type { AuctionRecord } from './auction';
import { sameName } from './boe';
import type { SigpacRecinto } from './sigpac';

export interface SourceQuery { sourceId: string; url: string; at: string; ok: boolean; error?: string }
export interface ChecklistItem { id: string; label: string; done: boolean }
export interface Coordinates { lat: number; lon: number }

export interface PropertyRecord {
  id: string; createdAt: string; updatedAt: string;
  listing: { portal: PortalId | null; url: string | null };
  /** How the reference reached the record. 'estimated' = guessed from the listing's approximate location, never from a document. */
  rcOrigin?: 'user' | 'listing_text' | 'map' | 'address' | 'estimated' | 'boe';
  rc: Field<string>; classification: Field<'urbano' | 'rustico'>;
  address: Field<string>; municipality: Field<string>; province: Field<string>; postalCode: Field<string>;
  use: Field<string>; builtAreaM2: Field<number>; year: Field<number>; coordinates: Field<Coordinates>;
  declared: { price: Field<number>; areaM2: Field<number>; rooms: Field<number>; notes: Field<string> };
  queries: SourceQuery[];
  snapshots: { sourceId: string; queriedAt: string; xml: string }[];
  checklist: ChecklistItem[];
  /** Indicios leídos del texto del anuncio (declarados por el anunciante, sin verificar). Opcional: expedientes antiguos no lo tienen. */
  signals?: ListingSignal[];
  /** Present when the record comes from a BOE auction (subastas.boe.es). Every datum keeps the BOE evidence. */
  auction?: AuctionRecord;
  /** Recinto agrícola de SIGPAC en el punto catastral (solo parcelas rústicas). Uso agrícola declarado: no acredita titularidad ni clasificación urbanística. */
  sigpac?: Field<SigpacRecinto>;
}

export const DEFAULT_CHECKLIST: Omit<ChecklistItem, 'done'>[] = [
  { id: 'nota-simple', label: 'Nota simple registral actualizada' },
  { id: 'deuda-comunidad', label: 'Certificado de deuda de la comunidad de propietarios' },
  { id: 'ibi', label: 'Justificante o certificado de situación del IBI' },
  { id: 'urbanistico', label: 'Certificado urbanístico del ayuntamiento (si procede)' },
  { id: 'licencias', label: 'Licencias y proyecto técnico de la construcción' },
  { id: 'energetico', label: 'Certificado de eficiencia energética' },
  { id: 'suministros', label: 'Documentación de suministros (agua, luz)' },
  { id: 'ocupacion', label: 'Situación de ocupación y arrendamientos' },
];

export function newProperty(id: string, now = new Date().toISOString()): PropertyRecord {
  return {
    id, createdAt: now, updatedAt: now, listing: { portal: null, url: null },
    rc: notQueried(), classification: notQueried(), address: notQueried(), municipality: notQueried(), province: notQueried(),
    postalCode: notQueried(), use: notQueried(), builtAreaM2: notQueried(), year: notQueried(), coordinates: notQueried(),
    declared: { price: notQueried(), areaM2: notQueried(), rooms: notQueried(), notes: notQueried() },
    queries: [], snapshots: [], checklist: DEFAULT_CHECKLIST.map((c) => ({ ...c, done: false })),
  };
}

export interface DeclaredInput { price?: number | null; areaM2?: number | null; rooms?: number | null; notes?: string }
export function withDeclared(p: PropertyRecord, d: DeclaredInput, now = new Date().toISOString()): PropertyRecord {
  const f = <T,>(v: T | null | undefined, empty: Field<T>) => (v === null || v === undefined || (typeof v === 'string' && !v.trim()) || (typeof v === 'number' && !Number.isFinite(v)) ? empty : declared(v, now));
  return { ...p, updatedAt: now, declared: {
    price: f(d.price, notQueried()), areaM2: f(d.areaM2, notQueried()), rooms: f(d.rooms, notQueried()), notes: f(d.notes?.trim(), notQueried()),
  } };
}

const norm2 = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

export interface Discrepancy { id: string; title: string; detail: string; severity: 'warning' | 'info' }
/** Compares what the listing says with what the official source says. Differences are INDICATIONS pending confirmation, never conclusions. */
export function findDiscrepancies(p: PropertyRecord, tolerance = 0.1): Discrepancy[] {
  const out: Discrepancy[] = [];
  const cat = p.builtAreaM2.value; const dec = p.declared.areaM2.value;
  if (cat && dec && cat > 0) {
    const diff = Math.abs(dec - cat) / cat;
    if (diff > tolerance) {
      out.push({ id: 'area', severity: 'warning', title: 'La superficie del anuncio no coincide con la catastral',
        detail: `El usuario declara ${dec} m² y el Catastro indica ${cat} m² de superficie construida (diferencia ${(diff * 100).toFixed(0)} %). Puede deberse a criterios de medición distintos o a una reforma sin actualizar. Hay que confirmarlo con la documentación.` });
    }
  }
  if (p.rcOrigin === 'estimated') {
    out.push({ id: 'rc-estimated', severity: 'warning', title: 'La referencia catastral es una estimación',
      detail: 'Se obtuvo a partir de la ubicación aproximada del anuncio, no de un documento. Los portales suelen mostrar una ubicación aproximada y el punto puede caer en una parcela vecina. Confirma la referencia con el recibo del IBI, la escritura o la nota simple antes de fiarte de estos datos.' });
  }
  const a = p.auction;
  if (a) {
    const loc = a.locality.value; const mun = p.municipality.value;
    if (loc && mun && !sameName(loc, mun) && !sameName(mun, loc) && !norm2(mun).includes(norm2(loc)) && !norm2(loc).includes(norm2(mun))) {
      out.push({ id: 'boe-municipio', severity: 'warning', title: 'El municipio de la subasta no coincide con el del Catastro',
        detail: `El BOE indica ${loc} y el Catastro ${mun} para la referencia consultada. Comprueba que la referencia corresponde al bien subastado (en los lotes con varios bienes es fácil elegir otro).` });
    }
    if (a.rcCount > 1) out.push({ id: 'boe-varios', severity: 'info', title: 'El bien publica varias referencias catastrales', detail: `El BOE lista ${a.rcCount} referencias para este bien o lote. El panel consulta la que elijas: repite la consulta con cada una para ver el conjunto.` });
    out.push({ id: 'boe-cargas', severity: 'info', title: 'Cargas y situación posesoria: texto del juzgado, no verificado',
      detail: 'El BOE las publica como texto de la autoridad gestora. Léelas en el edicto y en la certificación registral del propio anuncio; esta extensión no las verifica ni las interpreta jurídicamente.' });
  }
  if (p.rc.status === 'official' && p.coordinates.status !== 'official') {
    out.push({ id: 'coords', severity: 'info', title: 'Sin coordenadas oficiales', detail: 'No se pudieron obtener las coordenadas del Catastro, así que no se muestra ubicación en el mapa.' });
  }
  return out;
}
