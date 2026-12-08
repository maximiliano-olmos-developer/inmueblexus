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

## Sin publicar (8/12/2026)
- «Buscar o estimar la referencia en el anuncio abierto» (antes «Buscar la referencia…»): si el texto visible no trae referencia catastral, busca la ubicación aproximada del anuncio (metadatos, JSON-LD, enlaces de mapa y datos incrustados; `src/core/listingGeo.ts`) y pregunta al Catastro (`Consulta_RCCOOR`) qué parcela hay en ese punto y en otros cuatro a 25 m (`src/sources/catastroEstimate.ts`). «Usar la pestaña actual» lo lanza solo.
- Honestidad: el resultado se muestra como **estimación**, nunca se rellena la referencia sola; al consultarla queda `rcOrigin = 'estimated'` y el panel y el informe añaden el aviso «La referencia catastral es una estimación». La extensión no descarga anuncios por su cuenta: hay que tenerlos abiertos en la pestaña activa.
- Nueva fuente `catastro-rccoor` en el registro. Política de privacidad y ficha actualizadas (se envían coordenadas al Catastro).
- 46 pruebas unitarias (antes 41), con respuestas sintéticas; la lectura de ubicación se probó además contra un DOM simulado. SIN probar con anuncios reales ni con el servicio real; la heurística de ubicación es genérica y no está confirmada para ningún portal.
