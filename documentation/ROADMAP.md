# Hoja de ruta y estado

Estados: IMPLEMENTADO · PROBADO LOCALMENTE · PROBADO EN CI · VERIFICADO EN PRODUCCIÓN · VERIFIED-PARTIAL · BLOCKED · NOT IMPLEMENTED

## MVP definido (primer lanzamiento vendible, Canarias)
Extensión + entrada manual + Catastro + expediente + informe PDF Basic y Professional. Criterio de éxito: un usuario introduce una propiedad real de Canarias, obtiene datos trazables de fuentes oficiales, revisa las limitaciones, genera un informe y puede pagarlo.

## Estado por funcionalidad
| Funcionalidad | Fase | Estado | Notas |
|---|---|---|---|
| Extensión MV3, panel lateral, permisos mínimos | 5 | IMPLEMENTADO | Compila. Cargada y probada manualmente en Chrome el 7/12/2026 (capturas en `assets/screenshots/`). |
| Validación de referencia catastral (formato) | 2 | PROBADO LOCALMENTE | No valida las letras de control. |
| Modelo de evidencia (7 estados) y registro de fuentes | 1-2 | PROBADO LOCALMENTE | `verified` nunca se asigna automáticamente. |
| Conector Catastro: datos por RC y coordenadas | 2 | VERIFIED-PARTIAL | Fixtures sintéticos + 1 consulta real manual (parcela rústica, Vilalba, 7/12/2026). **Faltan casos urbanos, con varios inmuebles y de Canarias.** |
| Degradación ante fallos de fuente | 2 | PROBADO LOCALMENTE | Si falla coordenadas, el expediente se conserva. |
| Detección de portal por URL | 5 | PROBADO LOCALMENTE | Solo hostname e id de Idealista. |
| Extracción de datos del anuncio | 5 | NOT IMPLEMENTED | Decisión: la revisión de condiciones de cada portal va antes. Hoy los datos se escriben a mano. |
| Discrepancia superficie declarada vs catastral | 3 | PROBADO LOCALMENTE | Indicio pendiente de confirmación. |
| Checklist de documentación | 3 | IMPLEMENTADO | |
| Expedientes locales | 1 | PROBADO LOCALMENTE | `chrome.storage.local`, máx. 100. |
| Informe básico (HTML imprimible a PDF) | 4 | PROBADO LOCALMENTE | Se renderiza a HTML en pruebas; el PDF no se ha revisado visualmente. |
| Búsqueda por dirección (Consulta_DNPLOC) | 2 | NOT IMPLEMENTED | |
| Parcelas/edificios INSPIRE | 3 | NOT IMPLEMENTED | Fuente registrada, sin integrar. |
| Mapa de parcelas (WMS Catastro + ortofoto IGN) y clic -> referencia | 3 | VERIFIED-PARTIAL | `MapView.tsx`, `geo.ts`; 4 pruebas de la parte pura. En Chrome real (7/12/2026) carga la vista de España y la ortofoto con marcador; el clic en parcela -> referencia está sin confirmar. |
| Subastas del BOE (`boeSubastas.ts`) | 2 | IMPLEMENTADO / PROBADO con fixtures | 12 pruebas con páginas sintéticas. NO verificado con el portal real; condiciones de reutilización sin confirmar para `subastas.boe.es`. |
| IGN, SIGPAC, INE, MITECO, AEMET | 2 | NOT IMPLEMENTED | Registradas como pendientes de investigar. |
| Urbanismo, normativa, Canarias (Ley 4/2017) | 3 | NOT IMPLEMENTED | Requiere revisión jurídica. |
| Cargas, deudas, nota simple | 3 | NOT IMPLEMENTED | Solo checklist. |
| Reformas, inversión, oportunidades | 6 | NOT IMPLEMENTED | |
| Backend, cuentas, Supabase/PostGIS, RLS | 1 | NOT IMPLEMENTED | Ver ARCHITECTURE.md. |
| PDF comercial (Playwright), compartir con enlace/QR | 4 | NOT IMPLEMENTED | |
| Pagos, créditos, suscripciones | 7 | NOT IMPLEMENTED | |
| Publicación en Chrome Web Store | 9 | BLOCKED | Falta política de privacidad publicada, dominio y cuenta de desarrollador. Ya hay capturas reales del panel en `assets/screenshots/` (recortadas, sin portal); hay que adaptarlas al formato que exige la tienda. |

## Próximos pasos recomendados
1. Prueba real con 3 o 4 referencias catastrales de Canarias; corregir el parser con respuestas reales (y sustituir los fixtures por capturas reales anonimizadas).
2. Decidir por portal si se permite lectura de datos (condiciones de uso) o solo entrada manual.
3. Búsqueda por dirección (callejero) y parcela en mapa con INSPIRE tras revisar condiciones.
4. Backend + Supabase (cuentas, RLS, persistencia, caché de fuentes), después PDF comercial y pagos.
