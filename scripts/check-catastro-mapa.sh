#!/usr/bin/env bash
# Comprueba con los servicios REALES lo necesario para un mapa con parcelas del Catastro y "clic en el mapa -> referencia catastral".
# Los nombres de capas y parámetros están escritos de memoria y NO están verificados: la salida nos dirá cuáles son los correctos.
# Uso: bash scripts/check-catastro-mapa.sh [longitud] [latitud]     (por defecto, Corralejo, Fuerteventura)
set -u
LON="${1:--13.8668}"; LAT="${2:-28.7295}"
UA="INMUEBLEXUS-check/0.1 (https://github.com/maximiliano-olmos-developer/inmueblexus)"
read MINX MINY MAXX MAXY < <(awk -v x="$LON" -v y="$LAT" 'BEGIN{d=0.0035; printf "%.6f %.6f %.6f %.6f", x-d, y-d, x+d, y+d}')
CAT="https://ovc.catastro.meh.es/Cartografia/WMS/ServidorWMS.aspx"

echo "== 1) Capas que ofrece el WMS del Catastro =="
curl -sS -m 40 -H "User-Agent: $UA" -w "\nHTTP %{http_code}\n" "$CAT?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.1.1" -o /tmp/cat-caps.xml
grep -o '<Name>[^<]*</Name>' /tmp/cat-caps.xml | head -20

echo; echo "== 2) Imagen de parcelas (capa Catastro) alrededor de $LAT, $LON =="
curl -sS -m 40 -H "User-Agent: $UA" -o /tmp/cat-wms.png -w "HTTP %{http_code}  tipo=%{content_type}  bytes=%{size_download}\n" \
  "$CAT?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=Catastro&STYLES=&SRS=EPSG:4326&BBOX=$MINX,$MINY,$MAXX,$MAXY&WIDTH=768&HEIGHT=768&FORMAT=image/png&TRANSPARENT=true"
file /tmp/cat-wms.png
command -v open >/dev/null && open /tmp/cat-wms.png

echo; echo "== 3) Referencia catastral a partir de coordenadas (Consulta_RCCOOR) =="
curl -sS -m 40 -H "User-Agent: $UA" -o /tmp/rccoor.xml -w "HTTP %{http_code}\n" \
  "https://ovc.catastro.meh.es/ovcservweb/OVCSWLocalizacionRC/OVCCoordenadas.asmx/Consulta_RCCOOR?SRS=EPSG:4326&Coordenada_X=$LON&Coordenada_Y=$LAT"
head -c 1500 /tmp/rccoor.xml; echo

echo; echo "== 4) Capas de la ortofoto PNOA del IGN (posible mapa de fondo) =="
curl -sS -m 40 -H "User-Agent: $UA" -w "\nHTTP %{http_code}\n" "https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&REQUEST=GetCapabilities" -o /tmp/pnoa-caps.xml
grep -o '<Name>[^<]*</Name>' /tmp/pnoa-caps.xml | head -8
echo; echo "Pega aquí la salida completa. Si se abrió la imagen /tmp/cat-wms.png, dime si ves líneas de parcelas."
