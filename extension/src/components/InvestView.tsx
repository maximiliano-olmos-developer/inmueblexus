import { useEffect, useMemo, useState } from 'react';
import { eur, m2 } from './Fields';
import { Capybara } from './Capybara';
import { assess, EMPTY_INPUTS, toCompareItem, type StoredInputs } from '../core/assess';
import { assetFromProperty, CATEGORY_LABEL, dedupeAssets, ORIGIN_LABEL } from '../core/radar';
import { getAllInputs, getTags, saveReport, setInputs, addAlert, getAlerts, removeAlert } from '../core/investStore';
import { DEFAULT_ITEMS, LEVEL_LABEL, reformAllLevels, reformEstimate, SUGGESTED_CONTINGENCY, type ConditionKey, type ReformLevel } from '../core/reform';
import { rank, RANK_LABEL, matchesAlert, type AlertRule, type RankKind, type Scored } from '../core/opportunity';
import { compareItems, MAX_COMPARE } from '../core/compare';
import type { PropertyRecord } from '../core/property';
import { Fold } from './Fold';

type Sub = 'analista' | 'reforma' | 'oportunidades' | 'comparador';
const FIELDS: { k: keyof StoredInputs; label: string; unit: string; group: 'compra' | 'reforma' | 'mercado' | 'alquiler' | 'reventa' }[] = [
  { k: 'taxPct', label: 'Impuesto de compra (ITP o IVA+AJD)', unit: '%', group: 'compra' }, { k: 'notary', label: 'Notaría', unit: '€', group: 'compra' }, { k: 'registry', label: 'Registro', unit: '€', group: 'compra' }, { k: 'gestoria', label: 'Gestoría', unit: '€', group: 'compra' }, { k: 'agencyPct', label: 'Comisión de agencia a tu cargo', unit: '%', group: 'compra' },
  { k: 'reform', label: 'Coste de reforma (sin contingencia)', unit: '€', group: 'reforma' }, { k: 'reformContingencyPct', label: 'Contingencia de la reforma', unit: '%', group: 'reforma' },
  { k: 'marketPpm', label: 'Precio de mercado por m²', unit: '€/m²', group: 'mercado' }, { k: 'demand', label: 'Demanda de la zona (0 a 5, tu valoración)', unit: '', group: 'mercado' },
  { k: 'rent', label: 'Renta mensual esperada', unit: '€', group: 'alquiler' }, { k: 'vacancyPct', label: 'Vacancia', unit: '%', group: 'alquiler' }, { k: 'fixedOpex', label: 'Gastos fijos anuales (IBI, comunidad, seguro…)', unit: '€/año', group: 'alquiler' }, { k: 'variablePct', label: 'Gastos variables (gestión…)', unit: '% renta', group: 'alquiler' },
  { k: 'holdingMonths', label: 'Meses hasta vender', unit: 'meses', group: 'reventa' }, { k: 'holdingMonthly', label: 'Gasto mensual de tenencia', unit: '€/mes', group: 'reventa' }, { k: 'saleCostPct', label: 'Gastos de venta', unit: '%', group: 'reventa' }, { k: 'cgtPct', label: 'Impuesto sobre la ganancia (lo fijas tú)', unit: '%', group: 'reventa' },
];
const GROUP_LABEL = { compra: 'Costes de compra', reforma: 'Reforma', mercado: 'Mercado y zona', alquiler: 'Alquiler', reventa: 'Reventa' } as const;
const toNum = (s: string): number | null => { const t = s.trim().replace(',', '.'); if (!t) return null; const n = Number(t); return Number.isFinite(n) && n >= 0 ? n : null; };
const pc = (v: number | null) => (v === null ? '—' : `${(v * 100).toFixed(1)} %`);
const nm = (p: PropertyRecord) => p.address.value ?? p.municipality.value ?? p.rc.value ?? p.id.slice(0, 8);

interface Ctx { saved: PropertyRecord[]; sel: PropertyRecord | null; picker: JSX.Element; cur: () => StoredInputs; store: Awaited<ReturnType<typeof getAllInputs>>; setStore: (v: Awaited<ReturnType<typeof getAllInputs>>) => void; note: string | null; setNote: (v: string | null) => void; all: ReturnType<typeof dedupeAssets>['unique']; tags: Awaited<ReturnType<typeof getTags>>; alerts: AlertRule[]; setAlerts: (v: AlertRule[]) => void }

