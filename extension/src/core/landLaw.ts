// Capa legal y de suelo de INMUEBLEXUS. NO emite veredictos: describe qué hay que comprobar y con qué estado de verificación.
// Todo el contenido de este archivo está escrito DE MEMORIA y sin leer la fuente oficial: estado 'supuesto' hasta que alguien
// abra la norma (BOE / boletín autonómico) y la cite con URL y fecha. Nada aquí es asesoramiento jurídico.
// El urbanismo es competencia autonómica y el uso real de cada parcela lo fija el planeamiento municipal: por eso la unidad es la
// comunidad autónoma (no la provincia) y siempre se remite al ayuntamiento.

export type LegalStatus = 'verificado' | 'supuesto' | 'desconocido';
export const LEGAL_STATUS_LABEL: Record<LegalStatus, string> = { verificado: 'VERIFICADO (fuente leída)', supuesto: 'SUPUESTO (de memoria, sin verificar)', desconocido: 'DESCONOCIDO' };

export type LandCase = 'urbana' | 'rustica_explotacion' | 'rustica_vivienda';
export const CASE_LABEL: Record<LandCase, string> = {
  urbana: 'Vivienda o inmueble urbano',
  rustica_explotacion: 'Finca rústica: explotación agraria',
  rustica_vivienda: 'Finca rústica: para vivir o recreo (cambio a residencial)',
};

export interface LegalRule { id: string; cases: LandCase[]; title: string; text: string; status: LegalStatus; source: string; url: string | null; checkedAt: string | null }

const R = (id: string, cases: LandCase[], title: string, text: string, source: string): LegalRule => ({ id, cases, title, text, status: 'supuesto', source, url: null, checkedAt: null });

/** Reglas de ámbito estatal. Sin URL ni fecha de comprobación: ninguna se ha leído en la fuente. */
export const STATE_RULES: LegalRule[] = [
  R('clasificacion', ['rustica_explotacion', 'rustica_vivienda', 'urbana'], 'Rústico catastral no es lo mismo que suelo no urbanizable',
    'La naturaleza rústica o urbana del Catastro puede no coincidir con la clasificación urbanística vigente. Lo que se puede hacer en la parcela lo dice el planeamiento municipal y la ley autonómica, no el Catastro ni el anuncio.',
    'Texto refundido de la Ley de Suelo y Rehabilitación Urbana (RDL 7/2015) y planeamiento municipal'),
  R('vivienda-rustico', ['rustica_vivienda'], 'Vivienda en suelo rústico: no se presume el derecho a edificar',
    'En general, edificar o destinar a vivienda una finca rústica solo cabe en los supuestos que cada comunidad regula (por ejemplo, vinculada a una explotación) y suele exigir autorización o licencia, a veces con trámite previo de la comunidad. Muchas fincas no lo permiten.',
    'Ley del suelo de cada comunidad autónoma y normas del municipio'),
  R('uso-existente', ['rustica_vivienda'], 'Edificación ya existente: legal, fuera de ordenación o sin licencia',
    'Una casa existente en rústico puede estar legalizada, fuera de ordenación (se tolera, con límites en obras) o ser irregular. Los plazos para que prescriba la acción de restablecimiento y las vías de regularización varían por comunidad.',
    'Ley del suelo autonómica y disciplina urbanística municipal'),
  R('obra-nueva', ['rustica_vivienda', 'urbana'], 'Obra nueva: licencia y certificado técnico para escriturar',
    'Para escriturar e inscribir una obra nueva suele exigirse acreditar la licencia y un certificado técnico. Sin ello, la edificación puede no acceder al Registro.',
    'Legislación estatal del suelo y notarial-registral'),
  R('suministros', ['rustica_vivienda'], 'Agua, luz y saneamiento',
    'Las compañías suelen pedir título que acredite la legalidad de la edificación para dar de alta suministros. La acometida en rústico puede ser costosa o inviable (pozo, fosa séptica, placas), y puede requerir permisos de aguas.',
    'Normativa sectorial de aguas y de suministros; condiciones de cada compañía'),
  R('afecciones', ['rustica_explotacion', 'rustica_vivienda', 'urbana'], 'Afecciones sectoriales',
    'Pueden limitar o prohibir usos: espacios naturales protegidos y Red Natura 2000, costas, dominio público hidráulico y zonas inundables, vías pecuarias, montes, carreteras, patrimonio, riesgo de incendio.',
    'Legislación sectorial estatal y autonómica'),
  R('umc', ['rustica_explotacion', 'rustica_vivienda'], 'Unidad mínima de cultivo y segregación',
    'Las fincas rústicas no pueden dividirse por debajo de la unidad mínima de cultivo que fije la comunidad. Esto afecta a segregar, a repartir y a revender por partes.',
    'Ley 19/1995 de Modernización de las Explotaciones Agrarias y normativa autonómica'),
  R('colindantes', ['rustica_explotacion', 'rustica_vivienda'], 'Derechos de adquisición preferente',
    'En fincas rústicas pequeñas puede haber retracto o tanteo a favor de colindantes u otros titulares. Conviene comprobarlo antes de firmar.',
    'Código Civil y normativa agraria'),
  R('explotacion', ['rustica_explotacion'], 'Explotación agraria: condiciones de agricultor y ayudas',
    'Ser titular de una explotación agraria, agricultor profesional o joven agricultor abre (o cierra) ayudas y ventajas fiscales con condiciones propias. Hay que comprobar el registro de explotaciones de la comunidad y las convocatorias vigentes.',
    'Ley 19/1995 y normativa de ayudas (PAC y programas autonómicos)'),
  R('fiscalidad', ['urbana', 'rustica_explotacion', 'rustica_vivienda'], 'Impuesto de compra: ITP o IVA + AJD',
    'Según quién vende y qué se vende (suelo edificable, edificación nueva o segunda mano), se aplica ITP (tipo fijado por cada comunidad) o IVA más AJD. Confírmalo con un gestor y mete el tipo real en la calculadora.',
    'Normativa del ITP/IVA/AJD y tipos autonómicos'),
  R('urbanistico', ['rustica_explotacion', 'rustica_vivienda', 'urbana'], 'Cédula o informe urbanístico y nota simple',
    'El ayuntamiento puede certificar la clasificación y los usos de la parcela (cédula, certificado o informe urbanístico). La nota simple del Registro informa de titularidad y cargas. Son los dos primeros documentos antes de ofertar.',
    'Ayuntamiento del municipio; Registro de la Propiedad'),
];

