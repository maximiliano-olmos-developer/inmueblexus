// Mascota de INMUEBLEXUS (CAPYBARA_BRAND_ASSETS). Usa las imágenes originales aportadas por el propietario, optimizadas sin deformar ni recortar.
// Uso puntual: estados vacíos y avisos. No debe tapar controles, mapas ni datos.
export type CapyVariant = 'llave' | 'puja' | 'puja-extasiado';
export const CAPY_ALT: Record<CapyVariant, string> = {
  llave: 'Capibara de INMUEBLEXUS con chaleco azul sosteniendo una llave naranja con forma de casa',
  puja: 'Capibara de INMUEBLEXUS con el cartel «PUJO», con gesto sereno',
  'puja-extasiado': 'Capibara de INMUEBLEXUS con el cartel «PUJO», muy contento',
};
export const capySrc = (v: CapyVariant, w: 240 | 480 = 240) => `./mascot/capibara-${v}-${w}.webp`;

export function Capybara({ variant = 'llave', size = 96, message }: { variant?: CapyVariant; size?: number; message?: string }) {
  return (
    <figure className="capy" style={{ margin: '8px 0', display: 'flex', alignItems: 'center', gap: 12 }}>
      <img src={capySrc(variant)} srcSet={`${capySrc(variant, 240)} 240w, ${capySrc(variant, 480)} 480w`} sizes={`${size}px`} width={size} height={size} alt={CAPY_ALT[variant]} loading="lazy" decoding="async" style={{ flex: 'none', objectFit: 'contain', borderRadius: 12 }} />
      {message && <figcaption className="muted">{message}</figcaption>}
    </figure>
  );
}
