import '@fontsource-variable/manrope';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/600.css';
import '../theme.css';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { FieldRow, fmtDate, m2 } from '../components/Fields';
import { findDiscrepancies, newProperty, withDeclared, type PropertyRecord } from '../core/property';
import { detectPortal, PORTAL_NAME } from '../core/portals';
import { parseRc, RC_ERROR_ES } from '../core/rc';
import { MapView } from '../components/MapView';
import { findCadastralReferences, refsFromMatches, RC_FLAGS, RC_SOURCE } from '../core/extractRc';
import { coordsFromMatches, scanCoordsInPage } from '../core/listingGeo';
import { estimateParcels, type ParcelEstimate } from '../sources/catastroEstimate';
import { deleteProperty, listProperties, saveProperty } from '../core/store';
import { SOURCE_ERROR_ES, SourceError } from '../sources/errors';
import { applyLookup, CATASTRO_ORIGIN, CatastroProvider } from '../sources/catastro';
import { SOURCES } from '../sources/registry';

const provider = new CatastroProvider();
const origins = [`${CATASTRO_ORIGIN}/*`];
const num = (v: string) => (v.trim() === '' ? null : Number(v.replace(',', '.')));

// Runs INSIDE the listing tab (serialised by chrome.scripting): it must not use anything from this module.
// It returns only the matches of the reference pattern, never the page text.
function scanPage(source: string, flags: string): string[] {
  const found: string[] = [];
  const text = document.body ? document.body.innerText : '';
  for (const m of text.matchAll(new RegExp(source, flags))) { found.push(m[0]); if (found.length >= 20) break; }
  return found;
}

