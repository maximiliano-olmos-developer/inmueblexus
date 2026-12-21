# Changelog
## 0.1.0 (sin publicar)
- Primer corte vertical: panel lateral, consulta de Catastro por referencia catastral, expediente con evidencias, discrepancia de superficie, checklist, expedientes locales e informe básico imprimible.

## 0.2.0 (sin publicar, 7/12/2026)
- Iconos y logotipo nuevos; maqueta conceptual en `assets/concept/`; política de privacidad (borrador), ficha de tienda y scripts de publicación.
- Buscador de referencias catastrales en texto pegado por el usuario (`src/core/extractRc.ts`, 7 pruebas). No lee páginas web. Mensaje de pestaña más claro. Script `check-catastro-direccion.sh` para verificar la búsqueda por dirección antes de implementarla.
- Botón «Buscar la referencia en el anuncio abierto»: lectura bajo demanda del texto visible de la pestaña activa (solo Idealista, Fotocasa, Habitaclia, Pisos.com) que devuelve únicamente coincidencias de referencia catastral. Nuevo permiso `scripting`. Política de privacidad, ficha de tienda y documentación actualizadas (ya no dicen que no se lee el contenido). Pendiente: probarlo en Chrome real y revisar condiciones de los portales.
- Pestaña «Mapa»: visor sin dependencias con las parcelas del Catastro (WMS) sobre ortofoto del IGN; clic en una parcela -> referencia (Consulta_RCCOOR) -> consulta automática. Avisos visibles si fallan las teselas. Política de privacidad, ficha y documentación actualizadas. SIN verificar contra los servicios reales ni en Chrome. Pruebas del mapa (`geo.ts`): 4, con datos sintéticos.
- Prueba manual en Chrome (7/12/2026; capturas en `assets/screenshots/`): consulta real de una referencia rústica (Vilalba, Lugo) con datos oficiales, fuente y fecha; la pestaña Mapa carga la vista de España y la ortofoto con marcador. «Dirección» salió como no disponible (la fuente no devolvió el dato). Sin confirmar: botón de buscar en el anuncio y clic en parcela.
- Total: 41 pruebas unitarias (antes 30). `npm run build` y `scripts/check-manifest.mjs` pasan.

## 0.3.0 (sin publicar, 8/12/2026)
- «Buscar o estimar la referencia en el anuncio abierto» (antes «Buscar la referencia…»): si el texto visible no trae referencia catastral, busca la ubicación aproximada del anuncio (metadatos, JSON-LD, enlaces de mapa y datos incrustados; `src/core/listingGeo.ts`) y pregunta al Catastro (`Consulta_RCCOOR`) qué parcela hay en ese punto y en otros cuatro a 25 m (`src/sources/catastroEstimate.ts`). «Usar la pestaña actual» lo lanza solo.
- Honestidad: el resultado se muestra como **estimación**, nunca se rellena la referencia sola; al consultarla queda `rcOrigin = 'estimated'` y el panel y el informe añaden el aviso «La referencia catastral es una estimación». La extensión no descarga anuncios por su cuenta: hay que tenerlos abiertos en la pestaña activa.
- Nueva fuente `catastro-rccoor` en el registro. Política de privacidad y ficha actualizadas (se envían coordenadas al Catastro).
- 46 pruebas unitarias (antes 41), con respuestas sintéticas; la lectura de ubicación se probó además contra un DOM simulado. SIN probar con anuncios reales ni con el servicio real; la heurística de ubicación es genérica y no está confirmada para ningún portal.
- Arreglo: «No tengo acceso a esta pestaña». El panel lateral no recibe `activeTab` si no se pulsa el icono en esa pestaña. Ahora el botón pide, con un solo aviso y solo al pulsarlo, permisos **opcionales** de host para los portales (`*.idealista.com/.pt/.it`, `*.fotocasa.es`, `*.habitaclia.com`, `*.pisos.com`) y el Catastro, y los mensajes distinguen «no puedo leer la pestaña» de «la pestaña no es un anuncio». No hay `host_permissions` obligatorios. `scripts/check-manifest.mjs` actualizado.
- Búsqueda por dirección (`Consulta_DNPLOC`, `CatastroProvider.searchByAddress`): provincia, municipio, tipo de vía, calle y número -> candidatos -> consulta normal. Parámetros según la documentación, SIN verificar contra el servicio real (usa `scripts/check-catastro-direccion.sh`).
- Exportar/importar expedientes (archivo JSON local, validado al importar: tamaño máximo, formato, entradas no válidas descartadas).
- 52 pruebas unitarias (antes 46), todas con respuestas sintéticas.