// ---- Reforma ----
function Reforma(ctx: Ctx) {
  const { sel, picker, cur, setStore, note, setNote } = ctx;
  const base = sel ? assetFromProperty(sel) : null; const [r, setR] = useState({ area: base?.areaM2?.toString() ?? '', rooms: '', baths: '', windows: '', facade: '', roof: '', cond: 'regular' as ConditionKey, level: 'media' as ReformLevel, cont: '' });
  const [prices, setPrices] = useState<Record<string, string>>({});
  const input = { areaM2: toNum(r.area) ?? 0, rooms: toNum(r.rooms) ?? 0, baths: toNum(r.baths) ?? 0, windows: toNum(r.windows) ?? undefined, facadeM2: toNum(r.facade) ?? undefined, roofM2: toNum(r.roof) ?? undefined, condition: r.cond, contingencyRate: r.cont ? (toNum(r.cont) ?? 0) / 100 : undefined, prices: Object.fromEntries(Object.entries(prices).map(([k, v]) => [k, toNum(v)]).filter(([, v]) => v !== null)) as Record<string, number> };
  let res = null as ReturnType<typeof reformEstimate> | null; let err: string | null = null; let levels: ReturnType<typeof reformAllLevels> = [];
  try { res = reformEstimate({ ...input, level: r.level }); levels = reformAllLevels(input); } catch (e) { err = (e as Error).message; }
  const set = (k: keyof typeof r) => (e: { target: { value: string } }) => setR({ ...r, [k]: e.target.value });
  return <Fold id="inv-reforma" title="REFORM COST ESTIMATOR" defaultOpen>
    <p className="alert warn small">Estimación orientativa. No hay precios por defecto: introduce los precios unitarios de tus presupuestos. Sin precio, la partida queda sin estimar.</p>
    {picker}<div className="grid2"><label>Superficie útil (m²)<input inputMode="decimal" value={r.area} onChange={set('area')} /></label><label>Habitaciones<input inputMode="numeric" value={r.rooms} onChange={set('rooms')} /></label><label>Baños<input inputMode="numeric" value={r.baths} onChange={set('baths')} /></label><label>Ventanas<input inputMode="numeric" value={r.windows} onChange={set('windows')} /></label><label>Fachada (m²)<input inputMode="decimal" value={r.facade} onChange={set('facade')} /></label><label>Cubierta (m²)<input inputMode="decimal" value={r.roof} onChange={set('roof')} /></label></div>
    <div className="grid2"><label>Estado actual<select value={r.cond} onChange={set('cond')}><option value="bueno">Bueno</option><option value="regular">Regular</option><option value="malo">Malo</option></select></label><label>Contingencia (%) — sugerida {(SUGGESTED_CONTINGENCY[r.cond] * 100).toFixed(0)} %<input inputMode="decimal" value={r.cont} onChange={set('cont')} placeholder={(SUGGESTED_CONTINGENCY[r.cond] * 100).toFixed(0)} /></label></div>
    <label>Nivel<select value={r.level} onChange={set('level')}>{(Object.keys(LEVEL_LABEL) as ReformLevel[]).map((l) => <option key={l} value={l}>{LEVEL_LABEL[l]}</option>)}</select></label>
    <details><summary>Precios unitarios (obligatorios)</summary>{DEFAULT_ITEMS.map((it) => <label key={it.id}>{it.label} ({it.unitLabel})<input inputMode="decimal" value={prices[it.id] ?? ''} placeholder="tu precio" onChange={(e) => setPrices({ ...prices, [it.id]: e.target.value.replace(/[^\d.,]/g, '') })} /></label>)}</details>
    {err && <p className="alert error">{err}</p>}
    {res && <><table className="rt small"><thead><tr><th>Partida</th><th>Cant.</th><th>€/ud</th><th>Subtotal</th></tr></thead><tbody>{res.lines.map((l) => <tr key={l.id}><td>{l.label}</td><td>{l.quantity}</td><td>{l.unitPrice}</td><td>{eur(l.subtotal)}</td></tr>)}</tbody></table>
      <p>Subtotal {eur(res.subtotal)} · contingencia {(res.contingencyRate * 100).toFixed(0)} % ({eur(res.contingency)}){res.extra ? ` · extra ${eur(res.extra)}` : ''}</p>
      <p><strong>Total {eur(res.total)}</strong> · {res.perM2 ? `${Math.round(res.perM2)} €/m²` : ''} <span className="badge estimate">Estimación con tus precios</span></p>
      {res.pending.length > 0 && <p className="evid warn">Sin estimar (falta dato): {res.pending.map((p) => `${p.label} — ${p.reason}`).join(' · ')}</p>}
      <p className="small muted">Comparativa: {levels.map((l) => `${LEVEL_LABEL[l.level]} ${eur(l.total)} (${l.perM2 ? Math.round(l.perM2) : '—'} €/m²)`).join(' · ')}</p>
      <div className="actions"><button className="btn" disabled={!sel} onClick={async () => { if (!sel) return; const s = { ...cur(), reform: Math.round(res!.subtotal), reformContingencyPct: Math.round(res!.contingencyRate * 100), condition: r.cond }; await setInputs(sel.id, s); setStore(await getAllInputs()); setNote('Reforma enviada al Analista (subtotal y contingencia por separado).'); }}>Usar en el Analista</button></div>
      {note && <p className="alert ok">{note}</p>}<p className="muted small">{res.disclaimer}</p></>}
  </Fold>;
}

