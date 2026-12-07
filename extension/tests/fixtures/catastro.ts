// SYNTHETIC fixtures. They follow the element names of the Catastro documentation but are NOT captures of real responses
// and use an invented reference. They exist to test parsing logic; live validation is still pending.
export const RC20 = '1234567AB1234C0001XY';
const NS = 'xmlns="http://www.catastro.meh.es/"';
export const DNPRC_PROPERTY = `<?xml version="1.0" encoding="utf-8"?>
<consulta_dnp ${NS}><control><cudnp>1</cudnp></control><bico><bi>
  <idbi><cn>UR</cn><rc><pc1>1234567</pc1><pc2>AB1234C</pc2><car>0001</car><cc1>X</cc1><cc2>Y</cc2></rc></idbi>
  <dt><loine><cp>35</cp><cm>004</cm></loine><np>LAS PALMAS</np><nm>ARRECIFE</nm>
    <locs><lous><lourb><dir><tv>CL</tv><nv>EJEMPLO</nv><pnp>12</pnp></dir><loint><es>1</es><pt>02</pt><pu>B</pu></loint><dp>35500</dp></lourb></lous></locs></dt>
  <debi><luso>Residencial</luso><sfc>93</sfc><ant>1980</ant></debi></bi></bico></consulta_dnp>`;
export const DNPRC_RUSTIC = `<consulta_dnp ${NS}><control><cudnp>1</cudnp></control><bico><bi><idbi><cn>RU</cn><rc><pc1>9999999</pc1><pc2>ZZ9999A</pc2><car>0001</car><cc1>Q</cc1><cc2>W</cc2></rc></idbi>
  <dt><np>LAS PALMAS</np><nm>TEGUISE</nm><locs><lors><cpp><cpo>5</cpo><cpa>42</cpa></cpp><npa>PARAJE EJEMPLO</npa></lors></locs></dt><debi><luso>Agrario</luso></debi></bi></bico></consulta_dnp>`;
export const DNPRC_PARCEL = `<consulta_dnp ${NS}><control><cudnp>2</cudnp></control><lrcdnp>
  <rcdnp><rc><pc1>1234567</pc1><pc2>AB1234C</pc2><car>0001</car><cc1>X</cc1><cc2>Y</cc2></rc><dt><locs><lous><lourb><dir><tv>CL</tv><nv>EJEMPLO</nv><pnp>12</pnp></dir><loint><pt>01</pt></loint></lourb></lous></locs></dt></rcdnp>
  <rcdnp><rc><pc1>1234567</pc1><pc2>AB1234C</pc2><car>0002</car><cc1>Z</cc1><cc2>K</cc2></rc><dt><locs><lous><lourb><dir><tv>CL</tv><nv>EJEMPLO</nv><pnp>12</pnp></dir></lourb></lous></locs></dt></rcdnp></lrcdnp></consulta_dnp>`;
export const DNPRC_ERROR = `<consulta_dnp ${NS}><control><cuerr>1</cuerr></control><lerr><err><cod>43</cod><des>LA REFERENCIA CATASTRAL NO EXISTE</des></err></lerr></consulta_dnp>`;
export const CPMRC_OK = `<consulta_coordenadas ${NS}><control><cucoor>1</cucoor><cuerr>0</cuerr></control><coordenadas><coord><pc><pc1>1234567</pc1><pc2>AB1234C</pc2></pc><geo><xcen>-13.5477</xcen><ycen>28.9630</ycen><srs>EPSG:4326</srs></geo></coord></coordenadas></consulta_coordenadas>`;
export const CPMRC_ERROR = `<consulta_coordenadas ${NS}><control><cucoor>0</cucoor><cuerr>1</cuerr></control><lerr><err><cod>1</cod><des>NO EXISTE</des></err></lerr></consulta_coordenadas>`;