## 0.4.0 (sin publicar, 8/12/2026)
- Lectura automática de anuncios (opcional, desactivada por defecto; se activa con un botón que pide los permisos una sola vez): al abrir un anuncio compatible se detecta solo la referencia catastral (texto visible) o, si no la publica, su ubicación aproximada (coordenadas de la página -> parcelas en ese punto y a 25 m -> se consulta la más cercana y se marca como estimación). Si no hay coordenadas, usa el nombre del lugar del título (`placeFromTitle`) y lo sitúa con el geocodificador CartoCiudad del IGN (`src/sources/geocoder.ts`) solo para orientarte en el mapa, nunca para estimar la parcela. Nunca sustituye un expediente en curso: avisa y espera un clic.
- Tarjeta «Detectado en el anuncio» (referencia y ubicación aproximada con su estado) y botón «Ver en el mapa» que centra el mapa en esa ubicación (el mapa solo se carga al pulsarlo).
- Arreglo de diseño: el panel estrecho ya no desborda por la derecha (textos y botones largos se ajustan).
- Nuevo permiso opcional `https://www.cartociudad.es/*` y fuente `cartociudad` en el registro; `check-manifest.mjs`, política de privacidad y ficha actualizados.
- 58 pruebas unitarias (antes 52). Todo con respuestas sintéticas; SIN probar con anuncios reales ni con los servicios reales (el formato de CartoCiudad y las páginas de los portales están sin confirmar).

## 0.4.1 (sin publicar, 13/12/2026)
- Arreglo: **al cambiar de anuncio no cambiaba de expediente ni de referencia catastral.** Había cuatro causas: (1) con la lectura automática, si ya había una referencia consultada solo salía un aviso «Detecté otro anuncio» y se esperaba un clic; (2) solo se reaccionaba cuando la pestaña terminaba de cargar, así que la navegación dentro de la misma página (sin recarga) pasaba inadvertida; (3) el botón manual reutilizaba el expediente del anuncio anterior y se mezclaban precio, notas y referencia; (4) justo después de cambiar la dirección se podía leer todavía el contenido del anuncio anterior.
- Ahora, al detectar otro anuncio (por la dirección de la pestaña), el expediente anterior **se guarda en «Guardados»** (si tenía referencia consultada, datos escritos o casillas marcadas) y se abre uno nuevo para el anuncio actual. Si ese anuncio ya tenía un expediente guardado, se abre en lugar de duplicarlo. Un expediente sin anuncio asociado (por ejemplo, escrito a mano) no se sustituye solo: sigue saliendo el aviso, y solo cambia si pulsas el botón. Si se alcanza el límite de 100 expedientes, no se cambia y se avisa.
- Antes de leer, la extensión espera a que la página muestre el anuncio nuevo (dirección y título distintos del anterior, hasta unos 4 s) y descarta la lectura si cambias de anuncio mientras tanto; las respuestas del Catastro de un anuncio ya superado no se escriben en el expediente nuevo. También reacciona a los cambios de dirección sin recarga (`tabs.onUpdated` con `url`). Sin permisos nuevos.
- 81 pruebas unitarias (antes 58): `core/listingSwitch.ts` (decisión de cambio, expediente guardado del mismo anuncio, página «fresca», sello de página con DOM simulado). **El flujo completo del panel NO está probado en Chrome con anuncios reales**: hay que comprobarlo a mano (por ejemplo, Idealista «Siguiente»).

