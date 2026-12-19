// SYNTHETIC pages written from public descriptions of subastas.boe.es (label/value tables, "Bien N" headings, idLote links).
// They were NOT captured from the real portal and use invented data: the real markup must be checked with scripts/check-boe.sh.
const row = (l: string, v: string) => `<tr><th>${l}</th><td>${v}</td></tr>`;
const page = (body: string) => `<!doctype html><html><head><meta charset="utf-8"><title>Subasta</title></head><body><h1>Subasta SUB-JA-2026-000001</h1><p>Celebrándose - [Conclusión prevista: 16/12/2026 a las 18:00:00]</p>${body}</body></html>`;

export const GENERAL_SINGLE = page(`<h3>Información general</h3><table>${[
  row('Identificador', 'SUB-JA-2026-000001'), row('Tipo de subasta', 'JUDICIAL EN VÍA DE APREMIO'), row('Fecha de inicio', '26-11-2026 18:00:00 CET (ISO: 2026-11-26T18:00:00+01:00)'),
  row('Fecha de conclusión', '16-12-2026 18:00:00 CET (ISO: 2026-12-16T18:00:00+01:00)'), row('Cantidad reclamada', '135.353,97 €'), row('Lotes', 'Sin lotes'),
  row('Valor subasta', '199.407,52 €'), row('Tasación', '210.000,00 €'), row('Puja mínima', 'Sin puja mínima'), row('Tramos entre pujas', '3.988,15 €'), row('Importe del depósito', '9.970,38 €'),
  row('Anuncio BOE', 'BOE-B-2026-19427'),
].join('')}</table>`);

export const GENERAL_MULTI = page(`<table>${[row('Tipo de subasta', 'JUDICIAL EN VÍA DE APREMIO'), row('Lotes', '2'), row('Cantidad reclamada', '50.000,00 €'), row('Valor subasta', '300.000,00 €')].join('')}</table>`);

export const BIENES_SINGLE = page(`<h3>Bien 1 - Inmueble (Vivienda)</h3><table>${[
  row('Descripción', 'URBANA: Vivienda en planta primera, finca registral 8.680 del Registro de la Propiedad nº 2.'), row('Referencia catastral', '6998203VK4669H0011DJ'),
  row('Dirección', 'CALLE MARTIN MUÑOZ DE POSADAS 8 Pl:01 Pt:I'), row('Código Postal', '28031'), row('Localidad', 'MADRID'), row('Provincia', 'Madrid'),
  row('Cargas', 'Libre de cargas'), row('Situación posesoria', 'Sin datos'), row('Vivienda habitual', 'Sí'), row('Visitable', 'No'), row('IDUFIR', '28106000567218'),
].join('')}</table>`);

/** Two bienes in one lot: the first publishes its reference in the field (with hyphens), the second only inside the description; plus a vehicle. */
export const BIENES_TWO = page(`<h3>Bien 1 - Inmueble (Garaje)</h3><table>${[row('Descripción', 'Plaza de garaje número 3.'), row('Referencia catastral', '6214006-VK8061S-0001-AM'), row('Dirección', 'AV. DEL MAR 12'), row('Localidad', 'ARRECIFE'), row('Provincia', 'Las Palmas')].join('')}</table>
<h3>Bien 2 - Inmueble (Trastero)</h3><table>${[row('Descripción', 'Trastero. Referencia catastral 6214006VK8061S0002QR.'), row('Dirección', 'AV. DEL MAR 12'), row('Localidad', 'ARRECIFE'), row('Provincia', 'Las Palmas')].join('')}</table>
<h3>Bien 3 - Vehículo (Turismo)</h3><table>${[row('Descripción', 'Turismo marca X, matrícula 0000-AAA')].join('')}</table>`);

export const BIENES_NO_RC = page(`<h3>Bien 1 - Inmueble (Vivienda)</h3><table>${[row('Descripción', 'Vivienda en Arrecife.'), row('Dirección', 'C/ LEON Y CASTILLO 45, 2º A'), row('Localidad', 'ARRECIFE'), row('Provincia', 'Las Palmas'), row('Referencia catastral', 'No consta')].join('')}</table>`);

export const BIENES_LIST_MULTILOT = page(`<ul><li><a href="detalleSubasta.php?idSub=SUB-JA-2026-000002&amp;ver=3&amp;idLote=1">Lote 1</a></li><li><a href="detalleSubasta.php?idSub=SUB-JA-2026-000002&amp;ver=3&amp;idLote=2">Lote 2</a></li></ul>`);
export const LOT = (rc: string, addr: string, valor: string) => page(`<h3>Bien 1 - Inmueble (Vivienda)</h3><table>${[row('Descripción', 'Vivienda'), row('Referencia catastral', rc), row('Dirección', addr), row('Localidad', 'SEVILLA'), row('Provincia', 'Sevilla'), row('Valor subasta', valor)].join('')}</table>`);
