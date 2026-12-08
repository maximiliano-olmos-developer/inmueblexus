# Fuentes de datos

## Catastro (en uso)
- Cobertura: toda España salvo País Vasco y Navarra (según la descripción oficial del servicio en datos.gob.es). Canarias incluida.
- Datos: no protegidos, sin titularidad ni valor catastral. La propia ayuda del Catastro indica que la consulta no es una certificación y no tiene validez legal.
- Endpoints usados (documentados oficialmente y en uso por terceros), método GET, respuesta XML:
  - `https://ovc.catastro.meh.es/ovcservweb/OVCSWLocalizacionRC/OVCCallejero.asmx/Consulta_DNPRC?Provincia=&Municipio=&RC=`
  - `https://ovc.catastro.meh.es/ovcservweb/OVCSWLocalizacionRC/OVCCoordenadas.asmx/Consulta_CPMRC?Provincia=&Municipio=&SRS=EPSG:4326&RC=` (referencia de 14 caracteres)
  - Disponibilidad: `.../ovccallejerocodigos.asmx/ConsultaProvincia`
  - `https://ovc.catastro.meh.es/ovcservweb/OVCSWLocalizacionRC/OVCCoordenadas.asmx/Consulta_RCCOOR?SRS=EPSG:4326&Coordenada_X=&Coordenada_Y=` (referencia de la parcela que contiene un punto). Se usa en el clic del mapa y para **estimar** la referencia de un anuncio a partir de su ubicación aproximada (5 puntos: centro y 25 m N/S/E/O). Sin verificar contra el servicio real; el punto de los portales suele ser aproximado, así que el resultado puede ser una parcela vecina.
- Aviso oficial: el Catastro indica que está migrando tecnológicamente sus servicios (empezó por los de datos protegidos, que pasan de ASMX a WCF). Los ASMX podrían dejar de funcionar: vigilar y migrar. Existe además un endpoint WCF/JSON citado por terceros (`.../OVCWcfCallejero/COVCCallejero.svc/json/Consulta_DNPRC`) que **no** se ha verificado en documentación oficial y no se usa.
- **Pendiente crítico:** los nombres de elementos XML del parser (`bico/bi/idbi/rc`, `dt`, `debi`, `lrcdnp`, `geo/xcen/ycen`…) se escribieron según la estructura documentada, pero solo se han probado con respuestas sintéticas. Hay que contrastarlos con respuestas reales y guardar fixtures reales.
- Condiciones de uso y límites de peticiones: no confirmados. Revisar los términos de la Sede Electrónica antes de uso comercial, y añadir límite de peticiones y caché.
- Las referencias catastrales de la ayuda oficial y de terceros se citan solo como documentación; no se usan datos de ejemplo reales en el repositorio.

## Catastro INSPIRE (parcelas, edificios, direcciones)
Registrado, **no integrado**. URL de documentación aportada: https://ovc.catastro.meh.es/INSPIRE/. Falta confirmar endpoints WFS vigentes, límites y licencia.

## IGN/CNIG, SIGPAC, INE, BOE, MITECO, AEMET
Registrados como "pendiente de investigar". No se han comprobado disponibilidad, licencia ni autenticación (AEMET suele requerir clave: confirmar).

## Información que NO existe como API pública libre
Titularidad, hipotecas y embargos (nota simple registral, con requisitos), deuda individual de IBI, deuda de comunidad, expedientes urbanísticos no publicados. El producto los trata como documentación a solicitar (checklist), no como consultas automáticas.

## Catálogos citados en la conversación previa (sin verificar)
Repositorios de terceros (p. ej. "Administracion-fuentes-publicas" de BquantFinance, OSINT-Tools-Spain, esri-es/open-data) y sus cifras proceden de otra IA y no se han revisado aquí. Antes de basarse en ellos: confirmar que existen, su licencia y que los endpoints siguen vigentes.
