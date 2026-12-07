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

## Estado: Fase 0 y primer corte vertical (MVP técnico)
Ver `documentation/ROADMAP.md` (estado por funcionalidad) y `documentation/RISKS.md`.

## Probar la extensión
```bash
cd extension
npm install
npm run build     # comprueba tipos y genera extension/dist
npm test          # 30 pruebas unitarias
```
1. `chrome://extensions` > Modo de desarrollador > **Cargar descomprimida** > `extension/dist`.
2. Pulsa el icono: se abre el panel lateral.
3. **Permitir acceso al Catastro**, escribe una referencia catastral real (14 o 20 caracteres; sale en el recibo del IBI) y pulsa **Consultar Catastro**.
4. Guarda y abre el **Informe básico**; en la página del informe, "Descargar PDF" abre el diálogo de impresión: elige "Guardar como PDF".

**Importante:** el análisis de la respuesta del Catastro (XML) se ha probado solo con respuestas sintéticas. La primera consulta real es la prueba que falta. Si algún dato sale como "no disponible" o aparece un error de formato, envía el mensaje y corregiremos el parser.

## Qué hace y qué no
Hace: valida la referencia catastral; consulta Catastro (datos descriptivos y coordenadas); muestra cada dato con su fuente, fecha y estado; compara superficie declarada y catastral; checklist de documentación; expedientes guardados en el dispositivo; informe básico imprimible.
Incluye (sin verificar contra los servicios reales): pestaña Mapa con las parcelas del Catastro y clic para obtener la referencia.

No hace (todavía): extraer precio, fotos o descripciones de los portales (solo se busca, bajo demanda, la referencia catastral en el texto visible), buscar por dirección, urbanismo, cargas y deudas, reformas, inversión, cuentas, pagos, backend. Nada de esto se presenta como funcional.
