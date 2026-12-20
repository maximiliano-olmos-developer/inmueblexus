import { useEffect, useMemo, useState } from 'react';
import { Capybara } from './Capybara';
import { RadarMap, LEGEND, type MapMode } from './RadarMap';
import { eur, fmtDate, m2 } from './Fields';
import { assetFromProperty, CATEGORY_LABEL, dedupeAssets, filterAssets, ORIGIN_LABEL, tagAsset, type AssetCategory, type AssetOrigin, type RadarAsset } from '../core/radar';
import { marketStats, statsCsv, assetsCsv } from '../core/market';
import { centroid, parcelGraphicAreaM2, adjacentParcels, type LonLat, type Parcel } from '../core/geometry';
import { matchPoint, MATCH_LABEL, reconcileWithGeocoder, type ParcelMatch } from '../core/catastroMatch';
import { InspireParcelProvider } from '../sources/inspire';
import { CARTOCIUDAD_ORIGIN, geocodeCandidates, type GeoCandidate } from '../sources/geocoder';
import { CATASTRO_ORIGIN } from '../sources/catastro';
import { SOURCE_ERROR_ES, SourceError } from '../sources/errors';
import { parseRc } from '../core/rc';
import { getAllInputs, getAlerts, getTags, saveReport, setTag, addAlert, removeAlert } from '../core/investStore';
import { assess, EMPTY_INPUTS } from '../core/assess';
import { matchesAlert, type AlertRule, type Scored } from '../core/opportunity';
import { SOURCES } from '../sources/registry';
import { sourceState } from '../core/sourceStatus';
import { getHealth } from '../core/investStore';
import type { PropertyRecord } from '../core/property';
import { Fold } from './Fold';

const inspire = new InspireParcelProvider();
export const download = (name: string, text: string, mime: string) => { const url = URL.createObjectURL(new Blob([text], { type: mime })); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); };
const ORIGINS = Object.keys(ORIGIN_LABEL) as AssetOrigin[]; const CATS = Object.keys(CATEGORY_LABEL) as AssetCategory[];
type Sub = 'panel' | 'buscar' | 'mapa' | 'stats';
interface Props { saved: PropertyRecord[]; onOpen: (p: PropertyRecord) => void; onAnalyzeRc: (rc14: string) => void }

