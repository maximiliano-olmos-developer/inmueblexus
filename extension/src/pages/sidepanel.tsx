import '@fontsource-variable/manrope';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/600.css';
import '../theme.css';
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { FieldRow, fmtDate, m2 } from '../components/Fields';
import { findDiscrepancies, newProperty, withDeclared, type PropertyRecord } from '../core/property';
import { detectPortal, PORTAL_NAME } from '../core/portals';
import { parseRc, RC_ERROR_ES } from '../core/rc';
import { MapView } from '../components/MapView';
import { findCadastralReferences, refsFromMatches, RC_FLAGS, RC_SOURCE } from '../core/extractRc';
import { coordsFromMatches, placeFromTitle, scanCoordsInPage, scanTitleInPage } from '../core/listingGeo';
import { SIGNAL_FLAGS, SIGNAL_PATTERNS, SIGNAL_STATUS_LABEL, scanSignalsInPage, signalsFromMatches } from '../core/listingSignals';
import { DD_STATE_LABEL, NOTA_SIMPLE_HELP, NOTA_SIMPLE_URL, dueDiligence } from '../core/dueDiligence';
import { CARTOCIUDAD_ORIGIN, geocodePlace } from '../sources/geocoder';
import { kvGet, kvSet } from '../core/storage';
import type { Coordinates } from '../core/property';
import type { PortalId } from '../core/portals';
import { StatusBadge } from '../components/Fields';
import { estimateParcels, type ParcelEstimate } from '../sources/catastroEstimate';
import { backupJson, deleteProperty, importProperties, listProperties, MAX_BACKUP_BYTES, parseBackup, saveProperty } from '../core/store';
import { SOURCE_ERROR_ES, SourceError } from '../sources/errors';
import { applyLookup, CATASTRO_ORIGIN, CatastroProvider } from '../sources/catastro';
import { RadarView } from '../components/RadarView';
import { InvestView } from '../components/InvestView';
import { SourcesView } from '../components/SourcesView';
import { PortalsView } from '../components/PortalsView';
import { LandLawView } from '../components/LandLawView';
import { auctionRecord, BoeSubastasProvider, type AuctionLoad } from '../sources/boeSubastas';
import { detectBoe, extractPageInPage, splitStreet, type PageRead } from '../core/boe';
import { eur } from '../components/Fields';
import { notQueried } from '../core/evidence';
import { isNonAgricultural, SIGPAC_LIMITS, type SigpacRecinto } from '../core/sigpac';
import { fetchSigpac, SIGPAC_ORIGIN } from '../sources/sigpac';
import { SourceError as SrcErr } from '../sources/errors';
import { decideSwitch, findSavedFor, hasWork, isFreshStamp, scanStamp, type PageStamp } from '../core/listingSwitch';
import { Fold } from '../components/Fold';
import { UniverseBackdrop } from '../components/Universe';

