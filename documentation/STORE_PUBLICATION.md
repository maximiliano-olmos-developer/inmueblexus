# Preparación para Chrome Web Store (borrador; NO publicada)

**Propósito único:** investigar un inmueble con datos oficiales del Catastro y generar un expediente con sus fuentes.

## Permisos y justificación
| Permiso | Para qué |
|---|---|
| `sidePanel` | Interfaz principal de la extensión. |
| `storage` | Guardar expedientes y ajustes en el dispositivo del usuario. |
| `activeTab` | Acceso temporal a la pestaña activa cuando el usuario pulsa el icono: leer su URL y habilitar la búsqueda local de la referencia. |
| (sin permiso nuevo) | El mapa carga teselas como imágenes desde ovc.catastro.meh.es y www.ign.es tras pulsar «Cargar mapa»; ver política, sección 5. |
| `scripting` | Solo al pulsar «Buscar la referencia en el anuncio abierto» y solo en los cuatro portales admitidos: ejecutar una función que devuelve únicamente coincidencias con formato de referencia catastral. No se guarda ni se envía el texto de la página. Desde la 0.6.0 una segunda función devuelve además frases de indicios (subasta, herencia, ocupación, banco) con hasta 30 caracteres de contexto previo; solo se guarda la frase, en el dispositivo. |
| Host opcional `https://ovc.catastro.meh.es/*` | Consultar el Catastro con la referencia catastral que escribe el usuario. Se solicita con un clic y es revocable. |

## Datos
- Se envía al Catastro: la referencia catastral introducida.
- Se guarda localmente: expedientes (datos catastrales, datos escritos por el usuario, copia de respuestas).
- No hay servidor propio, cuentas, analítica ni venta de datos en esta versión.
- Sin código remoto: todo el código va en el paquete.

## Pendiente antes de enviar a revisión
Política de privacidad publicada (URL), capturas reales (1280x800) tras probar en Chrome, imágenes promocionales, descripción comercial final, página de soporte, cuenta de desarrollador del propietario y comprobación de las políticas vigentes de la tienda. No afirmar que está publicada hasta la aprobación de Google.
