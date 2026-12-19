<p align="center">
  🌐 <a href="README.md"><img alt="Español" src="https://img.shields.io/badge/Espa%C3%B1ol-00D4FF?style=flat-square&labelColor=0D1117"></a> <a href="lang/README.en.md"><img alt="English" src="https://img.shields.io/badge/English-161B22?style=flat-square&labelColor=0D1117"></a> <a href="lang/README.de.md"><img alt="Deutsch" src="https://img.shields.io/badge/Deutsch-161B22?style=flat-square&labelColor=0D1117"></a> <a href="lang/README.fr.md"><img alt="Français" src="https://img.shields.io/badge/Fran%C3%A7ais-161B22?style=flat-square&labelColor=0D1117"></a> <a href="lang/README.it.md"><img alt="Italiano" src="https://img.shields.io/badge/Italiano-161B22?style=flat-square&labelColor=0D1117"></a> <a href="lang/README.pt.md"><img alt="Português" src="https://img.shields.io/badge/Portugu%C3%AAs-161B22?style=flat-square&labelColor=0D1117"></a>
</p>

<p align="center">
  <img src="assets/banner.svg" alt="INMUEBLEXUS — Property Intelligence Platform" width="100%">
</p>

<p align="center">
  <img src="assets/logo-inmueblexus-completo.png" alt="Logotipo de INMUEBLEXUS" width="220">
</p>

<p align="center">
  <img alt="Versión" src="https://img.shields.io/badge/versi%C3%B3n-0.4.0%20(sin%20publicar)-00D4FF?style=for-the-badge&labelColor=0D1117">
  <img alt="Chrome MV3" src="https://img.shields.io/badge/Chrome-Manifest%20V3-A855F7?style=for-the-badge&logo=googlechrome&logoColor=white&labelColor=0D1117">
  <img alt="Pruebas" src="https://img.shields.io/badge/pruebas-58%20unitarias-34D399?style=for-the-badge&labelColor=0D1117">
  <img alt="Piloto" src="https://img.shields.io/badge/piloto-Canarias-FBBF24?style=for-the-badge&labelColor=0D1117">
</p>

<p align="center">
  <a href="#que-es"><img alt="QUÉ ES" src="https://img.shields.io/badge/01-QU%C3%89%20ES-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#estado"><img alt="ESTADO" src="https://img.shields.io/badge/02-ESTADO-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#capturas"><img alt="CAPTURAS" src="https://img.shields.io/badge/03-CAPTURAS-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#como-funciona"><img alt="CÓMO FUNCIONA" src="https://img.shields.io/badge/04-C%C3%93MO%20FUNCIONA-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#probar"><img alt="PROBAR" src="https://img.shields.io/badge/05-PROBAR-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#alcance"><img alt="ALCANCE" src="https://img.shields.io/badge/06-ALCANCE-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#limitaciones"><img alt="LIMITACIONES" src="https://img.shields.io/badge/07-LIMITACIONES-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
</p>

---

<a id="que-es"></a>
## 01 · Qué es

**Investiga un inmueble con datos oficiales y llévate un expediente que se puede comprobar.**

INMUEBLEXUS es una extensión de Chrome (Manifest V3) que consulta el **Catastro** a partir de una referencia catastral y genera un **expediente** donde cada dato lleva su **fuente, fecha, estado de verificación y limitaciones**.

> *He pasado años inspeccionando piezas donde cada resultado tenía que ser trazable. INMUEBLEXUS aplica la misma disciplina a un inmueble: si un dato no se puede rastrear hasta su fuente, no se presenta como un dato.*

- **Piloto previsto:** Canarias. El Catastro de datos no protegidos cubre toda España salvo País Vasco y Navarra.
- **Proyecto independiente** de "Orbital Intelligence".
- **Sin backend, sin cuentas, sin pagos.** Los expedientes se guardan en tu dispositivo.

---

<a id="estado"></a>
## 02 · Estado honesto

**Versión 0.4.0 (sin publicar) · Fase 0 y primer corte vertical (MVP técnico).**

