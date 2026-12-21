// Registro de citas jurídicas de INMUEBLEXUS. Cada cita dice qué se leyó, dónde y cuándo; nada se marca VERIFICADO sin haber leído la fuente oficial.
// Sistema de estados (prompt §7): verificado | parcialmente_verificado | no_verificado | contradictorio.
export type Verification = 'verificado' | 'parcialmente_verificado' | 'no_verificado' | 'contradictorio';
export const VERIFICATION_LABEL: Record<Verification, string> = {
  verificado: 'VERIFICADO', parcialmente_verificado: 'PARCIALMENTE VERIFICADO', no_verificado: 'NO VERIFICADO', contradictorio: 'CONTRADICTORIO',
};
export interface CitationSource { url: string; kind: 'oficial' | 'secundaria'; note?: string }
export interface Citation {
  id: string; title: string; /** Organismo responsable */ issuer: string;
  article: string | null; published: string | null; /** Última modificación COMPROBADA; null = no comprobada */ lastModifiedChecked: string | null;
  consulted: string; scope: string; verification: Verification; sources: CitationSource[];
  /** Qué se comprobó y qué no */ checked: string; limits: string;
}
export const CONSULTED = '2026-12-20';

export const CITATIONS: Citation[] = [
  {
    id: 'ley-4-2017-canarias', title: 'Ley 4/2017, de 13 de julio, del Suelo y de los Espacios Naturales Protegidos de Canarias', issuer: 'Parlamento de Canarias (publicada en BOC y BOE)',
    article: null, published: '2017-09-08', lastModifiedChecked: null, consulted: CONSULTED, scope: 'Canarias', verification: 'parcialmente_verificado',
    sources: [{ url: 'https://www.boe.es/boe/dias/2017/09/08/pdfs/BOE-A-2017-10295.pdf', kind: 'oficial', note: 'BOE núm. 216, ref. BOE-A-2017-10295; BOC núm. 138 de 19/07/2017' }],
    checked: 'Existencia, número, fecha, referencia BOE y entrada en vigor (1/9/2017). Constan modificaciones posteriores (Ley 3/2023, Decreto-ley 7/2022, Decreto-ley 6/2025 de 15/12/2025) y una actualización en trámite.',
    limits: 'No se han leído los artículos ni el texto consolidado vigente. No consta la fecha de la última modificación en vigor: no usar como régimen cerrado.',
  },
  {
    id: 'sts-1917-2024', title: 'Sentencia del Tribunal Supremo 1917/2024, de 5 de diciembre de 2024 (rec. 7459/2022; ECLI:ES:TS:2024:6022)', issuer: 'Tribunal Supremo, Sala de lo Contencioso-Administrativo, Sección 5.ª (ponente: Carlos Lesmes Serrano)',
    article: null, published: '2024-12-05', lastModifiedChecked: null, consulted: CONSULTED, scope: 'Estatal (jurisprudencia); resuelve un caso en un camping de Tarragona (TSJ de Cataluña)', verification: 'parcialmente_verificado',
    sources: [
      { url: 'https://laadministracionaldia.inap.es/noticia.asp?id=1253718', kind: 'secundaria', note: 'INAP, reproduce el fallo' },
      { url: 'https://www.civil-mercantil.com/sites/civil-mercantil.com/files/5260.pdf', kind: 'secundaria', note: 'Texto de la sentencia' },
    ],
    checked: 'Fallo y doctrina leídos en fuentes secundarias coincidentes: las «mobile home» son asimilables a las casas prefabricadas a efectos de exigir licencia urbanística por uso del suelo, y la licencia de actividad de un camping no la sustituye.',
    limits: 'No se ha leído en CENDOJ (fuente oficial). El caso era un camping: aplicarlo a una parcela rústica o a una tiny house es una inferencia, no la doctrina del fallo. La sentencia no dice que la instalación esté permitida, solo que exige licencia.',
  },
  {
    id: 'rdl-7-2015', title: 'Real Decreto Legislativo 7/2015, texto refundido de la Ley de Suelo y Rehabilitación Urbana', issuer: 'Estado (BOE)',
    article: null, published: null, lastModifiedChecked: null, consulted: CONSULTED, scope: 'Estatal', verification: 'no_verificado',
    sources: [], checked: 'Nada en esta sesión: no se pudo abrir el BOE desde el entorno de desarrollo.', limits: 'Citada de memoria. Falta leer el texto consolidado y anotar la fecha de la última modificación.',
  },
];
export const citation = (id: string): Citation | undefined => CITATIONS.find((c) => c.id === id);
