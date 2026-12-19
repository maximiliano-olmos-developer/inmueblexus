// SIGPAC (MAPA): recinto agrícola en un punto, vía WMS GetFeatureInfo (capa AU.Sigpac:recinto).
// Estructura tomada de respuestas REALES del 19/12/2026 (Vilalba, Lugo). Ojo: el JSON del servicio NO es JSON válido
// (trae la plantilla sin rellenar «"altitud": $ {feature.altitud.value}»), así que se sanea antes de analizarlo.
import { SourceError } from '../sources/errors';

export interface SigpacRecinto {
  province: string | null; municipality: string | null;
  aggregate: number | null; zone: number | null; polygon: number; parcel: number; enclosure: number;
  areaHa: number | null; slopePct: number | null; irrigationCoef: number | null; admissibility: number | null;
  incidences: string[]; use: string | null; region: string | null;
}

const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const nm = (v: unknown): number | null => { const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v.replace(',', '.')) : NaN; return Number.isFinite(n) ? n : null; };

/** Parses the body of a GetFeatureInfo answer (application/json). Throws SourceError, never returns invented data. */
export function parseSigpacJson(text: string): SigpacRecinto {
  if (typeof text !== 'string' || !text.trim()) throw new SourceError('parse');
  if (/^\s*</.test(text)) { // OGC ServiceExceptionReport (p. ej. ForbiddenFormat) o página de error del proxy
    const code = /ServiceException[^>]*code="([^"]+)"/.exec(text)?.[1];
    throw new SourceError(code ? 'service_error' : 'parse', undefined, code);
  }
  let j: { features?: { properties?: Record<string, unknown> }[] };
  try { j = JSON.parse(text.replace(/\$\s*\{[^}]*\}/g, 'null')); } catch { throw new SourceError('parse'); }
  if (!j || !Array.isArray(j.features)) throw new SourceError('parse');
  if (!j.features.length) throw new SourceError('not_found');
  const p = j.features[0]?.properties;
  const polygon = nm(p?.poligono), parcel = nm(p?.parcela), enclosure = nm(p?.recinto);
  if (!p || polygon === null || parcel === null || enclosure === null) throw new SourceError('parse');
  const inc = Array.isArray(p.incidencias) ? p.incidencias.map(str).filter((x): x is string => !!x) : [];
  return {
    province: str(p.provincia), municipality: str(p.municipio), aggregate: nm(p.agregado), zone: nm(p.zona),
    polygon, parcel, enclosure, areaHa: nm(p.superficie_ha), slopePct: nm(p.pendiente), irrigationCoef: nm(p.coef_regadio),
    admissibility: nm(p.admisibilidad), incidences: inc, use: str(p.uso_sigpac), region: str(p.region),
  };
}

/** Un recinto de uso «ZU - ZONA URBANA» (o viales «CA») no describe un uso agrícola: se avisa en pantalla. */
export const isNonAgricultural = (r: SigpacRecinto): boolean => /^(ZU|CA)\b/.test(r.use ?? '');

export const SIGPAC_LIMITS = 'SIGPAC describe el uso agrícola declarado del recinto que cae en ese punto. No acredita titularidad, linderos ni clasificación urbanística, y el recinto puede no coincidir con toda la parcela catastral.';
