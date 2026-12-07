import type { PropertyRecord } from './property';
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
