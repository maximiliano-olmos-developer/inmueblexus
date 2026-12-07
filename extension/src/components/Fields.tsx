import { STATUS_LABEL, type Field, type VerificationStatus } from '../core/evidence';

export const StatusBadge = ({ status }: { status: VerificationStatus }) => <span className={`badge ${status}`}>{STATUS_LABEL[status]}</span>;

export const fmtDate = (iso: string) => new Date(iso).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' });

export function FieldRow<T>({ label, field, format }: { label: string; field: Field<T>; format?: (v: T) => string }) {
  const shown = field.value === null ? null : format ? format(field.value) : String(field.value);
  return (
    <div className="frow">
      <dt>{label}</dt>
      <dd>
        <span className={shown === null ? 'empty' : 'val'}>{shown ?? STATUS_LABEL[field.status]}</span>
        {shown !== null && <StatusBadge status={field.status} />}
        {field.evidence && field.evidence.sourceId !== 'user' && (
          <span className="evid">{field.evidence.sourceName}, consulta {fmtDate(field.evidence.queriedAt)}</span>
        )}
        {shown === null && field.note && <span className="evid">{field.note}</span>}
      </dd>
    </div>
  );
}
export const m2 = (v: number) => `${v.toLocaleString('es-ES')} m²`;
export const eur = (v: number) => v.toLocaleString('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
export const osmLink = (lat: number, lon: number) => `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=18/${lat}/${lon}`;
