import { useEffect, useState } from 'react';
import { SOURCES } from '../sources/registry';
import { sourceState, type Health, type SourceState } from '../core/sourceStatus';
import { getHealth, setHealth } from '../core/investStore';
import { InspireParcelProvider } from '../sources/inspire';
import { fmtDate } from './Fields';
import { Fold } from './Fold';

const COLOR: Record<SourceState, string> = { INTEGRADA: 'official', OPERATIVA: 'official', SINCRONIZANDO: 'declared', 'SIN VERIFICAR': 'not_queried', 'NO DISPONIBLE': 'pending', ERROR: 'pending' };
export function SourcesView() {
  const [h, setH] = useState<Record<string, Health>>({}); const [busy, setBusy] = useState(false);
  useEffect(() => { void getHealth().then(setH); }, []);
  async function check() {
    setBusy(true); const id = 'catastro-inspire-cp'; setH((x) => ({ ...x, [id]: { checkedAt: new Date().toISOString(), available: true, running: true } }));
    const r = await new InspireParcelProvider().checkAvailability(); const v: Health = { checkedAt: r.checkedAt, available: r.available, detail: r.detail }; await setHealth(id, v); setH((x) => ({ ...x, [id]: v })); setBusy(false);
  }
  return <>
    <Fold id="fuentes-intro" title="DATA SOURCES" defaultOpen><p className="muted small">«Integrada» exige conexión funcional probada con respuesta real guardada. «Operativa» exige además una comprobación reciente correcta. HTTP 200 no equivale a integrado ni a licencia revisada.</p>
      <button className="btn ghost" disabled={busy} onClick={() => void check()}>{busy ? 'Comprobando…' : 'Comprobar Catastro INSPIRE'}</button></Fold>
    {SOURCES.map((s) => { const st = sourceState(s, h[s.id]); return (
      <Fold key={s.id} id={`fuente-${s.id}`} title={<span className="fold-h3">{s.name}</span>} badge={<span className={`badge ${COLOR[st]}`}>{st}</span>}>
        <p className="muted">{s.organization}</p>
        <p><span className={`badge ${COLOR[st]}`}>{st}</span> <span className="badge pending">{s.verification === 'live_tested' ? 'Probada con respuesta real' : s.verification === 'documented' ? 'Documentada, sin probar' : 'Sin verificar'}</span></p>
        <dl><div className="frow"><dt>Servicio</dt><dd>{s.type}{s.endpoint ? <span className="evid">{s.endpoint}</span> : null}</dd></div>
          <div className="frow"><dt>Cobertura</dt><dd>{s.coverage}</dd></div>
          <div className="frow"><dt>Licencia</dt><dd>{s.license ?? 'Sin revisar'}</dd></div>
          <div className="frow"><dt>Actualización</dt><dd>{s.updateFrequency ?? 'No consta'}{h[s.id] ? <span className="evid">Última comprobación {fmtDate(h[s.id].checkedAt)}{h[s.id].detail ? ` · ${h[s.id].detail}` : ''}</span> : null}</dd></div>
          <div className="frow"><dt>Registros</dt><dd>No se sincronizan: consulta bajo demanda, sin base de datos propia.</dd></div></dl>
        <ul>{s.limitations.map((l) => <li key={l} className="muted small">{l}</li>)}</ul></Fold>); })}
  </>;
}
