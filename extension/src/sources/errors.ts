export type SourceErrorKind = 'network' | 'timeout' | 'rate_limit' | 'http' | 'parse' | 'not_found' | 'invalid_input' | 'not_implemented' | 'service_error';
export class SourceError extends Error {
  constructor(public kind: SourceErrorKind, public status?: number, public detail?: string) { super(`source ${kind}${status ? ` ${status}` : ''}`); }
}
export const SOURCE_ERROR_ES: Record<SourceErrorKind, string> = {
  network: 'No se pudo conectar con la fuente. Comprueba tu conexión.',
  timeout: 'La fuente tardó demasiado en responder.',
  rate_limit: 'La fuente limita las consultas. Espera unos minutos.',
  http: 'La fuente devolvió un error.',
  parse: 'La respuesta de la fuente no tiene el formato esperado.',
  not_found: 'La fuente no tiene datos para esta consulta.',
  invalid_input: 'El dato introducido no es válido.',
  not_implemented: 'Esta consulta todavía no está implementada.',
  service_error: 'La fuente rechazó la consulta.',
};