// ---------- Comunidades autónomas ----------
export interface Ccaa { id: string; name: string; urbanismLaw: string | null; provinces: string[] }
/** `urbanismLaw`: norma de urbanismo/suelo que el autor recuerda; SUPUESTO, sin verificar y posiblemente modificada o derogada. null = no se recuerda. */
export const CCAA: Ccaa[] = [
  { id: 'AND', name: 'Andalucía', urbanismLaw: 'Ley 7/2021 (LISTA)', provinces: ['almeria', 'cadiz', 'cordoba', 'granada', 'huelva', 'jaen', 'malaga', 'sevilla'] },
  { id: 'ARA', name: 'Aragón', urbanismLaw: 'Decreto Legislativo 1/2014', provinces: ['huesca', 'teruel', 'zaragoza'] },
  { id: 'AST', name: 'Asturias', urbanismLaw: 'Decreto Legislativo 1/2004', provinces: ['asturias'] },
  { id: 'BAL', name: 'Illes Balears', urbanismLaw: 'Ley 12/2017 (LUIB)', provinces: ['illes balears', 'baleares'] },
  { id: 'CAN', name: 'Canarias', urbanismLaw: 'Ley 4/2017 del Suelo y de los Espacios Naturales Protegidos', provinces: ['las palmas', 'santa cruz de tenerife'] },
  { id: 'CNT', name: 'Cantabria', urbanismLaw: 'Ley 2/2001', provinces: ['cantabria'] },
  { id: 'CYL', name: 'Castilla y León', urbanismLaw: 'Ley 5/1999', provinces: ['avila', 'burgos', 'leon', 'palencia', 'salamanca', 'segovia', 'soria', 'valladolid', 'zamora'] },
  { id: 'CLM', name: 'Castilla-La Mancha', urbanismLaw: 'Decreto Legislativo 1/2010', provinces: ['albacete', 'ciudad real', 'cuenca', 'guadalajara', 'toledo'] },
  { id: 'CAT', name: 'Cataluña', urbanismLaw: 'Decreto Legislativo 1/2010', provinces: ['barcelona', 'girona', 'lleida', 'tarragona'] },
  { id: 'VAL', name: 'Comunitat Valenciana', urbanismLaw: 'Ley 5/2014 (LOTUP)', provinces: ['alicante', 'alacant', 'castellon', 'castello', 'valencia', 'valencia/valencia'] },
  { id: 'EXT', name: 'Extremadura', urbanismLaw: 'Ley 11/2018 (LOTUS)', provinces: ['badajoz', 'caceres'] },
  { id: 'GAL', name: 'Galicia', urbanismLaw: 'Ley 2/2016', provinces: ['a coruna', 'coruna', 'lugo', 'ourense', 'orense', 'pontevedra'] },
  { id: 'MAD', name: 'Comunidad de Madrid', urbanismLaw: 'Ley 9/2001', provinces: ['madrid'] },
  { id: 'MUR', name: 'Región de Murcia', urbanismLaw: 'Ley 13/2015', provinces: ['murcia'] },
  { id: 'NAV', name: 'Navarra', urbanismLaw: 'Decreto Foral Legislativo 1/2017', provinces: ['navarra'] },
  { id: 'PVA', name: 'País Vasco', urbanismLaw: 'Ley 2/2006', provinces: ['alava', 'araba', 'bizkaia', 'vizcaya', 'gipuzkoa', 'guipuzcoa'] },
  { id: 'RIO', name: 'La Rioja', urbanismLaw: 'Ley 5/2006', provinces: ['la rioja', 'rioja'] },
  { id: 'CEU', name: 'Ceuta', urbanismLaw: null, provinces: ['ceuta'] },
  { id: 'MEL', name: 'Melilla', urbanismLaw: null, provinces: ['melilla'] },
];

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
/** Comunidad de una provincia tal y como la devuelve el Catastro (nombre libre, con acentos, cooficial o con barra). null = no reconocida: nunca se adivina. */
export function ccaaOfProvince(province: string | null | undefined): Ccaa | null {
  if (!province || !province.trim()) return null;
  const p = norm(province);
  const parts = [p, ...p.split('/').map((x) => x.trim()), p.replace(/^(la|el|las|los|a|o) /, '')];
  return CCAA.find((c) => c.provinces.some((q) => parts.includes(q))) ?? null;
}