## 0.6.0 (sin publicar, 19/12/2026)
- Renumeración de 0.4.1 a 0.6.0 para evitar confusión con los paquetes 0.5.x de otras líneas de trabajo. El código es el de 0.4.1 más el motor financiero (`src/core/finance.ts`, 27 pruebas, PROBADO con datos sintéticos, sin interfaz todavía). La lectura de subastas del BOE de la 0.5.0 NO está incluida (falta su código fuente).
- Indicios en el anuncio (`src/core/listingSignals.ts`): banco/gestora, ejecución, subasta, herencia, copropiedad, ocupación, nuda propiedad. Se muestran con la frase encontrada y el estado «Declarado por el anuncio (sin verificar)»; nunca como hecho. Filtro de negaciones («sin ocupación», «no es una herencia»). PROBADO con textos sintéticos; sin probar en anuncios reales ni en Chrome.
- Due diligence con tres estados (`src/core/dueDiligence.ts`): VERIFICADO (el usuario indica que tiene el documento) / PENDIENTE DE VERIFICACIÓN / ALERTA (un indicio hace relevante el documento). Aparece en el panel y en el informe.
- Botón «Solicitar la nota simple en la sede de Registradores» (enlace a `https://sede.registradores.org/site/home`, URL citada en resoluciones del BOE; no verificada con una consulta directa). La extensión no consulta titularidad, cargas ni deudas. Política de privacidad y ficha de tienda actualizadas.
- Total: 119 pruebas unitarias. `npm run build` y `scripts/check-manifest.mjs` pasan. Sigue sin verificarse en Chrome real la búsqueda por dirección, el clic en parcela, parcelas urbanas y de Canarias, y el cambio automático de anuncio.

## 0.7.0 (sin publicar, 19/12/2026)
- **Subastas del BOE** incorporadas desde el paquete 0.5.0 (14/12), fusionadas a mano sobre `main` 0.6.0: `src/core/boe.ts`, `src/core/auction.ts`, `src/sources/boeSubastas.ts`, tarjeta «Subasta del BOE» en el panel y sección en el informe. Cargas y posesión se muestran como texto del juzgado, sin interpretar.
- Permisos **opcionales** nuevos: `https://subastas.boe.es/*` y `https://www.boe.es/*`. Política de privacidad, permisos de la ficha, `check-manifest.mjs` y registro de fuentes (`boe-subastas`) actualizados. No se ha añadido a la descripción pública de la tienda hasta contrastarlo con el portal real.
- Condiciones de reutilización de la AEBOE (aviso legal, 27/06/2024): permiten uso comercial con cita; el panel y el informe añaden «Basado en datos de la Agencia Estatal Boletín Oficial del Estado» y la fecha de consulta. **Sin confirmar** que esas condiciones alcancen a `subastas.boe.es` (dominio distinto) ni que el portal admita la lectura automatizada.
- Fusión con el cambio automático de anuncio (`runId`): las respuestas del BOE que llegan tarde no se escriben en el expediente de otro anuncio.
- `jsdom` como dependencia de desarrollo (lo necesita `boe.test.ts`).
- 131 pruebas (antes 119; 12 nuevas del BOE), todas con páginas SINTÉTICAS. **SIN contrastar con el portal real** (`bash scripts/check-boe.sh`). Estado: IMPLEMENTADO / PROBADO con fixtures, no VERIFICADO.

## 0.7.1 (sin publicar, 19/12/2026)
- Lema «INVESTIGA. DECIDE. COMPRA.» bajo el nombre en la cabecera del panel lateral. Solo cambio visual; sin cambios de permisos ni de datos.

## 0.7.2 (sin publicar, 19/12/2026)
- Panel «Fuentes»: se registran los endpoints que **respondieron en un sondeo real** del 19/12/2026 (`scripts/probe-fuentes.mjs`, HTTP 200, CORS abierto): IGN/CNIG (WMS PNOA y APIs de features), SIGPAC (WMS), INE (API JSON), BOE (datos abiertos: sumario y legislación consolidada) y Catastro INSPIRE (WFS GetCapabilities). Quedan como «Probada con el servicio real» pero **«No integrada»**: solo prueba que el endpoint existe. No hay conectores, ni licencias revisadas, ni contraste de datos.
- CartoCiudad: la URL candidata `wfs-comunidad/services` dio 404 (URL incorrecta, no prueba que el servicio no exista). AEMET sin clave devuelve 0 bytes: sigue REQUIERE CREDENCIALES.
- Incluye el lema de la 0.7.1.