Las etiquetas de estado son literales: solo marco como probado lo que se probó.

| Funcionalidad | Estado |
| --- | --- |
| Validar referencia catastral (14 o 20 caracteres) | ✅ Implementado, con pruebas unitarias |
| Consulta al Catastro: datos descriptivos y coordenadas | ✅ Probado en Chrome con una parcela **rústica** (7/12/2026) |
| Cada dato con fuente, fecha y estado | ✅ Visible en las capturas |
| Pestaña Mapa: vista de España y ortofoto con marcador | ✅ Probado visualmente en Chrome |
| Comparar superficie declarada y catastral | 🧪 Implementado, probado con respuestas sintéticas |
| Checklist de documentación | 🧪 Implementado |
| Expedientes guardados en el dispositivo | 🧪 Implementado |
| Informe básico imprimible / "Guardar como PDF" | 🧪 Implementado |
| Buscador de referencias catastrales en texto | 🧪 Nuevo en 0.2.0 |
| Botón para buscar la referencia en el anuncio abierto (permiso `scripting`) | ⚠️ Sin confirmar |
| Estimar la referencia por la ubicación aproximada del anuncio (Consulta_RCCOOR) | 🧪 Implementado, probado con respuestas sintéticas · ⚠️ sin probar con anuncios ni servicio reales |
| Búsqueda por dirección (Consulta_DNPLOC) | 🧪 Implementado, probado con respuestas sintéticas · ⚠️ sin probar con el servicio real |
| Lectura automática del anuncio: referencia o ubicación aproximada (opcional) | 🧪 Implementado, probado con respuestas sintéticas · ⚠️ sin probar con anuncios reales |
| Exportar e importar expedientes (copia JSON local) | 🧪 |
| Clic en una parcela del mapa para obtener su referencia | ⚠️ Sin confirmar |
| Parcelas urbanas, varios inmuebles por parcela y Canarias | ⚠️ Sin confirmar |
| Condiciones de uso de portales y de los servicios del Catastro e IGN | ⚠️ Sin confirmar |

Detalle por funcionalidad en [`documentation/ROADMAP.md`](documentation/ROADMAP.md) y riesgos en [`documentation/RISKS.md`](documentation/RISKS.md). Novedades de cada versión en [`CHANGELOG.md`](CHANGELOG.md).

---

<a id="capturas"></a>
## 03 · Capturas reales

Panel de la extensión 0.2.0 cargada en Chrome (7/12/2026). Se muestra solo el panel; la página del portal de la pestaña no aparece.

| Consulta al Catastro | Mapa · vista de España | Mapa · ortofoto de la parcela |
| :---: | :---: | :---: |
| <img src="assets/screenshots/01-consulta-catastro-datos-oficiales.png" alt="Datos oficiales de una referencia catastral rústica, con fuente y fecha"> | <img src="assets/screenshots/02-mapa-vista-espana.png" alt="Pestaña Mapa con la vista de España y un marcador"> | <img src="assets/screenshots/03-mapa-ortofoto-parcela.png" alt="Pestaña Mapa con la ortofoto de la parcela y el marcador"> |

Muestran una consulta real de una parcela rústica (Vilalba, Lugo). Cada dato lleva su fuente y fecha, y «Dirección» aparece como **no disponible** porque la fuente no la devolvió: la extensión no rellena huecos. No son una garantía de resultados para otras parcelas.

### El panel junto a un anuncio (1280×800)

La extensión 0.2.0 en el panel lateral de Chrome, con un anuncio abierto en la pestaña. Misma parcela rústica (Vilalba, Lugo), consulta del 7/12/2026. El panel tiene cuatro pestañas: **Analizar**, **Mapa**, **Guardados** y **Fuentes**.

<p align="center">
  <img src="assets/store/store-1-analizar.jpg" alt="Pestaña Analizar: datos oficiales del Catastro con fuente y fecha, y campo opcional para el enlace del anuncio" width="100%">
</p>

