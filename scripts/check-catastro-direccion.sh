#!/usr/bin/env bash
# Comprueba contra el servicio REAL del Catastro la búsqueda por dirección (Consulta_DNPLOC).
# ATENCIÓN: los nombres de los parámetros están escritos de memoria y NO están verificados. Si el servicio responde con un error,
# esa respuesta nos dirá cuáles son los correctos. Pega la salida completa.
# Uso: bash scripts/check-catastro-direccion.sh "PROVINCIA" "MUNICIPIO" SIGLA "NOMBRE DE LA CALLE" NUMERO
#   Ej.: bash scripts/check-catastro-direccion.sh "LAS PALMAS" "LA OLIVA" CL "NOMBRE CALLE" 1
set -u
PROV="${1:?Falta la provincia}"; MUN="${2:?Falta el municipio}"; SIGLA="${3:?Falta la sigla (CL, AV, PZ...)}"; CALLE="${4:?Falta la calle}"; NUM="${5:?Falta el número}"
UA="INMUEBLEXUS-check/0.1 (https://github.com/maximiliano-olmos-developer/inmueblexus)"
curl -sS -m 40 -G -H "User-Agent: $UA" -o /tmp/dnploc.xml -w "HTTP %{http_code}\n" \
  "https://ovc.catastro.meh.es/ovcservweb/OVCSWLocalizacionRC/OVCCallejero.asmx/Consulta_DNPLOC" \
  --data-urlencode "Provincia=$PROV" --data-urlencode "Municipio=$MUN" --data-urlencode "Sigla=$SIGLA" \
  --data-urlencode "Calle=$CALLE" --data-urlencode "Numero=$NUM" \
  --data-urlencode "Bloque=" --data-urlencode "Escalera=" --data-urlencode "Planta=" --data-urlencode "Puerta="
head -c 2500 /tmp/dnploc.xml; echo
