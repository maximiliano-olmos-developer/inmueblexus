# PROMPT PARA CLAUDE CODE — INMUEBLEXUS: BANK RADAR (MVP sobre v0.7.4)

Trabajas directamente en el repo `inmueblexus-gh` (GitHub: maximiliano-olmos-developer/inmueblexus, rama `main`).
Este prompt SUSTITUYE al "Master Prompt 2.0" genérico: mantiene su espíritu, pero se ajusta al estado real del proyecto y a evidencia ya recogida. Donde haya conflicto, manda este documento.

Responde y documenta en español. Autonomía total: no preguntes entre fases; solo para bloqueos reales (credenciales, decisiones legales).

---

## 0. REGLAS INNEGOCIABLES

1. Nunca inventar datos, referencias catastrales, propiedades, APIs ni titularidades. Resultado vacío + cobertura real antes que una demo "completa".
2. Cada dato lleva fuente, fecha de consulta y estado de verificación (procedencia por campo).
3. Un anuncio de un servicer NO acredita que el banco sea titular. Ningún inmueble se etiqueta "propiedad de banco X" sin evidencia que lo respalde; usar "comercializado por" / "anunciado por".
4. Una parcela catastral NO es una vivienda en venta. No mezclarlas en mapa ni en estadísticas.
5. No marcar una fuente INTEGRADA sin una conexión funcional probada con respuesta real guardada en `muestras-fuentes/`.
6. Respetar condiciones de uso, robots.txt y límites de cada fuente. No eludir protecciones, login ni captchas. Sin scraping masivo desde la extensión.
7. No deducir ocupación, cargas ni titularidad por fotos o ausencia de anuncio.
8. No romper nada existente: los tests actuales (141) deben seguir pasando tras cada fase. Prohibido eliminar funcionalidades.
9. Tests tras cada fase; corregir antes de avanzar. Commits pequeños por fase.

---

## 1. ESTADO ACTUAL (NO lo rehagas; audítalo en 30 min y reutiliza)

- Extensión Chrome MV3 en `extension/` (TypeScript/React, build con `npm run build`, tests `npm test` → 141 passing). Manifest: `version` 10.7.4 (numeración de la tienda; la tienda ya tenía la 8), `version_name` 0.7.4. Comprobación con `node scripts/check-manifest.mjs`.
- Ya existe: análisis de anuncios (indicios, due diligence, botón nota simple), consulta Catastro, mapa con ortofoto de parcela, módulo de subastas BOE (v0.7.0, probado con datos sintéticos; pendiente de contrastar con el portal real), SIGPAC integrado (v0.7.4), registro de fuentes en `extension/src/sources/registry.ts`, páginas `sidepanel` y `report`, política de privacidad en `docs/privacy.html` (GitHub Pages).
- Scripts: `scripts/probe-inspire.mjs`, `probe-sigpac.mjs`, `probe-fuentes.mjs`, `check-catastro*.sh`, `check-boe.sh`, `release.sh`.
- No hay evidencia de backend ni de Supabase. VERIFÍCALO en la auditoría. Si no hay backend, NO lo introduzcas por defecto: persistencia local (`chrome.storage` / IndexedDB) primero. Propón el esquema de tablas del apartado 5 solo como diseño documentado (`docs/`), y no lo implementes salvo que sea imprescindible.

## 2. EVIDENCIA REAL DEL SONDEO INSPIRE (2026-12-19, `muestras-fuentes/inspire-*.txt`)

Funciona (HTTP 200, CORS `*`):
- `wfsCP.aspx` GetCapabilities / DescribeStoredQueries.
- `wfsCP` GetFeature por bbox (tipo `cp:CadastralParcel`): devuelve parcelas con `nationalCadastralReference` en Vilalba, Madrid y Arrecife.
- `wfsCP` consulta guardada `GetParcel&refcat=<RC14>`: 1 parcela exacta (probado con `1746209DS4014N`, Arrecife).
- `OVCCoordenadas.asmx/Consulta_RCCOOR`: dio RC14 en el punto de Arrecife; NO dio RC14 en los puntos de Vilalba ni Madrid (cuerpo de 429 B; analizar el mensaje, probablemente punto sin parcela).
- `OVCCallejero.asmx/Consulta_DNPRC` con RC14: respondió.
- CartoCiudad `geocoder/api/geocoder/candidates` y `reverseGeocode`: funcionan.

NO funciona todavía:
- `wfsBU` con `typenames=bu-core2d:Building` y bbox genérico → `ExceptionReport` (302 B). El tipo/parámetros eran hipótesis. Leer el error real, mirar `GetCapabilities`/`DescribeStoredQueries` de BU y corregir.
- `wfsAD` con `ad:Address` y bbox genérico → respuesta vacía (0 B). Mismo tratamiento.

Hallazgo de diseño crítico: en Arrecife, el bbox (count=5) devolvió 5 parcelas y la RC que dio RCCOOR (`1746209DS4014N`) NO estaba entre ellas. Por tanto: PROHIBIDO elegir "la parcela más cercana" o "la primera del bbox".

## 3. ALCANCE DEL MVP (solo esto, hecho bien)

Tres fuentes reales + adaptadores documentados para el resto:
1. **Catastro INSPIRE + OVC** (geolocalización, RC, geometría).
2. **SAREB** (identificación territorial de activos).
3. **BOE subastas** (ya existe módulo: contrastarlo con el portal real y corregirlo).