export function RadarView({ saved, onOpen, onAnalyzeRc }: Props) {
  const [sub, setSub] = useState<Sub>('panel');
  const [tags, setTags] = useState<Awaited<ReturnType<typeof getTags>>>({});
  const [q, setQ] = useState(''); const [text, setText] = useState('');
  const [origins, setOrigins] = useState<AssetOrigin[]>([]); const [cats, setCats] = useState<AssetCategory[]>([]); const [maxPrice, setMaxPrice] = useState('');
  const [cands, setCands] = useState<GeoCandidate[] | null>(null); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ kind: 'error' | 'info' | 'ok'; text: string } | null>(null);
  const [focus, setFocus] = useState<{ lon: number; lat: number; z: number; nonce: number } | null>(null);
  const [parcels, setParcels] = useState<Parcel[]>([]); const [match, setMatch] = useState<ParcelMatch | null>(null); const [parcelInfo, setParcelInfo] = useState<Parcel | null>(null); const [stamp, setStamp] = useState<string | null>(null);
  const [mode, setMode] = useState<MapMode>('consulta'); const [poly, setPoly] = useState<LonLat[]>([]); const [polyOn, setPolyOn] = useState(false);
  const [radius, setRadius] = useState<{ center: LonLat; meters: number } | null>(null); const [heat, setHeat] = useState(false); const [aerial, setAerial] = useState(true);
  const [sel, setSel] = useState<string | null>(null); const [alerts, setAlerts] = useState<AlertRule[]>([]); const [inputsAll, setInputsAll] = useState<Awaited<ReturnType<typeof getAllInputs>>>({});
  const [healthOk, setHealthOk] = useState(0);
  useEffect(() => { void (async () => { setTags(await getTags()); setAlerts(await getAlerts()); setInputsAll(await getAllInputs()); const h = await getHealth(); setHealthOk(SOURCES.filter((s) => ['INTEGRADA', 'OPERATIVA'].includes(sourceState(s, h[s.id]))).length); })(); }, [saved]);

  const all = useMemo(() => dedupeAssets(saved.map((p) => assetFromProperty(p, tags[p.id]))).unique, [saved, tags]);
  const shown = useMemo(() => filterAssets(all, { origins, categories: cats, text, maxPrice: maxPrice ? Number(maxPrice) : null, radius: radius ?? undefined, polygon: polyOn && poly.length >= 3 ? poly : undefined }), [all, origins, cats, text, maxPrice, radius, poly, polyOn]);
  const byId = useMemo(() => new Map(saved.map((p) => [p.id, p])), [saved]);
  const scored: Scored[] = useMemo(() => all.map((a) => { const p = byId.get(a.id); return p ? { asset: a, opp: assess(p, inputsAll[a.id] ?? EMPTY_INPUTS, all, tags[a.id]).opportunity } : null; }).filter((x): x is Scored => !!x), [all, byId, inputsAll, tags]);
  const toggle = <T,>(l: T[], v: T, set: (x: T[]) => void) => set(l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);

  async function ensure(): Promise<boolean> { const o = [`${CATASTRO_ORIGIN}/*`, `${CARTOCIUDAD_ORIGIN}/*`]; try { if (await chrome.permissions.contains({ origins: o })) return true; const ok = await chrome.permissions.request({ origins: o }); if (!ok) setMsg({ kind: 'error', text: 'Sin permiso para consultar el Catastro y CartoCiudad no se pueden buscar parcelas.' }); return ok; } catch { return true; } }
  const fail = (e: unknown) => setMsg({ kind: 'error', text: e instanceof SourceError ? `${SOURCE_ERROR_ES[e.kind]}${e.status ? ` (HTTP ${e.status})` : ''}${e.detail ? ` — ${e.detail}` : ''}` : 'Error inesperado.' });

  async function search() {
    const term = q.trim(); if (!term) return; setMsg(null); setCands(null); setMatch(null);
    if (!(await ensure())) return; setBusy(true);
    try {
      const rc = parseRc(term);
      if (rc.ok) {
        const r = await inspire.byRefcat(rc.rc); const p = r.set.parcels.find((x) => x.refcat === rc.rc.slice(0, 14))!; const c = centroid(p);
        setParcels([p]); setParcelInfo(p); setStamp(r.set.timeStamp); setFocus({ lon: c[0], lat: c[1], z: 18, nonce: Date.now() }); setSub('mapa');
        setMsg({ kind: 'ok', text: `Parcela ${p.refcat} encontrada en el Catastro (INSPIRE). Es una parcela catastral, no un inmueble en venta.` });
      } else {
        const r = await geocodeCandidates(term); setCands(r.candidates);
        if (!r.candidates.length) setMsg({ kind: 'info', text: 'CartoCiudad no devolvió resultados. Prueba con «municipio, provincia», un código postal o una dirección completa.' });
      }
    } catch (e) { fail(e); } finally { setBusy(false); }
  }
  async function pick(c: GeoCandidate) {
    setCands(null); setText(c.type === 'portal' ? '' : (c.municipality ?? '')); setFocus({ lon: c.lon, lat: c.lat, z: c.type === 'portal' ? 18 : 14, nonce: Date.now() });
    if (c.type !== 'portal') { setSub('buscar'); setMsg({ kind: 'info', text: `Filtrando los inmuebles de tu muestra en ${c.municipality ?? c.label}.` }); return; }
    setSub('mapa'); await identify([c.lon, c.lat], 'approximate', c.refCatastral, c.municipality);
  }
  async function identify(p: LonLat, quality: 'precise' | 'approximate', geoRc: string | null = null, mun: string | null = null) {
    if (!(await ensure())) return; setBusy(true); setMsg(null);
    try {
      const r = await inspire.parcelsAround(p, 40); setParcels(r.set.parcels); setStamp(r.set.timeStamp);
      let m = matchPoint(p, r.set.parcels, { pointQuality: quality, expectedMunicipality: null, cadastreMunicipality: null }); m = reconcileWithGeocoder(m, geoRc); void mun; setMatch(m);
      setParcelInfo(r.set.parcels.find((x) => x.refcat === m.refcat) ?? null);
    } catch (e) { fail(e); } finally { setBusy(false); }
  }
  function onPoint(p: LonLat) {
    if (mode === 'consulta') { void identify(p, 'precise'); return; }
    if (mode === 'radio') { setRadius((r) => ({ center: p, meters: r?.meters ?? 300 })); return; }
    setPoly((x) => [...x, p]);
  }
  async function neighbours(p: Parcel) {
    setBusy(true); try { const r = await inspire.neighbours(p.refcat); const adj = adjacentParcels(p, [p, ...r.set.parcels], 1); setParcels([p, ...r.set.parcels]); setMsg({ kind: 'info', text: `${r.set.parcels.length} parcela(s) colindante(s) según el Catastro (${adj.length} comparten borde en la geometría).` }); } catch (e) { fail(e); } finally { setBusy(false); }
  }

  const stats = useMemo(() => marketStats(shown, text || (radius ? 'Radio seleccionado' : polyOn ? 'Zona dibujada' : 'Toda la muestra local')), [shown, text, radius, polyOn]);
  const bar = (items: { key: string; label: string; count: number }[]) => items.length === 0 ? <p className="muted small">Sin datos.</p> : items.map((d) => <div key={d.key} className="small" style={{ margin: '3px 0' }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{d.label}</span><strong>{d.count}</strong></div><div style={{ background: '#e5eaf0', borderRadius: 4, height: 6 }}><div style={{ width: `${(d.count / stats.counts.total) * 100}%`, background: 'var(--teal)', height: 6, borderRadius: 4 }} /></div></div>);
  const fmtN = (v: number | null, f: (n: number) => string) => (v === null ? '—' : f(v));

  const card = (a: RadarAsset) => { const p = byId.get(a.id); return (
    <article key={a.id} className="card" style={sel === a.id ? { outline: '2px solid var(--teal)' } : undefined}>
      <h3>{a.address ?? a.municipality ?? 'Sin dirección'}</h3>
      <p><span className="badge declared" style={{ color: 'var(--navy2)' }}>{ORIGIN_LABEL[a.origin]}</span> <span className="badge not_queried">{CATEGORY_LABEL[a.category]}{a.categoryKnown ? '' : ' (sin clasificar)'}</span></p>
      <dl>
        <div className="frow"><dt>Precio</dt><dd>{a.price ? <><span className="val">{eur(a.price)}</span><span className="evid">{a.priceKind === 'valor_subasta' ? 'Valor de subasta (no es un precio de venta)' : a.priceKind === 'anuncio' ? 'Precio del anuncio, declarado' : 'Declarado por ti'}</span></> : <span className="empty">No disponible</span>}</dd></div>
        <div className="frow"><dt>Superficie</dt><dd>{a.areaM2 ? m2(a.areaM2) : <span className="empty">No disponible</span>}</dd></div>
        <div className="frow"><dt>Referencia</dt><dd>{a.rc ? <><span className="val">{a.rc}</span>{a.rcEstimated && <span className="evid warn">Estimada: confirma con documentos</span>}</> : <span className="empty">Sin referencia</span>}</dd></div>
        <div className="frow"><dt>Procedencia</dt><dd>{a.evidence ? <span className="evid">Evidencia: {a.evidence.slice(0, 140)}{a.seller ? ` · ${a.seller}` : ''}</span> : <span className="evid">Sin evidencia de entidad: no se afirma que sea bancario.</span>}</dd></div>
        <div className="frow"><dt>Fuente</dt><dd>{a.sourceUrl ? <a href={a.sourceUrl} target="_blank" rel="noreferrer noopener">{a.sourceName}</a> : a.sourceName}<span className="evid">Consulta {fmtDate(a.consultedAt)}</span></dd></div>
      </dl>
      {p && <div className="row"><button className="btn ghost" onClick={() => onOpen(p)}>Abrir expediente</button>{a.lat !== null && <button className="btn ghost" onClick={() => { setFocus({ lon: a.lon!, lat: a.lat!, z: 18, nonce: Date.now() }); setSel(a.id); setSub('mapa'); }}>Ver en mapa</button>}</div>}
      {p && <TagEditor id={a.id} current={tags[a.id]} onSaved={async () => setTags(await getTags())} />}
    </article>); };

  return (<>
    <div className="tabs" style={{ border: '1px solid var(--line)', borderRadius: 8 }} role="tablist">
      {([['panel', 'Panel'], ['buscar', 'Bank Radar'], ['mapa', 'Mapa'], ['stats', 'Mercado']] as const).map(([k, l]) => <button key={k} role="tab" aria-selected={sub === k} onClick={() => setSub(k)}>{l}</button>)}
    </div>
    {msg && <p className={`alert ${msg.kind}`}>{msg.text}</p>}

    {sub === 'panel' && <>
      <Fold id="radar-panel" title="Panel" defaultOpen><p className="muted small">Resumen de lo que has analizado y guardado en este dispositivo. No es el mercado completo.</p>
        <div className="grid2">{([
          ['Propiedades indexadas', all.length], ['Activos con procedencia acreditada', all.filter((a) => ['banco', 'sareb', 'fondo', 'servicer'].includes(a.origin)).length], ['Subastas localizadas', all.filter((a) => a.origin === 'subasta_boe').length],
          ['Referencias oficiales', saved.filter((p) => p.rc.status === 'official' || p.rc.status === 'verified').length], ['Oportunidades (puntuación ≥ 45 y datos suficientes)', scored.filter((s) => s.opp.total >= 45 && s.opp.grade !== 'insuficiente').length],
          ['Municipios cubiertos', new Set(all.map((a) => (a.municipality ?? '').toLowerCase()).filter(Boolean)).size], ['Fuentes integradas', healthOk],
        ] as const).map(([l, v]) => <div key={l} className="card" style={{ padding: 8 }}><div className="muted small">{l}</div><strong style={{ fontSize: 20 }}>{v}</strong></div>)}</div></Fold>
      <Fold id="radar-ultimas" title="Últimas añadidas" defaultOpen>{all.length === 0 ? <Capybara variant="llave" message="Aún no hay inmuebles. Analiza un anuncio o una subasta del BOE y guárdalo." /> : [...all].sort((a, b) => b.consultedAt.localeCompare(a.consultedAt)).slice(0, 5).map((a) => <p key={a.id} className="small"><strong>{a.address ?? a.municipality ?? a.id.slice(0, 8)}</strong> · {ORIGIN_LABEL[a.origin]} · {fmtDate(a.consultedAt)}</p>)}</Fold>
      <Fold id="radar-alertas" title="Alertas recientes">{alerts.length === 0 ? <p className="muted">Sin reglas. Créalas en Inversión → Oportunidades.</p> : alerts.map((r) => { const hits = scored.filter((s) => matchesAlert(r, s)); return <p key={r.id} className="small"><strong>{r.name}</strong>: {hits.length} coincidencia(s) en tu muestra{hits.length ? ` (${hits.slice(0, 3).map((h) => h.asset.address ?? h.asset.id.slice(0, 6)).join(', ')})` : ''}. <button className="linkbtn" onClick={async () => { await removeAlert(r.id); setAlerts(await getAlerts()); }}>Quitar</button></p>; })}<p className="muted small">Las alertas se evalúan al abrir el panel sobre tus datos locales; no hay sondeo en segundo plano.</p></Fold>
    </>}

    {sub === 'buscar' && <>
      <Fold id="radar-bank" title="BANK RADAR" defaultOpen>
        <p className="muted small">Escribe una ciudad, municipio, código postal, dirección o referencia catastral. Se localiza con CartoCiudad (IGN) y el Catastro, y se cruza con los inmuebles que ya has analizado.</p>
        <div className="row"><input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void search()} placeholder="Arrecife, Lanzarote · 35500 · 1746209DS4014N" aria-label="Buscar" /><button className="btn" disabled={busy || !q.trim()} onClick={() => void search()}>{busy ? 'Buscando…' : 'Buscar'}</button></div>
        {cands && cands.length > 0 && <ul className="cands">{cands.map((c, i) => <li key={i}><button className="linkbtn" onClick={() => void pick(c)}>{c.label}</button><span className="evid">{c.type ?? 'lugar'}{c.postalCode ? ` · ${c.postalCode}` : ''}{c.refCatastral ? ` · ref. del geocodificador ${c.refCatastral}` : ''}</span></li>)}</ul>}
      </Fold>
      <Fold id="radar-cobertura" title="Cobertura real de esta búsqueda">
        <p className="small"><strong>Tu muestra local:</strong> {shown.length} de {all.length} inmueble(s). <strong>BOE:</strong> solo las subastas que hayas abierto y guardado. <strong>Catastro:</strong> parcelas (no son inmuebles en venta).</p>
        <p className="small muted">SAREB, bancos, servicers y fondos: <strong>no integrados</strong> (sin API pública confirmada). Mientras tanto puedes etiquetar un inmueble con su procedencia aportando una evidencia. Ver «Fuentes».</p></Fold>
      <Fold id="radar-filtros" title="Filtros" defaultOpen>
        <div className="actions">{ORIGINS.map((o) => <label key={o} className="chk"><input type="checkbox" checked={origins.includes(o)} onChange={() => toggle(origins, o, setOrigins)} /> {ORIGIN_LABEL[o]}</label>)}</div>
        <div className="actions" style={{ marginTop: 6 }}>{CATS.map((c) => <label key={c} className="chk"><input type="checkbox" checked={cats.includes(c)} onChange={() => toggle(cats, c, setCats)} /> {CATEGORY_LABEL[c]}</label>)}</div>
        <div className="grid2"><label>Municipio / texto<input value={text} onChange={(e) => setText(e.target.value)} /></label><label>Precio máximo (€)<input inputMode="numeric" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value.replace(/[^\d]/g, ''))} /></label></div>
        <div className="actions"><button className="btn ghost" onClick={() => { setOrigins([]); setCats([]); setText(''); setMaxPrice(''); setRadius(null); setPoly([]); setPolyOn(false); }}>Limpiar filtros</button><button className="btn ghost" disabled={!shown.length} onClick={() => download(`inmueblexus-activos-${new Date().toISOString().slice(0, 10)}.csv`, assetsCsv(shown), 'text/csv;charset=utf-8')}>Exportar CSV</button></div></Fold>
      {shown.length === 0 ? <Capybara variant="puja" message="Ningún inmueble de tu muestra cumple estos filtros. No se muestran datos que no existan en las fuentes conectadas." /> : shown.map(card)}
    </>}

    {sub === 'mapa' && <>
      <Fold id="radar-mapa" title="Mapa inmobiliario" defaultOpen>
        <div className="mapbar">{([['consulta', 'Consultar parcela'], ['radio', 'Radio'], ['poligono', 'Polígono']] as const).map(([k, l]) => <button key={k} className={`btn ${mode === k ? '' : 'ghost'}`} onClick={() => setMode(k)}>{l}</button>)}
          <label className="chk"><input type="checkbox" checked={aerial} onChange={(e) => setAerial(e.target.checked)} /> Satélite</label><label className="chk"><input type="checkbox" checked={heat} onChange={(e) => setHeat(e.target.checked)} /> Calor</label></div>
        {mode === 'radio' && <label>Radio: {radius?.meters ?? 300} m<input type="range" min={50} max={3000} step={50} value={radius?.meters ?? 300} onChange={(e) => setRadius((r) => (r ? { ...r, meters: Number(e.target.value) } : r))} /></label>}
        {mode === 'poligono' && <div className="actions"><button className="btn ghost" disabled={poly.length < 3} onClick={() => setPolyOn(true)}>Aplicar polígono ({poly.length})</button><button className="btn ghost" onClick={() => { setPoly([]); setPolyOn(false); }}>Borrar</button></div>}
        <RadarMap assets={shown} focus={focus} parcels={parcels} highlight={match?.refcat ? [match.refcat] : parcelInfo ? [parcelInfo.refcat] : []} mode={mode} polygon={poly} radius={radius} heat={heat} aerial={aerial} onPoint={onPoint} onAsset={(id) => { setSel(id); setSub('buscar'); }} />
        <p className="small">{LEGEND.map((l) => <span key={l.origin} style={{ marginRight: 8, whiteSpace: 'nowrap' }}><span style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 9, background: ({ subasta_boe: '#7c3aed', banco: '#1d4ed8', sareb: '#b91c1c', fondo: '#0e7490', servicer: '#b45309', anuncio: '#475569', sin_verificar: '#94a3b8' } as Record<string, string>)[l.origin] }} /> {l.text}</span>)}</p>
        <p className="muted small">Los polígonos ámbar son <strong>parcelas catastrales</strong>: no son viviendas en venta. Los círculos son inmuebles de tu muestra. {shown.filter((a) => a.lat === null).length > 0 && `${shown.filter((a) => a.lat === null).length} no tienen coordenadas y no se dibujan.`}</p>
      </Fold>
      {match && <Fold id="radar-ident" title="Identificación catastral" defaultOpen>
        <p><span className={`badge ${match.level === 'exact' ? 'official' : match.level === 'none' ? 'not_queried' : 'pending'}`}>{MATCH_LABEL[match.level]}</span> <span className="muted small">confianza {(match.confidence * 100).toFixed(0)} %</span></p>
        <ul>{match.reasons.map((r) => <li key={r} className="small">{r}</li>)}</ul>
        {match.refcat && <p><span className="val">{match.refcat}</span> <button className="btn" onClick={() => onAnalyzeRc(match.refcat!)}>Consultar y guardar expediente</button></p>}
        {match.level === 'ambiguous' && match.candidates.length > 0 && <><p className="small"><strong>Confirma la parcela:</strong></p><ul className="cands">{match.candidates.slice(0, 6).map((c) => <li key={c.refcat}><span className="val">{c.refcat}</span><span className="evid">{c.contains ? 'contiene el punto' : Number.isFinite(c.distanceM) ? `a ${c.distanceM.toFixed(0)} m` : 'indicada por el geocodificador'}</span><button className="linkbtn" onClick={() => { setMatch({ ...match, level: 'exact', refcat: c.refcat, confidence: 0.9, needsConfirmation: false, reasons: [...match.reasons, 'Confirmada manualmente por el usuario.'] }); setParcelInfo(parcels.find((x) => x.refcat === c.refcat) ?? null); }}>Confirmar esta</button></li>)}</ul></>}
        {stamp && <p className="evid">Catastro INSPIRE · sello del servicio {stamp}</p>}</Fold>}
      {parcelInfo && <Fold id="radar-parcela" title={<>Parcela {parcelInfo.refcat}</>} defaultOpen><dl>
        <div className="frow"><dt>Superficie catastral</dt><dd>{parcelInfo.areaM2 !== null ? <><span className="val">{m2(parcelInfo.areaM2)}</span><span className="badge official">Fuente oficial</span></> : <span className="empty">No disponible</span>}</dd></div>
        <div className="frow"><dt>Superficie gráfica</dt><dd><span className="val">{m2(Math.round(parcelGraphicAreaM2(parcelInfo)))}</span><span className="evid">Calculada desde la geometría (no es la construida)</span></dd></div>
        <div className="frow"><dt>Vigente desde</dt><dd>{parcelInfo.beginLifespan?.slice(0, 10) ?? '—'}</dd></div></dl>
        <div className="actions"><button className="btn ghost" disabled={busy} onClick={() => void neighbours(parcelInfo)}>Ver parcelas colindantes</button><button className="btn" onClick={() => onAnalyzeRc(parcelInfo.refcat)}>Consultar y guardar expediente</button></div></Fold>}
    </>}

    {sub === 'stats' && <Fold id="radar-mercado" title={<>MARKET INTELLIGENCE · {stats.scope}</>} defaultOpen>
      <p className="alert info small"><strong>Cobertura:</strong> muestra de {stats.coverage.sampleSize} inmueble(s) ({stats.coverage.withPrice} con precio, {stats.coverage.withPriceAndArea} con precio y superficie). Fuentes: {stats.coverage.sources.join(', ') || 'ninguna'}. {stats.coverage.newest ? `Datos del ${fmtDate(stats.coverage.oldest!)} al ${fmtDate(stats.coverage.newest)}.` : ''} {stats.coverage.caveat}</p>
      <div className="grid2">{([['Registros', stats.counts.total], ['Con procedencia acreditada', stats.counts.bancarios], ['Subastas', stats.counts.subastas], ['Terrenos', stats.counts.terrenos], ['Viviendas', stats.counts.viviendas], ['Pendientes de verificar', stats.counts.pendientes]] as const).map(([l, v]) => <div key={l} className="card" style={{ padding: 8 }}><div className="muted small">{l}</div><strong style={{ fontSize: 18 }}>{v}</strong></div>)}</div>
      <dl><div className="frow"><dt>Precio anunciado</dt><dd>media {fmtN(stats.listedPrice.mean, eur)} · mediana {fmtN(stats.listedPrice.median, eur)} <span className="evid">n = {stats.listedPrice.n} (sin valores de subasta)</span></dd></div>
        <div className="frow"><dt>Precio por m²</dt><dd>media {fmtN(stats.pricePerM2.mean, (n) => `${Math.round(n).toLocaleString('es-ES')} €/m²`)} · mediana {fmtN(stats.pricePerM2.median, (n) => `${Math.round(n).toLocaleString('es-ES')} €/m²`)} <span className="evid">n = {stats.pricePerM2.n}</span></dd></div>
        <div className="frow"><dt>Superficie media</dt><dd>{fmtN(stats.areaM2.mean, (n) => m2(Math.round(n)))} <span className="evid">n = {stats.areaM2.n}</span></dd></div></dl>
      <h3>Por tipo</h3>{bar(stats.byCategory)}<h3 style={{ marginTop: 8 }}>Por procedencia</h3>{bar(stats.byOrigin)}<h3 style={{ marginTop: 8 }}>Concentración por entidad (solo con evidencia)</h3>{bar(stats.bySeller)}
      <p className="muted small">El mapa de calor está en la pestaña Mapa (casilla «Calor»). No hay series históricas: la extensión no guarda precios en el tiempo.</p>
      <div className="actions"><button className="btn ghost" onClick={() => download(`inmueblexus-estadisticas-${new Date().toISOString().slice(0, 10)}.csv`, statsCsv(stats), 'text/csv;charset=utf-8')}>Exportar CSV</button>
        <button className="btn" onClick={async () => { const id = await saveReport({ kind: 'stats', data: stats }); chrome.tabs.create({ url: chrome.runtime.getURL(`analysis.html?r=${id}`) }); }}>Informe PDF</button></div></Fold>}
  </>);
}

