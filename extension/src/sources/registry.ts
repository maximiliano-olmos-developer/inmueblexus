// Central registry of public sources. Unknown values are null on purpose: nothing here is invented.
export type Implementation = 'implemented' | 'not_implemented';
export interface SourceRecord {
  id: string; name: string; organization: string; docsUrl: string; type: string;
  endpoint: string | null; format: string | null; auth: 'none' | 'api_key' | 'certificate' | 'unknown';
  license: string | null; coverage: string; updateFrequency: string | null; limitations: string[];
  implementation: Implementation;
  /** documented = endpoint appears in official documentation; live_tested = a real call was made and checked. */
  verification: 'live_tested' | 'documented' | 'unverified';
}

export const SOURCES: SourceRecord[] = [
  {
    id: 'catastro-callejero', name: 'Catastro: consulta de datos no protegidos (callejero)', organization: 'Dirección General del Catastro',
    docsUrl: 'https://www.catastro.hacienda.gob.es/ayuda/servicios_web.htm', type: 'Servicio web (ASMX)',
    endpoint: 'https://ovc.catastro.meh.es/ovcservweb/OVCSWLocalizacionRC/OVCCallejero.asmx', format: 'XML', auth: 'none',
    license: null, coverage: 'España salvo País Vasco y Navarra', updateFrequency: null,
    limitations: ['Sin titularidad ni valor catastral (datos protegidos).', 'La consulta no es una certificación y no tiene validez legal.', 'Catastro anuncia una migración tecnológica de sus servicios; el servicio ASMX podría cambiar.'],
    implementation: 'implemented', verification: 'documented',
  },
  {
    id: 'catastro-coordenadas', name: 'Catastro: coordenadas de una referencia catastral', organization: 'Dirección General del Catastro',
    docsUrl: 'https://www.catastro.hacienda.gob.es/ayuda/servicios_web.htm', type: 'Servicio web (ASMX)',
    endpoint: 'https://ovc.catastro.meh.es/ovcservweb/OVCSWLocalizacionRC/OVCCoordenadas.asmx', format: 'XML', auth: 'none',
    license: null, coverage: 'España salvo País Vasco y Navarra', updateFrequency: null,
    limitations: ['Devuelve un punto de referencia, no el contorno de la parcela.'], implementation: 'implemented', verification: 'documented',
  },
  {
    id: 'catastro-rccoor', name: 'Catastro: referencia catastral de un punto (coordenadas)', organization: 'Dirección General del Catastro',
    docsUrl: 'https://www.catastro.hacienda.gob.es/ayuda/servicios_web.htm', type: 'Servicio web (ASMX)',
    endpoint: 'https://ovc.catastro.meh.es/ovcservweb/OVCSWLocalizacionRC/OVCCoordenadas.asmx', format: 'XML', auth: 'none',
    license: null, coverage: 'España salvo País Vasco y Navarra', updateFrequency: null,
    limitations: ['Devuelve la parcela que contiene el punto. Si el punto del anuncio es aproximado, la parcela es una estimación y puede ser una vecina.'], implementation: 'implemented', verification: 'documented',
  },
  {
    id: 'cartociudad', name: 'CartoCiudad: geocodificador (nombre de lugar -> ubicación aproximada)', organization: 'Instituto Geográfico Nacional / CNIG',
    docsUrl: 'https://www.cartociudad.es/', type: 'API REST (JSON)', endpoint: 'https://www.cartociudad.es/geocoder/api/geocoder/candidates', format: 'JSON', auth: 'none',
    license: null, coverage: 'España', updateFrequency: null,
    limitations: ['Un nombre de localidad da un punto orientativo, no la parcela del anuncio.', 'Formato de respuesta sin verificar contra el servicio real.', 'Sondeo del 19/12/2026: la URL wfs-comunidad/services dio 404 (URL candidata incorrecta, no prueba que el servicio no exista).'], implementation: 'implemented', verification: 'unverified',
  },
  {
    id: 'catastro-inspire-cp', name: 'Catastro INSPIRE: parcelas catastrales (WFS 2.0, geometría y superficie gráfica)', organization: 'Dirección General del Catastro',
    docsUrl: 'https://ovc.catastro.meh.es/INSPIRE/', type: 'WFS INSPIRE', endpoint: 'https://ovc.catastro.meh.es/INSPIRE/wfsCP.aspx', format: 'GML 3.2 (EPSG:4326, orden latitud-longitud)', auth: 'none',
    license: 'Capabilities del servicio: «Fees: No conditions apply»; AccessConstraints remite a la licencia https://www.catastro.hacienda.gob.es/webinspire/documentos/Licencia_en.pdf (sin revisar en detalle).', coverage: 'España salvo País Vasco y Navarra', updateFrequency: null,
    limitations: ['Integrada en v0.8.0: parcelas por radio (typenames=cp:CadastralParcel + bbox), por referencia (consulta almacenada GetParcel) y vecinas (GetNeighbourParcel). Respuestas reales guardadas el 19/12/2026 (Arrecife, Madrid, Vilalba); sin probar aún desde Chrome.', 'Una parcela catastral NO es una vivienda en venta ni acredita titularidad.', 'Precisión nominal de la escala de captura de la cartografía.', 'Radio máximo por consulta de 300 m y pausa mínima de 400 ms entre peticiones.'],
    implementation: 'implemented', verification: 'live_tested',
  },
  {
    id: 'catastro-inspire-bu-ad', name: 'Catastro INSPIRE: edificios (BU) y direcciones (AD)', organization: 'Dirección General del Catastro',
    docsUrl: 'https://ovc.catastro.meh.es/INSPIRE/', type: 'WFS INSPIRE', endpoint: 'https://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx', format: 'XML (WFS 2.0)', auth: 'none',
    license: null, coverage: 'España salvo País Vasco y Navarra', updateFrequency: null,
    limitations: ['Sondeo del 19/12/2026: GetCapabilities y DescribeStoredQueries respondieron 200, pero GetFeature con typenames/bbox da «Parameter TYPENAMES not supported»: solo funcionan las consultas almacenadas (REFCAT, ID, COD_ZONA, CODVIA, MUN, POSTALCODE…).', 'Sin conector. Pendiente de elegir las consultas almacenadas y de guardar respuestas reales.'],
    implementation: 'not_implemented', verification: 'live_tested',
  },
  {
    id: 'boe-subastas', name: 'BOE: Portal de Subastas (valor, depósito, cargas y referencia catastral de cada bien)', organization: 'Agencia Estatal Boletín Oficial del Estado',
    docsUrl: 'https://subastas.boe.es/', type: 'Páginas web públicas (HTML), sin API oficial', endpoint: 'https://subastas.boe.es/detalleSubasta.php?idSub=&ver=1|3', format: 'HTML', auth: 'none',
    license: 'Condiciones generales de reutilización de la AEBOE (27/06/2024): permite uso comercial citando «Basado en datos de la Agencia Estatal Boletín Oficial del Estado». Que alcancen a subastas.boe.es sin confirmar.', coverage: 'Subastas judiciales, de la Agencia Tributaria y otras administraciones publicadas en el portal', updateFrequency: null,
    limitations: ['No hay API oficial: se leen las pestañas públicas de cada subasta y el formato de la página puede cambiar.', 'Cargas, situación posesoria y descripción son texto de la autoridad gestora; no se verifican ni se interpretan.', 'Algunos edictos no publican la referencia catastral: entonces solo se puede buscar por dirección.', 'Pendiente de contrastar con el portal real (ver scripts/check-boe.sh).'],
    implementation: 'implemented', verification: 'unverified',
  },
  {
    id: 'cnig-ign', name: 'IGN / CNIG: ortofoto PNOA (WMS) y APIs de features', organization: 'Instituto Geográfico Nacional / CNIG',
    docsUrl: 'https://www.ign.es/web/ign/portal/ide-area-nodo-ide-ign', type: 'WMS y API OGC (JSON)', endpoint: 'https://www.ign.es/wms-inspire/pnoa-ma', format: 'JPEG (GetMap) / XML (GetCapabilities)', auth: 'none',
    license: null, coverage: 'España', updateFrequency: null,
    limitations: ['Integrada solo como fondo de ortofoto de la pestaña Mapa (capa OI.OrthoimageCoverage, EPSG:3857); en Chrome real cargó la ortofoto de una parcela (7/12/2026).', 'Sondeo del 19/12/2026: GetCapabilities respondió HTTP 200 con CORS abierto y lista las capas OI.OrthoimageCoverage, OI.MosaicElement y fondo.', 'No integrado: ortofotos históricas, comparación de épocas, api-features.ign.es / api-features.idee.es (respondieron 200 en JSON). Licencia y atribución sin revisar.'],
    implementation: 'implemented', verification: 'live_tested',
  },
  {
    id: 'sigpac', name: 'SIGPAC: parcelas y recintos agrícolas (WMS GetFeatureInfo)', organization: 'Ministerio de Agricultura, Pesca y Alimentación',
    docsUrl: 'https://www.mapa.gob.es/es/agricultura/temas/sistema-de-informacion-geografica-de-parcelas-agricolas-sigpac-/', type: 'WMS', endpoint: 'https://wms.mapa.gob.es/sigpac/ows', format: 'JSON (GetFeatureInfo, capa AU.Sigpac:recinto)', auth: 'none',
    license: null, coverage: 'España', updateFrequency: null,
    limitations: ['Integrada (v0.7.4) solo como consulta manual del recinto agrícola en el punto catastral de una parcela rústica: polígono, parcela, recinto, uso, superficie, pendiente e incidencias. Probada con respuestas reales del 19/12/2026 (Vilalba, Lugo); sin probar aún en Chrome.', 'El servicio declara GetFeatureInfo en text/html y application/json (text/plain da ForbiddenFormat). Su JSON NO es válido (trae la plantilla «$ {feature.altitud.value}» sin rellenar): el conector la sanea y no usa la altitud.', 'Falla a ratos con «502 Proxy Error» (7 de 9 peticiones en un sondeo): se reintenta hasta 4 veces y, si persiste, se avisa sin inventar datos.', 'Requiere el permiso opcional https://wms.mapa.gob.es/*, que Chrome pide al pulsar el botón.', 'Licencia y condiciones de reutilización sin revisar. Segundo candidato que respondió: sigpac-hubcloud.es/wms (no usado).', 'SIGPAC es uso agrícola declarado: no acredita titularidad, linderos ni clasificación urbanística, y el recinto puede no coincidir con toda la parcela catastral.'],
    implementation: 'implemented', verification: 'live_tested',
  },
  {
    id: 'ine', name: 'INE: API JSON (INEbase)', organization: 'Instituto Nacional de Estadística',
    docsUrl: 'https://www.ine.es/dyngs/DataLab/manual.html?cid=45', type: 'API REST (JSON)', endpoint: 'https://servicios.ine.es/wstempus/js/ES/OPERACIONES_DISPONIBLES', format: 'JSON', auth: 'none',
    license: null, coverage: 'España', updateFrequency: null,
    limitations: ['Sondeo del 19/12/2026: el servicio respondió HTTP 200 con CORS abierto. Eso solo prueba que el endpoint existe; no hay conector, ni licencia revisada, ni contraste de datos.','Hay que localizar las series por municipio y no mezclar códigos del INE con los del Catastro sin una tabla de equivalencia validada.'],
    implementation: 'not_implemented', verification: 'live_tested',
  },
  {
    id: 'boe', name: 'BOE: datos abiertos (sumarios y legislación consolidada)', organization: 'Agencia Estatal Boletín Oficial del Estado',
    docsUrl: 'https://www.boe.es/datosabiertos/', type: 'API REST (JSON)', endpoint: 'https://www.boe.es/datosabiertos/api/legislacion-consolidada', format: 'JSON', auth: 'none',
    license: null, coverage: 'España', updateFrequency: null,
    limitations: ['Sondeo del 19/12/2026: el servicio respondió HTTP 200 con CORS abierto. Eso solo prueba que el endpoint existe; no hay conector, ni licencia revisada, ni contraste de datos.','Probados además el sumario del día (api/boe/sumario/AAAAMMDD, 200) y la legislación consolidada (200).','Reutilización: citar «Basado en datos de la Agencia Estatal Boletín Oficial del Estado» con enlace; no sugerir carácter oficial. Los textos consolidados son informativos.'],
    implementation: 'not_implemented', verification: 'live_tested',
  },
  ...([
    ['sareb', 'SAREB: activos inmobiliarios por municipio y provincia', 'Sociedad de Gestión de Activos procedentes de la Reestructuración Bancaria (SAREB)', 'https://www.sareb.es/'],
    ['caixabank-buildingcenter', 'CaixaBank / BuildingCenter: portal de inmuebles', 'CaixaBank / BuildingCenter', 'https://www.cabanksrealestate.com/'],
    ['santander', 'Banco Santander: portal de inmuebles', 'Banco Santander', 'https://www.bancosantander.es/'],
    ['bbva', 'BBVA: portal de inmuebles', 'BBVA', 'https://www.bbva.es/'],
    ['sabadell-solvia', 'Banco Sabadell / Solvia: portal de inmuebles', 'Banco Sabadell / Solvia', 'https://www.solvia.es/'],
    ['altamira', 'Altamira: portal de inmuebles', 'Altamira Asset Management', 'https://www.altamirainmuebles.com/'],
    ['aliseda', 'Aliseda: portal de inmuebles', 'Aliseda Inmobiliaria', 'https://www.alisedainmobiliaria.com/'],
    ['servihabitat', 'Servihabitat: portal de inmuebles', 'Servihabitat', 'https://www.servihabitat.com/'],
    ['hipoges', 'Hipoges: portal de inmuebles', 'Hipoges', 'https://www.hipoges.com/'],
    ['anticipa', 'Anticipa: portal de inmuebles', 'Anticipa Real Estate', 'https://www.anticipa.es/'],
  ] as const).map(([id, name, organization, docsUrl]): SourceRecord => ({
    id, name, organization, docsUrl, type: 'Adaptador preparado (sin conexión)', endpoint: null, format: null, auth: 'unknown', license: null,
    coverage: 'Pendiente de investigar', updateFrequency: null,
    limitations: ['No integrada: no se ha confirmado ninguna API pública ni se han revisado las condiciones de uso del portal. No se presupone que exista.', 'No se extraen datos de este portal. Mientras tanto, un inmueble solo puede etiquetarse con esta procedencia si el usuario aporta una evidencia (p. ej. el enlace al anuncio de la entidad).', 'Vía legítima futura: acuerdo de datos, feed autorizado o lectura del anuncio abierto por el usuario cuando las condiciones de uso lo permitan.'],
    implementation: 'not_implemented', verification: 'unverified',
  })),
  ...([
    ['miteco', 'MITECO: espacios protegidos, riesgos ambientales', 'Ministerio para la Transición Ecológica', 'https://www.miteco.gob.es/'],
    ['aemet', 'AEMET: climatología', 'Agencia Estatal de Meteorología', 'https://opendata.aemet.es/'],
  ] as const).map(([id, name, organization, docsUrl]): SourceRecord => ({
    id, name, organization, docsUrl, type: 'Pendiente de investigar', endpoint: null, format: null, auth: 'unknown', license: null,
    coverage: 'Pendiente de investigar', updateFrequency: null, limitations: ['No integrada. Hay que confirmar disponibilidad real, licencia y condiciones de acceso.'],
    implementation: 'not_implemented', verification: 'unverified',
  })),
];
export const getSource = (id: string) => SOURCES.find((s) => s.id === id);
