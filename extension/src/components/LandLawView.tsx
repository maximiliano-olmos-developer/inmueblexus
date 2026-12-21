import { useEffect, useRef, useState } from 'react';
import { eur, m2 } from './Fields';
import { CASE_LABEL, ccaaOfProvince, defaultCase, LEGAL_STATUS_LABEL, nextSteps, rulesFor, viability, type LandCase, type LegalStatus } from '../core/landLaw';
import { conversionCost, EMPTY_CONVERSION, EMPTY_FARM, farmAnalysis, type ConversionInput, type FarmInput } from '../core/landInvest';
import { kvGet, kvSet } from '../core/storage';
import { analyze, OBJECTIVES, VERDICT_LABEL, type ObjectiveId } from '../core/objectives';
import { citation, VERIFICATION_LABEL } from '../core/citations';
import { townHallRequest } from '../core/townHallRequest';
import type { PropertyRecord } from '../core/property';
import { followCurrent } from '../core/listingSwitch';
import { Fold } from './Fold';

const KEY = 'land-inputs';
interface Saved { objective?: ObjectiveId | null; wantsToLive: boolean; caseOverride: LandCase | null; conv: ConversionInput; farm: FarmInput }
const EMPTY: Saved = { objective: null, wantsToLive: false, caseOverride: null, conv: EMPTY_CONVERSION, farm: EMPTY_FARM };
const toNum = (s: string): number | null => { const t = s.trim().replace(',', '.'); if (!t) return null; const n = Number(t); return Number.isFinite(n) && n >= 0 ? n : null; };
const BADGE: Record<LegalStatus, string> = { verificado: 'verified', supuesto: 'pending', desconocido: 'not_queried' };
const nm = (p: PropertyRecord) => p.address.value ?? p.municipality.value ?? p.rc.value ?? p.id.slice(0, 8);

function Num({ label, v, set, unit }: { label: string; v: number | null; set: (n: number | null) => void; unit: string }) {
  const [t, setT] = useState(v === null ? '' : String(v));
  return <label>{label} ({unit})<input inputMode="decimal" value={t} onChange={(e) => { setT(e.target.value); set(toNum(e.target.value)); }} /></label>;
}

