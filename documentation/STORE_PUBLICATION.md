# Preparación para Chrome Web Store (borrador; NO publicada)

**Propósito único:** investigar un inmueble con datos oficiales del Catastro y generar un expediente con sus fuentes.

## Permisos y justificación
| Permiso | Para qué |
|---|---|
| `sidePanel` | Interfaz principal de la extensión. |
| `storage` | Guardar expedientes y ajustes en el dispositivo del usuario. |
| `activeTab` | Leer la URL de la pestaña activa solo cuando el usuario lo pide, para anotar el enlace del anuncio. No se lee el contenido de la página. |
| Host opcional `https://ovc.catastro.meh.es/*` | Consultar el Catastro con la referencia catastral que escribe el usuario. Se solicita con un clic y es revocable. |

## Datos
- Se envía al Catastro: la referencia catastral introducida.
- Se guarda localmente: expedientes (datos catastrales, datos escritos por el usuario, copia de respuestas).
- No hay servidor propio, cuentas, analítica ni venta de datos en esta versión.
- Sin código remoto: todo el código va en el paquete.

## Pendiente antes de enviar a revisión
Política de privacidad publicada (URL), capturas reales (1280x800) tras probar en Chrome, imágenes promocionales, descripción comercial final, página de soporte, cuenta de desarrollador del propietario y comprobación de las políticas vigentes de la tienda. No afirmar que está publicada hasta la aprobación de Google.
