import { useEffect, useRef, useState } from 'react';
import { CATASTRO_PARCELS, MAP_ATTRIBUTION, PNOA_BASE, TILE, clampLat, lonLatToWorld, parseRccoor, rccoorUrl, wmsTileUrl, worldToLonLat, type WmsLayer } from '../core/geo';

type View = { lon: number; lat: number; z: number };
const START: View = { lon: -3.7, lat: 40.2, z: 6 };
const JUMPS: { label: string; v: View }[] = [
  { label: 'Península', v: START }, { label: 'Canarias', v: { lon: -15.6, lat: 28.3, z: 7 } }, { label: 'Baleares', v: { lon: 2.9, lat: 39.6, z: 8 } },
];
const MIN_Z = 4; const MAX_Z = 19; const PICK_Z = 15;
type Stats = Record<WmsLayer['id'], { ok: number; err: number }>;

interface Props { access: boolean | null; onNeedAccess: () => Promise<boolean>; onPick: (rc14: string, address: string | null) => void; focus?: { lat: number; lon: number; z: number; nonce: number } | null }

export function MapView({ access, onNeedAccess, onPick, focus }: Props) {
  const [on, setOn] = useState(false);
  const [view, setView] = useState<View>(START);
  const [size, setSize] = useState({ w: 340, h: 420 });
  const [aerial, setAerial] = useState(true);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pin, setPin] = useState<{ lon: number; lat: number } | null>(null);
  const [stats, setStats] = useState<Stats>({ catastro: { ok: 0, err: 0 }, pnoa: { ok: 0, err: 0 } });
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; moved: number; view: View } | null>(null);
  const lastWheel = useRef(0);

  // A location detected in a listing: opens the map there. Only runs when the user asks (the panel sets `focus` on a click).
  useEffect(() => { if (!focus) return; setOn(true); setView({ lon: focus.lon, lat: focus.lat, z: focus.z }); setPin({ lon: focus.lon, lat: focus.lat }); }, [focus?.nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  const zoomBy = (d: number) => setView((v) => ({ ...v, z: Math.max(MIN_Z, Math.min(MAX_Z, v.z + d)) }));

  useEffect(() => {
    const el = box.current; if (!on || !el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight })); ro.observe(el);
    const wheel = (e: WheelEvent) => { e.preventDefault(); const t = Date.now(); if (t - lastWheel.current < 250) return; lastWheel.current = t; zoomBy(e.deltaY < 0 ? 1 : -1); };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => { ro.disconnect(); el.removeEventListener('wheel', wheel); };
  }, [on]);

  if (!on) {
    return (
      <section className="card"><h2>Mapa de parcelas del Catastro</h2>
        <p className="muted">Haz clic en una parcela y obtendrás su referencia catastral y sus datos, sin escribir nada. Al cargar el mapa, tu navegador descarga imágenes directamente de ovc.catastro.meh.es (parcelas) y www.ign.es (ortofoto): esos servicios reciben tu dirección IP y las coordenadas del área que miras. No cubre País Vasco ni Navarra, que tienen catastro propio.</p>
        <button className="btn" onClick={() => setOn(true)}>Cargar mapa</button>
      </section>
    );
  }

  const c = lonLatToWorld(view.lon, view.lat, view.z);
  const tlx = c.x - size.w / 2; const tly = c.y - size.h / 2; const n = 2 ** view.z;
  const tiles: { key: string; x: number; y: number; left: number; top: number }[] = [];
  for (let ty = Math.floor(tly / TILE); ty <= Math.floor((tly + size.h) / TILE); ty++) {
    if (ty < 0 || ty >= n) continue;
    for (let tx = Math.floor(tlx / TILE); tx <= Math.floor((tlx + size.w) / TILE); tx++) {
      tiles.push({ key: `${tx}/${ty}`, x: ((tx % n) + n) % n, y: ty, left: tx * TILE - tlx, top: ty * TILE - tly });
    }
  }
  const layers = (aerial ? [PNOA_BASE, CATASTRO_PARCELS] : [CATASTRO_PARCELS]);
  const mark = (id: WmsLayer['id'], k: 'ok' | 'err') => setStats((s) => ({ ...s, [id]: { ...s[id], [k]: s[id][k] + 1 } }));
  const failed = (id: WmsLayer['id']) => stats[id].err >= 4 && stats[id].ok === 0;

  async function pick(lon: number, lat: number) {
    setNote(null);
    if (view.z < PICK_Z) { setNote('Acerca más el mapa (zoom 15 o más) para elegir una parcela.'); return; }
    let ok = access === true; if (!ok) ok = await onNeedAccess();
    if (!ok) { setNote('Sin el permiso de acceso al Catastro no se puede obtener la referencia de la parcela.'); return; }
    setBusy(true); setPin({ lon, lat });
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 20000);
    try {
      const res = await fetch(rccoorUrl(lon, lat), { signal: ctl.signal });
      if (!res.ok) { setNote(`El Catastro respondió con un error (código ${res.status}). Inténtalo de nuevo más tarde.`); return; }
      const parsed = parseRccoor(await res.text());
      if (parsed.ok) onPick(parsed.rc14, parsed.address);
      else if (parsed.reason === 'error') setNote(`El Catastro no pudo darme la referencia: ${parsed.detail}`);
      else setNote('No encontré ninguna parcela en ese punto (o el Catastro respondió en un formato que esta versión no entiende). Prueba a hacer clic dentro de una parcela.');
    } catch { setNote('No se pudo contactar con el Catastro. Comprueba tu conexión y vuelve a intentarlo.'); }
    finally { clearTimeout(timer); setBusy(false); }
  }

  const down = (e: React.PointerEvent<HTMLDivElement>) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, moved: 0, view }; };
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current; if (!d) return;
    const dx = e.clientX - d.x; const dy = e.clientY - d.y; d.moved = Math.max(d.moved, Math.hypot(dx, dy));
    const c0 = lonLatToWorld(d.view.lon, d.view.lat, d.view.z); const nc = worldToLonLat(c0.x - dx, c0.y - dy, d.view.z);
    setView((v) => ({ ...v, lon: nc.lon, lat: clampLat(nc.lat) }));
  };
  const up = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current; drag.current = null; if (!d || d.moved >= 5 || !box.current) return;
    const r = box.current.getBoundingClientRect(); const p = worldToLonLat(tlx + (e.clientX - r.left), tly + (e.clientY - r.top), view.z);
    void pick(p.lon, p.lat);
  };

  const pinPos = pin ? lonLatToWorld(pin.lon, pin.lat, view.z) : null;
  return (
    <section className="card"><h2>Mapa de parcelas del Catastro</h2>
      <div className="mapbar">
        {JUMPS.map((j) => <button key={j.label} className="btn ghost" onClick={() => setView(j.v)}>{j.label}</button>)}
        <button className="btn ghost" aria-label="Acercar" onClick={() => zoomBy(1)}>+</button>
        <button className="btn ghost" aria-label="Alejar" onClick={() => zoomBy(-1)}>−</button>
        <label className="chk"><input type="checkbox" checked={aerial} onChange={(e) => setAerial(e.target.checked)} /> Foto aérea</label>
      </div>
      <div className="map" ref={box} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }} aria-label="Mapa interactivo. Arrastra para mover y haz clic en una parcela.">
        {layers.map((l) => tiles.map((t) => (
          <img key={`${l.id}-${view.z}-${t.key}`} alt="" draggable={false} style={{ left: t.left, top: t.top }} src={wmsTileUrl(l, t.x, t.y, view.z)}
            onLoad={() => mark(l.id, 'ok')} onError={() => mark(l.id, 'err')} />
        )))}
        {pinPos && <span className="pin" style={{ left: pinPos.x - tlx, top: pinPos.y - tly }} />}
      </div>
      <p className="muted small">{MAP_ATTRIBUTION}</p>
      {busy && <p className="alert info" role="status">Pidiendo la referencia al Catastro…</p>}
      {note && <p className="alert info" role="status">{note}</p>}
      {failed('catastro') && <p className="alert error" role="alert">No se pudo cargar la capa de parcelas del Catastro. Puede que el servicio no esté disponible o que haya cambiado.</p>}
      {aerial && failed('pnoa') && <p className="alert error" role="alert">No se pudo cargar la foto aérea. Desmarca "Foto aérea" para ver solo las parcelas.</p>}
      {view.z < PICK_Z && <p className="muted small">Acerca el mapa para ver y elegir parcelas.</p>}
    </section>
  );
}