## 0.7.3 (sin publicar, 19/12/2026)
- Panel «Fuentes»: IGN/CNIG y SIGPAC con las capas **reales** leídas del GetCapabilities del 19/12/2026. PNOA: `OI.OrthoimageCoverage` (la que ya usa la pestaña Mapa), `OI.MosaicElement` y `fondo`; la entrada pasa a «Implementada» solo como fondo de ortofoto (comprobada en Chrome el 7/12/2026). SIGPAC: `AU.Sigpac:recinto`, `e_paisaje`, `e_paisaje_linea`, `e_paisaje_punto` y `linea_declaracion`, todas consultables; el servicio declara GetFeatureInfo y los CRS EPSG:3857, 4326, 4258 y 25829-25831. SIGPAC sigue «No integrada».
- `scripts/probe-sigpac.mjs`: pide una respuesta real de GetFeatureInfo sobre `AU.Sigpac:recinto` para saber qué atributos y formato devuelve antes de escribir el conector.

## 0.7.4 (sin publicar, 19/12/2026; en la tienda `10.7.4`: la tienda ya tenía publicado el número `8`, así que `version` = 10.x.y y `version_name` = 0.x.y)
- **SIGPAC integrado** (`core/sigpac.ts`, `sources/sigpac.ts`): botón «Consultar SIGPAC» en expedientes de parcelas **rústicas**; muestra polígono, parcela, recinto, uso, superficie, pendiente e incidencias del recinto en el punto catastral, con fuente, fecha y estado «Fuente oficial» (nunca «verificado»). Estructura tomada de respuestas reales del 19/12/2026 (Vilalba, Lugo): el JSON del servicio **no es válido** (plantilla `$ {feature.altitud.value}` sin rellenar), así que se sanea y no se usa la altitud. El servicio falla a ratos con 502: hasta 4 reintentos con espera creciente.
- Permiso opcional nuevo `https://wms.mapa.gob.es/*` (se pide al pulsar el botón). Actualizados `manifest.json`, `check-manifest.mjs`, política de privacidad (ES/EN) y ficha de tienda: **hay que republicar la política antes de enviar la 7.7.4**.
- Lectura automática: ya no se calla. Si no puede leer la pestaña o el anuncio no publica la referencia, el panel lo dice y explica cómo reintentar. Si la página aún muestra el anuncio anterior, no se lee (evita mezclar la referencia del anuncio previo en el expediente nuevo).
- Pruebas: `tests/sigpac.test.ts` (10) con tres respuestas reales como fixtures. Estado: IMPLEMENTADO / PROBADO con respuesta real; **no verificado en Chrome**. Las fixtures son datos públicos del MAPA; su licencia de reutilización no está revisada.


## 0.8.0 (sin publicar)
- Pestañas Radar e Inversión; conector Catastro INSPIRE de parcelas; Bank Radar con procedencia y evidencia; Market Intelligence; Reform Estimator; Opportunity Scanner; Analista determinista; Comparador; informes PDF; DATA SOURCES con estados. Ver documentation/BANK-RADAR-v0.8.0.md.

## 0.8.1 (sin publicar, 20/12/2026; `version` 10.8.1, mayor que la 10.8.0)
- Universo visual: reparto de personajes y dos escenas de la sala de subastas (`public/universo/`, WebP optimizados, 188 KB en total, locales; sin imágenes remotas). Se muestran en la pestaña nueva «Buscar» dentro de «Universo INMUEBLEXUS», con la nota «personajes ficticios: no representan a ninguna persona ni entidad real». El logotipo con la llave y las dos capibaras con el cartel «PUJO» ya estaban en `public/mascot/` y no cambian. Cabecera del panel con el icono de la capibara. Los vídeos, fondos de sala y hojas de referencia NO van en la extensión.
- Pestaña «Buscar» (`components/PortalsView.tsx`, `core/portalLinks.ts`): botones que abren en una pestaña nueva la web principal de Idealista, Fotocasa, Habitaclia, Pisos.com, el Portal de Subastas del BOE, Servihabitat, Solvia, Altamira, Aliseda, Hipoges, Anticipa, BuildingCenter, SAREB y Facilitea Casa. Son enlaces, NO conectores: no leen nada, no llevan parámetros de seguimiento (`rel="noopener noreferrer"`) y no cambian el estado de ninguna fuente en DATA SOURCES (los portales de entidades siguen `not_implemented`). Se dejan fuera Santander y BBVA (el registro apunta a la web general del banco, no a un portal de inmuebles) y `cabanksrealestate.com` (no resuelve).
- La barra de pestañas se desplaza horizontalmente al haber siete.
- Sin permisos nuevos ni `host_permissions`; `check-manifest.mjs` sin cambios.
- Pruebas: `tests/portalLinks.test.ts` (enlaces https sin parámetros, ids y hosts únicos, ninguna entidad marcada como legible). Comprobado fuera del repo con una copia mínima del código; el panel completo NO está probado en Chrome real.


