// Pide a SIGPAC (WMS) una respuesta REAL de GetFeatureInfo sobre la capa de recintos y la guarda en muestras-fuentes/.
// No integra nada: sirve para ver qué atributos y formato devuelve. Uso: node scripts/probe-sigpac.mjs [lat] [lon]
// Sondeo del 19/12/2026: el servicio declara GetFeatureInfo en text/html y application/json (text/plain da ForbiddenFormat),
// con OnlineResource https://wms.mapa.gob.es/sigpac/ows. Falla a ratos con 502 Proxy Error: se reintenta.
import { mkdirSync, writeFileSync } from 'node:fs';
const BASES = ['https://wms.mapa.gob.es/sigpac/ows', 'https://wms.mapa.gob.es/sigpac/wms'];
const LAYER = 'AU.Sigpac:recinto';
const OUT = new URL('../muestras-fuentes/', import.meta.url); mkdirSync(OUT, { recursive: true });
const lat0 = Number(process.argv[2] ?? 43.2975), lon0 = Number(process.argv[3] ?? -7.6797);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// GET con reintentos solo ante 502/503/504 o error de red. Devuelve { status, text, intentos }.
async function get(url, intentos = 5) {
  let ultimo;
  for (let i = 1; i <= intentos; i++) {
    try {
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 30000);
      const r = await fetch(url, { headers: { 'User-Agent': 'inmueblexus-probe/1.0 (verificacion manual)' }, signal: ctl.signal }); clearTimeout(to);
      const text = await r.text(); ultimo = { status: r.status, text, intentos: i };
      if (![502, 503, 504].includes(r.status)) return ultimo;
    } catch (e) { ultimo = { status: 0, text: String(e?.cause?.code ?? e?.message ?? e), intentos: i }; }
    await sleep(2000 * i);
  }
  return ultimo;
}

const cap = await get(`${BASES[1]}?SERVICE=WMS&REQUEST=GetCapabilities`);
console.log(`GetCapabilities: HTTP ${cap.status} (intentos: ${cap.intentos})`);
const gfi = /<GetFeatureInfo>([\s\S]*?)<\/GetFeatureInfo>/.exec(cap.text)?.[1] ?? '';
const declarados = [...gfi.matchAll(/<Format>([^<]+)<\/Format>/g)].map((m) => m[1]);
console.log('Formatos GetFeatureInfo declarados:', declarados.join(' | ') || '(no se pudieron leer: uso application/json y text/html, los vistos el 19/12/2026)');
const formatos = declarados.length ? declarados.filter((f) => /json|html/.test(f)) : ['application/json', 'text/html'];
writeFileSync(new URL('sigpac-gfi-formatos.txt', OUT), declarados.join('\n'));

const d = 0.0005; let ok = 0, n = 0;
const puntos = [[0, 0], [0.01, 0], [-0.01, 0], [0, 0.01], [0, -0.01], [0.02, 0.02], [-0.02, -0.02]];
for (const [dy, dx] of puntos) {
  const lat = lat0 + dy, lon = lon0 + dx;
  for (const f of formatos) for (const base of BASES) {
    const q = new URLSearchParams({ SERVICE: 'WMS', VERSION: '1.3.0', REQUEST: 'GetFeatureInfo', LAYERS: LAYER, QUERY_LAYERS: LAYER, STYLES: '', CRS: 'EPSG:4326',
      BBOX: `${lat - d},${lon - d},${lat + d},${lon + d}`, WIDTH: '101', HEIGHT: '101', I: '50', J: '50', INFO_FORMAT: f, FEATURE_COUNT: '1' });
    const r = await get(`${base}?${q}`); n++;
    const tag = base.endsWith('/ows') ? 'ows' : 'wms';
    writeFileSync(new URL(`sigpac-gfi-${lat.toFixed(4)}_${lon.toFixed(4)}-${tag}-${f.replace(/[^a-z]+/gi, '_')}.txt`, OUT), r.text);
    const util = r.status === 200 && !/ServiceException/.test(r.text) && r.text.replace(/\s+/g, '').length > 60;
    if (util) ok++;
    console.log(`${r.status} ${tag} ${f} (${lat.toFixed(4)},${lon.toFixed(4)}) intentos=${r.intentos} ${r.text.length}B ${util ? 'CON CONTENIDO' : ''} ${r.text.slice(0, 140).replace(/\s+/g, ' ')}`);
  }
}
console.log(`\n${n} respuestas guardadas en muestras-fuentes/ (${ok} con contenido). Pega aquí esta salida.`);
