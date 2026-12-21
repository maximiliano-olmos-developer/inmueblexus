// Borrador de solicitud de información urbanística al ayuntamiento. INMUEBLEXUS NO la presenta ni simula respuesta: el texto se copia o descarga y lo presenta la persona.
// No se piden ni se guardan datos personales: los campos del solicitante van entre corchetes para rellenar a mano.
import { OBJECTIVES, type Analysis, type ObjectiveId } from './objectives';

export interface RequestInput { municipality: string | null; province: string | null; rc: string | null; address: string | null; objective: ObjectiveId; analysis: Analysis; date: string }
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function townHallRequest(i: RequestInput): string {
  const o = OBJECTIVES.find((x) => x.id === i.objective)!;
  const muni = i.municipality ?? '[MUNICIPIO]';
  const parcel = [i.rc ? `referencia catastral ${i.rc}` : null, i.address ? `situada en ${i.address}` : null, i.province ? `provincia de ${cap(i.province.toLowerCase())}` : null].filter(Boolean).join(', ') || '[IDENTIFICACIÓN DE LA PARCELA]';
  const qs = i.analysis.questions.map((q, n) => `${n + 1}. ${q}`).join('\n');
  return `AL AYUNTAMIENTO DE ${muni.toUpperCase()}
Área de Urbanismo

SOLICITUD DE INFORMACIÓN URBANÍSTICA

Solicitante: [NOMBRE Y APELLIDOS]
Documento de identificación: [A RELLENAR POR EL SOLICITANTE]
Domicilio a efectos de notificaciones: [A RELLENAR]
Correo electrónico / teléfono: [A RELLENAR]

EXPONE

Que está interesado/a en adquirir la parcela con ${parcel}, con la finalidad de: ${o.label.replace(/^Quiero /, '').toLowerCase()}.

Que, antes de formalizar cualquier compromiso, necesita conocer el régimen urbanístico aplicable a la parcela.

SOLICITA

Que se emita certificado o informe urbanístico, o se informe por escrito, sobre las siguientes cuestiones:

${qs}

Asimismo, solicita que se indique el instrumento de planeamiento vigente, la fecha de su última modificación, y la existencia de suspensiones de licencias, expedientes de disciplina urbanística o afecciones sectoriales que consten en ese ayuntamiento y que afecten a la parcela.

Esta solicitud se formula con fines informativos y no supone la solicitud de licencia ni el inicio de actuación alguna sobre la parcela.

En [LOCALIDAD], a ${i.date}.

Fdo.: [FIRMA]

---
Borrador preparado con INMUEBLEXUS. No ha sido presentado ni constituye respuesta de ninguna administración. Revísalo y ajústalo antes de presentarlo, preferiblemente con un técnico o abogado.`;
}