<p align="center"><sub><b>Analizar.</b> Cada dato lleva su sello «Fuente oficial», la fuente y la fecha de consulta. «Dirección» aparece como <i>Información no disponible</i> porque la fuente no la devolvió.</sub></p>

| Mapa · vista de España | Mapa · ortofoto de la parcela |
| :---: | :---: |
| <img src="assets/store/store-2-mapa-espana.jpg" alt="Pestaña Mapa con selector Península, Canarias y Baleares, y la vista de España con marcador"> | <img src="assets/store/store-3-mapa-ortofoto.jpg" alt="Pestaña Mapa con la ortofoto de la parcela y el marcador"> |

> Estas capturas muestran, a la izquierda, una página de un portal inmobiliario de terceros que se ve en la pestaña solo como contexto. **INMUEBLEXUS no está afiliado a ningún portal** y la extensión no extrae precio, fotos ni descripciones del anuncio: únicamente puede buscar, bajo demanda, la referencia catastral en el texto visible.

<details>
<summary><b>Diseño conceptual (maqueta, no es la extensión)</b></summary>

<br>

<img src="assets/concept/concepto-panel-sobre-anuncio.png" alt="Concepto del panel de INMUEBLEXUS sobre un anuncio" width="100%">

> **Esto es una maqueta de diseño, no una captura de la extensión.** Los datos que muestra (puntuación "92 · Excelente", "Sin deudas detectadas", estimación de reforma, rentabilidad "+65 %", foto y precio del anuncio) son ilustrativos: **la extensión no calcula ni afirma nada de eso**. Hoy solo consulta el Catastro con la referencia que escribes y genera un expediente con fuentes y limitaciones. La maqueta incluye el aspecto de un portal inmobiliario de terceros solo como contexto visual; el proyecto no está afiliado a ningún portal. No usar como captura de Chrome Web Store.

El logotipo (`assets/logo-inmueblexus-completo.png`) y los iconos de la extensión (`extension/public/icons/`) derivan de la misma imagen.

</details>

---

<a id="como-funciona"></a>
## 04 · Cómo funciona

```mermaid
flowchart LR
    A(["✦ REFERENCIA<br/>escrita o buscada en el anuncio"]) ==> B["✓ VALIDAR<br/>14 o 20 caracteres"]
    B ==> C["⌕ CONSULTAR<br/>Catastro (datos no protegidos)"]
    C ==> D["▦ ANALIZAR<br/>respuesta XML"]
    D ==> E["◐ EXPEDIENTE<br/>dato + fuente + fecha + estado"]
    E ==> F(["⇪ INFORME<br/>imprimible · PDF"])
    E -. "guardado en tu dispositivo" .-> G[("Expedientes locales")]
    D -. "dato ausente" .-> H["«No disponible»<br/>nunca se inventa"]
    classDef c1 fill:#062a3a,stroke:#00d4ff,stroke-width:2px,color:#e6fbff
    classDef c2 fill:#2a0f45,stroke:#a855f7,stroke-width:2px,color:#f3e8ff
    classDef c3 fill:#06301f,stroke:#34d399,stroke-width:2px,color:#e3fff3
    classDef c4 fill:#3a2a05,stroke:#fbbf24,stroke-width:2px,color:#fff7db
    class A,B c1
    class C,D c2
    class E,F,G c3
    class H c4
```

### Principios

- **Verificar, no suponer.** Cada dato se muestra con su fuente y fecha, y su estado de verificación.
- **Trazabilidad.** Del mundo de los ensayos no destructivos: todo resultado se puede rastrear hasta su origen.
- **No inventar.** Si la fuente no devuelve un dato, aparece como *no disponible*.
- **Tus datos, en tu dispositivo.** Sin backend ni cuentas; los expedientes no salen de tu navegador.
- **Permisos mínimos y bajo demanda.** El acceso al Catastro se concede explícitamente; el permiso `scripting` solo se usa al pulsar el botón de buscar en el anuncio abierto.
- **Etiquetas de estado honestas.** Lo no confirmado se marca como no confirmado.

