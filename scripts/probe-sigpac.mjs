// Pide a SIGPAC (WMS) una respuesta REAL de GetFeatureInfo sobre la capa de recintos y la guarda en muestras-fuentes/.
// No integra nada: sirve para ver qué atributos y formato devuelve. Uso: node scripts/probe-sigpac.mjs [lat] [lon]
// Por defecto prueba una cuadrícula alrededor de Vilalba (Lugo); si el punto cae en suelo urbano no habrá recinto: prueba otro.
import { mkdirSync, writeFileSync } from 'node:fs';
const BASE = 'https://wms.mapa.gob.es/sigpac/wms'; const LAYER = 'AU.Sigpac:recinto';
const OUT = new URL('../muestras-fuentes/', import.meta.url); mkdirSync(OUT, { recursive: true });
const lat0 = Number(process.argv[2] ?? 43.2975), lon0 = Number(process.argv[3] ?? -7.6797);
const cap = await (await fetch(`${BASE}?SERVICE=WMS&REQUEST=GetCapabilities`)).text();
const gfi = /<GetFeatureInfo>([\s\S]*?)<\/GetFeatureInfo>/.exec(cap)?.[1] ?? '';
const formatos = [...gfi.matchAll(/<Format>([^<]+)<\/Format>/g)].map((m) => m[1]);
console.log('Formatos GetFeatureInfo declarados:', formatos.join(' | ') || '(ninguno encontrado)');
writeFileSync(new URL('sigpac-gfi-formatos.txt', OUT), formatos.join('\n'));
const pref = ['application/json', 'application/geo+json', 'text/xml', 'application/vnd.ogc.gml', 'text/plain', 'text/html'];
const elegidos = formatos.length ? [...new Set([...pref.filter((f) => formatos.includes(f)), formatos[0]])].slice(0, 3) : ['text/plain'];
const d = 0.0005; let n = 0;
for (const dy of [0, 0.01, -0.01]) for (const dx of [0, 0.01, -0.01]) {
  const lat = lat0 + dy, lon = lon0 + dx;
  for (const f of elegidos) {
    const q = new URLSearchParams({ SERVICE: 'WMS', VERSION: '1.3.0', REQUEST: 'GetFeatureInfo', LAYERS: LAYER, QUERY_LAYERS: LAYER, STYLES: '', CRS: 'EPSG:4326',
      BBOX: `${lat - d},${lon - d},${lat + d},${lon + d}`, WIDTH: '101', HEIGHT: '101', I: '50', J: '50', INFO_FORMAT: f, FEATURE_COUNT: '1' });
    try {
      const r = await fetch(`${BASE}?${q}`); const t = await r.text(); n++;
      const nombre = `sigpac-gfi-${lat.toFixed(4)}_${lon.toFixed(4)}-${f.replace(/[^a-z]+/gi, '_')}.txt`;
      writeFileSync(new URL(nombre, OUT), t);
      console.log(`${r.status} ${f} (${lat.toFixed(4)},${lon.toFixed(4)}) ${t.length}B  ${t.slice(0, 160).replace(/\s+/g, ' ')}`);
    } catch (e) { console.log('ERROR', f, String(e?.cause?.code ?? e?.message ?? e)); }
  }
}
console.log(`\n${n} respuestas guardadas en muestras-fuentes/. Pega aquí esta salida.`);
