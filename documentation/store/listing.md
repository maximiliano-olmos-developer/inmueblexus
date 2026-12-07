# Ficha de Chrome Web Store (borrador; NO publicada)

Nombre (máx. 75): **INMUEBLEXUS**
Categoría sugerida: Productividad (elige la más parecida que ofrezca el panel).

## Español
Descripción corta (máx. 132):
`Investiga un inmueble con datos oficiales del Catastro y genera un expediente con fuentes, fechas y limitaciones.`

Descripción detallada:
```
INMUEBLEXUS te ayuda a investigar un inmueble antes de decidir, desde el panel lateral de Chrome.

• Escribe una referencia catastral (sale en el recibo del IBI) y consulta los datos descriptivos del Catastro y sus coordenadas.
• Cada dato muestra su fuente, su fecha y su estado de verificación: oficial, declarado por ti, estimación o no disponible.
• Compara la superficie que declaras con la del Catastro y avisa de las discrepancias.
• Checklist de documentación a pedir y comprobar.
• Guarda expedientes en tu dispositivo y genera un informe básico imprimible (guárdalo como PDF desde el navegador).

Privacidad: sin cuenta, sin analítica, sin servidor propio. La extensión no lee el contenido de las páginas que visitas ni tu historial. El acceso al Catastro es opcional y se pide con un clic.

Importante: los resultados son orientativos. No son una certificación, una tasación ni asesoramiento jurídico, y no acreditan cargas, legalidad ni viabilidad urbanística. Verifica siempre con documentación oficial.

INMUEBLEXUS es un producto independiente. No está afiliado ni respaldado por el Catastro, ningún portal inmobiliario ni ninguna administración pública.
```

## English
Short description (max 132):
`Research a property with official Spanish Cadastre data and build a file with sources, dates and limitations.`

Detailed description:
```
INMUEBLEXUS helps you research a property before you decide, from Chrome's side panel.

• Enter a cadastral reference and fetch the Cadastre's descriptive data and coordinates.
• Every data point shows its source, date and verification status: official, declared by you, estimate or unavailable.
• Compares the surface area you declare with the Cadastre's and flags discrepancies.
• A checklist of documents to request and check.
• Saves files on your device and builds a printable basic report (save as PDF from your browser).

Privacy: no account, no analytics, no server of our own. The extension does not read the content of the pages you visit or your history. Access to the Cadastre is optional and requested with one click.

Important: results are indicative only. They are not a certification, a valuation or legal advice, and do not prove charges, legality or planning viability. Always verify with official documents.

INMUEBLEXUS is an independent product. It is not affiliated with or endorsed by the Cadastre, any real-estate portal or any public authority.
```

## Propósito único
Investigar un inmueble con datos oficiales del Catastro y generar un expediente con sus fuentes.

## Justificación de permisos
- `sidePanel`: muestra la interfaz en el panel lateral.
- `storage`: guarda expedientes y ajustes en el dispositivo.
- `activeTab`: solo cuando el usuario lo pide, lee la URL de la pestaña activa para anotar el enlace del anuncio. No lee el contenido.
- Acceso opcional a `https://ovc.catastro.meh.es/*`: enviar al Catastro la referencia catastral escrita por el usuario. Se pide con un clic.
- Sin código remoto. Sin content scripts.

## Privacidad (pestaña "Privacy practices")
- Política: URL pública de `docs/privacy.html`.
- Datos que recopila el desarrollador: ninguno. La referencia catastral se envía directamente al Catastro. Revisa con un abogado cómo declararlo.