function TagEditor({ id, current, onSaved }: { id: string; current?: Awaited<ReturnType<typeof getTags>>[string]; onSaved: () => void }) {
  const [open, setOpen] = useState(false); const [origin, setOrigin] = useState<AssetOrigin>(current?.origin ?? 'banco'); const [seller, setSeller] = useState(current?.seller ?? ''); const [ev, setEv] = useState(current?.evidence ?? ''); const [cat, setCat] = useState<AssetCategory | ''>(current?.category ?? ''); const [err, setErr] = useState<string | null>(null);
  if (!open) return <button className="linkbtn" onClick={() => setOpen(true)}>{current ? 'Editar procedencia' : 'Indicar procedencia y categoría'}</button>;
  return <div className="card" style={{ background: '#f8fafc' }}>
    <label>Procedencia<select value={origin} onChange={(e) => setOrigin(e.target.value as AssetOrigin)}>{ORIGINS.filter((o) => o !== 'subasta_boe').map((o) => <option key={o} value={o}>{ORIGIN_LABEL[o]}</option>)}</select></label>
    <label>Entidad (opcional)<input value={seller} onChange={(e) => setSeller(e.target.value)} /></label>
    <label>Evidencia (obligatoria para banco, SAREB, fondo o servicer): enlace o texto de la fuente<textarea rows={2} value={ev} onChange={(e) => setEv(e.target.value)} /></label>
    <label>Categoría<select value={cat} onChange={(e) => setCat(e.target.value as AssetCategory | '')}><option value="">Automática</option>{CATS.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}</select></label>
    {err && <p className="alert error">{err}</p>}
    <div className="actions"><button className="btn" onClick={async () => { try { await setTag(id, tagAsset({ origin, seller, evidence: ev, category: cat || undefined })); setErr(null); setOpen(false); onSaved(); } catch (e) { setErr((e as Error).message); } }}>Guardar</button>
      {current && <button className="btn ghost" onClick={async () => { await setTag(id, null); setOpen(false); onSaved(); }}>Quitar etiqueta</button>}<button className="linkbtn" onClick={() => setOpen(false)}>Cancelar</button></div></div>;
}
export { addAlert };
