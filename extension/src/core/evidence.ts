// Every datum carries a verification status and, when it comes from a source, the evidence that backs it.
export type VerificationStatus = 'verified' | 'official' | 'declared' | 'estimate' | 'pending' | 'unavailable' | 'not_queried';

export const STATUS_LABEL: Record<VerificationStatus, string> = {
  verified: 'Dato verificado',
  official: 'Fuente oficial',
  declared: 'Declarado por el usuario',
  estimate: 'Estimación del sistema',
  pending: 'Pendiente de confirmación',
  unavailable: 'Información no disponible',
  not_queried: 'No consultado',
};

export interface Evidence {
  sourceId: string; sourceName: string; url: string | null;
  queriedAt: string; dataUpdatedAt: string | null;
}
export interface Field<T> { value: T | null; status: VerificationStatus; evidence?: Evidence; note?: string }

/** Data returned by an official service. NOTE: 'verified' is never set automatically; it requires a document or human check. */
export const official = <T>(value: T, evidence: Evidence): Field<T> => ({ value, status: 'official', evidence });
export const declared = <T>(value: T, at: string = new Date().toISOString()): Field<T> => ({
  value, status: 'declared', evidence: { sourceId: 'user', sourceName: 'Usuario', url: null, queriedAt: at, dataUpdatedAt: null },
});
export const unavailable = <T>(note?: string): Field<T> => ({ value: null, status: 'unavailable', note });
export const notQueried = <T>(note?: string): Field<T> => ({ value: null, status: 'not_queried', note });
