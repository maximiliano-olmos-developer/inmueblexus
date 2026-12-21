// Decide qué parcela corresponde a un punto y con qué confianza. Regla: la cercanía NUNCA basta para devolver una referencia.
import { distanceToParcelM, pointInParcel, type LonLat, type Parcel } from './geometry';

export type MatchLevel = 'exact' | 'probable' | 'ambiguous' | 'none';
export const MATCH_LABEL: Record<MatchLevel, string> = { exact: 'Coincidencia exacta', probable: 'Coincidencia probable', ambiguous: 'Resultado ambiguo: confirma la parcela', none: 'Sin resultados' };
export interface MatchCandidate { refcat: string; contains: boolean; distanceM: number }
export interface ParcelMatch { level: MatchLevel; refcat: string | null; confidence: number; candidates: MatchCandidate[]; reasons: string[]; needsConfirmation: boolean }
export interface MatchOptions {
  /** Origen del punto: 'precise' = clic del usuario o coordenada oficial; 'approximate' = ubicación de un anuncio o geocodificador de localidad. */
  pointQuality: 'precise' | 'approximate';
  /** Tolerancia para considerar que un punto está "en el borde" (m). */
  edgeToleranceM?: number;
  /** Radio máximo para listar parcelas cercanas como alternativas (m). */
  alternativesM?: number;
  /** Municipio esperado (texto) y municipio que declara el Catastro para la parcela (si se conoce): si ambos existen y no coinciden, se rebaja la confianza. */
  expectedMunicipality?: string | null; cadastreMunicipality?: string | null;
}
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

export function matchPoint(point: LonLat, parcels: Parcel[], o: MatchOptions): ParcelMatch {
  const edge = o.edgeToleranceM ?? 1, alt = o.alternativesM ?? 30; const reasons: string[] = [];
  const cands: MatchCandidate[] = parcels.map((p) => ({ refcat: p.refcat, contains: pointInParcel(point, p), distanceM: distanceToParcelM(point, p) }))
    .filter((c) => c.contains || c.distanceM <= alt).sort((a, b) => Number(b.contains) - Number(a.contains) || a.distanceM - b.distanceM);
  const inside = cands.filter((c) => c.contains);
  const nearEdge = inside.length === 1 && cands.some((c) => !c.contains && c.distanceM <= edge);
  if (parcels.length === 0 || cands.length === 0) return { level: 'none', refcat: null, confidence: 0, candidates: [], reasons: ['Ninguna parcela del Catastro contiene el punto ni está a menos de ' + alt + ' m.'], needsConfirmation: false };
  if (inside.length === 0) return { level: 'ambiguous', refcat: null, confidence: 0.15, candidates: cands, reasons: ['El punto no cae dentro de ninguna parcela. Se listan las más cercanas solo como alternativas: estar cerca no identifica la parcela.'], needsConfirmation: true };
  if (inside.length > 1) return { level: 'ambiguous', refcat: null, confidence: 0.3, candidates: cands, reasons: ['El punto está dentro de varias geometrías (parcelas superpuestas o borde compartido).'], needsConfirmation: true };
  let level: MatchLevel; let confidence: number;
  if (nearEdge) { level = 'ambiguous'; confidence = 0.4; reasons.push(`El punto está a menos de ${edge} m del borde de otra parcela.`); }
  else if (o.pointQuality === 'precise') { level = 'exact'; confidence = 0.95; reasons.push('El punto exacto intersecta una única parcela.'); }
  else { level = 'probable'; confidence = 0.6; reasons.push('El punto intersecta una única parcela, pero procede de una ubicación aproximada (anuncio o localidad): puede ser una vecina.'); }
  if (o.expectedMunicipality && o.cadastreMunicipality && norm(o.expectedMunicipality) !== norm(o.cadastreMunicipality) && !norm(o.cadastreMunicipality).includes(norm(o.expectedMunicipality)) && !norm(o.expectedMunicipality).includes(norm(o.cadastreMunicipality))) {
    reasons.push(`El municipio esperado (${o.expectedMunicipality}) no coincide con el del Catastro (${o.cadastreMunicipality}).`);
    level = 'ambiguous'; confidence = Math.min(confidence, 0.25);
  }
  if (inside.length === 1 && cands.length > 1 && level !== 'ambiguous') reasons.push(`Hay ${cands.length - 1} parcela(s) más a menos de ${alt} m.`);
  return { level, refcat: level === 'ambiguous' ? null : inside[0].refcat, confidence, candidates: cands, reasons, needsConfirmation: level !== 'exact' };
}

/** Cruza el resultado geométrico con la referencia que devuelve un geocodificador para un portal: solo coincidencia de ambos sube la confianza; si discrepan, ambiguo. */
export function reconcileWithGeocoder(m: ParcelMatch, geocoderRc14: string | null): ParcelMatch {
  if (!geocoderRc14) return m; const rc = geocoderRc14.toUpperCase();
  if (m.refcat === rc) return { ...m, level: 'exact', confidence: Math.max(m.confidence, 0.9), needsConfirmation: false, reasons: [...m.reasons, 'La referencia coincide con la que devuelve el geocodificador para ese portal.'] };
  if (m.refcat && m.refcat !== rc) return { ...m, level: 'ambiguous', refcat: null, confidence: 0.3, needsConfirmation: true, reasons: [...m.reasons, `El geocodificador indica ${rc} y la geometría indica ${m.refcat}: confirma cuál es.`], candidates: m.candidates.some((c) => c.refcat === rc) ? m.candidates : [...m.candidates, { refcat: rc, contains: false, distanceM: NaN }] };
  return m;
}
