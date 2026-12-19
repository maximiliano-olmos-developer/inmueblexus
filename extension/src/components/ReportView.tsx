import { STATUS_LABEL } from '../core/evidence';
import { findDiscrepancies, type PropertyRecord } from '../core/property';
import { DD_STATE_LABEL, NOTA_SIMPLE_URL, dueDiligence } from '../core/dueDiligence';
import { SIGNAL_STATUS_LABEL } from '../core/listingSignals';
import { PORTAL_NAME } from '../core/portals';
import { getSource } from '../sources/registry';
import { eur, FieldRow, fmtDate, m2, osmLink, StatusBadge } from './Fields';

export const reportId = (p: PropertyRecord, version = 1) => `IMX-${p.id.replace(/-/g, '').slice(0, 8).toUpperCase()}-V${version}`;

export const LIMITATIONS = [
  'Este informe es una compilación automatizada de datos públicos y de datos aportados por el usuario. No constituye certificación ni dictamen jurídico, registral, urbanístico, técnico ni de valoración.',
  'Los datos catastrales descriptivos consultados no son una certificación del Catastro y no tienen validez legal por sí solos. No incluyen titularidad ni valor catastral.',
  'No se ha consultado el Registro de la Propiedad. No puede concluirse que el inmueble esté libre de cargas, gravámenes, embargos o deudas.',
  'No se ha consultado el planeamiento urbanístico ni se ha verificado la legalidad de las construcciones. La situación urbanística requiere consulta al ayuntamiento y, en su caso, a un técnico competente.',
  'Los datos declarados por el usuario no han sido verificados. Las diferencias detectadas son indicios pendientes de confirmación.',
];

