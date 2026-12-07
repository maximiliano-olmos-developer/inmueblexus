# Arquitectura

## Decisión de partida: empezar sin backend
El prompt propone Next.js, Supabase/PostGIS y colas. Para validar primero lo esencial (¿el expediente con datos oficiales trazables es útil?), esta versión es una extensión autónoma: las consultas al Catastro (servicio público, sin clave) las hace la propia extensión con un permiso de host opcional, y los expedientes se guardan en el dispositivo. El backend se añade cuando hagan falta cuentas, pagos, caché compartida, claves privadas o informes de pago, que no pueden vivir en la extensión.

## Componentes actuales (`extension/src`)
- `core/evidence.ts`: `Field<T>` con estado de verificación (7 estados) y `Evidence` (fuente, URL, fecha).
- `core/property.ts`: `PropertyRecord`, checklist, discrepancias.
- `core/rc.ts`, `core/portals.ts`: validación de referencia catastral y detección de portal.
- `core/store.ts`: expedientes locales.
- `sources/registry.ts`: registro central de fuentes (valores desconocidos = null).
- `sources/provider.ts`: interfaz `GovernmentDataProvider` (validateConfiguration, checkAvailability, search, getByIdentifier, normalize, getSourceMetadata, getLastUpdated, getLimitations).
- `sources/catastro.ts`: primer conector. Añadir una fuente = nueva clase + entrada en el registro, sin tocar el núcleo.
- `components/ReportView.tsx`: informe básico, reutilizable por el futuro motor PDF.

## Reglas de diseño
- Ningún dato sin estado ni evidencia. Un dato ausente es `unavailable` o `not_queried`, nunca vacío ni inventado.
- Los fallos de una fuente no rompen el expediente.
- Se guarda una copia de la respuesta original (`snapshots`) de cada consulta para trazabilidad.
- Mapa (`components/MapView.tsx`, `core/geo.ts`): visor propio sin dependencias; teselas WMS como `<img>` (parcelas del Catastro y ortofoto PNOA del IGN) y clic -> `Consulta_RCCOOR` -> consulta de la parcela. Servicios y parámetros SIN verificar contra los reales.
- La extensión no lee el historial ni lee páginas por su cuenta. `activeTab` y `scripting` solo se usan, a petición del usuario, para leer la URL de la pestaña activa y, solo en los cuatro portales admitidos, ejecutar una búsqueda local de la referencia catastral que devuelve únicamente las coincidencias (`pages/sidepanel.tsx: scanPage`).

## Evolución prevista
Backend modular (Node/TS) + Supabase (Auth, PostgreSQL/PostGIS, Storage, RLS), cola de trabajos, motor PDF HTML+Playwright, Stripe, y reutilización de `core/` y `sources/` como paquetes compartidos.
