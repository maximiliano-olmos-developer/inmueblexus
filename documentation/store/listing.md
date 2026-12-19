# Ficha de Chrome Web Store (borrador; NO publicada)

Nombre (máx. 75): **INMUEBLEXUS**
Categoría sugerida: Productividad (elige la más parecida que ofrezca el panel).

## Español
Descripción corta (máx. 132):
`Investiga un inmueble con datos oficiales del Catastro y genera un expediente con fuentes, fechas y limitaciones.`

Descripción detallada:
```
INMUEBLEXUS te ayuda a investigar un inmueble antes de decidir, desde el panel lateral de Chrome.

• Mapa de España con las parcelas del Catastro: haz clic en una parcela y obtén su referencia y sus datos (no incluye País Vasco ni Navarra).
• Busca la referencia catastral en el anuncio abierto (Idealista, Fotocasa, Habitaclia, Pisos.com) cuando pulsas el botón, o escríbela (sale en el recibo del IBI), y consulta los datos descriptivos del Catastro y sus coordenadas.
• Cada dato muestra su fuente, su fecha y su estado de verificación: oficial, declarado por ti, estimación o no disponible.
• Compara la superficie que declaras con la del Catastro y avisa de las discrepancias.
• Checklist de documentación a pedir y comprobar.
• Guarda expedientes en tu dispositivo y genera un informe básico imprimible (guárdalo como PDF desde el navegador).

Privacidad: sin cuenta, sin analítica, sin servidor propio. No lee tu historial. Solo si pulsas el botón, busca una referencia catastral en el texto visible del anuncio abierto, sin guardarlo ni enviarlo. Si no la publica, estima la parcela por la ubicación aproximada del anuncio y solo envía coordenadas al Catastro. El acceso al Catastro es opcional y se pide con un clic.

Importante: los resultados son orientativos. No son una certificación, una tasación ni asesoramiento jurídico, y no acreditan cargas, legalidad ni viabilidad urbanística. Verifica siempre con documentación oficial.

INMUEBLEXUS es un producto independiente. No está afiliado ni respaldado por el Catastro, ningún portal inmobiliario ni ninguna administración pública.
```

## English
Short description (max 132):
`Research a property with official Spanish Cadastre data and build a file with sources, dates and limitations.`

Detailed description:
```
INMUEBLEXUS helps you research a property before you decide, from Chrome's side panel.

• Map of Spain with Cadastre parcels: click a parcel to get its reference and data (Basque Country and Navarre are not included).
• Search for, or estimate, the cadastral reference in the open listing (Idealista, Fotocasa, Habitaclia, Pisos.com) when you press the button, or type it, and fetch the Cadastre's descriptive data and coordinates.
• Every data point shows its source, date and verification status: official, declared by you, estimate or unavailable.
• Compares the surface area you declare with the Cadastre's and flags discrepancies.
• A checklist of documents to request and check.
• Saves files on your device and builds a printable basic report (save as PDF from your browser).

Privacy: no account, no analytics, no server of our own. It does not read your history. Only if you press the button, it looks for a cadastral reference in the visible text of the open listing, without storing or sending it. Access to the Cadastre is optional and requested with one click.

Important: results are indicative only. They are not a certification, a valuation or legal advice, and do not prove charges, legality or planning viability. Always verify with official documents.

INMUEBLEXUS is an independent product. It is not affiliated with or endorsed by the Cadastre, any real-estate portal or any public authority.
```

## Propósito único
Investigar un inmueble con datos oficiales del Catastro y generar un expediente con sus fuentes.

## Justificación de permisos
- `sidePanel`: muestra la interfaz en el panel lateral.
- `storage`: guarda expedientes y ajustes en el dispositivo.
- `activeTab`: solo cuando el usuario pulsa el icono, da acceso temporal a la pestaña activa, usado para leer su URL y para la búsqueda local de la referencia.
- `scripting` (indicios): en la misma lectura, otra función busca palabras clave de situación (subasta, herencia, ocupación, banco) en el texto visible y devuelve solo la frase encontrada y hasta 30 caracteres anteriores para descartar negaciones; nada se envía fuera del navegador.
- `scripting`: solo cuando el usuario pulsa «Buscar o estimar la referencia en el anuncio abierto», ejecuta en la pestaña activa (limitado a anuncios de Idealista, Fotocasa, Habitaclia, Pisos.com y fichas del BOE) una función que busca el patrón de referencia catastral en el texto visible y devuelve solo las coincidencias al panel o, si no hay ninguna, pares de coordenadas encontrados en metadatos, enlaces de mapa o datos incrustados. El texto de la página no se guarda ni se envía.
- Acceso opcional a `https://ovc.catastro.meh.es/*`: enviar al Catastro la referencia catastral, la dirección escrita por el usuario o coordenadas para estimar la parcela. Se pide con un clic.
- Acceso opcional a `https://*.idealista.com/*`, `*.idealista.pt`, `*.idealista.it`, `*.fotocasa.es`, `*.habitaclia.com`, `*.pisos.com`, `https://subastas.boe.es/*` y `https://www.boe.es/*`: solo cuando el usuario pulsa el botón del anuncio, para poder leer la dirección de la pestaña activa y ejecutar la búsqueda local sin pulsar antes el icono de la barra. En el BOE, además, para pedir al portal las pestañas públicas de la subasta abierta (información general y bienes). Acceso opcional a `https://www.cartociudad.es/*`: solo para la lectura automática, cuando el anuncio no publica coordenadas, enviar el nombre del lugar del título y situarlo en el mapa. La lectura automática está desactivada por defecto. No hay `host_permissions` obligatorios ni scripts de contenido.
- Acceso opcional a `https://wms.mapa.gob.es/*` (SIGPAC): solo cuando el usuario pulsa «Consultar SIGPAC» en una parcela rústica; se envía únicamente el punto de la parcela, obtenido antes del Catastro, para mostrar el recinto agrícola (uso, superficie, pendiente). Se pide con un clic.
- Sin código remoto. Sin content scripts.

## Privacidad (pestaña "Privacy practices")
- Política: URL pública de `docs/privacy.html`.
- Datos que recopila el desarrollador: ninguno. La referencia catastral, o unas coordenadas para estimarla, se envían directamente al Catastro. Revisa con un abogado cómo declararlo.

## Declaración adicional por el mapa
Permisos de portales: opcionales y descritos arriba. Las imágenes del mapa se cargan como imágenes desde ovc.catastro.meh.es y www.ign.es solo tras pulsar «Cargar mapa» (la política lo explica). El clic en una parcela usa el acceso opcional al Catastro ya declarado. Al rellenar «Privacy practices», consulta con un abogado si las coordenadas del área consultada deben declararse (por ejemplo como ubicación); el desarrollador no las recibe.