function App() {
  const [tab, setTab] = useState<'analyze' | 'map' | 'saved' | 'sources'>('analyze');
  const [access, setAccess] = useState<boolean | null>(null);
  const [prop, setProp] = useState<PropertyRecord>(() => newProperty(crypto.randomUUID()));
  const [rcInput, setRcInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [found, setFound] = useState<string[] | null>(null);
  const [estimates, setEstimates] = useState<ParcelEstimate[] | null>(null);
  const [origin, setOrigin] = useState<{ rc: string; kind: NonNullable<PropertyRecord['rcOrigin']> } | null>(null);
  const [pageBusy, setPageBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'error' | 'ok' | 'info'; text: string } | null>(null);
  const [candidates, setCandidates] = useState<{ rc: string; address: string | null }[]>([]);
  const [saved, setSaved] = useState<PropertyRecord[]>([]);
  const [d, setD] = useState({ price: '', area: '', rooms: '', notes: '' });

  useEffect(() => { chrome.permissions.contains({ origins }).then(setAccess).catch(() => setAccess(false)); listProperties().then(setSaved); }, []);
  const refresh = async () => setSaved(await listProperties());

  function setListing(raw: string) {
    const l = detectPortal(raw);
    if (!l) return setMsg({ kind: 'error', text: 'No reconozco ese enlace. Admitimos Idealista, Fotocasa, Habitaclia y Pisos.com (https). Puedes seguir sin enlace.' });
    setProp((p) => ({ ...p, listing: { portal: l.portal, url: l.listingUrl } }));
    setMsg({ kind: 'info', text: `Anuncio de ${PORTAL_NAME[l.portal]} anotado. Precio, superficie y habitaciones los introduces tú: INMUEBLEXUS solo lee el anuncio para buscar la referencia catastral si pulsas ese botón.` });
  }
  async function fromTab() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.url) return setMsg({ kind: 'error', text: 'No tengo acceso a esta pestaña. Abre primero el anuncio, pulsa el icono de INMUEBLEXUS en la barra de Chrome y vuelve a intentarlo, o pega el enlace.' });
      setUrlInput(tab.url); setListing(tab.url);
      if (detectPortal(tab.url)) void autoFind();
    } catch { setMsg({ kind: 'error', text: 'No se pudo leer la pestaña actual. Pega el enlace del anuncio.' }); }
  }
  function reportFound(f: string[], where: string) {
    setFound(f);
    if (f.length === 1) { setRcInput(f[0]); setMsg({ kind: 'info', text: `Encontré una referencia ${where}. Revisa que sea la del inmueble y pulsa "Consultar Catastro".` }); }
    else if (f.length > 1) setMsg({ kind: 'info', text: `Encontré ${f.length} referencias distintas ${where}. Elige la del inmueble.` });
    else setMsg({ kind: 'info', text: `No encontré ninguna referencia catastral ${where}. Es lo habitual: muchos anuncios no la publican. Búscala por dirección en la Sede Electrónica del Catastro o en el recibo del IBI.` });
  }
  async function autoFind() {
    setMsg(null); setFound(null); setEstimates(null); setPageBusy(true);
    try {
      if (access !== true && !(await allow())) return;
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id || !tab.url) return setMsg({ kind: 'error', text: 'No tengo acceso a esta pestaña. Abre el anuncio, pulsa el icono de INMUEBLEXUS en la barra de Chrome y vuelve a intentarlo.' });
      if (!detectPortal(tab.url)) return setMsg({ kind: 'info', text: 'Esta función solo funciona en un anuncio de Idealista, Fotocasa, Habitaclia o Pisos.com. Abre el anuncio y vuelve a intentarlo.' });
      const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: scanPage, args: [RC_SOURCE, RC_FLAGS] });
      const refs = refsFromMatches(Array.isArray(res?.result) ? res.result : []);
      if (refs.length) { if (refs.length === 1) setOrigin({ rc: refs[0], kind: 'listing_text' }); return reportFound(refs, 'en el texto visible del anuncio'); }
      const [cres] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: scanCoordsInPage });
      const pts = coordsFromMatches(cres?.result);
      if (!pts.length) return setMsg({ kind: 'info', text: 'El anuncio no publica la referencia catastral y no encontré su ubicación en la página. Búscala en el recibo del IBI, en la escritura o en la Sede Electrónica del Catastro (consulta por dirección).' });
      setMsg({ kind: 'info', text: 'El anuncio no publica la referencia. Estimándola por su ubicación aproximada…' });
      const r = await estimateParcels(pts[0]);
      setProp((p) => ({ ...p, queries: [...p.queries, ...r.queries] }));
      setEstimates(r.estimates);
      setMsg(r.estimates.length
        ? { kind: 'info', text: `Parcelas del Catastro en la ubicación aproximada del anuncio y a ${r.radiusM} m alrededor. Es una estimación: puede no ser la del inmueble.` }
        : { kind: 'info', text: 'El Catastro no devolvió ninguna parcela para la ubicación del anuncio. Búscala por dirección en la Sede Electrónica del Catastro.' });
    } catch (e) {
      const q = (e as { queries?: PropertyRecord['queries'] }).queries; if (q) setProp((p) => ({ ...p, queries: [...p.queries, ...q] }));
      const se = e instanceof SourceError ? e : null;
      setMsg({ kind: 'error', text: se ? SOURCE_ERROR_ES[se.kind] : 'No se pudo leer esta pestaña. Abre el anuncio, pulsa el icono de INMUEBLEXUS en la barra de Chrome y vuelve a intentarlo.' });
    } finally { setPageBusy(false); }
  }
  async function onNote() {
    const l = detectPortal(urlInput); setListing(urlInput);
    if (!l) return;
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const t = tab?.url ? detectPortal(tab.url) : null;
      if (t && t.listingUrl === l.listingUrl) void autoFind();
      else setMsg({ kind: 'info', text: 'Anotado. Para estimar la referencia catastral, abre ese anuncio en la pestaña activa, pulsa el icono de INMUEBLEXUS y usa «Usar la pestaña actual». La extensión no descarga anuncios por su cuenta.' });
    } catch { /* the note above already confirmed the link */ }
  }
  function chooseEstimate(e: ParcelEstimate) { setRcInput(e.rc14); setOrigin({ rc: e.rc14, kind: 'estimated' }); void lookup(e.rc14); }
  function searchInText() { reportFound(findCadastralReferences(pasteText), 'en el texto pegado'); }
  async function allow() { const ok = await chrome.permissions.request({ origins }); setAccess(ok); if (!ok) setMsg({ kind: 'error', text: 'Sin este permiso no se puede consultar el Catastro.' }); return ok; }
  function fromMap(rc14: string, address: string | null) {
    setRcInput(rc14); setTab('analyze'); setFound(null); setEstimates(null); setOrigin({ rc: rc14, kind: 'map' });
    setMsg({ kind: 'info', text: `Parcela elegida en el mapa${address ? `: ${address}` : ''}. Consultando el Catastro…` });
    void lookup(rc14);
  }

  async function lookup(rcRaw: string) {
    const r = parseRc(rcRaw);
    if (!r.ok) return setMsg({ kind: 'error', text: RC_ERROR_ES[r.reason] });
    setBusy(true); setMsg(null); setCandidates([]);
    try {
      const res = await provider.getByIdentifier(r.rc);
      const kind = origin && r.rc.startsWith(origin.rc.slice(0, 14)) ? origin.kind : 'user';
      if (res.kind === 'parcel') { setCandidates(res.candidates); setProp((p) => ({ ...applyLookup(p, p.id, res), rcOrigin: kind })); setMsg({ kind: 'info', text: `La parcela tiene ${res.candidates.length} inmuebles. Elige uno para continuar.` }); }
      else { setProp((p) => ({ ...applyLookup(p, p.id, res), rcOrigin: kind })); setMsg(kind === 'estimated' ? { kind: 'info', text: 'Datos oficiales de la parcela ESTIMADA. Comprueba que dirección y características coinciden con el anuncio y confirma la referencia con un documento.' } : { kind: 'ok', text: 'Datos obtenidos del Catastro. Revisa la fuente y la fecha de cada dato.' }); }
    } catch (e) {
      const q = (e as { queries?: PropertyRecord['queries'] }).queries; if (q) setProp((p) => ({ ...p, queries: [...p.queries, ...q] }));
      const se = e instanceof SourceError ? e : null;
      setMsg({ kind: 'error', text: `${se ? SOURCE_ERROR_ES[se.kind] : 'Error inesperado.'}${se?.detail ? ` (${se.detail})` : ''} No se ha inventado ningún dato: el expediente queda con esa información como no disponible.` });
    } finally { setBusy(false); }
  }

  const withDecl = () => withDeclared(prop, { price: num(d.price), areaM2: num(d.area), rooms: num(d.rooms), notes: d.notes });
  async function save(open = false) {
    const p = withDecl(); setProp(p);
    if (!(await saveProperty(p))) return setMsg({ kind: 'error', text: 'Has alcanzado el límite de expedientes guardados en este dispositivo.' });
    await refresh(); setMsg({ kind: 'ok', text: 'Expediente guardado en este dispositivo.' });
    if (open) chrome.tabs.create({ url: chrome.runtime.getURL(`report.html?id=${p.id}`) });
  }
  const load = (p: PropertyRecord) => { setProp(p); setD({ price: p.declared.price.value?.toString() ?? '', area: p.declared.areaM2.value?.toString() ?? '', rooms: p.declared.rooms.value?.toString() ?? '', notes: p.declared.notes.value ?? '' }); setRcInput(p.rc.value ?? ''); setOrigin(p.rc.value && p.rcOrigin ? { rc: p.rc.value, kind: p.rcOrigin } : null); setEstimates(null); setTab('analyze'); setMsg(null); };
  const reset = () => { setProp(newProperty(crypto.randomUUID())); setRcInput(''); setUrlInput(''); setD({ price: '', area: '', rooms: '', notes: '' }); setCandidates([]); setEstimates(null); setOrigin(null); setMsg(null); };

  const disc = findDiscrepancies(withDecl());
  const hasData = prop.rc.status === 'official';
  return (
    <div className="app">
      <header className="top"><div><strong className="brand">INMUEBLEXUS</strong><span className="muted"> Property Intelligence</span></div></header>
      <nav className="tabs" role="tablist">
        {([['analyze', 'Analizar'], ['map', 'Mapa'], ['saved', `Guardados (${saved.length})`], ['sources', 'Fuentes']] as const).map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}
      </nav>
      <main className="content">
        {msg && <p className={`alert ${msg.kind}`} role={msg.kind === 'error' ? 'alert' : 'status'}>{msg.text}</p>}

        <div style={{ display: tab === 'map' ? 'block' : 'none' }}><MapView access={access} onNeedAccess={allow} onPick={fromMap} /></div>

        {tab === 'analyze' && <>
          <section className="card"><h2>1. Identificación</h2>
            {access === false && <div><p className="muted">Para consultar el Catastro, la extensión necesita permiso para conectarse a ovc.catastro.meh.es. Solo se envía la referencia catastral.</p><button className="btn" onClick={allow}>Permitir acceso al Catastro</button></div>}
            <label htmlFor="rc">Referencia catastral (14 o 20 caracteres)</label>
            <div className="row"><input id="rc" value={rcInput} maxLength={30} onChange={(e) => setRcInput(e.target.value)} placeholder="Está en el recibo del IBI o en la sede del Catastro" />
              <button className="btn" disabled={busy || !access || !rcInput.trim()} onClick={() => lookup(rcInput)}>{busy ? 'Consultando…' : 'Consultar Catastro'}</button></div>
            <button className="btn ghost" disabled={pageBusy} onClick={autoFind}>{pageBusy ? 'Buscando…' : 'Buscar o estimar la referencia en el anuncio abierto'}</button>
            <p className="muted">Solo al pulsar: busca una referencia catastral en el texto visible de la pestaña actual (Idealista, Fotocasa, Habitaclia o Pisos.com). Si el anuncio no la publica, busca su ubicación aproximada (metadatos y enlaces de mapa) y pregunta al Catastro qué parcelas hay en ese punto y a 25 m alrededor. Al Catastro solo se envían coordenadas; el texto y el enlace del anuncio no se guardan ni se envían. Antes de pulsar, abre el anuncio y haz clic en el icono de INMUEBLEXUS de la barra de Chrome.</p>
            {found && found.length > 0 && <ul className="cands">{found.map((rc) => <li key={rc}><button className="linkbtn" onClick={() => { setRcInput(rc); setOrigin({ rc, kind: 'listing_text' }); }}>{rc}</button></li>)}</ul>}
            {estimates && estimates.length > 0 && <div className="alert warning"><strong>Referencia estimada (aproximación)</strong>
              <p>Parcelas que el Catastro sitúa en la ubicación del anuncio, que suele ser aproximada. Ninguna está confirmada como la del inmueble.</p>
              <ul className="cands">{estimates.map((e) => <li key={e.rc14}><button className="linkbtn" disabled={busy} onClick={() => chooseEstimate(e)}>{e.rc14}</button> {e.address ?? ''} <span className="muted">({e.atCenter ? 'en el punto del anuncio' : 'cerca del punto'})</span></li>)}</ul></div>}
            <details className="paste"><summary>¿No tienes la referencia? Búscala en el texto del anuncio</summary>
              <p className="muted">Alternativa: copia la descripción del anuncio y pégala aquí; se busca una referencia catastral solo en ese texto. Muchos anuncios no la incluyen. Otras vías: el recibo del IBI, la escritura o la <a href="https://www.sedecatastro.gob.es/" target="_blank" rel="noopener noreferrer">Sede Electrónica del Catastro</a> (consulta por dirección).</p>
              <textarea rows={4} value={pasteText} onChange={(e) => { setPasteText(e.target.value); setFound(null); }} aria-label="Texto del anuncio" />
              <button className="btn ghost" disabled={!pasteText.trim()} onClick={searchInText}>Buscar referencia en el texto</button>
            </details>
            {candidates.length > 0 && <ul className="cands">{candidates.map((c) => <li key={c.rc}><button className="linkbtn" onClick={() => { setRcInput(c.rc); lookup(c.rc); }}>{c.rc}</button> {c.address}</li>)}</ul>}
            <label htmlFor="url">Enlace del anuncio (opcional)</label>
            <div className="row"><input id="url" value={urlInput} onChange={(e) => setUrlInput(e.target.value)} placeholder="https://www.idealista.com/inmueble/…" />
              <button className="btn ghost" onClick={onNote} disabled={!urlInput.trim()}>Anotar</button></div>
            <button className="linkbtn" onClick={fromTab}>Usar la pestaña actual</button>
            {prop.listing.url && <p className="muted">Anuncio: {prop.listing.portal ? PORTAL_NAME[prop.listing.portal] : ''}</p>}
          </section>

          <section className="card"><h2>2. Datos oficiales</h2>
            <dl><FieldRow label="Referencia catastral" field={prop.rc} /><FieldRow label="Dirección" field={prop.address} /><FieldRow label="Municipio" field={prop.municipality} />
              <FieldRow label="Clase" field={prop.classification} format={(v) => (v === 'urbano' ? 'Urbano' : 'Rústico')} /><FieldRow label="Uso" field={prop.use} />
              <FieldRow label="Superficie construida" field={prop.builtAreaM2} format={m2} /><FieldRow label="Año" field={prop.year} />
              <FieldRow label="Coordenadas" field={prop.coordinates} format={(c) => `${c.lat.toFixed(5)}, ${c.lon.toFixed(5)}`} /></dl>
          </section>

          <section className="card"><h2>3. Datos del anuncio (los introduces tú)</h2>
            <div className="grid2">
              <label>Precio (€)<input inputMode="decimal" value={d.price} onChange={(e) => setD({ ...d, price: e.target.value })} /></label>
              <label>Superficie (m²)<input inputMode="decimal" value={d.area} onChange={(e) => setD({ ...d, area: e.target.value })} /></label>
              <label>Habitaciones<input inputMode="numeric" value={d.rooms} onChange={(e) => setD({ ...d, rooms: e.target.value })} /></label>
            </div>
            <label>Notas<textarea rows={2} value={d.notes} onChange={(e) => setD({ ...d, notes: e.target.value })} /></label>
          </section>

          <section className="card"><h2>4. Riesgos e indicios</h2>
            {disc.length === 0 ? <p className="muted">Sin discrepancias con los datos disponibles. Esto no garantiza que no existan.</p>
              : disc.map((x) => <div key={x.id} className={`alert ${x.severity === 'warning' ? 'warning' : 'info'}`}><strong>{x.title}</strong><p>{x.detail}</p></div>)}
            <p className="muted">Situación urbanística, cargas y deudas: <strong>no consultadas</strong>. No puede concluirse que el inmueble esté libre de cargas.</p>
          </section>

          <section className="card"><h2>5. Documentación pendiente</h2>
            <ul className="check">{prop.checklist.map((c) => <li key={c.id}><label><input type="checkbox" checked={c.done} onChange={() => setProp({ ...prop, checklist: prop.checklist.map((x) => (x.id === c.id ? { ...x, done: !x.done } : x)) })} /> {c.label}</label></li>)}</ul>
          </section>

          <section className="card"><h2>6. Estado de la investigación</h2>
            {prop.queries.length === 0 ? <p className="muted">Todavía no se ha consultado ninguna fuente.</p> : <ul className="qlog">{prop.queries.map((q, i) => <li key={i} className={q.ok ? 'ok' : 'ko'}>{q.sourceId}: {q.ok ? 'correcto' : `sin datos (${q.error})`} <span className="evid">{fmtDate(q.at)}</span></li>)}</ul>}
          </section>

          <div className="actions"><button className="btn" onClick={() => save(true)} disabled={!hasData}>Guardar y abrir informe básico</button>
            <button className="btn ghost" onClick={() => save(false)}>Guardar expediente</button><button className="btn ghost" onClick={reset}>Nuevo</button></div>
          {!hasData && <p className="muted">El informe se habilita cuando hay datos oficiales del Catastro.</p>}
        </>}

        {tab === 'saved' && (saved.length === 0 ? <p className="muted">Aún no has guardado ningún expediente.</p> : saved.map((p) => (
          <article key={p.id} className="card"><h3>{p.address.value ?? 'Sin dirección'}</h3><p className="muted">{p.rc.value ?? 'Sin referencia'} · {fmtDate(p.updatedAt)}</p>
            <div className="row"><button className="btn ghost" onClick={() => load(p)}>Abrir</button>
              <button className="btn ghost" onClick={() => chrome.tabs.create({ url: chrome.runtime.getURL(`report.html?id=${p.id}`) })} disabled={p.rc.status !== 'official'}>Informe</button>
              <button className="linkbtn" onClick={async () => { await deleteProperty(p.id); refresh(); }}>Eliminar</button></div></article>)))}

        {tab === 'sources' && SOURCES.map((s) => (
          <article key={s.id} className="card"><h3>{s.name}</h3><p className="muted">{s.organization}</p>
            <p><span className={`badge ${s.implementation === 'implemented' ? 'official' : 'not_queried'}`}>{s.implementation === 'implemented' ? 'Integrada' : 'No integrada'}</span>{' '}
              <span className="badge pending">{s.verification === 'live_tested' ? 'Probada con el servicio real' : s.verification === 'documented' ? 'Documentada, sin probar en real' : 'Sin verificar'}</span></p>
            <ul>{s.limitations.map((l) => <li key={l} className="muted">{l}</li>)}</ul></article>))}
      </main>
    </div>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