## 0.8.2 (sin publicar, 20/12/2026)
- Nueva pestaña «Suelo y ley» (`LandLawView`, `core/landLaw.ts`, `core/landInvest.ts`): separa tres casos, **vivienda urbana**, **finca rústica de explotación agraria** y **finca rústica para vivir** (cambio a residencial). Deduce la comunidad autónoma de la provincia del Catastro (52 provincias; si no la reconoce, no adivina).
- Comprobaciones legales por caso, cada una con fuente a consultar y estado. **Todas están marcadas SUPUESTO**: escritas de memoria, sin URL ni fecha de comprobación, porque ninguna norma se ha leído aún en BOE ni en boletines autonómicos. La norma urbanística de cada comunidad se muestra también como SUPUESTO. Una prueba impide marcar una regla como verificada sin fuente.
- Viabilidad: nunca devuelve «sí». Rústico para vivir = «incierta» hasta respuesta escrita del ayuntamiento. Pasos ordenados: nota simple, cédula/informe urbanístico, licencias, suministros, afecciones.
- Calculadora rústico→residencial (compra, impuestos, obra, proyecto, licencias, acometidas, legalización, contingencia) y rentabilidad simple de explotación. Sin precios ni tasas por defecto: lo vacío queda como «sin estimar» y el total no se da hasta estar completo. Las ayudas solo cuentan si las introduce el usuario.
- Reutiliza los datos del anuncio (precio, m², habitaciones, notas) y avisa si la superficie declarada difiere >10 % de la catastral.
- Pendiente: leer cada norma en su fuente oficial y subir las reglas a «verificado» comunidad a comunidad; reglas autonómicas concretas (hoy solo hay marco estatal). Sin probar en Chrome real.

## 0.8.3 (sin publicar, 20/12/2026)
- Urban Intelligence, fase 1: «¿Qué quieres hacer con este terreno?» (12 objetivos, entre ellos tiny house con y sin ruedas, mobile home, prefabricada y caravana). Dos preguntas separadas: si el uso se permite y si hace falta autorización. Cinco veredictos; sin datos de planeamiento verificados el uso queda **NO DETERMINADO**, nunca permitido.
- Registro de citas con estado, ámbito, fecha de consulta y límites. Verificadas esta sesión: Ley 4/2017 de Canarias (existencia, BOE-A-2017-10295, vigencia desde 1/9/2017; consta modificación posterior; artículos sin leer) y STS 1917/2024 (fallo en fuentes secundarias; caso de un camping; sin leer en CENDOJ). RDL 7/2015: no verificada.
- Borrador de solicitud de información urbanística al ayuntamiento (copiar o descargar .txt). No se presenta ni simula respuesta; el solicitante rellena sus datos a mano.
- Plan por fases en `documentation/urban-intelligence-plan.md`. 234 pruebas.

## 0.8.4 (sin publicar, 20/12/2026; `version` 10.8.4, mayor que la 10.8.3 ya publicada)
- Interfaz: la escena del universo pasa a ser fondo del panel (con velo de legibilidad) en lugar de una imagen en línea en Buscar.
- Bloques plegables (`<details>/<summary>`) en Analizar, Buscar, Radar, Inversión, Suelo y ley y Fuentes. Solo los bloques esenciales abiertos; el estado se recuerda (`ui-folds`). Se controla por clic en el resumen, no por el evento `toggle`.
- «Suelo y ley» sigue al expediente en curso al cambiar de anuncio y borra el borrador de solicitud al ayuntamiento del inmueble anterior.
- Precio, superficie y habitaciones siguen sin rellenarse solos: faltan muestras reales de cada portal. 246 pruebas. SIN probar en Chrome real.

## 0.8.5 (sin publicar, 21/12/2026; `version` 10.8.5, mayor que la 10.8.4 ya publicada)
- Sin cambios de código respecto a 0.8.4. Versión de tienda reconstruida desde el commit de GitHub porque en la consola ya constaba una 10.8.4 subida antes y no se pudo asegurar que fuera el mismo paquete.
