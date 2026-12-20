#!/usr/bin/env bash
# Guarda la respuesta REAL (cabeceras + cuerpo en bruto, sin tocar) de una subasta del portal del BOE.
# Uso:  bash scripts/capture-boe.sh SUB-JA-2026-258124 activa          (ver=1 y ver=3)
#       bash scripts/capture-boe.sh SUB-JA-2026-258124 activa 2        (solo el lote 2 de ver=3)
set -uo pipefail
ID="${1:?Falta el identificador (SUB-XX-AAAA-NNNNNN)}"; TAG="${2:?Falta una etiqueta: activa | cerrada | con-rc}"; LOT="${3:-}"
OUT="muestras-fuentes/boe/${TAG}_${ID}"; mkdir -p "$OUT"
UA='Mozilla/5.0 (inmueblexus capture)'
get() { # $1=nombre de archivo, $2=url
  curl -sS -m 30 -A "$UA" -D "$OUT/$1.headers.txt" -o "$OUT/$1.html" -w "$1: HTTP %{http_code}, %{size_download} bytes\n" "$2" || echo "$1: ERROR de red"
  sleep 1
}
if [ -n "$LOT" ]; then
  get "ver3_lote${LOT}" "https://subastas.boe.es/detalleSubasta.php?idSub=${ID}&ver=3&idLote=${LOT}"
else
  get ver1 "https://subastas.boe.es/detalleSubasta.php?idSub=${ID}&ver=1"
  get ver3 "https://subastas.boe.es/detalleSubasta.php?idSub=${ID}&ver=3"
  { date -u +"capturado (UTC): %Y-%m-%dT%H:%M:%SZ"; date +"hora local del Mac: %Y-%m-%d %H:%M:%S %Z"; } > "$OUT/capturado.txt"
  echo "-- lotes enlazados en ver3:"; grep -a -o 'idLote=[0-9]*' "$OUT/ver3.html" | sort -u
fi
echo "-- charset declarado:"; grep -a -i -o 'charset=[A-Za-z0-9-]*' "$OUT"/*.headers.txt "$OUT"/*.html 2>/dev/null | sort -u | head -5
echo "Guardado en $OUT"
