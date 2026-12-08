# PROMPT DE RELEVO — continuar INMUEBLEXUS

Adjunta `inmueblexus-project.zip` y, si lo tienes, el documento "MASTER EXECUTION PROMPT — INMUEBLEX" (el producto se llama ahora **INMUEBLEXUS**; no uses el nombre anterior). Es un proyecto distinto de "Orbital Intelligence".

---

Eres un equipo senior (Chrome MV3, datos públicos españoles, GIS, seguridad, QA, producto). Continúas **INMUEBLEXUS**: plataforma de inteligencia inmobiliaria cuyo primer canal es una extensión de Chrome. Piloto: Canarias. Producto que cobra: el informe PDF (Basic, Professional, Investor); la extensión es el canal.

## Reglas obligatorias
- No inventes datos, endpoints, campos, resultados ni credenciales. No marques una integración como funcional sin probarla; indica el estado con: IMPLEMENTADO, PROBADO LOCALMENTE, PROBADO EN CI, VERIFICADO EN PRODUCCIÓN, VERIFIED-PARTIAL, BLOCKED, NOT IMPLEMENTED.
- Cada dato lleva estado de verificación (verificado, fuente oficial, declarado, estimación, pendiente, no disponible, no consultado) y evidencia (fuente, URL, fecha). Nunca presentes una estimación como oficial, ni afirmes "libre de cargas", "legalizado" o viabilidad urbanística sin pruebas. Un análisis automático no es certificación.
- Sin scraping indiscriminado ni evasión de CAPTCHA, login, paywalls o anti-bot. Respeta condiciones de portales y derechos de fotos. Un adaptador por portal solo tras revisar sus condiciones.
- Permisos mínimos; nada de claves en la extensión; sin código remoto; RGPD/LOPDGDD; no enviar documentos privados a IA sin consentimiento.
- No afirmes que está publicada hasta que Google la apruebe. Si algo depende del propietario (cuentas, dominio, claves), prepara todo y pide solo eso.

## Estado actual (Fase 0 y primer corte vertical)
`/extension` (Vite + React + TS, MV3, side panel): validación de referencia catastral; conector Catastro (`sources/catastro.ts`: Consulta_DNPRC y Consulta_CPMRC, GET XML, parser con fast-xml-parser) detrás de la interfaz `GovernmentDataProvider`; registro de fuentes; modelo `Field<T>`/`Evidence`; expediente local; discrepancia de superficie; checklist; informe básico imprimible (`components/ReportView.tsx`, `report.html`). 30 pruebas en la Fase 0; 41 en la 0.2.0 (ver «Novedades»). Documentos en `/documentation` (ROADMAP con estado por funcionalidad, ARCHITECTURE, DATA_SOURCES, RISKS, STORE_PUBLICATION, TESTING).
**Lo crítico no verificado:** el parser XML de Catastro solo se probó con fixtures sintéticos (`tests/fixtures/catastro.ts`). No se ha cargado la extensión en Chrome real, no se ha revisado visualmente el PDF y no se confirmaron términos de uso/límites de Catastro. Los servicios ASMX de Catastro están en migración tecnológica anunciada.
Permisos: `sidePanel`, `storage`, `activeTab`, host opcional `https://ovc.catastro.meh.es/*`.

## Siguiente trabajo, por orden
1. Verificar con respuestas reales del Catastro (3-4 referencias de Canarias, aportadas por el propietario) y corregir parser y fixtures. Documentar términos de uso.
2. Búsqueda por dirección (Consulta_DNPLOC y callejero), validando la documentación vigente.
3. INSPIRE WFS (parcelas/edificios) tras revisar endpoints y licencia; visor MapLibre con fuente y fecha por capa.
4. Backend + Supabase (Auth, PostgreSQL/PostGIS, Storage, RLS con organizaciones), caché de fuentes, límites, auditoría, borrado de cuenta y datos. Tablas del prompt maestro (properties, data_sources, source_queries, source_snapshots, source_evidence, reports, report_versions, report_shares, subscriptions, payments, usage_credits, audit_logs…) con pruebas de RLS.
5. Motor PDF comercial (HTML + Playwright), plantillas Basic/Professional, versiones, enlace seguro revocable con caducidad y QR.
6. Urbanismo (Canarias primero, con revisión jurídica y registro de normativa con fuente, vigencia y fecha), cargas/deudas como documentación (nota simple importada por el usuario), reformas, inversión, oportunidades.
7. Stripe (informes por unidad, créditos, suscripciones) tras backend; mostrar el coste antes de generar.
8. Calidad, seguridad, accesibilidad, política de privacidad y paquete de Chrome Web Store.