export function ReportView({ property: p, issuedAt, version = 1 }: { property: PropertyRecord; issuedAt: string; version?: number }) {
  const disc = findDiscrepancies(p);
  const dd = dueDiligence(p.checklist, p.signals);
  const signals = Array.isArray(p.signals) ? p.signals : [];
  const coords = p.coordinates.value;
  const sourcesUsed = [...new Set(p.queries.map((q) => q.sourceId))];
  return (
    <article className="report">
      <header className="cover">
        <p className="brand">INMUEBLEXUS</p>
        <h1>Property Intelligence Report</h1>
        <p className="tier">Informe Básico</p>
        <dl className="meta">
          <div><dt>Identificador</dt><dd>{reportId(p, version)}</dd></div>
          <div><dt>Fecha de emisión</dt><dd>{fmtDate(issuedAt)}</dd></div>
          <div><dt>Versión</dt><dd>{version}</dd></div>
        </dl>
        <p className="muted">{p.address.value ?? 'Dirección no disponible'}{p.municipality.value ? `, ${p.municipality.value}` : ''}</p>
      </header>

      <section><h2>1. Identificación del inmueble</h2>
        <dl>
          <FieldRow label="Referencia catastral" field={p.rc} />
          <FieldRow label="Clase" field={p.classification} format={(v) => (v === 'urbano' ? 'Urbano' : 'Rústico')} />
          <FieldRow label="Dirección" field={p.address} />
          <FieldRow label="Municipio" field={p.municipality} />
          <FieldRow label="Provincia" field={p.province} />
          <FieldRow label="Código postal" field={p.postalCode} />
          {p.listing.url && <div className="frow"><dt>Anuncio de origen</dt><dd><span className="val">{p.listing.portal ? PORTAL_NAME[p.listing.portal] : 'Portal'}: {p.listing.url}</span><StatusBadge status="declared" /></dd></div>}
        </dl>
      </section>

      <section><h2>2. Datos catastrales</h2>
        <dl>
          <FieldRow label="Uso principal" field={p.use} />
          <FieldRow label="Superficie construida" field={p.builtAreaM2} format={m2} />
          <FieldRow label="Año de antigüedad" field={p.year} />
        </dl>
      </section>

      <section><h2>3. Ubicación</h2>
        <dl><FieldRow label="Coordenadas (WGS84)" field={p.coordinates} format={(c) => `${c.lat.toFixed(6)}, ${c.lon.toFixed(6)}`} /></dl>
        {coords && <p><a href={osmLink(coords.lat, coords.lon)}>Ver ubicación en OpenStreetMap</a></p>}
        <p className="muted">Mapas, ortofotos y contorno de la parcela: no consultados en esta versión del informe.</p>
      </section>

      <section><h2>4. Datos del anuncio declarados por el usuario</h2>
        <dl>
          <FieldRow label="Precio" field={p.declared.price} format={eur} />
          <FieldRow label="Superficie declarada" field={p.declared.areaM2} format={m2} />
          <FieldRow label="Habitaciones" field={p.declared.rooms} />
          <FieldRow label="Notas" field={p.declared.notes} />
        </dl>
      </section>

      <section><h2>5. Discrepancias e indicios</h2>
        {disc.length === 0 ? <p className="muted">No se han detectado discrepancias con los datos disponibles. Esto no garantiza que no existan.</p>
          : disc.map((d) => <div key={d.id} className={`alert ${d.severity}`}><strong>{d.title}</strong><p>{d.detail}</p><StatusBadge status="pending" /></div>)}
      </section>

      <section><h2>6. Información no consultada</h2>
        <table><thead><tr><th>Ámbito</th><th>Estado</th></tr></thead><tbody>
          {['Información registral (titularidad, hipotecas, embargos)', 'Deudas e IBI', 'Deuda de comunidad', 'Situación urbanística y planeamiento', 'Expedientes de disciplina urbanística', 'Afecciones ambientales y territoriales', 'Valoración de mercado']
            .map((t) => <tr key={t}><td>{t}</td><td><StatusBadge status="not_queried" /></td></tr>)}
        </tbody></table>
      </section>

      <section><h2>7. Documentación y due diligence</h2>
        {signals.length > 0 && <><p className="muted">Indicios en el texto del anuncio ({SIGNAL_STATUS_LABEL}). No prueban titularidad, cargas ni herencia.</p>
          <ul>{signals.map((x) => <li key={x.kind}>{x.label}: «{x.phrases.join('», «')}»</li>)}</ul></>}
        <table><thead><tr><th>Documento o comprobación</th><th>Estado</th></tr></thead><tbody>
          {dd.map((c) => <tr key={c.id}><td>{c.label}{c.reasons.map((r, i) => <div key={i} className="evid">{r}</div>)}</td><td>{DD_STATE_LABEL[c.state]}</td></tr>)}
        </tbody></table>
        <p className="muted">VERIFICADO = el usuario indica que dispone del documento; el informe no lo ha revisado. La nota simple se solicita en {NOTA_SIMPLE_URL}.</p>
      </section>

      <section><h2>8. Fuentes consultadas</h2>
        {p.queries.length === 0 ? <p className="muted">No se consultó ninguna fuente.</p> : (
          <table><thead><tr><th>Fuente</th><th>Fecha de consulta</th><th>Resultado</th></tr></thead><tbody>
            {p.queries.map((q, i) => <tr key={i}><td>{getSource(q.sourceId)?.name ?? q.sourceId}<br /><span className="evid">{q.url}</span></td><td>{fmtDate(q.at)}</td><td>{q.ok ? 'Correcto' : `Sin datos (${q.error ?? 'error'})`}</td></tr>)}
          </tbody></table>)}
        {sourcesUsed.map((id) => { const s = getSource(id); return s ? <p key={id} className="muted">{s.name}. {s.organization}. Documentación: {s.docsUrl}</p> : null; })}
        <p className="muted">Leyenda de estados: {Object.values(STATUS_LABEL).join(' · ')}.</p>
      </section>

      <section><h2>9. Limitaciones del informe</h2><ul>{LIMITATIONS.map((l) => <li key={l}>{l}</li>)}</ul></section>
    </article>
  );
}
