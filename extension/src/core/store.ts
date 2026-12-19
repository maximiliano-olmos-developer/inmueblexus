import { newProperty, type PropertyRecord } from './property';
import { kvGet, kvSet } from './storage';

const KEY = 'properties';
export const MAX_PROPERTIES = 100;

export const listProperties = async (): Promise<PropertyRecord[]> => (await kvGet<PropertyRecord[]>(KEY)) ?? [];
export const getProperty = async (id: string) => (await listProperties()).find((p) => p.id === id) ?? null;

/** Inserts or replaces by id. Returns false when the local limit is reached for a new record. */
export async function saveProperty(p: PropertyRecord): Promise<boolean> {
  const list = await listProperties();
  const i = list.findIndex((x) => x.id === p.id);
  if (i >= 0) list[i] = p;
  else if (list.length >= MAX_PROPERTIES) return false;
  else list.unshift(p);
  await kvSet(KEY, list);
  return true;
}
export async function deleteProperty(id: string): Promise<void> { await kvSet(KEY, (await listProperties()).filter((p) => p.id !== id)); }

// ---- Backup: everything stays local, the user moves the file by hand.
export const BACKUP_APP = 'inmueblexus';
export const MAX_BACKUP_BYTES = 5_000_000;
export const backupJson = (list: PropertyRecord[], now = new Date().toISOString()) => JSON.stringify({ app: BACKUP_APP, format: 1, exportedAt: now, properties: list }, null, 2);

/** Validates an untrusted backup file. Anything that does not look like a record is dropped; nothing is executed or rendered as HTML. */
export function parseBackup(text: string): PropertyRecord[] | null {
  if (typeof text !== 'string' || text.length > MAX_BACKUP_BYTES) return null;
  let j: unknown; try { j = JSON.parse(text); } catch { return null; }
  const o = j as { app?: unknown; format?: unknown; properties?: unknown };
  if (!o || o.app !== BACKUP_APP || o.format !== 1 || !Array.isArray(o.properties)) return null;
  const isObj = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v);
  const out: PropertyRecord[] = [];
  for (const x of o.properties.slice(0, MAX_PROPERTIES)) {
    const r = x as Record<string, unknown>;
    if (!isObj(r) || typeof r.id !== 'string' || r.id.length > 80 || typeof r.createdAt !== 'string' || typeof r.updatedAt !== 'string') continue;
    if (!isObj(r.rc) || !isObj(r.declared) || !Array.isArray(r.queries) || !Array.isArray(r.snapshots) || !Array.isArray(r.checklist)) continue;
    out.push({ ...newProperty(r.id), ...(r as unknown as PropertyRecord) });
  }
  return out;
}

/** Merges an imported list into the stored one by id (imported wins), respecting the local limit. Returns how many were added or updated. */
export async function importProperties(items: PropertyRecord[]): Promise<number> {
  const list = await listProperties(); let n = 0;
  for (const p of items) {
    const i = list.findIndex((x) => x.id === p.id);
    if (i >= 0) { list[i] = p; n += 1; } else if (list.length < MAX_PROPERTIES) { list.push(p); n += 1; }
  }
  await kvSet(KEY, list);
  return n;
}
