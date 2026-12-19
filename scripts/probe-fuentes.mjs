// Sondea endpoints candidatos de fuentes públicas y guarda la respuesta REAL en muestras-fuentes/.
// No integra nada: solo recoge evidencia (estado HTTP, tipo de contenido, cabecera CORS, tamaño y muestra del cuerpo).
// Las URL son HIPÓTESIS a validar (origen: catálogos de terceros), no hechos. Uso: node scripts/probe-fuentes.mjs [id ...]
import { mkdirSync, writeFileSync } from 'node:fs';
const OUT = new URL('../muestras-fuentes/', import.meta.url);
const WMS = (u) => `${u}${u.includes('?') ? '&' : '?'}SERVICE=WMS&REQUEST=GetCapabilities`;
const hoy = new Date(); const d8 = new Date(hoy.getTime() - 86400000).toISOString().slice(0, 10).replace(/-/g, '');
const T = [
  { id: 'ign-pnoa-wms', url: WMS('https://www.ign.es/wms-inspire/pnoa-ma'), doc: 'https://www.ign.es/web/ign/portal/ide-area-nodo-ide-ign' },
  { id: 'ign-api-features', url: 'https://api-features.ign.es/collections?f=json', doc: 'https://api-features.ign.es' },
  { id: 'cnig-api-features-idee', url: 'https://api-features.idee.es/collections?f=json', doc: 'https://api-features.idee.es' },
  { id: 'sigpac-wms-mapa', url: WMS('https://wms.mapa.gob.es/sigpac/wms'), doc: 'https://www.mapa.gob.es/es/agricultura/temas/sistema-de-informacion-geografica-de-parcelas-agricolas-sigpac-/' },
  { id: 'sigpac-wms-hubcloud', url: WMS('https://sigpac-hubcloud.es/wms'), doc: 'https://www.mapa.gob.es/es/agricultura/temas/sistema-de-informacion-geografica-de-parcelas-agricolas-sigpac-/' },
  { id: 'ine-operaciones', url: 'https://servicios.ine.es/wstempus/js/ES/OPERACIONES_DISPONIBLES', doc: 'https://www.ine.es/dyngs/DataLab/manual.html?cid=45' },
  { id: 'boe-sumario', url: `https://www.boe.es/datosabiertos/api/boe/sumario/${d8}`, headers: { Accept: 'application/json' }, doc: 'https://www.boe.es/datosabiertos/' },
  { id: 'boe-legislacion', url: 'https://www.boe.es/datosabiertos/api/legislacion-consolidada?limit=1', headers: { Accept: 'application/json' }, doc: 'https://www.boe.es/datosabiertos/' },
  { id: 'catastro-inspire-wfs', url: 'https://ovc.catastro.meh.es/INSPIRE/wfsCP.aspx?service=wfs&version=2&request=GetCapabilities', doc: 'https://ovc.catastro.meh.es/INSPIRE/' },
  { id: 'cartociudad-wfs', url: 'https://www.cartociudad.es/wfs-comunidad/services?service=WFS&request=GetCapabilities', doc: 'https://www.cartociudad.es/' },
  { id: 'aemet-sin-clave', url: 'https://opendata.aemet.es/opendata/api/valores/climatologicos/inventarioestaciones/todasestaciones', doc: 'https://opendata.aemet.es/' },
];
const pick = process.argv.slice(2); const lista = pick.length ? T.filter((t) => pick.includes(t.id)) : T;
mkdirSync(OUT, { recursive: true });
const resumen = [];
for (const t of lista) {
  const r = { id: t.id, url: t.url, doc: t.doc, fecha: new Date().toISOString() };
  try {
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 20000);
    const res = await fetch(t.url, { headers: { 'User-Agent': 'inmueblexus-probe/1.0 (verificacion manual)', ...(t.headers ?? {}) }, signal: ctl.signal }); clearTimeout(to);
    const body = await res.text();
    Object.assign(r, { status: res.status, contentType: res.headers.get('content-type'), cors: res.headers.get('access-control-allow-origin'), bytes: body.length, inicio: body.slice(0, 300).replace(/\s+/g, ' ') });
    writeFileSync(new URL(`${t.id}.txt`, OUT), body.slice(0, 200000));
  } catch (e) { r.error = String(e?.cause?.code ?? e?.message ?? e); }
  resumen.push(r);
  console.log(`${r.error ? 'ERROR' : r.status}  ${t.id}  ${r.contentType ?? ''}  cors=${r.cors ?? '-'}  ${r.bytes ?? ''}B${r.error ? '  ' + r.error : ''}`);
}
writeFileSync(new URL('resumen.json', OUT), JSON.stringify(resumen, null, 2));
console.log('\nGuardado en muestras-fuentes/. Pega aquí la salida de arriba y, si puedes, resumen.json.');
