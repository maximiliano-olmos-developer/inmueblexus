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
    limitations: ['Un nombre de localidad da un punto orientativo, no la parcela del anuncio.', 'Formato de respuesta sin verificar contra el servicio real.'], implementation: 'implemented', verification: 'unverified',
  },
  {
    id: 'catastro-inspire', name: 'Catastro: servicios INSPIRE (parcelas, edificios, direcciones)', organization: 'Dirección General del Catastro',
    docsUrl: 'https://ovc.catastro.meh.es/INSPIRE/', type: 'WFS INSPIRE', endpoint: null, format: null, auth: 'none',
    license: null, coverage: 'España salvo País Vasco y Navarra', updateFrequency: null,
    limitations: ['Pendiente de revisar la documentación vigente y las condiciones de uso antes de integrarlo.'], implementation: 'not_implemented', verification: 'unverified',
  },
  {
    id: 'boe-subastas', name: 'BOE: Portal de Subastas (valor, depósito, cargas y referencia catastral de cada bien)', organization: 'Agencia Estatal Boletín Oficial del Estado',
    docsUrl: 'https://subastas.boe.es/', type: 'Páginas web públicas (HTML), sin API oficial', endpoint: 'https://subastas.boe.es/detalleSubasta.php?idSub=&ver=1|3', format: 'HTML', auth: 'none',
    license: 'Condiciones generales de reutilización de la AEBOE (27/06/2024): permite uso comercial citando «Basado en datos de la Agencia Estatal Boletín Oficial del Estado». Que alcancen a subastas.boe.es sin confirmar.', coverage: 'Subastas judiciales, de la Agencia Tributaria y otras administraciones publicadas en el portal', updateFrequency: null,
    limitations: ['No hay API oficial: se leen las pestañas públicas de cada subasta y el formato de la página puede cambiar.', 'Cargas, situación posesoria y descripción son texto de la autoridad gestora; no se verifican ni se interpretan.', 'Algunos edictos no publican la referencia catastral: entonces solo se puede buscar por dirección.', 'Pendiente de contrastar con el portal real (ver scripts/check-boe.sh).'],
    implementation: 'implemented', verification: 'unverified',
  },
  ...([
    ['cnig-ign', 'IGN / CNIG: cartografía, PNOA, LiDAR', 'Instituto Geográfico Nacional', 'https://centrodedescargas.cnig.es/'],
    ['sigpac', 'SIGPAC: parcelas y recintos agrícolas', 'Ministerio de Agricultura', 'https://sigpac.mapa.gob.es/'],
    ['ine', 'INE: población, hogares, renta', 'Instituto Nacional de Estadística', 'https://www.ine.es/'],
    ['boe', 'BOE: legislación y publicaciones', 'Agencia Estatal Boletín Oficial del Estado', 'https://www.boe.es/'],
    ['miteco', 'MITECO: espacios protegidos, riesgos ambientales', 'Ministerio para la Transición Ecológica', 'https://www.miteco.gob.es/'],
    ['aemet', 'AEMET: climatología', 'Agencia Estatal de Meteorología', 'https://opendata.aemet.es/'],
  ] as const).map(([id, name, organization, docsUrl]): SourceRecord => ({
    id, name, organization, docsUrl, type: 'Pendiente de investigar', endpoint: null, format: null, auth: 'unknown', license: null,
    coverage: 'Pendiente de investigar', updateFrequency: null, limitations: ['No integrada. Hay que confirmar disponibilidad real, licencia y condiciones de acceso.'],
    implementation: 'not_implemented', verification: 'unverified',
  })),
];
export const getSource = (id: string) => SOURCES.find((s) => s.id === id);
