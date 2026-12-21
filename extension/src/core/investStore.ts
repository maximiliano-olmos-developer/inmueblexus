// Persistencia local de lo que el usuario introduce: etiquetas de procedencia, supuestos por inmueble, alertas, informes y estado de fuentes.
import { kvGet, kvSet } from './storage';
import type { AssetTag } from './radar';
import type { StoredInputs } from './assess';
import type { AlertRule } from './opportunity';
import type { Health } from './sourceStatus';

const K = { tags: 'radar-tags', inputs: 'invest-inputs', alerts: 'alerts', reports: 'reports', health: 'source-health' } as const;
export const MAX_ALERTS = 20, MAX_REPORTS = 10;
const rec = async <T,>(k: string): Promise<Record<string, T>> => (await kvGet<Record<string, T>>(k)) ?? {};

export const getTags = () => rec<AssetTag>(K.tags);
export async function setTag(id: string, t: AssetTag | null) { const all = await getTags(); if (t) all[id] = t; else delete all[id]; await kvSet(K.tags, all); }
export const getAllInputs = () => rec<StoredInputs>(K.inputs);
export async function setInputs(id: string, v: StoredInputs) { const all = await getAllInputs(); all[id] = v; await kvSet(K.inputs, all); }
export const getAlerts = async (): Promise<AlertRule[]> => (await kvGet<AlertRule[]>(K.alerts)) ?? [];
export async function addAlert(r: AlertRule): Promise<boolean> { const l = await getAlerts(); if (l.length >= MAX_ALERTS) return false; await kvSet(K.alerts, [r, ...l]); return true; }
export async function removeAlert(id: string) { await kvSet(K.alerts, (await getAlerts()).filter((a) => a.id !== id)); }
export const getHealth = () => rec<Health>(K.health);
export async function setHealth(id: string, h: Health) { const all = await getHealth(); all[id] = h; await kvSet(K.health, all); }

export interface ReportPayload { id: string; kind: 'investment' | 'stats'; createdAt: string; data: unknown }
export async function saveReport(p: Omit<ReportPayload, 'id' | 'createdAt'>, id = crypto.randomUUID(), now = new Date().toISOString()): Promise<string> {
  const all = await kvGet<ReportPayload[]>(K.reports) ?? []; await kvSet(K.reports, [{ ...p, id, createdAt: now }, ...all.filter((r) => r.id !== id)].slice(0, MAX_REPORTS)); return id;
}
export const getReport = async (id: string) => ((await kvGet<ReportPayload[]>(K.reports)) ?? []).find((r) => r.id === id) ?? null;
