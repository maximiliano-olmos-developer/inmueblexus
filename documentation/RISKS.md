# Riesgos técnicos y legales

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Parser de Catastro sin validar con respuestas reales | Datos vacíos o error de formato | Prueba real inmediata; fixtures reales; errores de formato visibles, nunca datos inventados. |
| Migración tecnológica de Catastro (ASMX -> WCF) | Dejaría de funcionar | Registro de fuentes con estado, comprobación de disponibilidad, proveedor sustituible. |
| Condiciones de uso/límites de Catastro desconocidas | Bloqueo o incumplimiento comercial | Leer términos antes de lanzar; caché y límite de peticiones; backend con User-Agent identificable. |
| Condiciones de los portales (scraping, fotos, contenidos) | Reclamaciones, retirada de la tienda | MAPA: nombres de capa, parámetros, formato de respuesta de Consulta_RCCOOR, límites de uso, licencias y texto de atribución de los servicios del Catastro y del IGN SIN verificar; riesgo de que las teselas fallen o de que el parser no reconozca la respuesta (hay avisos visibles en la interfaz). Lectura puntual, iniciada por el usuario, del texto visible de su pestaña activa para buscar solo el patrón de referencia catastral; no se extraen ni guardan precios, fotos ni descripciones. Condiciones de cada portal SIN revisar: revisión legal previa a publicar. Cualquier ampliación de lo que se lee exige nueva revisión y actualizar política y permisos. |
| Datos personales (RGPD/LOPDGDD): RC + dirección + notas + documentos | Obligaciones de privacidad | Datos solo locales hoy; minimización; política de privacidad antes de publicar; no enviar documentos a IA sin consentimiento. |
| Informe percibido como certificación o asesoramiento | Responsabilidad | Avisos en cada informe; sin afirmar "libre de cargas" ni "legalizado"; revisión jurídica de textos. |
| Cobertura municipal de urbanismo desigual | Promesa falsa de cobertura | Piloto Canarias; "consulta municipal necesaria" cuando no haya fuente; ampliar por territorios verificados. |
| Normativa de Canarias (Ley 4/2017 y otras) citada en conversación previa | Errores jurídicos | Ninguna cita normativa en el producto sin revisión jurídica y fecha de vigencia. |
| Marca y dominio | Conflicto de marca | Comprobar disponibilidad de "INMUEBLEXUS" y del dominio (no verificado aquí) antes de invertir. |
| Chrome Web Store: política de privacidad, propósito único, permisos | Rechazo | Permisos mínimos documentados en STORE_PUBLICATION.md; falta política publicada. |
| Pagos y facturación | Cumplimiento fiscal | No implementado; requiere asesoría y backend. |
