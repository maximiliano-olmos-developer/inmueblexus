<p align="center"><img src="assets/logo-inmueblexus-completo.png" alt="Logotipo de INMUEBLEXUS" width="260"></p>

# INMUEBLEXUS — Property Intelligence Platform

Extensión de Chrome (Manifest V3) para investigar un inmueble con datos oficiales del Catastro y generar un expediente con fuentes, fechas, estado de verificación y limitaciones.

Es un proyecto independiente de "Orbital Intelligence". Piloto previsto: Canarias (el Catastro de datos no protegidos cubre toda España salvo País Vasco y Navarra).

## Diseño conceptual (maqueta)

![Concepto del panel de INMUEBLEXUS sobre un anuncio](assets/concept/concepto-panel-sobre-anuncio.png)

> **Esto es una maqueta de diseño, no una captura de la extensión.** Los datos que muestra (puntuación "92 · Excelente",
> "Sin deudas detectadas", estimación de reforma, rentabilidad "+65 %", foto y precio del anuncio) son ilustrativos:
> **la extensión no calcula ni afirma nada de eso**. Hoy solo consulta el Catastro con la referencia que escribes y genera
> un expediente con fuentes y limitaciones. Además, la maqueta incluye el aspecto de un portal inmobiliario de terceros solo como
> contexto visual; el proyecto no está afiliado a ningún portal. No usar como captura de Chrome Web Store.

El logotipo (`assets/logo-inmueblexus-completo.png`) y los iconos de la extensión (`extension/public/icons/`) derivan de la misma imagen.

## Capturas reales (Chrome, 7/12/2026)

Panel de la extensión 0.2.0 cargada en Chrome. Se muestra solo el panel; la página del portal de la pestaña no aparece.

| Consulta al Catastro | Mapa (vista de España) | Mapa (ortofoto de la parcela) |
|---|---|---|
| <img src="assets/screenshots/01-consulta-catastro-datos-oficiales.png" width="230" alt="Datos oficiales de una referencia catastral rústica, con fuente y fecha"> | <img src="assets/screenshots/02-mapa-vista-espana.png" width="230" alt="Pestaña Mapa con la vista de España y un marcador"> | <img src="assets/screenshots/03-mapa-ortofoto-parcela.png" width="230" alt="Pestaña Mapa con la ortofoto de la parcela y el marcador"> |

Muestran una consulta real de una parcela rústica (Vilalba, Lugo): cada dato lleva su fuente y fecha, y «Dirección» aparece como no disponible porque la fuente no la devolvió. No son una garantía de resultados para otras parcelas.

## Estado: versión 0.2.0 (sin publicar) · Fase 0 y primer corte vertical (MVP técnico)
Novedades de la 0.2.0 en `CHANGELOG.md`: buscador de referencias catastrales en texto, botón para buscarlas en el anuncio abierto (permiso `scripting`) y pestaña Mapa con las parcelas del Catastro. En una prueba manual en Chrome (7/12/2026, ver capturas) la consulta de una referencia rústica devolvió datos del Catastro con fuente y fecha, y la pestaña Mapa cargó la ortofoto con el marcador. **Siguen sin confirmar:** el botón de buscar en el anuncio, el clic en una parcela para obtener su referencia, las parcelas urbanas y de Canarias, y las condiciones de uso de los portales y de los servicios del Catastro e IGN.
Ver `documentation/ROADMAP.md` (estado por funcionalidad) y `documentation/RISKS.md`.

## Probar la extensión
```bash
cd extension
npm install
npm run build     # comprueba tipos y genera extension/dist
npm test          # 41 pruebas unitarias
```
1. `chrome://extensions` > Modo de desarrollador > **Cargar descomprimida** > `extension/dist`.
2. Pulsa el icono: se abre el panel lateral.
3. **Permitir acceso al Catastro**, escribe una referencia catastral real (14 o 20 caracteres; sale en el recibo del IBI) y pulsa **Consultar Catastro**.
4. Guarda y abre el **Informe básico**; en la página del informe, "Descargar PDF" abre el diálogo de impresión: elige "Guardar como PDF".

**Importante:** el análisis de la respuesta del Catastro (XML) se probó con respuestas sintéticas y, de forma manual, con una consulta real de una parcela rústica (ver capturas). Faltan casos urbanos, parcelas con varios inmuebles y de Canarias. Si algún dato sale como "no disponible" o aparece un error de formato, envía el mensaje y corregiremos el parser.

## Qué hace y qué no
Hace: valida la referencia catastral; consulta Catastro (datos descriptivos y coordenadas); muestra cada dato con su fuente, fecha y estado; compara superficie declarada y catastral; checklist de documentación; expedientes guardados en el dispositivo; informe básico imprimible.
Incluye: pestaña Mapa con las parcelas del Catastro y clic para obtener la referencia (probada visualmente en Chrome: vista de España y ortofoto con marcador; el clic en parcela está sin confirmar).

No hace (todavía): extraer precio, fotos o descripciones de los portales (solo se busca, bajo demanda, la referencia catastral en el texto visible), buscar por dirección, urbanismo, cargas y deudas, reformas, inversión, cuentas, pagos, backend. Nada de esto se presenta como funcional.
