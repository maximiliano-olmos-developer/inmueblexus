// Pure helpers for switching from one listing to another in the side panel. No DOM, no chrome.* here, except `scanStamp`, which is injected into the listing tab.
import type { PropertyRecord } from './property';

export interface DeclaredForm { price: string; area: string; rooms: string; notes: string }
export interface PageStamp { path: string; title: string }

/** True when starting a new dossier would throw away something the user typed or ticked, or a Catastro answer. */
export function hasWork(p: PropertyRecord, form: DeclaredForm): boolean {
  return !!p.rc.value || [form.price, form.area, form.rooms, form.notes].some((s) => s.trim() !== '') || p.checklist.some((c) => c.done);
}

const key = (url: string) => { try { const u = new URL(url); return `${u.origin}${u.pathname}`; } catch { return url; } };

/** Different listing than the one the current dossier is tied to (query string and hash are ignored, as in `detectPortal`). */
export const isOtherListing = (current: string | null | undefined, next: string): boolean => !!current && key(current) !== key(next);

/** The saved dossier that already belongs to this listing, if any (most recently updated first). */
export function findSavedFor<T extends { listing: { url: string | null }; updatedAt: string }>(list: T[], url: string): T | null {
  const hits = list.filter((r) => !!r.listing.url && !isOtherListing(r.listing.url, url));
  return hits.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0] ?? null;
}

/**
 * What to do when a listing tab is analysed:
 * - 'switch': the dossier belongs to another listing, so keep it (saved on the device) and start a new one;
 * - 'ask': the dossier has work but is not tied to any listing, and nobody clicked: do not touch it, offer the switch;
 * - 'proceed': nothing would be lost, or it is the same listing.
 */
export function decideSwitch(p: PropertyRecord, form: DeclaredForm, nextUrl: string, auto: boolean): 'switch' | 'ask' | 'proceed' {
  if (isOtherListing(p.listing.url, nextUrl)) return 'switch';
  if (!p.listing.url && hasWork(p, form)) return auto ? 'ask' : 'switch';
  return 'proceed';
}

/**
 * Single-page sites change the tab's address before the content. A page is "fresh" when it already shows the new address
 * and, if we know the previous listing's title, its title is no longer that one.
 */
export function isFreshStamp(stamp: PageStamp | undefined | null, tabUrl: string, prevTitle: string | null): boolean {
  if (!stamp) return false;
  let path: string; try { path = new URL(tabUrl).pathname; } catch { return false; }
  return stamp.path === path && (!prevTitle || stamp.title !== prevTitle);
}

/** Runs INSIDE the listing tab (serialised by chrome.scripting): it must not use anything from this module. Returns only the address path and the title. */
export function scanStamp(): PageStamp {
  return { path: location.pathname, title: (document.title || '').slice(0, 200) };
}

/**
 * Qué inmueble debe mostrar una vista que tiene selector (p. ej. «Suelo y ley») cuando cambia el expediente en curso.
 * Devuelve el id nuevo, o null si no hay que cambiar nada.
 * - El expediente en curso se sigue UNA vez por id: así, si el usuario elige otro a mano, no se le quita la elección en cada pintado.
 * - Si lo elegido ya no existe en la lista, se pasa al primero.
 */
export function followCurrent(ids: string[], selId: string, currentId: string | null | undefined, followed: string | null): string | null {
  if (currentId && ids.includes(currentId) && followed !== currentId) return currentId === selId ? null : currentId;
  if (!ids.includes(selId)) return ids[0] ?? '';
  return null;
}