/** Pestaña «Suelo y ley»: ficha del anuncio, caso de suelo, comprobaciones legales con estado y calculadora de inversión. No da veredictos. */
export function LandLawView({ items, currentId }: { items: PropertyRecord[]; currentId?: string }) {
  const [selId, setSelId] = useState(items[0]?.id ?? '');
  const [store, setStore] = useState<Record<string, Saved>>({});
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  useEffect(() => { void kvGet<Record<string, Saved>>(KEY).then((s) => { setStore(s ?? {}); setReady(true); }); }, []);
  // Al cambiar de anuncio el expediente en curso cambia de id: la vista lo sigue sola y recalcula todo desde él.
  useEffect(() => { setDraft(null); }, [selId]); // el borrador al ayuntamiento es de UN inmueble: nunca se arrastra al siguiente
  const followed = useRef<string | null>(null);
  useEffect(() => {
    const next = followCurrent(items.map((p) => p.id), selId, currentId, followed.current);
    if (currentId && items.some((p) => p.id === currentId)) followed.current = currentId;
    if (next !== null) setSelId(next);
  }, [items, selId, currentId]);
  const sel = items.find((p) => p.id === selId) ?? null;
  if (!items.length || !sel) return <section className="card"><h2>Suelo y ley</h2><p className="muted">Analiza o guarda un inmueble primero. Aquí verás en qué comunidad está, qué caso de suelo es (vivienda urbana, finca de explotación o finca para vivir), qué hay que comprobar y cuánto cuesta la operación con tus cifras.</p></section>;
  if (!ready) return <section className="card"><p className="muted">Cargando…</p></section>;

  const cur: Saved = store[sel.id] ?? EMPTY;
  const upd = (patch: Partial<Saved>) => { const next = { ...store, [sel.id]: { ...cur, ...patch } }; setStore(next); void kvSet(KEY, next); };
  const kase: LandCase = cur.caseOverride ?? defaultCase(sel.classification.value, cur.wantsToLive);
  const ccaa = ccaaOfProvince(sel.province.value);
  const via = viability(kase), rules = rulesFor(kase), steps = nextSteps(kase);
  const d = sel.declared;
  const catArea = sel.builtAreaM2.value, decArea = d.areaM2.value;
  const mismatch = catArea && decArea && Math.abs(decArea - catArea) / catArea > 0.1;
  const conv = conversionCost({ ...cur.conv, price: cur.conv.price ?? d.price.value }), farm = farmAnalysis(cur.farm);
  const setConv = (k: keyof ConversionInput) => (n: number | null) => upd({ conv: { ...cur.conv, [k]: n } });
  const setFarm = (k: keyof FarmInput) => (n: number | null) => upd({ farm: { ...cur.farm, [k]: n } });
  const key = (s: string) => `${sel.id}-${s}`;
  const ana = cur.objective ? analyze({ objective: cur.objective, landCase: kase, ccaaName: ccaa?.name ?? null, municipality: sel.municipality.value }) : null;
  const VC: Record<string, string> = { PERMITIDO: 'verified', PERMITIDO_CON_CONDICIONES: 'pending', REQUIERE_AUTORIZACION: 'pending', NO_PERMITIDO: 'unavailable', NO_DETERMINADO: 'not_queried' };
  const makeDraft = () => ana && cur.objective && setDraft(townHallRequest({ municipality: sel.municipality.value, province: sel.province.value, rc: sel.rc.value, address: sel.address.value, objective: cur.objective, analysis: ana, date: new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) }));
  const download = () => { if (!draft) return; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([draft], { type: 'text/plain;charset=utf-8' })); a.download = `solicitud-urbanistica-${sel.rc.value ?? sel.id.slice(0, 8)}.txt`; a.click(); URL.revokeObjectURL(a.href); };

  return <>
    <Fold id="land-ficha" title="SUELO Y LEY" defaultOpen>
      <p className="alert warn small">Orientación, no asesoramiento jurídico. El urbanismo lo regula cada comunidad autónoma y lo concreta el ayuntamiento: ninguna comprobación sustituye la respuesta por escrito del ayuntamiento ni a un técnico o abogado.</p>
      <label>Inmueble<select value={selId} onChange={(e) => setSelId(e.target.value)}>{items.map((p) => <option key={p.id} value={p.id}>{nm(p)}</option>)}</select></label>
      <dl>
        <div className="frow"><dt>Clasificación catastral</dt><dd><span className="val">{sel.classification.value ?? 'No consultada'}</span></dd></div>
        <div className="frow"><dt>Municipio / provincia</dt><dd><span className="val">{[sel.municipality.value, sel.province.value].filter(Boolean).join(' / ') || 'No consultado'}</span></dd></div>
        <div className="frow"><dt>Comunidad autónoma</dt><dd>{ccaa ? <><span className="val">{ccaa.name}</span><span className="badge pending">Deducida de la provincia</span></> : <span className="empty">No reconocida: indícala tú al consultar el ayuntamiento</span>}</dd></div>
        {ccaa?.urbanismLaw && <div className="frow"><dt>Norma urbanística autonómica</dt><dd><span className="val">{ccaa.urbanismLaw}</span><span className="badge pending">SUPUESTO</span><span className="evid">Recordada, sin verificar y posiblemente modificada. Búscala en el boletín oficial de la comunidad.</span></dd></div>}
      </dl>
    </Fold>

    <Fold id="land-anuncio" title="Datos del anuncio">
      <p className="muted">Los datos del anuncio se introducen en la pestaña Analizar y se usan aquí.</p>
      <dl>
        <div className="frow"><dt>Precio</dt><dd><span className={d.price.value === null ? 'empty' : 'val'}>{d.price.value === null ? 'Sin introducir' : eur(d.price.value)}</span></dd></div>
        <div className="frow"><dt>Superficie declarada</dt><dd><span className={decArea ? 'val' : 'empty'}>{decArea ? m2(decArea) : 'Sin introducir'}</span></dd></div>
        <div className="frow"><dt>Superficie catastral construida</dt><dd><span className={catArea ? 'val' : 'empty'}>{catArea ? m2(catArea) : 'No disponible'}</span></dd></div>
        <div className="frow"><dt>Habitaciones</dt><dd><span className={d.rooms.value === null ? 'empty' : 'val'}>{d.rooms.value ?? 'Sin introducir'}</span></dd></div>
        {d.notes.value && <div className="frow"><dt>Notas</dt><dd><span className="val">{d.notes.value}</span></dd></div>}
      </dl>
      {mismatch && <p className="alert warn small">La superficie declarada difiere más de un 10 % de la catastral.</p>}
      {sel.sigpac?.value && <p className="muted">SIGPAC (uso agrícola declarado, no acredita clasificación urbanística): {sel.sigpac.value.use ?? 'sin uso'}{sel.sigpac.value.areaHa ? ` · ${sel.sigpac.value.areaHa} ha` : ''}.</p>}
    </Fold>

    <Fold id="land-caso" title="Caso de suelo" defaultOpen>
      <label>¿Qué quieres hacer con la finca?<select value={cur.caseOverride ?? 'auto'} onChange={(e) => upd({ caseOverride: e.target.value === 'auto' ? null : (e.target.value as LandCase) })}>
        <option value="auto">Automático (según Catastro)</option>{(Object.keys(CASE_LABEL) as LandCase[]).map((c) => <option key={c} value={c}>{CASE_LABEL[c]}</option>)}</select></label>
      {sel.classification.value === 'rustico' && !cur.caseOverride && <label className="check"><input type="checkbox" checked={cur.wantsToLive} onChange={(e) => upd({ wantsToLive: e.target.checked })} /> Quiero vivir en ella (cambio a residencial)</label>}
      <p><strong>{CASE_LABEL[kase]}</strong></p>
      <p className={`alert ${via.level === 'incierta' ? 'warning' : 'info'} small`}>{via.text}</p>
    </Fold>

    <Fold id="land-objetivo" title="¿Qué quieres hacer con este terreno?" defaultOpen>
      <label>Objetivo<select value={cur.objective ?? ''} onChange={(e) => { setDraft(null); upd({ objective: (e.target.value || null) as ObjectiveId | null }); }}>
        <option value="">Elige uno…</option>{OBJECTIVES.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select></label>
      {ana && <>
        <dl>
          <div className="frow"><dt>¿Se permite ese uso aquí?</dt><dd><span className="val">{VERDICT_LABEL[ana.use]}</span><span className={`badge ${VC[ana.use]}`}>{ana.use === 'NO_DETERMINADO' ? 'FALTA INFORMACIÓN' : 'CON CONDICIONES'}</span></dd></div>
          <div className="frow"><dt>¿Hace falta autorización?</dt><dd><span className="val">{ana.authorization === 'requiere' ? 'Sí, licencia o título del ayuntamiento' : 'No determinado'}</span></dd></div>
        </dl>
        <p className="alert info small">Si falta información, la respuesta es «no determinado»: nunca se entiende como permiso. Que se necesite licencia no significa que se vaya a conceder. Lo decide el ayuntamiento.</p>
        {ana.notes.map((n, i) => <p key={i} className="muted">{n}</p>)}
        <h3>Documentos que debes pedir</h3><ul>{ana.documents.map((d) => <li key={d}>{d}</li>)}</ul>
        <h3>Qué preguntar al ayuntamiento</h3><ul>{ana.questions.map((q) => <li key={q}>{q}</li>)}</ul>
        {ana.citationIds.length > 0 && <><h3>Fundamento jurídico</h3><ul className="cands">{ana.citationIds.map((id) => { const c = citation(id); return c ? <li key={id}><strong>{c.title}</strong> <span className={`badge ${c.verification === 'verificado' ? 'verified' : c.verification === 'no_verificado' ? 'not_queried' : 'pending'}`}>{VERIFICATION_LABEL[c.verification]}</span>
          <div className="muted">{c.issuer}. Publicada: {c.published ?? 'sin comprobar'}. Consultada: {c.consulted}. Ámbito: {c.scope}.</div><div className="muted">Comprobado: {c.checked}</div><div className="evid">Límites: {c.limits}</div>
          {c.sources.map((s) => <div key={s.url} className="evid"><a href={s.url} target="_blank" rel="noopener noreferrer">{s.kind === 'oficial' ? 'Fuente oficial' : 'Fuente secundaria'}</a>{s.note ? `: ${s.note}` : ''}</div>)}</li> : null; })}</ul></>}
        <button className="btn" onClick={makeDraft}>Preparar solicitud de información al ayuntamiento</button>
        {draft && <><p className="alert warn small">Borrador para que lo revises y lo presentes tú. INMUEBLEXUS no lo presenta ni simula ninguna respuesta del ayuntamiento.</p>
          <textarea readOnly rows={14} value={draft} style={{ width: '100%' }} />
          <button className="btn ghost" onClick={() => void navigator.clipboard.writeText(draft)}>Copiar</button> <button className="btn ghost" onClick={download}>Descargar .txt</button></>}
      </>}
    </Fold>

    <Fold id="land-comprobar" title="Qué hay que comprobar" defaultOpen>
      <ul className="cands">{rules.map((r) => <li key={r.id}><strong>{r.title}</strong> <span className={`badge ${BADGE[r.status]}`}>{LEGAL_STATUS_LABEL[r.status]}</span>
        <div className="muted">{r.text}</div><div className="evid">Fuente a consultar: {r.source}. {r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer">Abrir</a> : 'Sin enlace: aún no se ha leído la norma.'}</div></li>)}</ul>
    </Fold>

    <Fold id="land-pasos" title="Siguientes pasos, por orden">
      <ol>{steps.map((s) => <li key={s.id}>{s.label}</li>)}</ol>
    </Fold>

    {kase === 'rustica_explotacion'
      ? <Fold id="land-explotacion" title="Rentabilidad de la explotación">
        <p className="muted">Cálculo simple con tus cifras (sin impuestos sobre la renta, sin amortización, sin financiación). Vacío = desconocido, no cero.</p>
        <div className="grid2">
          <Num key={key('fp')} label="Precio de compra" unit="€" v={cur.farm.price} set={setFarm('price')} /><Num key={key('ft')} label="Impuesto de compra" unit="%" v={cur.farm.taxPct} set={setFarm('taxPct')} />
          <Num key={key('fc')} label="Gastos de cierre" unit="€" v={cur.farm.closing} set={setFarm('closing')} /><Num key={key('fi')} label="Inversión inicial (plantación, riego, maquinaria…)" unit="€" v={cur.farm.initialInvestment} set={setFarm('initialInvestment')} />
          <Num key={key('fr')} label="Ingresos anuales de la actividad" unit="€/año" v={cur.farm.annualRevenue} set={setFarm('annualRevenue')} /><Num key={key('fg')} label="Gastos anuales de la actividad" unit="€/año" v={cur.farm.annualCosts} set={setFarm('annualCosts')} />
          <Num key={key('fa')} label="Ayudas anuales (solo si las has comprobado)" unit="€/año" v={cur.farm.aidsPerYear} set={setFarm('aidsPerYear')} />
        </div>
        {farm.missing.length ? <p className="muted">Faltan: {farm.missing.join(', ')}.</p> : <dl>
          <div className="frow"><dt>Inversión total</dt><dd><span className="val">{eur(farm.invested!)}</span></dd></div>
          <div className="frow"><dt>Resultado anual</dt><dd><span className="val">{eur(farm.annualNet!)}</span></dd></div>
          <div className="frow"><dt>Rentabilidad simple</dt><dd><span className="val">{farm.grossYield === null ? '—' : `${(farm.grossYield * 100).toFixed(1)} %`}</span></dd></div>
          <div className="frow"><dt>Recuperación</dt><dd><span className="val">{farm.paybackYears === null ? 'No se recupera con estas cifras' : `${farm.paybackYears} años`}</span></dd></div>
        </dl>}
      </Fold>
      : <Fold id="land-inversion" title={<>{kase === 'rustica_vivienda' ? 'Inversión: de rústico a vivienda' : 'Inversión total'}</>}>
        <p className="muted">Todas las cifras son tuyas: aquí no hay precios por defecto. Pide presupuesto a técnicos, constructores y compañías. Vacío = sin estimar.</p>
        <div className="grid2">
          <Num key={key('p')} label="Precio de compra" unit="€" v={cur.conv.price ?? d.price.value} set={setConv('price')} /><Num key={key('t')} label="Impuesto de compra (ITP o IVA+AJD)" unit="%" v={cur.conv.taxPct} set={setConv('taxPct')} />
          <Num key={key('n')} label="Notaría" unit="€" v={cur.conv.notary} set={setConv('notary')} /><Num key={key('r')} label="Registro" unit="€" v={cur.conv.registry} set={setConv('registry')} />
          <Num key={key('g')} label="Gestoría" unit="€" v={cur.conv.gestoria} set={setConv('gestoria')} /><Num key={key('w')} label="Obra o reforma" unit="€" v={cur.conv.works} set={setConv('works')} />
          <Num key={key('f')} label="Proyecto técnico y dirección" unit="€" v={cur.conv.fees} set={setConv('fees')} /><Num key={key('l')} label="Licencias y tasas" unit="€" v={cur.conv.licences} set={setConv('licences')} />
          <Num key={key('u')} label="Acometidas y acceso" unit="€" v={cur.conv.utilities} set={setConv('utilities')} /><Num key={key('lg')} label="Legalización o regularización" unit="€" v={cur.conv.legalisation} set={setConv('legalisation')} />
          <Num key={key('o')} label="Otros" unit="€" v={cur.conv.other} set={setConv('other')} /><Num key={key('c')} label="Contingencia sobre obra y trámites" unit="%" v={cur.conv.contingencyPct} set={setConv('contingencyPct')} />
        </div>
        <dl>
          <div className="frow"><dt>{conv.complete ? 'Inversión total' : 'Suma de lo introducido'}</dt><dd><span className="val">{eur(conv.total ?? conv.known)}</span>{!conv.complete && <span className="badge pending">INCOMPLETA</span>}</dd></div>
        </dl>
        {!conv.complete && <p className="muted">Sin estimar: {conv.missing.join(', ')}. El total no es fiable hasta rellenarlo.</p>}
        {kase === 'rustica_vivienda' && <p className="alert warning small">Estas cifras solo tienen sentido si el ayuntamiento confirma por escrito que la vivienda es autorizable. Si no, el coste real puede ser el de una finca sin uso residencial.</p>}
      </Fold>}
  </>;
}
