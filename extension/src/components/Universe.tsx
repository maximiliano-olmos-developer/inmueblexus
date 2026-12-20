// Universo visual de INMUEBLEXUS: reparto de personajes y escenas de la sala de subastas (ilustraciones de marca, optimizadas, locales).
// Son personajes ficticios: no representan a ninguna persona ni entidad real. Las imágenes viven en public/universo/.
export type SceneId = 'puja' | 'portatil';
const SCENES: Record<SceneId, { alt: string }> = {
  puja: { alt: 'Sala de subastas ilustrada: la capibara de INMUEBLEXUS levanta la paleta junto al búho con el martillo, mientras dos cerdos con traje la miran sorprendidos y dos ratas con maletín observan.' },
  portatil: { alt: 'Sala de subastas ilustrada: la capibara de INMUEBLEXUS revisa un portátil sobre una mesa pequeña, con dos cerdos con traje, el búho en el estrado y dos ratas con maletín al fondo.' },
};
export const CAST_ALT = 'Hoja de personajes de INMUEBLEXUS: dos cerdos con traje, una rata con traje y maletín, una rata con traje y cartera, y un búho con traje.';
export const FICTION_NOTE = 'Ilustraciones de marca con personajes ficticios. No representan a ninguna persona ni entidad real ni muestran subastas reales.';
const sceneSrc = (id: SceneId, w: 360 | 720) => `./universo/escena-${id}-${w}.webp`;

export function UniverseScene({ id, maxWidth = 220 }: { id: SceneId; maxWidth?: number }) {
  return <img className="scene" src={sceneSrc(id, 360)} srcSet={`${sceneSrc(id, 360)} 360w, ${sceneSrc(id, 720)} 720w`} sizes={`${maxWidth}px`} width={360} height={645} alt={SCENES[id].alt} loading="lazy" decoding="async" style={{ width: '100%', maxWidth, height: 'auto' }} />;
}
export function UniverseCast() {
  return <img className="scene cast" src="./universo/reparto-480.webp" srcSet="./universo/reparto-480.webp 480w, ./universo/reparto-960.webp 960w" sizes="(max-width: 480px) 100vw, 480px" width={960} height={536} alt={CAST_ALT} loading="lazy" decoding="async" style={{ width: '100%', height: 'auto' }} />;
}
export function UniverseGallery() {
  return <div className="universe">
    <UniverseCast />
    <div className="scenes"><UniverseScene id="puja" maxWidth={170} /><UniverseScene id="portatil" maxWidth={170} /></div>
    <p className="muted small">{FICTION_NOTE}</p>
  </div>;
}

/** Fondo del panel: la escena de la subasta detrás del contenido, con un velo para que el texto siga legible. Decorativo (aria-hidden), no recibe clics y no ocupa espacio. */
export function UniverseBackdrop({ strong = false }: { strong?: boolean }) {
  return <div className={`uni-bg${strong ? ' strong' : ''}`} aria-hidden="true" style={{ backgroundImage: `url(${sceneSrc('puja', 720)})` }} />;
}
