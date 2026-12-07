#!/usr/bin/env bash
# Comprueba contra el servicio REAL del Catastro lo que el parser solo conocía por fixtures sintéticos.
# Uso: bash scripts/check-catastro.sh <referencia catastral de 14 o 20 caracteres>
set -u
RC="${1:?Falta la referencia catastral. Ej.: bash scripts/check-catastro.sh 0000000AA0000A0001AA}"
BASE="https://ovc.catastro.meh.es/ovcservweb"
UA="INMUEBLEXUS-check/0.1 (https://github.com/maximiliano-olmos-developer/inmueblexus)"
echo "== 1) Consulta_DNPRC (datos descriptivos) =="
curl -sS -m 40 -H "User-Agent: $UA" -o /tmp/dnprc.xml -w "HTTP %{http_code}\n" \
  "$BASE/OVCSWLocalizacionRC/OVCCallejero.asmx/Consulta_DNPRC?Provincia=&Municipio=&RC=$RC"
head -c 1500 /tmp/dnprc.xml; echo; echo
echo "== 2) Consulta_CPMRC (coordenadas) =="
curl -sS -m 40 -H "User-Agent: $UA" -o /tmp/cpmrc.xml -w "HTTP %{http_code}\n" \
  "$BASE/OVCSWLocalizacionRC/OVCCoordenadas.asmx/Consulta_CPMRC?Provincia=&Municipio=&SRS=EPSG:4326&RC=${RC:0:14}"
head -c 1000 /tmp/cpmrc.xml; echo
echo; echo "Pega aquí la salida completa (NO incluye datos del titular: el servicio es de datos no protegidos)."
