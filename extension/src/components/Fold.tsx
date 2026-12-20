// Bloque plegable accesible (<details>/<summary> nativos). Recuerda abierto/cerrado en chrome.storage (clave 'ui-folds').
import { useEffect, useState, type ReactNode } from 'react';
import { kvGet, kvSet } from '../core/storage';
import { FOLDS_KEY, foldIsOpen, foldSet, sanitizeFolds, type FoldStore } from '../core/folds';

// Un solo almacén compartido por todos los bloques del panel: se lee una vez y se escribe entero al cambiar uno.
let store: FoldStore = {}; let loaded = false; let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());
function load(): Promise<void> {
  if (loaded) return Promise.resolve();
  loading ??= kvGet<unknown>(FOLDS_KEY).then((raw) => { store = { ...sanitizeFolds(raw), ...store }; loaded = true; notify(); });
  return loading;
}
/** Solo para pruebas. */
export function resetFoldsForTests() { store = {}; loaded = false; loading = null; listeners.clear(); }

export function Fold({ id, title, defaultOpen = false, badge, className = '', children }: { id: string; title: ReactNode; defaultOpen?: boolean; badge?: ReactNode; className?: string; children: ReactNode }) {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); listeners.add(f); void load(); return () => { listeners.delete(f); }; }, []);
  const open = foldIsOpen(store, id, defaultOpen);
  // Controlado por el clic en <summary> (también lo dispara el teclado con Intro/Espacio), no por el evento `toggle`:
  // ese evento salta de forma asíncrona al pintar y podía confundirse con un gesto del usuario y borrar el estado recordado.
  const flip = (e: React.MouseEvent) => {
    e.preventDefault();
    const now = !foldIsOpen(store, id, defaultOpen);
    store = foldSet(store, id, now, defaultOpen); notify();
    void load().then(() => kvSet(FOLDS_KEY, store)).catch(() => { /* sin almacenamiento: el bloque funciona igual, solo no se recuerda */ });
  };
  return <details className={`card fold ${className}`.trim()} open={open}>
    <summary onClick={flip}><h2 className="fold-h">{title}</h2>{badge}</summary>
    <div className="fold-body">{children}</div>
  </details>;
}