const boeProvider = new BoeSubastasProvider();
const provider = new CatastroProvider();
const origins = [`${CATASTRO_ORIGIN}/*`];
// Optional: asked only when the user presses the listing button, so the panel can read the active tab's address without clicking the toolbar icon first.
const portalOrigins = ['https://*.idealista.com/*', 'https://*.idealista.pt/*', 'https://*.idealista.it/*', 'https://*.fotocasa.es/*', 'https://*.habitaclia.com/*', 'https://*.pisos.com/*', 'https://subastas.boe.es/*', 'https://www.boe.es/*'];
interface Detected { url: string; portal: PortalId; refs: string[]; estimated: string | null; point: Coordinates | null; pointSource: 'page' | 'place' | null; place: string | null }
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const TAB_HELP = 'No puedo leer la pestaña activa. Abre un anuncio de Idealista, Fotocasa, Habitaclia, Pisos.com o una subasta del BOE en la pestaña activa de esta ventana y vuelve a pulsar.';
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
  const [tab, setTab] = useState<'analyze' | 'portals' | 'map' | 'radar' | 'invest' | 'land' | 'saved' | 'sources'>('analyze');
  const [access, setAccess] = useState<boolean | null>(null);
  const [prop, setProp] = useState<PropertyRecord>(() => newProperty(crypto.randomUUID()));
  const [rcInput, setRcInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [found, setFound] = useState<string[] | null>(null);
  const [settings, setSettings] = useState({ autoRead: false });
  const [detected, setDetected] = useState<Detected | null>(null);
  const [focus, setFocus] = useState<{ lat: number; lon: number; z: number; nonce: number } | null>(null);
  const [pendingListing, setPendingListing] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const lastAuto = useRef<string | null>(null);
  const lastTitle = useRef<string | null>(null);
  const [boe, setBoe] = useState<{ load: AuctionLoad; sel: number } | null>(null);
  const [addrOpen, setAddrOpen] = useState(false);
  const runId = useRef(0);
  const [addr, setAddr] = useState({ province: '', municipality: '', viaType: 'CL', street: '', number: '' });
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
    if (!l) return setMsg({ kind: 'error', text: 'No reconozco ese enlace. Admitimos Idealista, Fotocasa, Habitaclia, Pisos.com y subastas del BOE (https). Puedes seguir sin enlace.' });
    setProp((p) => ({ ...p, listing: { portal: l.portal, url: l.listingUrl } }));
    setMsg({ kind: 'info', text: `Anuncio de ${PORTAL_NAME[l.portal]} anotado. Precio, superficie y habitaciones los introduces tú: INMUEBLEXUS solo lee el anuncio para buscar la referencia catastral si pulsas ese botón.` });
  }
  async function fromTab() {
    try {
      await ensureAccess(true); // lets the panel read the active tab's address without clicking the toolbar icon first
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.url) return setMsg({ kind: 'error', text: TAB_HELP + ' O pega el enlace.' });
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
  /** Reads the active listing tab and detects the cadastral reference and the approximate location. `auto` = no permission prompt, no noise if nothing is found. */
  async function analyzeTab(auto: boolean, tabOverride?: chrome.tabs.Tab) {
    const my = ++runId.current; const current = () => my === runId.current; // a newer analysis (another listing) supersedes this one
    setPageBusy(true); setPendingListing(null); if (!auto) { setMsg(null); setFound(null); setEstimates(null); }
    try {
      if (!auto && !(await ensureAccess(true))) return setMsg({ kind: 'error', text: 'Sin permiso no puedo leer el anuncio ni consultar el Catastro.' });
      const tab = tabOverride ?? (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
      if (!tab?.id || !tab.url) return auto ? undefined : setMsg({ kind: 'error', text: TAB_HELP });
      const l = detectPortal(tab.url);
      if (!l) return auto ? undefined : setMsg({ kind: 'info', text: 'La pestaña activa no es un anuncio de Idealista, Fotocasa, Habitaclia, Pisos.com ni una subasta del BOE. Abre el anuncio y vuelve a pulsar.' });
      const decision = decideSwitch(propRef.current, dRef.current, l.listingUrl, auto);
      if (decision === 'ask') { setPendingListing(l.listingUrl); return; } // a dossier without a listing is never replaced by itself
      const changed = lastAuto.current !== null && lastAuto.current !== l.listingUrl;
      if (decision === 'switch') {
        const arch = await archiveCurrent();
        if (arch === 'full') { setPendingListing(l.listingUrl); return setMsg({ kind: 'error', text: 'Has alcanzado el límite de expedientes guardados en este dispositivo. Borra alguno y vuelve a intentarlo: no he cambiado de anuncio para no perder el expediente actual.' }); }
        const prior = findSavedFor(await listProperties(), l.listingUrl);
        if (prior) { // coming back to a listing already saved: open its dossier instead of creating a duplicate
          startFresh(); propRef.current = prior; load(prior); setFound(null); setDetected(null); lastAuto.current = l.listingUrl;
          return setNotice(`Este anuncio ya tenía un expediente guardado: lo he abierto.${arch === 'saved' ? ' El anterior se guardó en «Guardados».' : ''} Pulsa «Buscar o estimar la referencia en el anuncio abierto» si quieres volver a leer el anuncio.`);
        }
        startFresh();
        setNotice(arch === 'saved' ? 'Anuncio nuevo detectado. El expediente anterior se guardó en «Guardados».' : 'Anuncio nuevo detectado: se empieza un expediente nuevo.');
      } else setNotice(null);
      lastAuto.current = l.listingUrl; setFound(null); setEstimates(null); setDetected(null);
      setMsg({ kind: 'info', text: 'Leyendo el anuncio…' });
      setUrlInput(tab.url); setProp((p) => ({ ...p, listing: { portal: l.portal, url: l.listingUrl } }));
      if (l.portal === 'boe') return await analyzeBoe(tab, auto, my);
      const det: Detected = { url: l.listingUrl, portal: l.portal, refs: [], estimated: null, point: null, pointSource: null, place: null };
      const tabId = tab.id;
      // Single-page sites change the address before the content: wait until the page shows THIS listing, never read the previous one by mistake.
      let stamp: PageStamp | undefined; let fresh = false;
      for (let i = 0; i < 5; i++) {
        try { const [st] = await chrome.scripting.executeScript({ target: { tabId }, func: scanStamp }); stamp = st?.result as PageStamp | undefined; } catch { stamp = undefined; }
        if (isFreshStamp(stamp, tab.url, changed ? lastTitle.current : null)) { fresh = true; break; }
        if (i < 4) await sleep(900);
      }
      if (!current()) return;
      // Never read a page that still shows the previous listing: its reference would end up in the new dossier.
      if (auto && changed && !fresh) return setMsg({ kind: 'info', text: 'La página aún mostraba el anuncio anterior, así que no he leído nada para no mezclar datos. Cuando cargue, pulsa «Buscar o estimar la referencia en el anuncio abierto».' });
      const readPage = async () => {
        const [r1] = await chrome.scripting.executeScript({ target: { tabId }, func: scanPage, args: [RC_SOURCE, RC_FLAGS] });
        const refs = refsFromMatches(Array.isArray(r1?.result) ? r1.result : []);
        if (refs.length) return { refs, pts: [] as Coordinates[], place: null as string | null };
        const [r2] = await chrome.scripting.executeScript({ target: { tabId }, func: scanCoordsInPage });
        const [r3] = await chrome.scripting.executeScript({ target: { tabId }, func: scanTitleInPage });
        return { refs, pts: coordsFromMatches(r2?.result), place: placeFromTitle(r3?.result) };
      };
      let got = await readPage();
      if (!got.refs.length && !got.pts.length && !got.place) { await sleep(2500); got = await readPage(); } // listings that render late
      if (!current()) return;
      const nowTab = await chrome.tabs.get(tabId).catch(() => null);
      if (!nowTab?.url || detectPortal(nowTab.url)?.listingUrl !== l.listingUrl) return; // the user moved on: that navigation starts its own analysis
      if (stamp?.title) lastTitle.current = stamp.title;
      det.refs = got.refs; det.place = got.place;
      try { // indicios del anuncio (banco, herencia, subasta…): solo frases coincidentes, nunca el texto de la página
        const [sg] = await chrome.scripting.executeScript({ target: { tabId }, func: scanSignalsInPage, args: [SIGNAL_PATTERNS, SIGNAL_FLAGS, 30] });
        const sigs = signalsFromMatches(sg?.result, l.listingUrl);
        setProp((p) => ({ ...p, signals: sigs }));
      } catch { /* sin acceso a la pestaña: no hay indicios que mostrar */ }
      if (got.refs.length === 1) {
        setRcInput(got.refs[0]); setOrigin({ rc: got.refs[0], kind: 'listing_text' }); setDetected(det);
        setMsg({ kind: 'info', text: 'El anuncio publica la referencia catastral. Consultando el Catastro…' });
        await lookup(got.refs[0], 'listing_text', my); return;
      }
      if (got.refs.length > 1) { setDetected(det); setFound(got.refs); return setMsg({ kind: 'info', text: `El anuncio menciona ${got.refs.length} referencias distintas. Elige la del inmueble.` }); }
      if (got.pts.length) {
        det.point = got.pts[0]; det.pointSource = 'page'; setDetected(det);
        setMsg({ kind: 'info', text: 'El anuncio no publica la referencia. Estimándola por su ubicación aproximada…' });
        const r = await estimateParcels(got.pts[0]);
        if (!current()) return;
        setProp((p) => ({ ...p, queries: [...p.queries, ...r.queries] }));
        setEstimates(r.estimates);
        if (r.estimates.length) { det.estimated = r.estimates[0].rc14; setDetected({ ...det }); setOrigin({ rc: r.estimates[0].rc14, kind: 'estimated' }); setRcInput(r.estimates[0].rc14); await lookup(r.estimates[0].rc14, 'estimated', my); }
        else setMsg({ kind: 'info', text: 'El Catastro no devolvió ninguna parcela para la ubicación del anuncio. Búscala por dirección en la sección «Buscar por dirección».' });
        return;
      }
      if (got.place) {
        try {
          const g = await geocodePlace(got.place);
          if (g) { det.point = g.coords; det.pointSource = 'place'; setDetected(det); setProp((p) => ({ ...p, queries: [...p.queries, g.query] })); return setMsg({ kind: 'info', text: `El anuncio no publica la referencia ni su posición exacta. Ubicación aproximada por el nombre del lugar («${got.place}»): sirve para orientarte en el mapa, pero no para estimar la parcela. Prueba «Buscar por dirección» o elige la parcela en el mapa.` }); }
        } catch (e) { const q = (e as { queries?: PropertyRecord['queries'] }).queries; if (q) setProp((p) => ({ ...p, queries: [...p.queries, ...q] })); }
      }
      setDetected(det);
      setMsg({ kind: 'info', text: 'El anuncio no publica la referencia catastral y no pude localizarlo. Búscala por dirección, en el mapa, en el recibo del IBI o en la escritura. Si el anuncio sí la muestra, pulsa «Buscar o estimar la referencia en el anuncio abierto» cuando termine de cargar.' });
    } catch (e) {
      const q = (e as { queries?: PropertyRecord['queries'] }).queries; if (q) setProp((p) => ({ ...p, queries: [...p.queries, ...q] }));
      const se = e instanceof SourceError ? e : null;
      if (my !== runId.current) return; // another listing took over: its own run reports
      setMsg({ kind: auto && !se ? 'info' : 'error', text: se ? SOURCE_ERROR_ES[se.kind] : auto ? 'No pude leer el anuncio automáticamente (Chrome no me dejó leer la pestaña o la página cambió). Pulsa «Buscar o estimar la referencia en el anuncio abierto» para reintentarlo.' : TAB_HELP });
    } finally { if (my === runId.current) setPageBusy(false); }
  }
  async function archiveCurrent(): Promise<'none' | 'saved' | 'full'> {
    const p = propRef.current; const f = dRef.current;
    if (!hasWork(p, f)) return 'none';
    const rec = withDeclared(p, { price: num(f.price), areaM2: num(f.area), rooms: num(f.rooms), notes: f.notes });
    if (!(await saveProperty(rec))) return 'full';
    await refresh(); return 'saved';
  }
  /** New empty dossier for the next listing. Unlike `reset`, it keeps the messages and the last-analysed marker the caller sets next. */
  function startFresh() {
    const empty = { price: '', area: '', rooms: '', notes: '' };
    const np = newProperty(crypto.randomUUID()); propRef.current = np; dRef.current = empty;
    setProp(np); setD(empty); setRcInput(''); setUrlInput(''); setCandidates([]); setEstimates(null); setOrigin(null); setDetected(null); setFound(null); setBoe(null); setAddrOpen(false); setPendingListing(null);
  }
  /** BOE: an auction page (subastas.boe.es) or an announcement text (boe.es). Never needs the listing to publish coordinates. */
  async function analyzeBoe(tab: chrome.tabs.Tab, auto: boolean, my: number) {
    const ref = detectBoe(tab.url ?? ''); const tabId = tab.id;
    if (!ref || !tabId) return;
    const det: Detected = { url: ref.url, portal: 'boe', refs: [], estimated: null, point: null, pointSource: null, place: null };
    setBoe(null);
    const tabRead = async (): Promise<PageRead | null> => { const [r] = await chrome.scripting.executeScript({ target: { tabId }, func: extractPageInPage }); return (r?.result as PageRead | undefined) ?? null; };
    if (ref.kind === 'anuncio') {
      const [r1] = await chrome.scripting.executeScript({ target: { tabId }, func: scanPage, args: [RC_SOURCE, RC_FLAGS] });
      const refs = refsFromMatches(Array.isArray(r1?.result) ? r1.result : [], 20);
      det.refs = refs; setDetected(det);
      if (refs.length === 1) { setRcInput(refs[0]); setOrigin({ rc: refs[0], kind: 'boe' }); setMsg({ kind: 'info', text: 'El anuncio del BOE publica una referencia catastral. Consultando el Catastro…' }); await lookup(refs[0], 'boe', my); return; }
      if (refs.length > 1) { setFound(refs); return setMsg({ kind: 'info', text: `El anuncio del BOE menciona ${refs.length} referencias catastrales (una por bien o lote). Elige la que quieras consultar.` }); }
      return setMsg({ kind: 'info', text: 'Este anuncio del BOE no incluye ninguna referencia catastral en su texto. Si es una subasta, abre su ficha en subastas.boe.es (pestaña Bienes).' });
    }
    let load: AuctionLoad | null = null; let why = '';
    try { load = await boeProvider.loadAuction(ref); }
    catch (e) { const q = (e as { queries?: PropertyRecord['queries'] }).queries; if (q) setProp((p) => ({ ...p, queries: [...p.queries, ...q] })); why = e instanceof SrcErr ? SOURCE_ERROR_ES[e.kind] : ''; }
    if (!load) {
      try { const read = await tabRead(); if (read) { const l2 = boeProvider.fromTab(ref, read); if (l2.lots.length) load = l2; } } catch { /* handled below */ }
    }
    if (my !== runId.current) return;
    if (!load) { setDetected(det); return setMsg({ kind: 'error', text: `No pude leer los bienes de la subasta${why ? ` (${why})` : ''}. Abre la pestaña «Bienes» de la ficha en subastas.boe.es y vuelve a pulsar; si sigue sin funcionar, la página del BOE ha cambiado y hay que ajustar la lectura.` }); }
    setProp((p) => ({ ...p, queries: [...p.queries, ...load!.queries] }));
    const wanted = ref.lot ? load.lots.findIndex((x) => x.lotNumber === ref.lot) : -1;
    const first = wanted >= 0 ? wanted : Math.max(0, load.lots.findIndex((x) => x.isProperty));
    setBoe({ load, sel: first });
    if (my !== runId.current) return;
    await selectLot(load, first, det, auto, my);
  }
  /** Applies one lot: sets the auction data and, when the edict gives a cadastral reference, looks it up; otherwise prefills the address search. */
  async function selectLot(load: AuctionLoad, idx: number, det0?: Detected, auto = false, my?: number) {
    const lot = load.lots[idx]; if (!lot) return;
    const det: Detected = det0 ?? { url: load.ref.url, portal: 'boe', refs: [], estimated: null, point: null, pointSource: null, place: null };
    det.refs = lot.rcs; setDetected({ ...det }); setBoe({ load, sel: idx }); setFound(null); setEstimates(null); setCandidates([]);
    setProp((p) => ({ ...p, listing: { portal: 'boe', url: load.ref.url }, auction: auctionRecord(load, idx) }));
    const notes = load.notes.length ? ` ${load.notes.join(' ')}` : '';
    if (!lot.isProperty) return setMsg({ kind: 'info', text: `El bien elegido no es un inmueble (${lot.assetType ?? 'otro tipo de bien'}): no hay referencia catastral que consultar.${notes}` });
    if (lot.rcs.length === 1) {
      setRcInput(lot.rcs[0]); setOrigin({ rc: lot.rcs[0], kind: 'boe' });
      setMsg({ kind: 'info', text: `La subasta publica la referencia catastral del bien. Consultando el Catastro…${notes}` });
      return lookup(lot.rcs[0], 'boe', my);
    }
    if (lot.rcs.length > 1) { setFound(lot.rcs); return setMsg({ kind: 'info', text: `Este bien publica ${lot.rcs.length} referencias catastrales. Elige la que quieras consultar.${notes}` }); }
    const sp = splitStreet(lot.address);
    if (sp && lot.province && lot.locality) {
      const q = { province: lot.province, municipality: lot.locality, viaType: sp.viaType, street: sp.street, number: sp.number };
      setAddr(q); setAddrOpen(true);
      setMsg({ kind: 'info', text: `El edicto no publica la referencia catastral. Busco por la dirección del BOE (${lot.address}) en el Catastro…${notes}` });
      return searchAddress(q);
    }
    if (!auto) setMsg({ kind: 'info', text: `El edicto no publica la referencia catastral ni una dirección que pueda buscarse.${lot.description ? ' Lee la descripción del bien en la tarjeta de la subasta.' : ''}${notes}` });
  }
  const autoFind = () => analyzeTab(false);
  const analyzeRef = useRef(analyzeTab); analyzeRef.current = analyzeTab;
  const propRef = useRef(prop); propRef.current = prop;
  const dRef = useRef(d); dRef.current = d;

  useEffect(() => { kvGet<{ autoRead?: boolean }>('settings').then((v) => setSettings({ autoRead: !!v?.autoRead })); }, []);
  // Automatic reading: only when the user turned it on AND the optional permissions are still granted.
  useEffect(() => {
    if (!settings.autoRead) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
          if (!tab?.id || !tab.url) return;
          const l = detectPortal(tab.url); if (!l || (l.portal === 'idealista' && !l.listingId)) return;
          if (lastAuto.current === l.listingUrl) return;
          if (!(await chrome.permissions.contains({ origins: [...origins, ...portalOrigins] }))) return;
          void analyzeRef.current(true, tab);
        } catch { /* no tab access yet: stay quiet */ }
      }, 1500);
    };
    const onUpd = (_id: number, info: chrome.tabs.TabChangeInfo, t: chrome.tabs.Tab) => { if ((info.status === 'complete' || info.url) && t.active) check(); }; // info.url: single-page navigation never reports 'complete'
    chrome.tabs.onActivated.addListener(check); chrome.tabs.onUpdated.addListener(onUpd); check();
    return () => { clearTimeout(timer); chrome.tabs.onActivated.removeListener(check); chrome.tabs.onUpdated.removeListener(onUpd); };
  }, [settings.autoRead]);
  async function toggleAuto() {
    if (settings.autoRead) { await kvSet('settings', { autoRead: false }); setSettings({ autoRead: false }); return setMsg({ kind: 'info', text: 'Lectura automática desactivada. Los botones siguen funcionando.' }); }
    if (!(await ensureAccess(true))) return setMsg({ kind: 'error', text: 'Sin los permisos no se puede activar la lectura automática.' });
    await kvSet('settings', { autoRead: true }); setSettings({ autoRead: true });
    setMsg({ kind: 'ok', text: 'Lectura automática activada: cuando abras un anuncio compatible, se analiza solo.' }); void analyzeTab(true);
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
  /** One permission prompt for everything the button needs. Must be called straight from a click. */
  async function ensureAccess(withPortals: boolean): Promise<boolean> {
    const want = withPortals ? [...origins, ...portalOrigins, `${CARTOCIUDAD_ORIGIN}/*`] : origins;
    let ok = await chrome.permissions.contains({ origins: want }).catch(() => false);
    if (!ok) ok = await chrome.permissions.request({ origins: want }).catch(() => false);
    if (ok) setAccess(true); else if (!withPortals) setAccess(false);
    return ok;
  }
  async function searchAddress(q: typeof addr = addr) {
    setMsg(null); setCandidates([]); setEstimates(null); setFound(null);
    if (!(await ensureAccess(false))) return setMsg({ kind: 'error', text: 'Sin este permiso no se puede consultar el Catastro.' });
    setBusy(true);
    try {
      const r = await provider.searchByAddress(q);
      setProp((p) => ({ ...p, queries: [...p.queries, ...r.queries], snapshots: [...p.snapshots, ...r.snapshots] }));
      setCandidates(r.candidates);
      setMsg({ kind: 'info', text: `${r.candidates.length} resultado(s) para esa dirección. Elige el inmueble; después se consultan sus datos completos.` });
    } catch (e) {
      const q = (e as { queries?: PropertyRecord['queries'] }).queries; if (q) setProp((p) => ({ ...p, queries: [...p.queries, ...q] }));
      const se = e instanceof SourceError ? e : null;
      setMsg({ kind: 'error', text: se?.kind === 'invalid_input' ? 'Indica provincia, municipio y calle.' : `${se ? SOURCE_ERROR_ES[se.kind] : 'Error inesperado.'}${se?.detail ? ` (${se.detail})` : ''} Revisa que provincia, municipio y calle estén escritos como en el Catastro (sin abreviar).` });
    } finally { setBusy(false); }
  }
  async function checkSigpac() {
    const c = prop.coordinates.value; if (!c) return;
    const want = [`${SIGPAC_ORIGIN}/*`]; const my = runId.current;
    let ok = await chrome.permissions.contains({ origins: want }).catch(() => false);
    if (!ok) ok = await chrome.permissions.request({ origins: want }).catch(() => false);
    if (!ok) return setMsg({ kind: 'error', text: 'Sin este permiso no se puede consultar SIGPAC.' });
    setBusy(true); setMsg({ kind: 'info', text: 'Consultando SIGPAC… el servicio falla a ratos y se reintenta solo.' });
    try {
      const r = await fetchSigpac(c);
      if (my !== runId.current) return; // the user moved to another listing meanwhile
      setProp((p) => ({ ...p, sigpac: r.field, queries: [...p.queries, r.query] }));
      setMsg({ kind: 'info', text: 'SIGPAC respondió. Es el uso agrícola declarado del recinto en el punto de la parcela catastral.' });
    } catch (e) {
      const q = (e as { queries?: PropertyRecord['queries'] }).queries; if (q && my === runId.current) setProp((p) => ({ ...p, queries: [...p.queries, ...q] }));
      const se = e instanceof SourceError ? e : null;
      setMsg({ kind: 'error', text: se?.kind === 'not_found' ? 'SIGPAC no tiene ningún recinto en ese punto.' : se ? `${SOURCE_ERROR_ES[se.kind]}${se.status ? ` (HTTP ${se.status})` : ''} Vuelve a intentarlo en unos minutos.` : 'Error inesperado al consultar SIGPAC.' });
    } finally { setBusy(false); }
  }
  async function exportBackup() {
    const list = await listProperties(); if (!list.length) return setMsg({ kind: 'info', text: 'No hay expedientes que exportar.' });
    const url = URL.createObjectURL(new Blob([backupJson(list)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = `inmueblexus-expedientes-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
    setMsg({ kind: 'ok', text: `${list.length} expediente(s) exportados a un archivo en tu dispositivo.` });
  }
  async function importBackup(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) return setMsg({ kind: 'error', text: 'El archivo es demasiado grande.' });
    const items = parseBackup(await file.text());
    if (!items) return setMsg({ kind: 'error', text: 'Ese archivo no es una copia de INMUEBLEXUS válida.' });
    const n = await importProperties(items); await refresh();
    setMsg({ kind: 'ok', text: `${n} expediente(s) importados o actualizados.` });
  }
  async function allow() { const ok = await chrome.permissions.request({ origins }); setAccess(ok); if (!ok) setMsg({ kind: 'error', text: 'Sin este permiso no se puede consultar el Catastro.' }); return ok; }
  function fromMap(rc14: string, address: string | null) {
    setRcInput(rc14); setTab('analyze'); setFound(null); setEstimates(null); setOrigin({ rc: rc14, kind: 'map' });
    setMsg({ kind: 'info', text: `Parcela elegida en el mapa${address ? `: ${address}` : ''}. Consultando el Catastro…` });
    void lookup(rc14);
  }

  async function lookup(rcRaw: string, kindOverride?: NonNullable<PropertyRecord['rcOrigin']>, guard?: number) {
    const r = parseRc(rcRaw);
    if (!r.ok) return setMsg({ kind: 'error', text: RC_ERROR_ES[r.reason] });
    setBusy(true); setMsg(null); setCandidates([]);
    try {
      const res = await provider.getByIdentifier(r.rc);
      if (guard !== undefined && guard !== runId.current) return; // the user already moved to another listing: do not write this answer into the new dossier
      const kind = kindOverride ?? (origin && r.rc.startsWith(origin.rc.slice(0, 14)) ? origin.kind : 'user');
      if (res.kind === 'parcel') { setCandidates(res.candidates); setProp((p) => ({ ...applyLookup(p, p.id, res), rcOrigin: kind })); setMsg({ kind: 'info', text: `La parcela tiene ${res.candidates.length} inmuebles. Elige uno para continuar.` }); }
      else { setProp((p) => ({ ...applyLookup(p, p.id, res), rcOrigin: kind })); setMsg(kind === 'boe' ? { kind: 'ok', text: 'Datos oficiales del Catastro para la referencia que publica el BOE. Compara la dirección con la del edicto antes de fiarte.' } : kind === 'estimated' ? { kind: 'info', text: 'Datos oficiales de la parcela ESTIMADA. Comprueba que dirección y características coinciden con el anuncio y confirma la referencia con un documento.' } : { kind: 'ok', text: 'Datos obtenidos del Catastro. Revisa la fuente y la fecha de cada dato.' }); }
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
  const load = (p: PropertyRecord) => { setProp(p); setD({ price: p.declared.price.value?.toString() ?? '', area: p.declared.areaM2.value?.toString() ?? '', rooms: p.declared.rooms.value?.toString() ?? '', notes: p.declared.notes.value ?? '' }); setRcInput(p.rc.value ?? ''); setOrigin(p.rc.value && p.rcOrigin ? { rc: p.rc.value, kind: p.rcOrigin } : null); setEstimates(null); setBoe(null); setTab('analyze'); setMsg(null); };
  const reset = () => { setProp(newProperty(crypto.randomUUID())); setRcInput(''); setUrlInput(''); setD({ price: '', area: '', rooms: '', notes: '' }); setCandidates([]); setEstimates(null); setOrigin(null); setDetected(null); setBoe(null); setAddrOpen(false); setPendingListing(null); setNotice(null); lastAuto.current = null; lastTitle.current = null; setMsg(null); };

  const disc = findDiscrepancies(withDecl());
  const hasData = prop.rc.status === 'official';
  return (
    <div className="app">
      <UniverseBackdrop strong={tab === 'portals'} />
      <header className="top"><div className="brandrow"><img src="./icons/icon48.png" width={36} height={36} alt="" aria-hidden="true" /><div><strong className="brand">INMUEBLEXUS</strong><span className="muted"> Property Intelligence</span><div className="lema">INVESTIGA. DECIDE. COMPRA.</div></div></div></header>
      <nav className="tabs" role="tablist">
        {([['analyze', 'Analizar'], ['portals', 'Buscar'], ['map', 'Mapa'], ['radar', 'Radar'], ['invest', 'Inversión'], ['land', 'Suelo y ley'], ['saved', `Guardados (${saved.length})`], ['sources', 'Fuentes']] as const).map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}
      </nav>
      <main className="content">
        {msg && <p className={`alert ${msg.kind}`} role={msg.kind === 'error' ? 'alert' : 'status'}>{msg.text}</p>}

        <div style={{ display: tab === 'map' ? 'block' : 'none' }}><MapView access={access} onNeedAccess={allow} onPick={fromMap} focus={focus} /></div>

        {tab === 'analyze' && <>
          {notice && <p className="alert info">{notice} <button className="linkbtn" onClick={() => setNotice(null)}>Cerrar</button></p>}
          {pendingListing && <p className="alert info">Detecté otro anuncio. <button className="linkbtn" onClick={() => { reset(); void analyzeTab(false); }}>Analizarlo (sustituye el expediente actual)</button></p>}
          <Fold id="an-auto" title="Lectura automática de anuncios" defaultOpen badge={<span className={`badge ${settings.autoRead ? 'official' : 'not_queried'}`}>{settings.autoRead ? 'Activada' : 'Desactivada'}</span>}>
            <p className="muted">{settings.autoRead ? 'Activada: al abrir un anuncio de Idealista, Fotocasa, Habitaclia o Pisos.com se detecta solo su referencia catastral o su ubicación aproximada. Nunca sustituye un expediente en curso.' : 'Desactivada. Al activarla, Chrome te pedirá permiso una sola vez y el anuncio abierto se analizará solo, sin pulsar nada.'}</p>
            <button className={settings.autoRead ? 'btn ghost' : 'btn'} onClick={toggleAuto}>{settings.autoRead ? 'Desactivar' : 'Activar lectura automática'}</button>
          </Fold>
          {detected && <Fold id="an-detectado" title="Detectado en el anuncio" defaultOpen>
            <dl>
              <div className="frow"><dt>Anuncio</dt><dd><span className="val">{PORTAL_NAME[detected.portal]}</span></dd></div>
              <div className="frow"><dt>Referencia catastral</dt><dd>{detected.refs.length ? <><span className="val">{detected.refs.join(', ')}</span><StatusBadge status="pending" /><span className="evid">Publicada en el texto del anuncio</span></> : detected.estimated ? <><span className="val">{detected.estimated}</span><StatusBadge status="estimate" /><span className="evid">Estimada por la ubicación del anuncio</span></> : <span className="empty">No publicada</span>}</dd></div>
              <div className="frow"><dt>Ubicación aproximada</dt><dd>{detected.point ? <><span className="val">{detected.point.lat.toFixed(5)}, {detected.point.lon.toFixed(5)}</span><StatusBadge status="estimate" /><span className="evid">{detected.pointSource === 'page' ? 'Leída de la página del anuncio' : `Por el nombre del lugar${detected.place ? `: ${detected.place}` : ''} (orientativa)`}</span><button className="linkbtn" onClick={() => { setFocus({ ...detected.point!, z: detected.pointSource === 'page' ? 17 : 14, nonce: Date.now() }); setTab('map'); }}>Ver en el mapa</button></> : <span className="empty">No encontrada</span>}</dd></div>
            </dl>
          </Fold>}
          {prop.auction && <Fold id="an-subasta" title="Subasta del BOE" defaultOpen>
            <dl>
              <FieldRow label="Estado" field={prop.auction.status} /><FieldRow label="Tipo de subasta" field={prop.auction.type} /><FieldRow label="Fecha de conclusión" field={prop.auction.end} />
              <FieldRow label="Valor de la subasta" field={prop.auction.valor} format={eur} /><FieldRow label="Tasación" field={prop.auction.tasacion} format={eur} /><FieldRow label="Depósito" field={prop.auction.deposit} format={eur} />
              <FieldRow label="Cantidad reclamada" field={prop.auction.claimed} format={eur} /><FieldRow label="Puja mínima" field={prop.auction.minBid} />
              <FieldRow label="Dirección según el BOE" field={prop.auction.address} /><FieldRow label="Cargas (texto del juzgado)" field={prop.auction.cargas} /><FieldRow label="Situación posesoria" field={prop.auction.possession} />
              <FieldRow label="Finca registral / IDUFIR" field={prop.auction.finca} />
            </dl>
            {prop.auction.description.value && <details className="paste"><summary>Descripción del bien</summary><p className="muted">{prop.auction.description.value}</p></details>}
            {boe && boe.load.lots.length > 1 && <><p className="muted">Esta subasta tiene {boe.load.lots.length} bienes o lotes. Elige cuál investigar:</p>
              <ul className="cands">{boe.load.lots.map((l, i) => <li key={i}><button className="linkbtn" disabled={busy || i === boe.sel} onClick={() => void selectLot(boe.load, i)}>{l.lotNumber ? `Lote ${l.lotNumber} · ` : ''}{l.heading ?? `Bien ${i + 1}`}</button> {l.address ?? ''} {l.rcs.length ? <span className="muted">({l.rcs.length} ref. catastral{l.rcs.length > 1 ? 'es' : ''})</span> : <span className="muted">(sin ref. catastral)</span>}</li>)}</ul></>}
            <p><a href={prop.auction.url} target="_blank" rel="noopener noreferrer">Abrir la subasta en el portal del BOE</a></p>
            <p className="muted">Basado en datos de la <a href="https://www.boe.es" target="_blank" rel="noopener noreferrer">Agencia Estatal Boletín Oficial del Estado</a>. Transcripción automática, no oficial.</p>
          </Fold>}
          <Fold id="an-ident" title="1. Identificación" defaultOpen>
            {access === false && <div><p className="muted">Para consultar el Catastro, la extensión necesita permiso para conectarse a ovc.catastro.meh.es. Solo se envía la referencia catastral.</p><button className="btn" onClick={allow}>Permitir acceso al Catastro</button></div>}
            <label htmlFor="rc">Referencia catastral (14 o 20 caracteres)</label>
            <div className="row"><input id="rc" value={rcInput} maxLength={30} onChange={(e) => setRcInput(e.target.value)} placeholder="Está en el recibo del IBI o en la sede del Catastro" />
              <button className="btn" disabled={busy || !access || !rcInput.trim()} onClick={() => lookup(rcInput)}>{busy ? 'Consultando…' : 'Consultar Catastro'}</button></div>
            <button className="btn ghost" disabled={pageBusy} onClick={autoFind}>{pageBusy ? 'Buscando…' : 'Buscar o estimar la referencia en el anuncio abierto'}</button>
            <p className="muted">Solo al pulsar: busca una referencia catastral en el texto visible de la pestaña actual (Idealista, Fotocasa, Habitaclia o Pisos.com). Si el anuncio no la publica, busca su ubicación aproximada (metadatos y enlaces de mapa) y pregunta al Catastro qué parcelas hay en ese punto y a 25 m alrededor. Si no hay ubicación, usa el nombre del lugar del título del anuncio para orientarte en el mapa (CartoCiudad, IGN). A los servicios oficiales solo se envían coordenadas o ese nombre de lugar; el texto y el enlace del anuncio no se guardan ni se envían. Antes de pulsar, abre el anuncio y haz clic en el icono de INMUEBLEXUS de la barra de Chrome.</p>
            {found && found.length > 0 && <ul className="cands">{found.map((rc) => <li key={rc}><button className="linkbtn" onClick={() => { setRcInput(rc); setOrigin({ rc, kind: prop.listing.portal === 'boe' ? 'boe' : 'listing_text' }); }}>{rc}</button></li>)}</ul>}
            {estimates && estimates.length > 0 && <div className="alert warning"><strong>Referencia estimada (aproximación)</strong>
              <p>Parcelas que el Catastro sitúa en la ubicación del anuncio, que suele ser aproximada. Ninguna está confirmada como la del inmueble.</p>
              <ul className="cands">{estimates.map((e) => <li key={e.rc14}><button className="linkbtn" disabled={busy} onClick={() => chooseEstimate(e)}>{e.rc14}</button> {e.address ?? ''} <span className="muted">({e.atCenter ? 'en el punto del anuncio' : 'cerca del punto'})</span></li>)}</ul></div>}
            <details className="paste"><summary>¿No tienes la referencia? Búscala en el texto del anuncio</summary>
              <p className="muted">Alternativa: copia la descripción del anuncio y pégala aquí; se busca una referencia catastral solo en ese texto. Muchos anuncios no la incluyen. Otras vías: el recibo del IBI, la escritura o la <a href="https://www.sedecatastro.gob.es/" target="_blank" rel="noopener noreferrer">Sede Electrónica del Catastro</a> (consulta por dirección).</p>
              <textarea rows={4} value={pasteText} onChange={(e) => { setPasteText(e.target.value); setFound(null); }} aria-label="Texto del anuncio" />
              <button className="btn ghost" disabled={!pasteText.trim()} onClick={searchInText}>Buscar referencia en el texto</button>
            </details>
            <details className="paste" open={addrOpen} onToggle={(e) => setAddrOpen((e.currentTarget as HTMLDetailsElement).open)}><summary>Buscar por dirección</summary>
              <p className="muted">Escribe la dirección como figura en el Catastro (sin abreviar). Se envía solo al Catastro, al pulsar el botón.</p>
              <div className="grid2">
                <label>Provincia<input value={addr.province} onChange={(e) => setAddr({ ...addr, province: e.target.value })} placeholder="LAS PALMAS" /></label>
                <label>Municipio<input value={addr.municipality} onChange={(e) => setAddr({ ...addr, municipality: e.target.value })} placeholder="ARRECIFE" /></label>
                <label>Tipo de vía<input value={addr.viaType} maxLength={3} onChange={(e) => setAddr({ ...addr, viaType: e.target.value })} placeholder="CL, AV, PZ…" /></label>
                <label>Número<input value={addr.number} inputMode="numeric" onChange={(e) => setAddr({ ...addr, number: e.target.value })} /></label>
              </div>
              <label>Calle<input value={addr.street} onChange={(e) => setAddr({ ...addr, street: e.target.value })} placeholder="Nombre de la calle" /></label>
              <button className="btn ghost" disabled={busy} onClick={() => searchAddress()}>{busy ? 'Buscando…' : 'Buscar en el Catastro'}</button>
            </details>
            {candidates.length > 0 && <ul className="cands">{candidates.map((c) => <li key={c.rc}><button className="linkbtn" onClick={() => { setRcInput(c.rc); setOrigin({ rc: c.rc, kind: 'address' }); lookup(c.rc); }}>{c.rc}</button> {c.address}</li>)}</ul>}
            <label htmlFor="url">Enlace del anuncio (opcional)</label>
            <div className="row"><input id="url" value={urlInput} onChange={(e) => setUrlInput(e.target.value)} placeholder="https://www.idealista.com/inmueble/…" />
              <button className="btn ghost" onClick={onNote} disabled={!urlInput.trim()}>Anotar</button></div>
            <button className="linkbtn" onClick={fromTab}>Usar la pestaña actual</button>
            {prop.listing.url && <p className="muted">Anuncio: {prop.listing.portal ? PORTAL_NAME[prop.listing.portal] : ''}</p>}
          </Fold>

          <Fold id="an-oficiales" title="2. Datos oficiales" defaultOpen>
            <dl><FieldRow label="Referencia catastral" field={prop.rc} /><FieldRow label="Dirección" field={prop.address} /><FieldRow label="Municipio" field={prop.municipality} />
              <FieldRow label="Clase" field={prop.classification} format={(v) => (v === 'urbano' ? 'Urbano' : 'Rústico')} /><FieldRow label="Uso" field={prop.use} />
              <FieldRow label="Superficie construida" field={prop.builtAreaM2} format={m2} /><FieldRow label="Año" field={prop.year} />
              <FieldRow label="Coordenadas" field={prop.coordinates} format={(c) => `${c.lat.toFixed(5)}, ${c.lon.toFixed(5)}`} /></dl>
            {prop.classification.value === 'rustico' && prop.coordinates.value && <>
              <h3>SIGPAC (recinto agrícola)</h3>
              <dl><FieldRow label="Recinto SIGPAC" field={prop.sigpac ?? notQueried<SigpacRecinto>()} format={(r) => `Polígono ${r.polygon} · Parcela ${r.parcel} · Recinto ${r.enclosure}`} />
                <FieldRow label="Uso SIGPAC" field={prop.sigpac ?? notQueried<SigpacRecinto>()} format={(r) => r.use ?? 'Sin dato'} />
                <FieldRow label="Superficie del recinto" field={prop.sigpac ?? notQueried<SigpacRecinto>()} format={(r) => (r.areaHa === null ? 'Sin dato' : `${r.areaHa.toLocaleString('es-ES')} ha`)} />
                <FieldRow label="Pendiente" field={prop.sigpac ?? notQueried<SigpacRecinto>()} format={(r) => (r.slopePct === null ? 'Sin dato' : `${r.slopePct} %`)} /></dl>
              {prop.sigpac?.value && prop.sigpac.value.incidences.length > 0 && <p className="muted">Incidencias SIGPAC: {prop.sigpac.value.incidences.join('; ')}</p>}
              {prop.sigpac?.value && isNonAgricultural(prop.sigpac.value) && <div className="alert info"><p>El recinto en ese punto no es de uso agrícola ({prop.sigpac.value.use}). Es normal si el punto cae en un camino o en suelo urbano.</p></div>}
              <p className="muted">{SIGPAC_LIMITS}</p>
              <button className="btn ghost" disabled={busy} onClick={checkSigpac}>{busy ? 'Consultando…' : prop.sigpac ? 'Volver a consultar SIGPAC' : 'Consultar SIGPAC'}</button>
            </>}
          </Fold>

          <Fold id="an-anuncio" title="3. Datos del anuncio (los introduces tú)" defaultOpen>
            <div className="grid2">
              <label>Precio (€)<input inputMode="decimal" value={d.price} onChange={(e) => setD({ ...d, price: e.target.value })} /></label>
              <label>Superficie (m²)<input inputMode="decimal" value={d.area} onChange={(e) => setD({ ...d, area: e.target.value })} /></label>
              <label>Habitaciones<input inputMode="numeric" value={d.rooms} onChange={(e) => setD({ ...d, rooms: e.target.value })} /></label>
            </div>
            <label>Notas<textarea rows={2} value={d.notes} onChange={(e) => setD({ ...d, notes: e.target.value })} /></label>
          </Fold>

          <Fold id="an-riesgos" title="4. Riesgos e indicios">
            {disc.length === 0 ? <p className="muted">Sin discrepancias con los datos disponibles. Esto no garantiza que no existan.</p>
              : disc.map((x) => <div key={x.id} className={`alert ${x.severity === 'warning' ? 'warning' : 'info'}`}><strong>{x.title}</strong><p>{x.detail}</p></div>)}
            <p className="muted">Situación urbanística, cargas y deudas: <strong>no consultadas</strong>. No puede concluirse que el inmueble esté libre de cargas.</p>
          </Fold>

          <Fold id="an-doc" title="5. Documentación pendiente">
            {(prop.signals ?? []).length > 0 && <div className="alert info"><strong>Indicios en el texto del anuncio</strong>
              <p className="muted">{SIGNAL_STATUS_LABEL}. Son frases que aparecen en el anuncio, no hechos comprobados.</p>
              <ul>{(prop.signals ?? []).map((x) => <li key={x.kind}>{x.label}: «{x.phrases.join('», «')}»</li>)}</ul></div>}
            <ul className="check">{dueDiligence(prop.checklist, prop.signals).map((c) => <li key={c.id}>
              <label><input type="checkbox" checked={prop.checklist.find((x) => x.id === c.id)?.done ?? false} onChange={() => setProp({ ...prop, checklist: prop.checklist.map((x) => (x.id === c.id ? { ...x, done: !x.done } : x)) })} /> {c.label}</label>
              {' '}<span className={`evid ${c.state === 'alert' ? 'warn' : ''}`}>{DD_STATE_LABEL[c.state]}</span>
              {c.reasons.map((r, i) => <p key={i} className="muted">{r}</p>)}
              {c.id === 'nota-simple' && <p><a className="btn ghost" href={NOTA_SIMPLE_URL} target="_blank" rel="noopener noreferrer">Solicitar la nota simple en la sede de Registradores ↗</a><span className="muted"> {NOTA_SIMPLE_HELP}</span></p>}
            </li>)}</ul>
            <p className="muted">Marcar un documento indica que lo tienes: la extensión no lo revisa. La extensión no consulta titularidad, cargas ni deudas.</p>
          </Fold>

          <Fold id="an-estado" title="6. Estado de la investigación">
            {prop.queries.length === 0 ? <p className="muted">Todavía no se ha consultado ninguna fuente.</p> : <ul className="qlog">{prop.queries.map((q, i) => <li key={i} className={q.ok ? 'ok' : 'ko'}>{q.sourceId}: {q.ok ? 'correcto' : `sin datos (${q.error})`} <span className="evid">{fmtDate(q.at)}</span></li>)}</ul>}
          </Fold>

          <div className="actions"><button className="btn" onClick={() => save(true)} disabled={!hasData}>Guardar y abrir informe básico</button>
            <button className="btn ghost" onClick={() => save(false)}>Guardar expediente</button><button className="btn ghost" onClick={reset}>Nuevo</button></div>
          {!hasData && <p className="muted">El informe se habilita cuando hay datos oficiales del Catastro.</p>}
        </>}

        {tab === 'saved' && <div className="row"><button className="btn ghost" onClick={exportBackup} disabled={saved.length === 0}>Exportar copia (JSON)</button>
          <label className="btn ghost" style={{ cursor: 'pointer' }}>Importar copia<input type="file" accept="application/json,.json" hidden onChange={(e) => { void importBackup(e.target.files?.[0]); e.target.value = ''; }} /></label></div>}
        {tab === 'saved' && (saved.length === 0 ? <p className="muted">Aún no has guardado ningún expediente.</p> : saved.map((p) => (
          <article key={p.id} className="card"><h3>{p.address.value ?? 'Sin dirección'}</h3><p className="muted">{p.rc.value ?? 'Sin referencia'} · {fmtDate(p.updatedAt)}</p>
            <div className="row"><button className="btn ghost" onClick={() => load(p)}>Abrir</button>
              <button className="btn ghost" onClick={() => chrome.tabs.create({ url: chrome.runtime.getURL(`report.html?id=${p.id}`) })} disabled={p.rc.status !== 'official'}>Informe</button>
              <button className="linkbtn" onClick={async () => { await deleteProperty(p.id); refresh(); }}>Eliminar</button></div></article>)))}

        {tab === 'portals' && <PortalsView />}
        {tab === 'land' && <LandLawView currentId={prop.id} items={[...(prop.rc.value ? [prop] : []), ...saved.filter((x) => x.id !== prop.id)]} />}
        {tab === 'sources' && <SourcesView />}
        {tab === 'radar' && <RadarView saved={saved} onOpen={(p) => { load(p); setTab('analyze'); }} onAnalyzeRc={(rc) => fromMap(rc, null)} />}
        {tab === 'invest' && <InvestView saved={saved} onOpen={(p) => { load(p); setTab('analyze'); }} />}
      </main>
    </div>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