Adaptadores (interfaz común, estado `SIN VERIFICAR`/`NO DISPONIBLE` documentado, SIN datos simulados): CaixaBank/BuildingCenter, Santander, BBVA, Sabadell, Altamira, Aliseda, Servihabitat, Solvia, Hipoges, Anticipa. Para cada uno: URL oficial, si tiene API, condiciones de uso, método permitido, limitación real. Investiga antes de escribir código; si no hay acceso autorizado, solo el adaptador + documentación.

Validación geográfica obligatoria: Arrecife (Lanzarote), Puerto del Rosario (Fuerteventura) y Madrid. Canarias va en huso 28N; cuida el CRS en cada servicio.

## 4. FASES

**F1 — Auditoría** (corta): framework, dependencias, estado de tests/build, qué reutilizar de `sources/registry.ts`, `core/`, sidepanel y report. Entrega `docs/AUDITORIA-bank-radar.md`.

**F2 — Motor catastral (prioridad máxima)**
- Resolutor por coordenadas: RCCOOR + WFS CP, con intersección punto-en-polígono real (no distancia). Comprobar que la RC de RCCOOR coincide con la parcela que contiene el punto.
- Resolutor por RC: validación de formato (14/20 caracteres) y consulta `GetParcel`.
- Resolutor por dirección: CartoCiudad → coordenadas → resolutor anterior; control de ambigüedad (varios candidatos → mostrar alternativas y pedir confirmación).
- Comprobación de municipio y parcelas colindantes (bbox + exclusión de la propia).
- Resultado tipado con confianza: `EXACTA | PROBABLE | AMBIGUA | SIN_RESULTADO`, con motivo. Nunca devolver RC sin esa clasificación.
- Corregir BU y AD según el apartado 2; si no se puede, documentar y dejar `NO DISPONIBLE`.
- Respetar límites de peticiones (cola con espera y reintentos ante 5xx, caché con TTL).
- Tests con respuestas REALES guardadas en `muestras-fuentes/` como fixtures (no sintéticas) en los 3 escenarios.

**F3 — SAREB y BOE**: investigar acceso permitido y condiciones. BOE: contrastar el módulo existente con el portal real, corregir y registrar fixtures reales. SAREB: integrar solo si hay método permitido; si no, adaptador documentado.

**F4 — Bank Radar (UI en el panel)**: buscador (municipio, provincia, CP, dirección, RC), lista + mapa, filtros por categoría (banco/servicer, SAREB, subasta, tipo de inmueble), marcador distinto por procedencia (anunciado por banco/servicer, SAREB, subasta, particular, pendiente de verificar). Tarjeta con fuente, fecha y verificación. Vacío honesto con cobertura real.

**F5 — Ficha y análisis**: ficha del inmueble con apartado jurídico (nota simple pendiente, subasta, "información pendiente"); cálculo de compra (impuestos aplicables por CCAA, incl. Canarias/IGIC/ITP según caso, notaría, registro), reforma por m² editable, 3 escenarios con hipótesis visibles, rentabilidad. Nunca presentarlo como tasación. Reutilizar lo existente en due diligence.

**F6 — Oportunidades y comparador**: puntuación 0–100 (precio 25, ubicación 20, rentabilidad 25, estado/reforma 15, calidad de datos 15); la falta de datos PENALIZA. Comparador hasta 5 con recomendación explicada. Sin comparables reales suficientes → decirlo, no estimar.

**F7 — Estadísticas e informe PDF**: estadísticas siempre con tamaño de muestra, fecha y cobertura ("resultados de nuestras fuentes, no del mercado completo"); export CSV y PDF con fuente de cada dato. Reutilizar la página `report`.

**F8 — Fuentes de datos (DATA SOURCES)**: pantalla con nombre, organismo, URL, tipo, estado (`INTEGRADA | OPERATIVA | SINCRONIZANDO | SIN VERIFICAR | NO DISPONIBLE | ERROR`), última sincronización, nº registros, errores, cobertura, condiciones y método. Los estados salen de pruebas reales, no de constantes.

**F9 — Calidad y cumplimiento**: permisos mínimos del manifest (justifica cualquier host nuevo en `documentation/store/listing.md`), actualizar `docs/privacy.html` y la ficha de la tienda con las nuevas fuentes, RGPD/LSSI (sin datos personales innecesarios, sin identificar titulares particulares). Tests de rendimiento y seguridad básicos (sanitizado de HTML/XML externo, sin `eval`, CSP).

**F10 — Release**: `npm test`, `npm run build`, `node scripts/check-manifest.mjs`. Subir `version_name` a 0.8.0; mantener el esquema de `version` de la tienda (10.x.y) y actualizar `CHANGELOG.md`. Generar el zip de tienda desde `extension/dist` excluyendo `*.map`. No hacer push de `muestras-fuentes/` si el `.gitignore`/flujo actual lo excluye.

## 5. ESQUEMA DE DATOS (solo diseño, salvo que exista backend)
properties, property_sources, property_locations, cadastral_parcels, property_ownership_evidence, bank_assets, auction_assets, market_comparables, property_valuations, renovation_estimates, investment_analyses, saved_searches, user_alerts, source_sync_logs. PostGIS + RLS solo si se confirma Supabase/Postgres. Deduplicación por RC + dirección normalizada + fuente.

## 6. ENTREGA FINAL (informe)
1. Funcionalidades implementadas. 2. Archivos modificados. 3. Dependencias nuevas. 4. APIs realmente conectadas (con prueba). 5. Fuentes pendientes de autorización/credenciales. 6. Resultados de tests (nº) y de los 3 escenarios geográficos. 7. Errores corregidos (BU/AD, RCCOOR). 8. Limitaciones reales. 9. Resultado del build y del check-manifest. 10. Instrucciones de despliegue y de subida a la tienda.

Empieza por F1 y continúa sin detenerte hasta F10.
