// Enlaces de salida a portales donde buscar inmuebles. Solo abren la web principal en una pestaña nueva:
// NO son conectores, no leen nada y no implican relación ni acuerdo con la entidad. Sin parámetros de seguimiento.
// «analyzable» = INMUEBLEXUS sabe analizar un anuncio ya abierto de ese portal (ver core/portals.ts y core/boe.ts).
export type PortalGroup = 'buscadores' | 'subastas' | 'entidades';
export interface PortalLink { id: string; name: string; url: string; group: PortalGroup; analyzable: boolean; note?: string }

export const GROUP_LABEL: Record<PortalGroup, string> = {
  buscadores: 'Buscadores de inmuebles',
  subastas: 'Subastas públicas',
  entidades: 'Entidades, servicers y portales de profesionales',
};

export const PORTAL_LINKS: PortalLink[] = [
  { id: 'idealista', name: 'Idealista', url: 'https://www.idealista.com/', group: 'buscadores', analyzable: true },
  { id: 'fotocasa', name: 'Fotocasa', url: 'https://www.fotocasa.es/', group: 'buscadores', analyzable: true },
  { id: 'habitaclia', name: 'Habitaclia', url: 'https://www.habitaclia.com/', group: 'buscadores', analyzable: true },
  { id: 'pisos', name: 'Pisos.com', url: 'https://www.pisos.com/', group: 'buscadores', analyzable: true },
  { id: 'boe-subastas', name: 'BOE · Portal de Subastas', url: 'https://subastas.boe.es/', group: 'subastas', analyzable: true },
  { id: 'servihabitat', name: 'Servihabitat', url: 'https://www.servihabitat.com/', group: 'entidades', analyzable: false },
  { id: 'solvia', name: 'Solvia', url: 'https://www.solvia.es/', group: 'entidades', analyzable: false },
  { id: 'altamira', name: 'Altamira', url: 'https://www.altamirainmuebles.com/', group: 'entidades', analyzable: false },
  { id: 'aliseda', name: 'Aliseda', url: 'https://www.alisedainmobiliaria.com/', group: 'entidades', analyzable: false },
  { id: 'hipoges', name: 'Hipoges', url: 'https://www.hipoges.com/', group: 'entidades', analyzable: false },
  { id: 'anticipa', name: 'Anticipa', url: 'https://www.anticipa.es/', group: 'entidades', analyzable: false },
  { id: 'buildingcenter', name: 'BuildingCenter', url: 'https://www.buildingcenter.es/', group: 'entidades', analyzable: false, note: 'Filial inmobiliaria de CaixaBank.' },
  { id: 'sareb', name: 'SAREB', url: 'https://www.sareb.es/', group: 'entidades', analyzable: false },
  { id: 'facilitea', name: 'Facilitea Casa', url: 'https://faciliteacasa.com/', group: 'entidades', analyzable: false, note: 'Portal de inmobiliarias profesionales de CaixaBank; sus anuncios no son activos del banco.' },
];

/** Solo https, sin credenciales ni parámetros: un enlace de salida no debe arrastrar datos. */
export function isSafePortalUrl(raw: string): boolean {
  try { const u = new URL(raw); return u.protocol === 'https:' && !u.username && !u.password && !u.search && !u.hash; } catch { return false; }
}
export function portalsByGroup(list: PortalLink[] = PORTAL_LINKS): { group: PortalGroup; label: string; items: PortalLink[] }[] {
  return (Object.keys(GROUP_LABEL) as PortalGroup[]).map((group) => ({ group, label: GROUP_LABEL[group], items: list.filter((p) => p.group === group) })).filter((g) => g.items.length > 0);
}
