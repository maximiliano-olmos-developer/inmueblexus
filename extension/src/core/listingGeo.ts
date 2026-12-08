// Approximate location of a listing -> candidate parcels. Pure functions (no DOM, no network) except scanCoordsInPage,
// which is serialised by chrome.scripting and runs INSIDE the listing tab. It returns only number pairs, never page text.
// The page heuristics are generic (meta tags, JSON-LD, map links, inline scripts) and are NOT confirmed against any portal.
import type { Coordinates } from './property';

/** Mainland Spain, Balearics and Canary Islands. Anything outside is discarded as "not a location in Spain". */
export const inSpain = (c: Coordinates) => c.lat >= 27.4 && c.lat <= 43.9 && c.lon >= -18.5 && c.lon <= 4.6;

/** Validates pairs coming from an untrusted page. Accepts [lat, lon]; if a pair only fits Spain when swapped, it is swapped. */
export function coordsFromMatches(raw: unknown, max = 3): Coordinates[] {
  const out: Coordinates[] = [];
  if (!Array.isArray(raw)) return out;
  for (const m of raw.slice(0, 50)) {
    if (!Array.isArray(m) || m.length !== 2) continue;
    const a = Number(m[0]); const b = Number(m[1]);
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
    let c: Coordinates | null = null;
    if (inSpain({ lat: a, lon: b })) c = { lat: a, lon: b };
    else if (inSpain({ lat: b, lon: a })) c = { lat: b, lon: a };
    if (!c) continue;
    if (out.some((o) => Math.abs(o.lat - c!.lat) < 1e-4 && Math.abs(o.lon - c!.lon) < 1e-4)) continue; // ~10 m
    out.push(c);
    if (out.length >= max) break;
  }
  return out;
}

/** The point itself plus four points at `meters` N, S, E and W: listings usually show an approximate position, so the neighbours are candidates too. */
export function samplePoints(c: Coordinates, meters = 25): { point: Coordinates; label: 'centro' | 'N' | 'S' | 'E' | 'O' }[] {
  const dLat = meters / 111_320; const dLon = meters / (111_320 * Math.cos((c.lat * Math.PI) / 180));
  return [
    { point: c, label: 'centro' },
    { point: { lat: c.lat + dLat, lon: c.lon }, label: 'N' }, { point: { lat: c.lat - dLat, lon: c.lon }, label: 'S' },
    { point: { lat: c.lat, lon: c.lon + dLon }, label: 'E' }, { point: { lat: c.lat, lon: c.lon - dLon }, label: 'O' },
  ];
}

/** Runs INSIDE the listing tab: it must not use anything from this module. Returns [lat, lon] pairs, best sources first. */
export function scanCoordsInPage(): number[][] {
  const out: number[][] = [];
  const push = (la: unknown, lo: unknown) => { if (la === '' || lo === '' || la == null || lo == null) return; const a = Number(la); const b = Number(lo); if (Number.isFinite(a) && Number.isFinite(b) && out.length < 20) out.push([a, b]); };
  const meta = (sel: string) => document.querySelector(sel)?.getAttribute('content') ?? '';
  const NUM = '-?\\d{1,3}\\.\\d{3,}';
  try {
    const gp = meta('meta[name="geo.position"]').split(/[;,]/); if (gp.length === 2) push(gp[0], gp[1]);
    const icbm = meta('meta[name="ICBM"]').split(/[;,]/); if (icbm.length === 2) push(icbm[0], icbm[1]);
    push(meta('meta[property="place:location:latitude"]'), meta('meta[property="place:location:longitude"]'));
    push(meta('meta[property="og:latitude"]'), meta('meta[property="og:longitude"]'));
    push(meta('meta[itemprop="latitude"]'), meta('meta[itemprop="longitude"]'));
  } catch { /* ignore */ }
  try {
    const walk = (n: unknown, depth: number) => {
      if (!n || typeof n !== 'object' || depth > 6) return;
      const o = n as Record<string, unknown>;
      if ('latitude' in o && 'longitude' in o) push(o.latitude, o.longitude);
      for (const v of Object.values(o)) walk(v, depth + 1);
    };
    document.querySelectorAll('script[type="application/ld+json"]').forEach((s) => { try { walk(JSON.parse(s.textContent ?? ''), 0); } catch { /* ignore */ } });
  } catch { /* ignore */ }
  try {
    const re = [new RegExp(`[?&](?:q|ll|center|query|destination|daddr)=(${NUM}),\\s*(${NUM})`, 'i'), new RegExp(`@(${NUM}),(${NUM})`), new RegExp(`[?&](?:q|ll|center)=(${NUM})%2C(${NUM})`, 'i')];
    document.querySelectorAll('a[href], iframe[src], img[src]').forEach((el) => {
      const u = el.getAttribute('href') ?? el.getAttribute('src') ?? '';
      if (u.length > 2000 || !/(map|maps|goo\.gl|openstreetmap|osm|center|@)/i.test(u)) return;
      for (const r of re) { const m = r.exec(u); if (m) { push(m[1], m[2]); break; } }
    });
  } catch { /* ignore */ }
  try {
    const LAT = `["']?(?:latitude|lat)["']?\\s*[:=]\\s*["']?(${NUM})`; const LON = `["']?(?:longitude|lng|lon)["']?\\s*[:=]\\s*["']?(${NUM})`;
    const ab = new RegExp(`${LAT}[^\\d-]{1,40}${LON}`, 'i'); const ba = new RegExp(`${LON}[^\\d-]{1,40}${LAT}`, 'i');
    let seen = 0;
    for (const s of Array.from(document.scripts)) {
      const t = s.textContent ?? ''; if (!t || t.length > 1_500_000) continue; seen += t.length; if (seen > 6_000_000) break;
      const m1 = ab.exec(t); if (m1) push(m1[1], m1[2]);
      const m2 = ba.exec(t); if (m2) push(m2[2], m2[1]);
    }
  } catch { /* ignore */ }
  return out;
}

/** Runs INSIDE the listing tab. Returns only the page title (capped), never the page text. */
export function scanTitleInPage(): string { return (document.title ?? '').slice(0, 200); }

/** "Casa rural en venta en San Miguel de Presqueiras s/n, Forcarei - idealista" -> "San Miguel de Presqueiras, Forcarei". Generic heuristic for Spanish portal titles; not confirmed per portal. */
export function placeFromTitle(title: unknown): string | null {
  if (typeof title !== 'string') return null;
  let t = title.replace(/\s+[-|–—]\s+[^-|–—]{2,25}$/u, '').trim(); // " - idealista"
  const i = t.toLowerCase().lastIndexOf(' en ');
  if (i < 0) return null;
  t = t.slice(i + 4).replace(/\b(s\/n|sin número)\b/gi, '').replace(/\s+,/g, ',').replace(/\s{2,}/g, ' ').replace(/^[,\s]+|[,\s]+$/g, '');
  return t.length >= 3 && t.length <= 120 ? t : null;
}
