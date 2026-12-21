import '@fontsource-variable/manrope';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/600.css';
import '../theme.css';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { eur, fmtDate, m2 } from '../components/Fields';
import { getReport, type ReportPayload } from '../core/investStore';
import type { Analysis } from '../core/analyst';
import type { Opportunity } from '../core/opportunity';
import type { RadarAsset } from '../core/radar';
import { CATEGORY_LABEL, ORIGIN_LABEL } from '../core/radar';
import type { MarketStats } from '../core/market';
import type { PropertyRecord } from '../core/property';
import { osmLink } from '../components/Fields';

const pc = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `${(v * 100).toFixed(1)} %`);
const LIM = ['Informe automatizado con datos públicos y supuestos del usuario. No es una tasación oficial ni asesoramiento financiero, jurídico o fiscal.', 'No se ha consultado el Registro de la Propiedad: cargas, titularidad, embargos y ocupación no están comprobados.', 'Los datos catastrales descriptivos no son una certificación y no incluyen titularidad.', 'Los resultados dependen de los supuestos introducidos; no son previsiones.'];

function Investment({ d, at }: { d: { property: PropertyRecord; asset: RadarAsset; analysis: Analysis; opportunity: Opportunity; inputs: Record<string, number | null>; comparables: { ppm: number | null; n: number; scope: string } }; at: string }) {
  const { asset: a, analysis: an, opportunity: o, property: p } = d; let n = 0; const h = (t: string) => `${++n}. ${t}`;
  return <article className="report">
    <section className="cover"><p className="brand">INMUEBLEXUS</p><h1>Informe de inversión</h1><p>{a.address ?? a.municipality ?? 'Inmueble'}</p><dl className="meta"><div><dt>Emitido</dt><dd>{fmtDate(at)}</dd></div><div><dt>Procedencia</dt><dd>{ORIGIN_LABEL[a.origin]}</dd></div></dl></section>
    <section><h2>{h('Datos del inmueble')}</h2><table><tbody>
      <tr><th>Dirección</th><td>{a.address ?? '—'} · {a.municipality ?? '—'} {a.province ?? ''} {a.postalCode ?? ''}</td></tr><tr><th>Referencia catastral</th><td>{a.rc ?? '—'}{a.rcEstimated ? ' (estimada: sin confirmar)' : ''}</td></tr>
      <tr><th>Tipo</th><td>{CATEGORY_LABEL[a.category]}</td></tr><tr><th>Superficie</th><td>{a.areaM2 ? m2(a.areaM2) : '—'}</td></tr><tr><th>Precio</th><td>{a.price ? eur(a.price) : '—'} ({an.pricePerM2.toFixed(0)} €/m²)</td></tr>
      <tr><th>Fuente</th><td>{a.sourceName}{a.sourceUrl ? ` · ${a.sourceUrl}` : ''} · consulta {fmtDate(a.consultedAt)}</td></tr><tr><th>Ubicación</th><td>{a.lat !== null ? <a href={osmLink(a.lat, a.lon!)}>{a.lat.toFixed(5)}, {a.lon!.toFixed(5)}</a> : '—'}</td></tr></tbody></table></section>
    <section><h2>{h('Mercado y comparables')}</h2><p>Comparables en la muestra del usuario: {d.comparables.n} ({d.comparables.scope}). €/m² de referencia: {d.inputs.marketPpm ?? d.comparables.ppm ? `${Math.round((d.inputs.marketPpm ?? d.comparables.ppm)!)} €/m²` : 'no disponible'}. Valor estimado: {an.estimatedValue ? eur(an.estimatedValue) : '—'}{an.marketDiscount !== null ? ` (${(an.marketDiscount * 100).toFixed(0)} % ${an.marketDiscount >= 0 ? 'por debajo' : 'por encima'} de la referencia)` : ''}.</p></section>
    <section><h2>{h('Costes de adquisición y reforma')}</h2><p>Compra con gastos: {an.acquisitionTotal ? eur(an.acquisitionTotal) : '—'} (gastos {an.closingCosts ? eur(an.closingCosts) : '—'}). Reforma introducida: {d.inputs.reform ? eur(d.inputs.reform) : '—'} con contingencia del {d.inputs.reformContingencyPct ?? '—'} %.</p></section>
    <section><h2>{h('Escenarios')}</h2><table><thead><tr><th /><th>Conservador</th><th>Realista</th><th>Optimista</th></tr></thead><tbody>
      <tr><th>Inversión total</th>{an.scenarios.map((s) => <td key={s.def.id}>{s.totalInvestment ? eur(s.totalInvestment) : '—'}</td>)}</tr><tr><th>Reventa</th>{an.scenarios.map((s) => <td key={s.def.id}>{s.salePrice ? eur(s.salePrice) : '—'}</td>)}</tr>
      <tr><th>Beneficio neto reventa</th>{an.scenarios.map((s) => <td key={s.def.id}>{s.flip ? eur(s.flip.netProfit) : '—'}</td>)}</tr><tr><th>Rentab. neta alquiler</th>{an.scenarios.map((s) => <td key={s.def.id}>{pc(s.rental?.netYield)}</td>)}</tr><tr><th>Cash flow anual</th>{an.scenarios.map((s) => <td key={s.def.id}>{s.rental ? eur(s.rental.cashFlow) : '—'}</td>)}</tr>
      <tr><th>Hipótesis</th>{an.scenarios.map((s) => <td key={s.def.id}>{s.assumptions.join('; ')}</td>)}</tr></tbody></table></section>
    <section><h2>{h('Puntuación de oportunidad')}</h2><p><strong>{o.total.toFixed(0)}/100</strong> · {o.grade} · datos evaluados {Math.round(o.completeness * 100)} %</p><ul>{o.parts.map((x) => <li key={x.criterion}>{x.label}: {x.points}/{x.max} — {x.reason}</li>)}</ul></section>
    <section><h2>{h('Riesgos')}</h2>{an.risks.length ? <ul>{an.risks.map((r) => <li key={r}>{r}</li>)}</ul> : <p>No se han identificado riesgos con los datos disponibles. Esto no equivale a ausencia de riesgo.</p>}</section>
    <section><h2>{h('Datos pendientes de verificar')}</h2><ul>{[...an.missing, ...p.checklist.filter((c) => !c.done).map((c) => `Documento: ${c.label}`)].map((m) => <li key={m}>{m}</li>)}</ul></section>
    <section><h2>{h('Limitaciones')}</h2><ul>{LIM.map((l) => <li key={l}>{l}</li>)}</ul></section>
  </article>;
}
function Stats({ s }: { s: MarketStats }) {
  return <article className="report"><section className="cover"><p className="brand">INMUEBLEXUS</p><h1>Market Intelligence</h1><p>{s.scope}</p><dl className="meta"><div><dt>Generado</dt><dd>{fmtDate(s.generatedAt)}</dd></div><div><dt>Muestra</dt><dd>{s.coverage.sampleSize} inmuebles</dd></div></dl></section>
    <section><h2>Cobertura</h2><p>{s.coverage.caveat}</p><p>Fuentes: {s.coverage.sources.join(', ') || 'ninguna'}. Con precio: {s.coverage.withPrice}; con precio y superficie: {s.coverage.withPriceAndArea}.</p></section>
    <section><h2>Indicadores</h2><table><tbody><tr><th>Precio anunciado (media / mediana)</th><td>{s.listedPrice.mean ? `${eur(s.listedPrice.mean)} / ${eur(s.listedPrice.median!)}` : '—'} (n={s.listedPrice.n})</td></tr><tr><th>€/m² (media / mediana)</th><td>{s.pricePerM2.mean ? `${Math.round(s.pricePerM2.mean)} / ${Math.round(s.pricePerM2.median!)}` : '—'} (n={s.pricePerM2.n})</td></tr><tr><th>Superficie media</th><td>{s.areaM2.mean ? m2(Math.round(s.areaM2.mean)) : '—'}</td></tr></tbody></table></section>
    <section><h2>Distribución</h2><table><tbody>{[...s.byCategory, ...s.byOrigin, ...s.bySeller].map((d) => <tr key={d.key + d.label}><th>{d.label}</th><td>{d.count}</td></tr>)}</tbody></table></section></article>;
}
function App() {
  const [r, setR] = useState<ReportPayload | null | undefined>(undefined); const [issuedAt] = useState(() => new Date().toISOString());
  useEffect(() => { void getReport(new URLSearchParams(location.search).get('r') ?? '').then(setR); }, []);
  if (r === undefined) return null;
  if (r === null) return <main className="page"><p className="alert warn">No se encontró el informe. Vuelve al panel y genéralo de nuevo.</p></main>;
  return <><div className="toolbar no-print"><button className="btn" onClick={() => window.print()}>Descargar PDF (guardar como PDF en el diálogo de impresión)</button></div>
    {r.kind === 'investment' ? <Investment d={r.data as never} at={issuedAt} /> : <Stats s={r.data as MarketStats} />}</>;
}
createRoot(document.getElementById('root')!).render(<App />);