// ---- Oportunidades ----
function Opps(ctx: Ctx) {
  const { saved, store, all, tags, alerts, setAlerts } = ctx;
  const [kind, setKind] = useState<RankKind>('municipio'); const [open, setOpen] = useState<string | null>(null); const [rule, setRule] = useState({ name: '', mun: '', price: '', score: '' }); const [msg, setMsg] = useState<string | null>(null);
  const scored: Scored[] = all.map((as) => { const p = saved.find((x) => x.id === as.id)!; return { asset: as, opp: assess(p, store[as.id] ?? EMPTY_INPUTS, all, tags[as.id]).opportunity }; });
  const top = rank(scored, kind, kind === 'municipio' ? scored[0]?.asset.municipality : null);
  return <><Fold id="inv-scanner" title="INVESTMENT OPPORTUNITY SCANNER" defaultOpen>
    <p className="muted small">Puntuación 0–100: precio 25 · ubicación 20 · rentabilidad 25 · reforma 15 · calidad de datos 15. Lo que no se puede evaluar puntúa 0: la falta de información penaliza.</p>
    {[...scored].sort((x, y) => y.opp.total - x.opp.total).map((s) => <article key={s.asset.id} className="card" style={{ padding: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><strong>{s.asset.address ?? s.asset.municipality ?? s.asset.id.slice(0, 8)}</strong><span className={`badge ${s.opp.grade === 'alta' ? 'official' : s.opp.grade === 'media' ? 'declared' : 'pending'}`}>{s.opp.total.toFixed(0)}/100 · {s.opp.grade}</span></div>
      <p className="evid">{ORIGIN_LABEL[s.asset.origin]} · {CATEGORY_LABEL[s.asset.category]} · datos evaluados {Math.round(s.opp.completeness * 100)} %</p>
      <button className="linkbtn" onClick={() => setOpen(open === s.asset.id ? null : s.asset.id)}>{open === s.asset.id ? 'Ocultar desglose' : 'Ver desglose'}</button>
      {open === s.asset.id && <ul>{s.opp.parts.map((p) => <li key={p.criterion} className="small"><strong>{p.label}: {p.points}/{p.max}</strong> — {p.reason}</li>)}{s.opp.notes.map((n) => <li key={n} className="small evid warn">{n}</li>)}</ul>}</article>)}
  </Fold>
  <Fold id="inv-rankings" title="Rankings"><label>Lista<select value={kind} onChange={(e) => setKind(e.target.value as RankKind)}>{(Object.keys(RANK_LABEL) as RankKind[]).map((k) => <option key={k} value={k}>{RANK_LABEL[k]}</option>)}</select></label>
    {top.length === 0 ? <Capybara variant="puja" message="Sin inmuebles con datos suficientes para esta lista." /> : <><Capybara variant={top.some((s) => s.opp.grade === 'alta') ? 'puja-extasiado' : 'puja'} size={72} message={top.some((s) => s.opp.grade === 'alta') ? 'Hay una oportunidad con puntuación alta y datos suficientes. Verifica antes de decidir.' : undefined} /><ol>{top.map((s) => <li key={s.asset.id} className="small">{s.asset.address ?? s.asset.municipality} — {s.opp.total.toFixed(0)}/100</li>)}</ol></>}</Fold>
  <Fold id="inv-alertas" title="Alertas"><p className="muted small">Reglas locales: se evalúan al abrir el panel sobre tu muestra. No hay vigilancia en segundo plano.</p>
    <div className="grid2"><label>Nombre<input value={rule.name} onChange={(e) => setRule({ ...rule, name: e.target.value })} /></label><label>Municipio<input value={rule.mun} onChange={(e) => setRule({ ...rule, mun: e.target.value })} /></label><label>Precio máx. (€)<input value={rule.price} onChange={(e) => setRule({ ...rule, price: e.target.value.replace(/\D/g, '') })} /></label><label>Puntuación mín.<input value={rule.score} onChange={(e) => setRule({ ...rule, score: e.target.value.replace(/\D/g, '') })} /></label></div>
    <button className="btn" disabled={!rule.name.trim()} onClick={async () => { const ok = await addAlert({ id: crypto.randomUUID(), name: rule.name.trim().slice(0, 60), municipality: rule.mun.trim() || null, categories: [], origins: [], maxPrice: rule.price ? Number(rule.price) : null, minScore: rule.score ? Number(rule.score) : null, createdAt: new Date().toISOString() }); setAlerts(await getAlerts()); setMsg(ok ? 'Alerta creada.' : 'Máximo de alertas alcanzado.'); setRule({ name: '', mun: '', price: '', score: '' }); }}>Crear alerta</button>{msg && <p className="alert info">{msg}</p>}
    {alerts.map((r) => <p key={r.id} className="small"><strong>{r.name}</strong> · {scored.filter((s) => matchesAlert(r, s)).length} coincidencia(s) <button className="linkbtn" onClick={async () => { await removeAlert(r.id); setAlerts(await getAlerts()); }}>Quitar</button></p>)}</Fold></>;
}

// ---- Comparador ----
function Comp(ctx: Ctx) {
  const { saved, store, all, tags } = ctx;
  const [ids, setIds] = useState<string[]>([]); let out: ReturnType<typeof compareItems> | null = null; let err: string | null = null; let items: ReturnType<typeof toCompareItem>[] = [];
  if (ids.length >= 2) { try { items = ids.map((id) => { const p = saved.find((x) => x.id === id)!; const s = store[id] ?? EMPTY_INPUTS; return toCompareItem(assess(p, s, all, tags[id]), nm(p), s); }); out = compareItems(items); } catch (e) { err = (e as Error).message; } }
  const row = (label: string, f: (c: (typeof items)[number]) => string) => <tr><td>{label}</td>{items.map((c) => <td key={c.id}>{f(c)}</td>)}</tr>;
  return <Fold id="inv-comparador" title="COMPARADOR" defaultOpen><p className="muted small">Elige de 2 a {MAX_COMPARE} inmuebles.</p>
    {saved.map((p) => <label key={p.id} className="chk" style={{ display: 'flex' }}><input type="checkbox" checked={ids.includes(p.id)} disabled={!ids.includes(p.id) && ids.length >= MAX_COMPARE} onChange={() => setIds(ids.includes(p.id) ? ids.filter((x) => x !== p.id) : [...ids, p.id])} /> {nm(p)}</label>)}
    {err && <p className="alert error">{err}</p>}
    {out && <div style={{ overflowX: 'auto' }}><table className="rt small"><thead><tr><th />{items.map((c) => <th key={c.id}>{c.name}</th>)}</tr></thead><tbody>
      {row('Precio', (c) => (c.price ? eur(c.price) : '—'))}{row('Superficie', (c) => (c.areaM2 ? m2(c.areaM2) : '—'))}{row('€/m²', (c) => (c.price && c.areaM2 ? `${Math.round(c.price / c.areaM2)}` : '—'))}{row('Zona', (c) => c.zone ?? '—')}{row('Reforma', (c) => (c.reformCost ? eur(c.reformCost) : '—'))}{row('Coste total', (c) => (c.totalCost ? eur(c.totalCost) : '—'))}{row('Valor estimado', (c) => (c.estimatedValue ? eur(c.estimatedValue) : '—'))}{row('Rentab. neta', (c) => pc(c.netYield))}{row('Verificación', (c) => c.verification)}{row('Puntuación', (c) => (c.score === null ? 'datos insuficientes' : `${c.score.toFixed(0)}/100`))}{row('Riesgos', (c) => (c.risks.length ? `${c.risks.length}` : '0'))}</tbody></table></div>}
    {out && <><h3>Mejor en cada criterio</h3><ul>{out.winners.map((w) => <li key={w.criterion} className="small"><strong>{w.criterion}:</strong> {w.text}</li>)}</ul>
      <div className="alert info"><strong>{out.recommendation.text}</strong><ul>{out.recommendation.reasons.map((x) => <li key={x} className="small">{x}</li>)}{out.recommendation.caveats.map((x) => <li key={x} className="small evid warn">{x}</li>)}</ul></div></>}
  </Fold>;
}


export function InvestView({ saved, onOpen }: { saved: PropertyRecord[]; onOpen: (p: PropertyRecord) => void }) {
  const [sub, setSub] = useState<Sub>('analista'); const [tags, setTags] = useState<Awaited<ReturnType<typeof getTags>>>({}); const [store, setStore] = useState<Awaited<ReturnType<typeof getAllInputs>>>({});
  const [selId, setSelId] = useState<string>(''); const [form, setForm] = useState<Record<string, string>>({}); const [note, setNote] = useState<string | null>(null);
  const [alerts, setAlerts] = useState<AlertRule[]>([]);
  useEffect(() => { void (async () => { setTags(await getTags()); setStore(await getAllInputs()); setAlerts(await getAlerts()); })(); }, [saved]);
  useEffect(() => { if (!selId && saved[0]) setSelId(saved[0].id); }, [saved, selId]);
  const sel = saved.find((p) => p.id === selId) ?? null;
  const all = useMemo(() => dedupeAssets(saved.map((p) => assetFromProperty(p, tags[p.id]))).unique, [saved, tags]);
  useEffect(() => { const s = store[selId] ?? EMPTY_INPUTS; setForm(Object.fromEntries(FIELDS.map((f) => [f.k, s[f.k] === null || s[f.k] === undefined ? '' : String(s[f.k])]))); setNote(null); }, [selId, store]);
  const cur = (): StoredInputs => ({ ...EMPTY_INPUTS, ...Object.fromEntries(FIELDS.map((f) => [f.k, toNum(form[f.k] ?? '')])), condition: store[selId]?.condition ?? null }) as StoredInputs;
  const a = useMemo(() => (sel ? assess(sel, cur(), all, tags[sel.id]) : null), [sel, form, all, tags]); // eslint-disable-line react-hooks/exhaustive-deps
  const persist = async () => { if (!sel) return; await setInputs(sel.id, cur()); setStore(await getAllInputs()); setNote('Supuestos guardados en este dispositivo.'); };

  if (saved.length === 0) return <section className="card"><h2>Inversión</h2><Capybara variant="llave" message="Primero guarda al menos un expediente (pestaña Analizar). Aquí podrás analizar su compra, estimar la reforma, puntuarlo y compararlo." /></section>;
  const picker = <label>Inmueble<select value={selId} onChange={(e) => setSelId(e.target.value)}>{saved.map((p) => <option key={p.id} value={p.id}>{nm(p)}</option>)}</select></label>;
  const num = (f: (typeof FIELDS)[number]) => <label key={f.k}>{f.label}{f.unit ? ` (${f.unit})` : ''}<input inputMode="decimal" value={form[f.k] ?? ''} onChange={(e) => setForm({ ...form, [f.k]: e.target.value.replace(/[^\d.,]/g, '') })} /></label>;

  const ctx: Ctx = { saved, sel, picker, cur, store, setStore, note, setNote, all, tags, alerts, setAlerts };
  const an = a?.analysis;
  return <>
    <div className="tabs" style={{ border: '1px solid var(--line)', borderRadius: 8 }} role="tablist">{([['analista', 'Analista'], ['reforma', 'Reforma'], ['oportunidades', 'Oportunidades'], ['comparador', 'Comparar']] as const).map(([k, l]) => <button key={k} role="tab" aria-selected={sub === k} onClick={() => setSub(k)}>{l}</button>)}</div>
    {sub === 'analista' && <Fold id="inv-analista" title="PROPERTY ANALYST" defaultOpen>{picker}
      {sel && a && !an && <p className="alert warn">{a.asset.priceKind === 'valor_subasta' ? 'Es una subasta: el valor de subasta no es un precio de compra. Para analizar una puja, crea un expediente con el precio que quieras evaluar.' : 'Faltan el precio y la superficie del inmueble (en Analizar → datos declarados).'}</p>}
      {sel && an && <>
        <p className="small muted">Datos de partida: {eur(a!.asset.price!)} · {m2(a!.asset.areaM2!)} · {Math.round(an.pricePerM2)} €/m². Comparables en tu muestra: {a!.comparables.n} ({a!.comparables.scope}){a!.comparables.ppm ? `, mediana ${Math.round(a!.comparables.ppm)} €/m²` : ''}. {a!.comparables.ppm && <button className="linkbtn" onClick={() => setForm({ ...form, marketPpm: String(Math.round(a!.comparables.ppm!)) })}>Usar como precio de mercado</button>}</p></>}
      {sel && (['compra', 'reforma', 'mercado', 'alquiler', 'reventa'] as const).map((g) => <details key={g} open={g === 'compra'}><summary>{GROUP_LABEL[g]}</summary>{FIELDS.filter((f) => f.group === g).map(num)}</details>)}
      <div className="actions"><button className="btn" onClick={() => void persist()}>Guardar supuestos</button>{sel && <button className="btn ghost" onClick={() => onOpen(sel)}>Abrir expediente</button>}</div>{note && <p className="alert ok">{note}</p>}
      {an && <>
        <h3 style={{ marginTop: 10 }}>Resultado</h3>
        <p className="small">Valor de mercado estimado: <strong>{an.estimatedValue ? eur(an.estimatedValue) : '—'}</strong> ({an.marketDiscount === null ? 'sin comparables' : `${(an.marketDiscount * 100).toFixed(0)} % ${an.marketDiscount >= 0 ? 'por debajo' : 'por encima'}`}) · Compra con gastos: <strong>{an.acquisitionTotal ? eur(an.acquisitionTotal) : '—'}</strong> (gastos {an.closingCosts ? eur(an.closingCosts) : '—'})</p>
        <div style={{ overflowX: 'auto' }}><table className="rt small"><thead><tr><th /><th>Conservador</th><th>Realista</th><th>Optimista</th></tr></thead><tbody>
          <tr><td>Inversión total</td>{an.scenarios.map((s) => <td key={s.def.id}>{s.totalInvestment ? eur(s.totalInvestment) : '—'}</td>)}</tr>
          <tr><td>Precio de reventa</td>{an.scenarios.map((s) => <td key={s.def.id}>{s.salePrice ? eur(s.salePrice) : '—'}</td>)}</tr>
          <tr><td>Beneficio neto reventa</td>{an.scenarios.map((s) => <td key={s.def.id}>{s.flip ? eur(s.flip.netProfit) : '—'}</td>)}</tr>
          <tr><td>ROI reventa</td>{an.scenarios.map((s) => <td key={s.def.id}>{pc(s.flip?.roi ?? null)}</td>)}</tr>
          <tr><td>Rentab. bruta alquiler</td>{an.scenarios.map((s) => <td key={s.def.id}>{pc(s.rental?.grossYield ?? null)}</td>)}</tr>
          <tr><td>Rentab. neta alquiler</td>{an.scenarios.map((s) => <td key={s.def.id}>{pc(s.rental?.netYield ?? null)}</td>)}</tr>
          <tr><td>Cash flow anual</td>{an.scenarios.map((s) => <td key={s.def.id}>{s.rental ? eur(s.rental.cashFlow) : '—'}</td>)}</tr></tbody></table></div>
        <details><summary>Hipótesis de cada escenario</summary>{an.scenarios.map((s) => <p key={s.def.id} className="small"><strong>{s.def.label}:</strong> {s.assumptions.join(' · ')}</p>)}</details>
        {an.missing.length > 0 && <div className="alert warn"><strong>Información que falta:</strong><ul>{an.missing.map((m) => <li key={m} className="small">{m}</li>)}</ul></div>}
        {an.risks.length > 0 && <div className="alert error"><strong>Riesgos identificados:</strong><ul>{an.risks.map((m) => <li key={m} className="small">{m}</li>)}</ul></div>}
        <p className="muted small">{an.disclaimer}</p>
        <button className="btn" onClick={async () => { await persist(); const id = await saveReport({ kind: 'investment', data: { property: sel, asset: a!.asset, analysis: an, opportunity: a!.opportunity, inputs: cur(), comparables: a!.comparables } }); chrome.tabs.create({ url: chrome.runtime.getURL(`analysis.html?r=${id}`) }); }}>Informe PDF de inversión</button></>}
    </Fold>}
    {sub === 'reforma' && <Reforma {...ctx} />}{sub === 'oportunidades' && <Opps {...ctx} />}{sub === 'comparador' && <Comp {...ctx} />}
  </>;
}
