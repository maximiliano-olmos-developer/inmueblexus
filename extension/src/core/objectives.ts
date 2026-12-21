// Motor determinista de objetivos (prompt §4 y §5). NO usa IA ni inventa: la conclusión sobre si un uso está PERMITIDO exige hechos de
// planeamiento verificados, que hoy ninguna fuente integrada aporta. Sin ellos la respuesta es NO_DETERMINADO, nunca un permiso implícito.
import type { LandCase } from './landLaw';

export type Verdict = 'PERMITIDO' | 'PERMITIDO_CON_CONDICIONES' | 'REQUIERE_AUTORIZACION' | 'NO_PERMITIDO' | 'NO_DETERMINADO';
export const VERDICT_LABEL: Record<Verdict, string> = {
  PERMITIDO: 'PERMITIDO', PERMITIDO_CON_CONDICIONES: 'PERMITIDO CON CONDICIONES', REQUIERE_AUTORIZACION: 'REQUIERE AUTORIZACIÓN', NO_PERMITIDO: 'NO PERMITIDO', NO_DETERMINADO: 'NO DETERMINADO',
};
export type ObjectiveId = 'vivienda' | 'tiny_ruedas' | 'tiny_sin_ruedas' | 'prefabricada' | 'mobile_home' | 'autocaravana' | 'vivir_finca' | 'cultivar' | 'negocio' | 'turistico' | 'invertir' | 'saber';
export interface Objective { id: ObjectiveId; label: string; group: 'construir' | 'movil' | 'finca' | 'negocio' | 'inversion' }
export const OBJECTIVES: Objective[] = [
  { id: 'vivienda', label: 'Quiero construir una vivienda', group: 'construir' },
  { id: 'prefabricada', label: 'Quiero instalar una casa prefabricada o modular', group: 'construir' },
  { id: 'tiny_sin_ruedas', label: 'Quiero instalar una tiny house sin ruedas', group: 'movil' },
  { id: 'tiny_ruedas', label: 'Quiero instalar una tiny house sobre ruedas', group: 'movil' },
  { id: 'mobile_home', label: 'Quiero instalar una mobile home', group: 'movil' },
  { id: 'autocaravana', label: 'Quiero vivir en una caravana o autocaravana', group: 'movil' },
  { id: 'vivir_finca', label: 'Quiero vivir en una finca', group: 'finca' },
  { id: 'cultivar', label: 'Quiero cultivar o criar animales', group: 'finca' },
  { id: 'negocio', label: 'Quiero desarrollar un negocio', group: 'negocio' },
  { id: 'turistico', label: 'Quiero un alojamiento turístico', group: 'negocio' },
  { id: 'invertir', label: 'Quiero comprar para invertir', group: 'inversion' },
  { id: 'saber', label: 'Quiero saber qué puedo hacer legalmente', group: 'inversion' },
];

/** Hechos de planeamiento aportados con fuente oficial. Hoy no hay ninguna fuente integrada que los rellene: el usuario puede cargarlos a mano desde el certificado del ayuntamiento. */
export interface PlanningFacts { source: string; documentDate: string; verified: boolean; allowsUse: 'si' | 'condiciones' | 'no' | 'desconocido'; conditions?: string }
export interface Ctx { objective: ObjectiveId; landCase: LandCase; ccaaName: string | null; municipality: string | null; planning?: PlanningFacts | null }

export interface Analysis {
  /** ¿Se permite el USO del suelo para esto? Depende del planeamiento. */
  use: Verdict;
  /** ¿Hace falta título administrativo? Distinto de lo anterior. */
  authorization: 'requiere' | 'no_determinado';
  citationIds: string[];
  /** Lo que se sabe y con qué alcance */ notes: string[];
  documents: string[]; questions: string[];
}

const BASE_DOCS = ['Nota simple registral actualizada', 'Certificado o informe urbanístico del ayuntamiento (clasificación, categoría, usos, parámetros)', 'Informe de afecciones sectoriales (espacios protegidos, aguas, costas, carreteras, patrimonio, incendios)'];
const NOT_BY_WHEELS = 'No se presume que tener ruedas, ser transportable, carecer de cimentación o no tener suministros elimine la necesidad de autorización urbanística.';

