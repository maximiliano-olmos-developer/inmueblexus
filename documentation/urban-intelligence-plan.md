# Urban Intelligence: auditoría y plan por fases (20/12/2026)

## Auditoría de lo que ya existe (leído en el código, rama feature/tracker-catastro-bu-ad)
- **Reutilizable:** `property.ts` (ficha con Catastro, clasificación urbano/rústico, SIGPAC, datos del anuncio), `finance.ts` (compra, hipoteca, TIR), `reform.ts`, `evidence.ts` (campos con estado y fuente), mapa y Radar.
- **Fuentes integradas con respuesta real:** Catastro INSPIRE CP (WFS), IGN PNOA (WMS), SIGPAC (WMS).
- **Fuentes sin verificar:** Catastro ASMX, CartoCiudad, INSPIRE BU/AD, BOE Subastas, INE, BOE datos abiertos, MITECO, AEMET, portales de entidades.
- **No existe todavía ninguna fuente que aporte planeamiento urbanístico** (clasificación, categoría, usos, parámetros). Sin ella, ningún uso puede darse por PERMITIDO ni NO PERMITIDO.

## Fases
| Fase | Contenido | Estado |
|---|---|---|
| 1 | Registro de citas con estados (`citations.ts`), motor determinista de objetivos con 5 veredictos (`objectives.ts`), solicitud de información al ayuntamiento (`townHallRequest.ts`), integración en «Suelo y ley». | Hecha, con pruebas. Sin probar en Chrome real. |
| 2 | Leer cada norma en su fuente oficial (BOE y boletines autonómicos) y pasar las citas de «parcialmente verificado» a «verificado» con artículo, fecha y última modificación. Empezar por RDL 7/2015 y Canarias. | Pendiente |
| 3 | Fuentes de planeamiento: localizar por comunidad si existe geoportal urbanístico con WMS/WFS utilizable (p. ej. IDE de cada comunidad) y probar con respuestas reales. | Pendiente, necesita muestras reales |
| 4 | Afecciones: Red Natura 2000, costas, zonas inundables, patrimonio, carreteras (MITECO, IGN, confederaciones). Diferenciar afección detectada de prohibición efectiva. | Pendiente |
| 5 | Módulo tiny house / mobile home por tipología, con doctrina verificada. | Parcial: solo STS 1917/2024 (camping). |
| 6 | Análisis económico en tres escenarios (optimista, realista, conservador) con costes conocidos / estimados / desconocidos por separado. | Pendiente |
| 7 | Informe PDF descargable. | Pendiente (hoy: solicitud en .txt) |

## Reglas que se mantienen
Catastro no es planeamiento. Propiedad no es derecho a edificar. La falta de información es NO DETERMINADO, nunca un permiso. Las citas no se marcan verificadas sin leer la fuente oficial. La IA no genera artículos ni conclusiones jurídicas.