---

<a id="probar"></a>
## 05 · Probar la extensión

**Requisitos:** Node.js, npm y Chrome.

```bash
cd extension
npm install
npm run build     # comprueba tipos y genera extension/dist
npm test          # 58 pruebas unitarias
```

1. Abre `chrome://extensions` → activa **Modo de desarrollador** → **Cargar descomprimida** → selecciona `extension/dist`.
2. Pulsa el icono de la extensión: se abre el panel lateral.
3. Pulsa **Permitir acceso al Catastro**, escribe una referencia catastral real (14 o 20 caracteres; sale en el recibo del IBI) y pulsa **Consultar Catastro**.
4. Guarda el expediente y abre el **Informe básico**. En la página del informe, **Descargar PDF** abre el diálogo de impresión: elige «Guardar como PDF».

> **Importante:** el análisis de la respuesta del Catastro (XML) se probó con respuestas sintéticas y, de forma manual, con una consulta real de una parcela rústica. Faltan casos urbanos, parcelas con varios inmuebles y de Canarias. Si algún dato sale como «no disponible» o aparece un error de formato, [abre un issue](../../issues) con el mensaje (sin datos personales) y corregiremos el parser.

---

<a id="alcance"></a>
## 06 · Qué hace y qué no

| ✅ Hace | ⛔ No hace (todavía) |
| --- | --- |
| Valida la referencia catastral | Extraer precio, fotos o descripciones de los portales |
| Consulta el Catastro: datos descriptivos y coordenadas | Buscar por dirección |
| Muestra cada dato con fuente, fecha y estado | Urbanismo |
| Compara superficie declarada y catastral | Cargas y deudas |
| Checklist de documentación | Reformas e inversión |
| Pestaña Mapa con parcelas del Catastro | Cuentas, pagos y backend |
| Expedientes guardados en el dispositivo | |
| Informe básico imprimible | |

Del portal solo se busca, **bajo demanda**, la referencia catastral en el texto visible de la página o, si no está, su ubicación aproximada para **estimar** la parcela (siempre marcada como estimación). **Nada de la columna derecha se presenta como funcional.**

---

<a id="limitaciones"></a>
## 07 · Limitaciones conocidas

- Probado con **una** parcela rústica real; urbanas, multi-inmueble y Canarias pendientes.
- El botón de buscar en el anuncio y el clic en parcela del mapa están **sin confirmar**.
- Pendiente de revisar las condiciones de uso de los portales y de los servicios del Catastro e IGN antes de publicar.
- La versión 0.4.0 **no está publicada** en la Chrome Web Store.

---

## 08 · Estructura del repositorio

```text
inmueblexus/
├── extension/        Extensión de Chrome (código, pruebas, public/icons)
├── documentation/    ROADMAP.md (estado por funcionalidad) · RISKS.md
├── docs/             Documentación auxiliar del proyecto
├── scripts/          Scripts de apoyo
├── assets/           Logo, banner, capturas reales (screenshots/, store/) y maqueta (concept/)
└── CHANGELOG.md      Novedades por versión
```

---

<a id="english"></a>
## English and other languages

This README is also available in [English](lang/README.en.md), [Deutsch](lang/README.de.md), [Français](lang/README.fr.md), [Italiano](lang/README.it.md) and [Português](lang/README.pt.md).

---

## 09 · Contacto

Proyecto de **Maximiliano Olmos Sánchez** — desarrollador independiente, ex-NDT aeroespacial.

<p>
  <a href="https://github.com/maximiliano-olmos-developer"><img alt="GitHub" src="https://img.shields.io/badge/GITHUB-181717?style=for-the-badge&logo=github&logoColor=white"></a>
  <a href="https://www.linkedin.com/in/maximiliano-olmos-sanchez"><img alt="LinkedIn" src="https://img.shields.io/badge/LINKEDIN-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white"></a>
</p>

<p align="center"><sub>Think · Build · Ship · Evolve</sub></p>
