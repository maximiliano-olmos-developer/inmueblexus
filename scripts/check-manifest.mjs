// Falla si el manifest se sale de lo declarado en la política de privacidad y la ficha de la tienda.
import { readFileSync } from 'node:fs';
const path = process.argv[2] ?? 'extension/public/manifest.json';
const m = JSON.parse(readFileSync(path, 'utf8')); const errors = [];
if (m.manifest_version !== 3) errors.push('manifest_version debe ser 3');
const perms = [...(m.permissions ?? [])].sort().join(',');
if (perms !== 'activeTab,scripting,sidePanel,storage') errors.push(`permissions inesperados: ${perms}`);
if (m.host_permissions?.length) errors.push('no debe haber host_permissions (solo opcionales)');
if (m.content_scripts) errors.push('no debe haber content_scripts');
const expectedOpt = ['https://ovc.catastro.meh.es/*', 'https://*.idealista.com/*', 'https://*.idealista.pt/*', 'https://*.idealista.it/*', 'https://*.fotocasa.es/*', 'https://*.habitaclia.com/*', 'https://*.pisos.com/*', 'https://www.cartociudad.es/*', 'https://subastas.boe.es/*', 'https://www.boe.es/*', 'https://wms.mapa.gob.es/*'].sort().join(',');
const opt = [...(m.optional_host_permissions ?? [])].sort().join(',');
if (opt !== expectedOpt) errors.push(`optional_host_permissions inesperados: ${opt}`);
if (!/script-src 'self'/.test(m.content_security_policy?.extension_pages ?? '')) errors.push("CSP debe fijar script-src 'self'");
for (const k of ['16', '32', '48', '128']) if (!m.icons?.[k]) errors.push(`falta icono ${k}`);
// La tienda rechaza el paquete si encuentra más de un archivo llamado manifest.json (en cualquier carpeta).
import { readdirSync } from 'node:fs'; import { dirname, join } from 'node:path';
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const root = dirname(path); const dupes = walk(root).filter((f) => /(^|[\\/])manifest\.json$/i.test(f));
if (dupes.length > 1) errors.push(`más de un manifest.json en el paquete: ${dupes.join(', ')}`);
if (errors.length) { console.error('MANIFEST NO VÁLIDO:\n- ' + errors.join('\n- ')); process.exit(1); }
console.log(`Manifest OK: v${m.version}, permisos=${perms}, opcionales=${opt}`);
