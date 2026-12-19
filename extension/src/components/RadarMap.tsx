import { useEffect, useRef, useState } from 'react';
import { CATASTRO_PARCELS, MAP_ATTRIBUTION, PNOA_BASE, TILE, lonLatToWorld, wmsTileUrl, worldToLonLat } from '../core/geo';
import { ORIGIN_COLOR, ORIGIN_LABEL, clusterAssets, type AssetOrigin, type RadarAsset } from '../core/radar';
import { heatGrid } from '../core/market';
import type { LonLat, Parcel } from '../core/geometry';

export type MapMode = 'consulta' | 'radio' | 'poligono';
interface View { lon: number; lat: number; z: number }
interface Props {
  assets: RadarAsset[]; focus: { lon: number; lat: number; z: number; nonce: number } | null; parcels: Parcel[]; highlight: string[];
  mode: MapMode; polygon: LonLat[]; radius: { center: LonLat; meters: number } | null; heat: boolean; aerial: boolean;
  onPoint: (p: LonLat) => void; onAsset: (id: string) => void;
}
const MIN_Z = 5, MAX_Z = 19;

export function RadarMap({ assets, focus, parcels, highlight, mode, polygon, radius, heat, aerial, onPoint, onAsset }: Props) {
  const [view, setView] = useState<View>({ lon: -13.55, lat: 28.96, z: 14 });
  const [size, setSize] = useState({ w: 340, h: 400 });
  const box = useRef<HTMLDivElement>(null); const drag = useRef<{ x: number; y: number; moved: number; view: View } | null>(null); const lastWheel = useRef(0);
  useEffect(() => { if (focus) setView({ lon: focus.lon, lat: focus.lat, z: focus.z }); }, [focus?.nonce]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight })); ro.observe(el);
    const wheel = (e: WheelEvent) => { e.preventDefault(); const t = Date.now(); if (t - lastWheel.current < 250) return; lastWheel.current = t; setView((v) => ({ ...v, z: Math.max(MIN_Z, Math.min(MAX_Z, v.z + (e.deltaY < 0 ? 1 : -1))) })); };
    el.addEventListener('wheel', wheel, { passive: false }); return () => { ro.disconnect(); el.removeEventListener('wheel', wheel); };
  }, []);

  const c = lonLatToWorld(view.lon, view.lat, view.z); const tlx = c.x - size.w / 2, tly = c.y - size.h / 2, n = 2 ** view.z;
  const px = (p: LonLat) => { const w = lonLatToWorld(p[0], p[1], view.z); return [w.x - tlx, w.y - tly] as const; };
  const tiles: { key: string; x: number; y: number; left: number; top: number }[] = [];
  for (let ty = Math.floor(tly / TILE); ty <= Math.floor((tly + size.h) / TILE); ty++) { if (ty < 0 || ty >= n) continue;
    for (let tx = Math.floor(tlx / TILE); tx <= Math.floor((tlx + size.w) / TILE); tx++) tiles.push({ key: `${tx}/${ty}`, x: ((tx % n) + n) % n, y: ty, left: tx * TILE - tlx, top: ty * TILE - tly }); }
  const layers = aerial ? [PNOA_BASE, CATASTRO_PARCELS] : [CATASTRO_PARCELS];
  const cellDeg = (360 / (TILE * n)) * 44;
  const clusters = clusterAssets(assets, cellDeg); const byId = new Map(assets.map((a) => [a.id, a]));
  const ring = (r: LonLat[]) => r.map((p) => px(p).join(',')).join(' ');
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current; drag.current = null; if (!d || d.moved > 4) return;
    const r = box.current!.getBoundingClientRect(); const w = worldToLonLat(e.clientX - r.left + tlx, e.clientY - r.top + tly, view.z); onPoint([w.lon, w.lat]);
  };
  const rPx = radius ? (radius.meters / (156543.03392 * Math.cos((radius.center[1] * Math.PI) / 180) / n)) : 0;
  return (
    <div>
      <div ref={box} className="map" style={{ height: 400, cursor: mode === 'consulta' ? 'crosshair' : 'copy' }}
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, moved: 0, view }; (e.target as Element).setPointerCapture?.(e.pointerId); }}
        onPointerMove={(e) => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.moved = Math.max(d.moved, Math.abs(dx) + Math.abs(dy)); if (d.moved > 4) { const w = lonLatToWorld(d.view.lon, d.view.lat, d.view.z); const ll = worldToLonLat(w.x - dx, w.y - dy, d.view.z); setView({ ...d.view, lon: ll.lon, lat: ll.lat }); } }}
        onPointerUp={onUp}>
        {layers.map((l) => tiles.map((t) => <img key={`${l.id}-${t.key}`} alt="" draggable={false} src={wmsTileUrl(l, t.x, t.y, view.z)} style={{ left: t.left, top: t.top }} />))}
        <svg width={size.w} height={size.h} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} aria-label="Capas del Radar">
          {heat && heatGrid(assets, 250).map((h, i) => { const [x, y] = px([h.lon, h.lat]); return <circle key={i} cx={x} cy={y} r={Math.min(60, 10 + h.count * 6)} fill="#ef4444" opacity={Math.min(0.55, 0.15 + h.count * 0.08)} />; })}
          {parcels.map((p) => <polygon key={p.refcat} points={ring(p.outer[0])} fill={highlight.includes(p.refcat) ? 'rgba(14,159,142,.35)' : 'rgba(255,255,255,.12)'} stroke={highlight.includes(p.refcat) ? '#0e9f8e' : '#f59e0b'} strokeWidth={highlight.includes(p.refcat) ? 2.5 : 1.2} />)}
          {radius && <circle cx={px(radius.center)[0]} cy={px(radius.center)[1]} r={rPx} fill="rgba(14,159,142,.12)" stroke="#0e9f8e" strokeDasharray="5 3" />}
          {polygon.length > 0 && <polyline points={ring([...polygon, ...(polygon.length > 2 ? [polygon[0]] : [])])} fill="rgba(14,159,142,.12)" stroke="#0e9f8e" strokeDasharray="5 3" strokeWidth={2} />}
          {polygon.map((p, i) => <circle key={i} cx={px(p)[0]} cy={px(p)[1]} r={3.5} fill="#0e9f8e" />)}
          {clusters.map((cl, i) => { const [x, y] = px([cl.lon, cl.lat]); if (x < -20 || y < -20 || x > size.w + 20 || y > size.h + 20) return null;
            if (cl.ids.length > 1) return <g key={i} style={{ pointerEvents: 'auto', cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); setView({ lon: cl.lon, lat: cl.lat, z: Math.min(MAX_Z, view.z + 2) }); }}><circle cx={x} cy={y} r={14} fill="#0b1f3a" stroke="#fff" strokeWidth={2} /><text x={x} y={y + 4} textAnchor="middle" fontSize="11" fill="#fff">{cl.ids.length}</text></g>;
            const a = byId.get(cl.ids[0])!; const col = ORIGIN_COLOR[a.origin];
            return <g key={i} style={{ pointerEvents: 'auto', cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); onAsset(a.id); }}><title>{`${ORIGIN_LABEL[a.origin]}${a.address ? ` · ${a.address}` : ''}`}</title><circle cx={x} cy={y} r={7} fill={col} stroke="#fff" strokeWidth={2} />{a.origin === 'sin_verificar' && <circle cx={x} cy={y} r={2.5} fill="#fff" />}</g>; })}
        </svg>
      </div>
      <div className="mapbar small"><button className="btn ghost" onClick={() => setView((v) => ({ ...v, z: Math.min(MAX_Z, v.z + 1) }))}>+</button><button className="btn ghost" onClick={() => setView((v) => ({ ...v, z: Math.max(MIN_Z, v.z - 1) }))}>−</button><span className="muted">zoom {view.z}</span></div>
      <p className="muted small">{MAP_ATTRIBUTION}</p>
    </div>
  );
}
export const LEGEND: { origin: AssetOrigin; text: string }[] = (Object.keys(ORIGIN_COLOR) as AssetOrigin[]).map((o) => ({ origin: o, text: ORIGIN_LABEL[o] }));
