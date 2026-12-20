// Pestaña «Buscar»: botones que abren los portales de búsqueda en una pestaña nueva. Son enlaces, no conectores.
import { portalsByGroup } from '../core/portalLinks';
import { UniverseGallery } from './Universe';
import { Fold } from './Fold';

export function PortalsView() {
  const groups = portalsByGroup();
  return <>
    <section className="card glass"><h2>Buscar inmuebles</h2>
      <p className="muted">Abre el portal que quieras en una pestaña nueva. Cuando tengas un anuncio delante, vuelve a <strong>Analizar</strong> y pulsa «Usar la pestaña actual».</p>
    </section>
    {groups.map((g, i) => <Fold key={g.group} id={`buscar-${g.group}`} title={g.label} defaultOpen={i === 0}>
      <div className="portals">
        {g.items.map((p) => <a key={p.id} className="btn ghost portal" href={p.url} target="_blank" rel="noopener noreferrer" aria-label={`${p.name} (se abre en una pestaña nueva)`}>{p.name} <span aria-hidden="true">↗</span></a>)}
      </div>
      {g.items.some((p) => p.note) && <ul className="portal-notes">{g.items.filter((p) => p.note).map((p) => <li key={p.id} className="muted small"><strong>{p.name}:</strong> {p.note}</li>)}</ul>}
      {g.group === 'entidades' && <p className="muted small">De estos portales solo se abre el enlace: INMUEBLEXUS todavía no lee su contenido y no hay acuerdo ni relación con las entidades. Un anuncio solo figura como bancario si aportas evidencia.</p>}
      {g.group !== 'entidades' && <p className="muted small">INMUEBLEXUS sabe analizar un anuncio abierto de {g.items.map((p) => p.name).join(', ')}.</p>}
    </Fold>)}
    <Fold id="buscar-universo" title="Universo INMUEBLEXUS"><UniverseGallery /></Fold>
    <p className="muted small">Los enlaces abren la web principal de cada portal sin enviar datos desde INMUEBLEXUS. Los nombres y marcas pertenecen a sus titulares.</p>
  </>;
}
