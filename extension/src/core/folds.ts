// Estado abierto/cerrado de los bloques plegables del panel. Puro: sin DOM ni chrome.*, para poder probarlo.
export type FoldStore = Record<string, boolean>;
export const FOLDS_KEY = 'ui-folds';

/** Estado recordado si existe; si no, el que pide el bloque por defecto. */
export const foldIsOpen = (store: FoldStore, id: string, defaultOpen: boolean): boolean => (typeof store[id] === 'boolean' ? store[id] : defaultOpen);

/** Devuelve un almacén nuevo con el estado de un bloque. Solo se guarda lo que difiere del valor por defecto, así el almacén no crece con cada bloque que el usuario no toca. */
export function foldSet(store: FoldStore, id: string, open: boolean, defaultOpen: boolean): FoldStore {
  const next = { ...store };
  if (open === defaultOpen) delete next[id]; else next[id] = open;
  return next;
}

/** Lo que viene de chrome.storage puede estar corrupto: nos quedamos solo con pares id → booleano. */
export function sanitizeFolds(raw: unknown): FoldStore {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: FoldStore = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) if (typeof v === 'boolean' && k.length <= 80) out[k] = v;
  return out;
}
