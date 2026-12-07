import '@fontsource-variable/manrope';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/600.css';
import '../theme.css';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ReportView } from '../components/ReportView';
import type { PropertyRecord } from '../core/property';
import { getProperty } from '../core/store';

function App() {
  const [p, setP] = useState<PropertyRecord | null | undefined>(undefined);
  const [issuedAt] = useState(() => new Date().toISOString());
  useEffect(() => { getProperty(new URLSearchParams(location.search).get('id') ?? '').then(setP); }, []);
  if (p === undefined) return null;
  if (p === null) return <main className="page"><p className="alert warning">No se encontró el expediente. Vuelve al panel lateral y guárdalo antes de abrir el informe.</p></main>;
  return (
    <>
      <div className="toolbar no-print"><button className="btn" onClick={() => window.print()}>Descargar PDF (guardar como PDF en el diálogo de impresión)</button></div>
      <ReportView property={p} issuedAt={issuedAt} />
    </>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
