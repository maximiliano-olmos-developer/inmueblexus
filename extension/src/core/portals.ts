import { detectBoe } from './boe';
// Detects which portal a listing URL belongs to. It reads nothing from the page: the user always completes data manually.
export type PortalId = 'idealista' | 'fotocasa' | 'habitaclia' | 'pisos' | 'boe';
export const PORTAL_NAME: Record<PortalId, string> = { idealista: 'Idealista', fotocasa: 'Fotocasa', habitaclia: 'Habitaclia', pisos: 'Pisos.com', boe: 'BOE (subastas)' };
const HOSTS: [RegExp, PortalId][] = [
  [/(^|\.)idealista\.(com|pt|it)$/, 'idealista'], [/(^|\.)fotocasa\.es$/, 'fotocasa'],
  [/(^|\.)habitaclia\.com$/, 'habitaclia'], [/(^|\.)pisos\.com$/, 'pisos'],
];
export interface PortalListing { portal: PortalId; listingUrl: string; listingId: string | null }

export function detectPortal(rawUrl: string): PortalListing | null {
  const boe = detectBoe(rawUrl);
  if (boe) return { portal: 'boe', listingUrl: boe.url, listingId: boe.id };
  let u: URL;
  try { u = new URL(rawUrl.trim()); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const portal = HOSTS.find(([re]) => re.test(u.hostname))?.[1];
  if (!portal) return null;
  const listingId = portal === 'idealista' ? (/\/inmueble\/(\d+)/.exec(u.pathname)?.[1] ?? null) : null; // other portals: id extraction not implemented
  return { portal, listingUrl: `${u.origin}${u.pathname}`, listingId }; // query string and hash are dropped (tracking, privacy)
}
