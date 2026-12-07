// Finds cadastral references inside text the USER pasted. It never reads a web page.
// Only the usual formats are matched (urban: 7 digits + 2 letters + 4 digits + 1 letter; rustic: 5 digits + letter + 3 digits + 5 digits),
// optionally followed by the 4-digit "cargo" and 2 control letters. Check letters are NOT validated (see rc.ts).
import { normalizeRc, parseRc } from './rc';

const SEP = '[ .-]?';
const URBAN = `[0-9]{7}${SEP}[A-Z]{2}${SEP}[0-9]{4}${SEP}[A-Z]`;
const RUSTIC = `[0-9]{5}${SEP}[A-Z]${SEP}[0-9]{3}${SEP}[0-9]{5}`;
const TAIL = `${SEP}[0-9]{4}${SEP}[A-Z]{2}`;
/** Pattern shared with the function that runs inside the listing tab, so there is a single source of truth. */
export const RC_SOURCE = `(?<![0-9A-Z])(?:${URBAN}|${RUSTIC})(?:${TAIL})?(?![0-9A-Z])`;
export const RC_FLAGS = 'gi';

/** Validates, normalises and de-duplicates raw matches (also from untrusted page output). */
export function refsFromMatches(matches: unknown[], max = 5): string[] {
  const found: string[] = [];
  for (const m of matches) {
    if (typeof m !== 'string' || m.length > 40) continue;
    const rc = normalizeRc(m);
    if (parseRc(rc).ok && !found.includes(rc)) found.push(rc);
  }
  // drop a 14-character parcel when a 20-character reference of that same parcel was also found
  return found.filter((rc) => !(rc.length === 14 && found.some((o) => o.length === 20 && o.startsWith(rc)))).slice(0, max);
}

export function findCadastralReferences(text: string, max = 5): string[] {
  return refsFromMatches([...text.matchAll(new RegExp(RC_SOURCE, RC_FLAGS))].map((m) => m[0]), max);
}