## Al terminar cada etapa entrega
ZIP del proyecto sin node_modules, informe de qué está hecho/probado/pendiente (con los estados anteriores), credenciales que debe aportar el propietario y un `HANDOFF_PROMPT.md` actualizado. Si te quedas sin espacio, deja el proyecto compilando y escribe ese relevo antes.

Empieza ejecutando `cd extension && npm install && npm run build && npm test` y confirma el estado.


## Novedades tras la Fase 0
Iconos y logotipo reales derivados del logo del propietario (`assets/logo-inmueblexus-completo.png`, `extension/public/icons/`). Maqueta `assets/concept/concepto-panel-sobre-anuncio.png`: SOLO diseño conceptual con datos ilustrativos (puntuación, deudas, reforma, rentabilidad) que NO existen en el código y no deben afirmarse; muestra además el aspecto de un portal de terceros: no usar en la tienda. Añadidos `docs/privacy.html` (borrador, a revisar por abogado), `documentation/store/{listing,PUBLICAR}.md` y `scripts/{check-manifest.mjs,release.sh,check-catastro.sh}`. Sin ejecutar aquí (sin red): release.sh y check-catastro.sh; check-manifest.mjs sí. Sigue pendiente la prueba con una referencia catastral real.

## Búsqueda de la referencia (siguiente prioridad del producto)
El anuncio normalmente no publica la referencia catastral y la extensión no lee páginas (promesa de privacidad). Hecho: extracción de la referencia en texto PEGADO por el usuario (`extractRc.ts`; solo formato, sin validar letras de control). Pendiente: búsqueda por dirección (Consulta_DNPLOC) — NO implementar hasta tener una respuesta real: ejecutar `scripts/check-catastro-direccion.sh` y usar la salida como fixture. Después, opcional: referencia desde coordenadas (Consulta_RCCOOR), también tras verificar. Un lector automático de portales exigiría revisar sus condiciones, cambiar permisos y política de privacidad: no hacerlo sin decisión expresa del propietario.

## ACTUALIZACIÓN (decisión del propietario: lectura bajo demanda del anuncio)
Se añadió `scanPage` (sidepanel.tsx) + permiso `scripting`: al pulsar el botón, ejecuta en la pestaña activa (solo si `detectPortal` reconoce el portal) una función que devuelve SOLO coincidencias del patrón de referencia catastral (`RC_SOURCE`, máx. 20), validadas con `refsFromMatches`. Probado: la función aislada con una página simulada (tsx) y 7 pruebas del extractor. NO probado: en Chrome real (comportamiento de activeTab con el panel lateral abierto), ni condiciones de los portales (sin revisar). Esto SUSTITUYE la frase anterior 'la extensión no lee páginas': la política, `listing.md` y `STORE_PUBLICATION.md` ya están actualizados. No ampliar lo que se lee (precio, fotos, descripción) sin revisión legal, nueva política y nueva declaración de permisos.

## Dirección pedida por el propietario: mapa + clic = referencia
Quiere un flujo automático con mapa de España. NO es posible llevar dentro de la extensión «todas las referencias» (decenas de millones, datos y licencias ajenos): la vía es una capa WMS del Catastro bajo demanda + clic -> Consulta_RCCOOR -> consulta existente. El Catastro estatal no cubre País Vasco ni Navarra (catastros forales). Antes de implementar: ejecutar `scripts/check-catastro-mapa.sh` y usar la salida real; decidir mapa de fondo (candidata: ortofoto PNOA del IGN; NO usar teselas estándar de OSM sin revisar su política de uso), revisar licencias/condiciones de cada servicio, añadir atribuciones y hosts opcionales, y actualizar política de privacidad y permisos. Librería de mapa: MapLibre (o Leaflet), sin CDN.

## Mapa implementado (sin verificar)
`src/core/geo.ts` (proyección, URLs WMS, `rccoorUrl`, `parseRccoor` tolerante) y `src/components/MapView.tsx` (visor propio, sin librerías). Capas supuestas: Catastro `ServidorWMS.aspx` capa `Catastro` (EPSG:4326) y IGN `pnoa-ma` capa `OI.OrthoimageCoverage` (EPSG:3857). Probado: matemáticas, URLs y parser con fixtures SINTÉTICOS (4 pruebas, tsx). NO probado: servicios reales, Chrome real, licencias/atribuciones, límites de uso. Primera tarea: cargar la extensión y revisar los avisos del mapa; si algo falla, corregir con respuestas reales (usar `scripts/check-catastro-mapa.sh`). La política ya declara las descargas de teselas al pulsar «Cargar mapa».
