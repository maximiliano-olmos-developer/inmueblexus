# ANEXO DE AJUSTES — INMUEBLEXUS ELEVATION 10.x

Este anexo acompaña a `PROMPT-ELEVATION-10x.md`. **Si hay conflicto, manda este anexo.**
El prompt 10.x (fases F0–F16) SUSTITUYE a `PROMPT-BANK-RADAR-v0.7.4.md` (fases F1–F10). No ejecutes los dos; usa la numeración F0–F16.

## 1. Ejecución por tandas con parada (sustituye a "no detengas la ejecución")

El coste de API y el riesgo de regresión hacen inviable F0–F16 de una pasada. Ejecuta por tandas y PARA al final de cada una:

- **Tanda A:** F0, F1, F2 (auditoría, persistencia, Catastro Intelligence).
- **Tanda B:** F3, F4, F5 (Bank Radar, mapa, Market Intelligence).
- **Tanda C:** F6–F10 (fichas, IA, reforma, oportunidades, dashboard, informes).
- **Tanda D:** F11–F16.

Al cerrar cada tanda: `npm test` (los 141 originales siguen pasando y se informa su resultado aparte de los nuevos), `npm run build`, `node scripts/check-manifest.mjs`, commit por fase, y resumen breve. Empieza solo la tanda que se te pida.

## 2. Preservar la investigación BU/AD (obligatorio en F0)

`muestras-fuentes/` NO está versionada, así que la evidencia se perdería al clonar. En F0:
1. Lee `muestras-fuentes/inspire-*.txt` y `scripts/probe-inspire.mjs`.
2. Crea `documentation/FUENTES-SONDEOS.md` con: URL, parámetros, estado HTTP y conclusión de cada prueba.
3. Copia respuestas reales mínimas (recortadas, sin datos personales) a `extension/tests/fixtures/` para usarlas en tests.

Evidencia conocida (2026-12-19), a verificar contra los archivos:
- Funciona: `wfsCP` (capabilities, bbox, `GetParcel&refcat=`), RCCOOR en Arrecife (RC14), DNPRC con RC14, CartoCiudad `candidates` y `reverseGeocode`.
- No funciona aún: `wfsBU` con `bu-core2d:Building` + bbox → `ExceptionReport` (302 B); `wfsAD` con `ad:Address` + bbox → vacío (0 B). Leer el error real y las consultas almacenadas antes de reintentar.
- RCCOOR no dio RC14 en Vilalba ni en Madrid (cuerpo de 429 B): analizar el mensaje.
- En Arrecife, la RC de RCCOOR (`1746209DS4014N`) no estaba entre las 5 parcelas del bbox (`count=5`). Confirma la prohibición de elegir la parcela más cercana o la primera del bbox.

## 3. AI Property Analyst: restricciones de una extensión

- **Clave API del usuario (BYOK).** Guárdala en `chrome.storage.local`, NUNCA en `storage.sync` ni en el código. Ofrece también modo "solo sesión" (`chrome.storage.session`). Avisa en la UI de que una extensión no puede cifrar la clave de forma robusta.
- **Consentimiento por envío.** Antes de cada llamada al proveedor, muestra qué datos se envían y pide confirmación. Por defecto NO envíes dirección exacta, RC ni coordenadas; envía solo magnitudes (superficie, precio, zona a nivel municipio). Cualquier dato identificativo requiere marcarlo el usuario.
- **Cálculos deterministas primero.** Impuestos, costes, reforma y rentabilidad se calculan en local. La IA solo explica y debe citar esas cifras; si el texto generado contiene números que no están en los cálculos, se descarta o se marca.
- **Proveedor detrás de una interfaz.** El host del proveedor se pide como `optional_host_permissions` en tiempo de ejecución, no como permiso fijo. Comprueba en la documentación oficial del proveedor qué cabeceras exige una llamada directa desde el navegador.
- Sin clave, todo lo demás funciona.

## 4. Chrome Web Store y Manifest V3

- Sin código remoto: nada de scripts desde CDN. Las librerías de PDF, mapas y gráficos van empaquetadas en el build.
- Cada host o permiso nuevo se justifica en `documentation/store/listing.md`. Prefiere `optional_host_permissions`.
- ANTES de generar el zip de tienda: actualiza `docs/privacy.html` y la ficha con las fuentes nuevas, el envío opcional de datos a un proveedor de IA y qué se guarda en local.
- Versión: `version` 10.x.y para la tienda, `version_name` en semver interno. Propuesta tras las tandas A+B: `10.8.0` / `0.8.0`. No publiques; solo genera el zip y las instrucciones.

## 5. Mapas y fuentes

- Revisa los términos de uso de cada servicio de teselas. El servidor de teselas público de OpenStreetMap no admite uso intensivo; usa proveedores permitidos (p. ej. servicios oficiales del IGN/Catastro con sus condiciones) y documenta la atribución.
- Mapas de calor solo con registros reales, sin interpolación presentada como dato.
- Respeta límites de peticiones con cola, reintentos ante 5xx y caché con TTL.

## 6. Alertas con arquitectura local-first

Sin backend, las alertas se comprueban con `chrome.alarms` y se notifican con `chrome.notifications` SOLO mientras el navegador está abierto. Dilo en la UI. No prometas aviso en tiempo real. Documenta qué fuentes permiten detectar registros nuevos y cuáles no.

## 7. Seguridad

Sanitiza todo HTML/XML de fuentes externas, evita `eval` y `innerHTML` con datos externos, mantén una CSP estricta, y valida con esquema todo dato importado por el usuario (importar/exportar).

## 8. Monetización

19,90 €/mes es una hipótesis de precio, no un valor fijo en el código: debe ser configurable. No implementes cobros ni licencias simuladas; deja solo el control de cuotas y la arquitectura preparada.
