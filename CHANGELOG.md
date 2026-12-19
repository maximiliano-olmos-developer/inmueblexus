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
