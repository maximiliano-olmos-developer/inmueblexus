const hasChrome = typeof chrome !== 'undefined' && !!chrome.storage?.local;
export async function kvGet<T>(key: string): Promise<T | undefined> {
  try {
    if (hasChrome) return (await chrome.storage.local.get(key))[key] as T | undefined;
    const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : undefined;
  } catch (e) { console.error('[storage] get failed', e); return undefined; }
}
export async function kvSet<T>(key: string, value: T): Promise<void> {
  if (hasChrome) await chrome.storage.local.set({ [key]: value }); else localStorage.setItem(key, JSON.stringify(value));
}