export function analyze(c: Ctx): Analysis {
  const o = OBJECTIVES.find((x) => x.id === c.objective)!;
  const where = c.municipality ? ` en ${c.municipality}` : '';
  const notes: string[] = []; const cit: string[] = []; const docs = [...BASE_DOCS];
  const questions: string[] = [`¿Qué clasificación, categoría y calificación urbanística tiene esta parcela según el planeamiento vigente${where}?`, 'Instrumento de planeamiento vigente y fecha de su última modificación.'];
  let authorization: Analysis['authorization'] = 'no_determinado';

  if (['tiny_ruedas', 'tiny_sin_ruedas', 'prefabricada', 'mobile_home', 'autocaravana'].includes(o.id)) notes.push(NOT_BY_WHEELS);
  if (o.id === 'mobile_home') {
    cit.push('sts-1917-2024'); authorization = 'requiere';
    notes.push('El Tribunal Supremo (STS 1917/2024) las asimila a las casas prefabricadas a efectos de exigir licencia urbanística por uso del suelo. El caso era un camping: para una parcela rústica o urbana es una inferencia razonable, no la doctrina del fallo. Que haya que pedir licencia NO significa que se vaya a conceder ni que el uso esté permitido.');
    docs.push('Licencia urbanística o título equivalente (a solicitar al ayuntamiento)');
    questions.push('¿Se puede instalar una mobile home en esta parcela? ¿Con qué licencia o título y con qué condiciones?', '¿Puede usarse como residencia habitual o solo de forma temporal?');
  } else if (o.id === 'prefabricada') {
    cit.push('sts-1917-2024'); authorization = 'requiere';
    notes.push('Las casas prefabricadas requieren licencia urbanística por uso del suelo según la doctrina citada por el Tribunal Supremo (STS 1917/2024). Falta comprobar el régimen concreto de la comunidad y del municipio.');
    docs.push('Licencia urbanística y proyecto técnico (según exija la normativa local)');
    questions.push('¿Está permitida una vivienda prefabricada o modular? ¿Qué licencia, proyecto técnico y título de primera ocupación o equivalente hacen falta?');
  } else if (o.id === 'tiny_ruedas' || o.id === 'tiny_sin_ruedas') {
    cit.push('sts-1917-2024');
    notes.push('No hay doctrina verificada específica para tiny houses. Si se asimila a una mobile home o a una prefabricada, podría exigirse licencia; si es un vehículo homologado, el régimen puede ser distinto. Esto SE DEBE confirmar por escrito con el ayuntamiento antes de comprar.');
    questions.push('¿Cómo clasifica el ayuntamiento una tiny house (con y sin ruedas) a efectos de licencia y de uso del suelo?', '¿Se admite como vivienda habitual?');
  } else if (o.id === 'autocaravana') {
    notes.push('Estacionar o pernoctar, instalar una caravana como vivienda fija y usarla como residencia son situaciones distintas con regímenes distintos (tráfico, ordenanzas, urbanismo). No hay conclusión verificada.');
    questions.push('¿Se permite instalar una caravana o autocaravana como residencia en esta parcela? ¿Hay ordenanza municipal aplicable y qué condiciones impone?');
  } else if (o.id === 'vivienda' || o.id === 'vivir_finca') {
    if (c.landCase === 'rustica_vivienda' || c.landCase === 'rustica_explotacion') notes.push('En suelo rústico, la propiedad privada no da derecho a edificar: la vivienda solo cabe en los supuestos que regule la comunidad y concrete el planeamiento.');
    docs.push('Cédula urbanística o certificado de parámetros edificatorios (parcela mínima, ocupación, retranqueos, altura)');
    questions.push('¿Es autorizable una vivienda en esta parcela? Parcela mínima, edificabilidad, retranqueos, altura y trámites.', '¿Tiene la parcela acceso rodado legal y servicios exigibles?');
  } else if (o.id === 'cultivar') {
    notes.push('El uso agrario y ganadero suele ser el uso propio del suelo rústico, pero las instalaciones, las naves y las condiciones ambientales pueden requerir autorizaciones.');
    docs.push('Si hay ganado: autorizaciones ganaderas y ambientales aplicables');
    questions.push('¿Qué instalaciones agrarias o ganaderas se permiten y con qué autorizaciones?');
  } else if (o.id === 'turistico') {
    notes.push('El uso turístico exige normativa turística y urbanística; en rústico suele estar especialmente limitado. No hay conclusión verificada.');
    questions.push('¿Se permite un alojamiento turístico en esta parcela? ¿Qué título habilitante hace falta?');
  } else if (o.id === 'negocio') {
    questions.push('¿Es compatible la actividad que pretendo con los usos de esta parcela? ¿Qué licencia de actividad hace falta?');
  } else {
    questions.push('¿Qué usos y construcciones se permiten en esta parcela, cuáles se prohíben y cuáles se autorizan con condiciones?');
  }

  let use: Verdict = 'NO_DETERMINADO';
  if (c.planning?.verified) {
    if (c.planning.allowsUse === 'si') use = 'PERMITIDO'; else if (c.planning.allowsUse === 'condiciones') use = 'PERMITIDO_CON_CONDICIONES'; else if (c.planning.allowsUse === 'no') use = 'NO_PERMITIDO';
    notes.push(`Dato de planeamiento aportado: ${c.planning.source} (${c.planning.documentDate}). ${c.planning.conditions ?? ''}`.trim());
  }
  if (use === 'NO_DETERMINADO' && authorization === 'requiere') use = 'REQUIERE_AUTORIZACION';
  return { use, authorization, citationIds: cit, notes, documents: [...new Set(docs)], questions: [...new Set(questions)] };
}