// ---------- Caso de suelo ----------
/** Caso por defecto a partir del Catastro; el usuario lo puede cambiar (su intención decide). Rústico sin intención = explotación. */
export function defaultCase(classification: 'urbano' | 'rustico' | null | undefined, wantsToLive = false): LandCase {
  if (classification === 'urbano') return 'urbana';
  if (classification === 'rustico') return wantsToLive ? 'rustica_vivienda' : 'rustica_explotacion';
  return 'urbana';
}
export const rulesFor = (c: LandCase): LegalRule[] => STATE_RULES.filter((r) => r.cases.includes(c));

export interface Step { id: string; label: string }
/** Pasos concretos, en orden, para cada caso. No son plazos ni costes: son comprobaciones. */
export function nextSteps(c: LandCase): Step[] {
  const base: Step[] = [
    { id: 'nota', label: 'Pedir nota simple registral: titular, cargas, descripción de la finca y construcciones inscritas.' },
    { id: 'urb', label: 'Pedir al ayuntamiento cédula, certificado o informe urbanístico: clasificación, usos permitidos y situación de lo construido.' },
  ];
  if (c === 'urbana') return [...base, { id: 'lic', label: 'Comprobar licencias, cédula de habitabilidad o equivalente y certificado de eficiencia energética.' }];
  if (c === 'rustica_explotacion') return [...base,
    { id: 'sigpac', label: 'Contrastar SIGPAC (uso agrícola declarado) con la realidad y con quién cobra las ayudas hoy.' },
    { id: 'arrend', label: 'Comprobar arrendamientos y cultivadores en la finca.' },
    { id: 'agua', label: 'Comprobar derechos de agua o riego (concesión, pozo, comunidad de regantes).' },
    { id: 'umc', label: 'Comprobar la unidad mínima de cultivo y posibles derechos de colindantes.' }];
  return [...base,
    { id: 'exist', label: 'Si hay edificación: pedir licencia, proyecto y situación (legal, fuera de ordenación o sin licencia).' },
    { id: 'vivienda', label: 'Preguntar por escrito si la vivienda es autorizable en esa parcela y con qué trámites.' },
    { id: 'sumin', label: 'Preguntar a las compañías qué exigen para dar de alta agua y luz; presupuestar acometidas o alternativas.' },
    { id: 'afec', label: 'Comprobar afecciones: espacios protegidos, aguas, costas, vías pecuarias, montes.' },
    { id: 'tec', label: 'Encargar un informe técnico antes de ofertar si la viabilidad depende del permiso.' }];
}

export type Viability = 'comprobar' | 'incierta';
/** Nunca devuelve «sí». Rústico para vivir = incierta hasta que el ayuntamiento lo confirme por escrito. */
export function viability(c: LandCase): { level: Viability; text: string } {
  if (c === 'rustica_vivienda') return { level: 'incierta', text: 'Viabilidad INCIERTA: no se presume derecho a edificar ni a vivir. No ofertes contando con el cambio de uso hasta tener respuesta escrita del ayuntamiento.' };
  return { level: 'comprobar', text: 'Comprueba los documentos de la lista antes de ofertar.' };
}
