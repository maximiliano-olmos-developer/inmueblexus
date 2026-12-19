// Recoge evidencia REAL para el resolutor catastral: capabilities y consultas guardadas en muestras-fuentes/inspire-*.txt.
// No integra nada. Las URL de BU/AD y los parámetros de GetFeature son HIPÓTESIS: lo que el servicio conteste (o el error) es el dato.
// Uso: node scripts/probe-inspire.mjs   (tarda 1-3 min; reintenta ante 5xx)
import { mkdirSync, writeFileSync } from 'node:fs';
const OUT = new URL('../muestras-fuentes/', import.meta.url); mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CAT = 'https://ovc.catastro.meh.es';
const WFS = { CP: `${CAT}/INSPIRE/wfsCP.aspx`, BU: `${CAT}/INSPIRE/wfsBU.aspx`, AD: `${CAT}/INSPIRE/wfsAD.aspx` };
const RCCOOR = `${CAT}/ovcservweb/OVCSWLocalizacionRC/OVCCoordenadas.asmx/Consulta_RCCOOR`;
const DNPRC = `${CAT}/ovcservweb/OVCSWLocalizacionRC/OVCCallejero.asmx/Consulta_DNPRC`;
const PUNTOS = [
  { id: 'vilalba-rural', lat: 43.2975, lon: -7.6797 },
  { id: 'madrid-centro', lat: 40.4168, lon: -3.7038 },
  { id: 'arrecife-aprox', lat: 28.9630, lon: -13.5477 }, // Canarias (zona 28N): punto aproximado del centro, no una dirección concreta
];
const resumen = [];

async function get(url, intentos = 3) {
  let r;
  for (let i = 1; i <= intentos; i++) {
    try {
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 40000);
      const res = await fetch(url, { headers: { 'User-Agent': 'inmueblexus-probe/1.0 (verificacion manual)' }, signal: ctl.signal }); clearTimeout(to);
      r = { status: res.status, type: res.headers.get('content-type'), cors: res.headers.get('access-control-allow-origin'), body: await res.text(), intentos: i };
      if (r.status < 500) return r;
    } catch (e) { r = { status: 0, type: null, cors: null, body: String(e?.cause?.code ?? e?.message ?? e), intentos: i }; }
    await sleep(2000 * i);
  }
  return r;
}
async function paso(nombre, url) {
  const r = await get(url); writeFileSync(new URL(`inspire-${nombre}.txt`, OUT), r.body);
  const feat = (r.body.match(/<cp:CadastralParcel\b|<bu-base:Building\b|<bu-ext2d:Building\b|<ad:Address\b/g) ?? []).length;
  const ref = [...r.body.matchAll(/nationalCadastralReference>\s*([^<\s]+)/g)].map((m) => m[1]).slice(0, 5);
  const linea = `${String(r.status).padEnd(3)} ${nombre.padEnd(34)} ${String(r.body.length).padStart(7)}B intentos=${r.intentos} cors=${r.cors ?? '-'} feat=${feat}${ref.length ? ' refs=' + ref.join(',') : ''} | ${r.body.slice(0, 110).replace(/\s+/g, ' ')}`;
  console.log(linea); resumen.push(linea); return r;
}

// 1) Capabilities completos y consultas almacenadas de cada servicio (para ver tipos, CRS, límites y parámetros reales)
for (const [k, u] of Object.entries(WFS)) {
  await paso(`${k}-capabilities`, `${u}?service=wfs&version=2.0.0&request=GetCapabilities`);
  await paso(`${k}-storedqueries`, `${u}?service=wfs&version=2.0.0&request=DescribeStoredQueries`);
}

// 2) Por cada punto: referencia catastral por coordenadas (RCCOOR), unidades de esa parcela (DNPRC, 14 caracteres) y geometría INSPIRE
for (const p of PUNTOS) {
  const rc = await paso(`${p.id}-rccoor`, `${RCCOOR}?SRS=EPSG:4326&Coordenada_X=${p.lon.toFixed(7)}&Coordenada_Y=${p.lat.toFixed(7)}`);
  const pc = (t) => rc.body.match(new RegExp(`<${t}>\\s*([^<]*?)\\s*</${t}>`, 'i'))?.[1] ?? '';
  const rc14 = (pc('pc1') + pc('pc2')).replace(/\s/g, '');
  if (rc14.length === 14) await paso(`${p.id}-dnprc-${rc14}`, `${DNPRC}?Provincia=&Municipio=&RC=${rc14}`);
  else console.log(`   (sin RC14 para ${p.id}: RCCOOR no devolvió referencia de 14 caracteres)`);
  const d = 0.0003; // ~30 m
  const bbox4326 = `${p.lat - d},${p.lon - d},${p.lat + d},${p.lon + d},urn:ogc:def:crs:EPSG::4326`;
  for (const [k, tipo] of [['CP', 'cp:CadastralParcel'], ['BU', 'bu-core2d:Building'], ['AD', 'ad:Address']]) {
    await paso(`${p.id}-${k}-bbox-generico`, `${WFS[k]}?service=wfs&version=2.0.0&request=GetFeature&typenames=${encodeURIComponent(tipo)}&bbox=${bbox4326}&count=5`);
  }
  if (rc14.length === 14) await paso(`${p.id}-CP-refcat-${rc14}`, `${WFS.CP}?service=wfs&version=2.0.0&request=GetFeature&STOREDQUERY_ID=GetParcel&refcat=${rc14}`);
}

// 3) CartoCiudad: geocodificación de dirección y de coordenada (el sondeo anterior de su WFS dio 404; este es el geocoder que ya usa la extensión)
await paso('cartociudad-candidates', 'https://www.cartociudad.es/geocoder/api/geocoder/candidates?q=Puerta%20del%20Sol%201%20Madrid&limit=3');
await paso('cartociudad-reverse', 'https://www.cartociudad.es/geocoder/api/geocoder/reverseGeocode?lon=-3.7038&lat=40.4168');

writeFileSync(new URL('inspire-RESUMEN.txt', OUT), resumen.join('\n'));
console.log(`\n${resumen.length} respuestas guardadas en muestras-fuentes/inspire-*.txt. Sube la carpeta o pega esta salida.`);
