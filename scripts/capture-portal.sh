#!/usr/bin/env bash
# Fase 4, paso 1: guarda robots.txt, portada y enlaces legales de un portal. No extrae datos de anuncios.
# Uso: bash scripts/capture-portal.sh servihabitat https://www.servihabitat.com
set -uo pipefail
NAME="${1:?Falta un nombre corto (p. ej. servihabitat)}"
# Si la URL llega envuelta en Markdown ([host](https://host)), se queda solo con https://host
BASE="$(printf '%s' "${2:-}" | grep -o -E 'https://[A-Za-z0-9._-]+' | tail -1)"
[ -n "$BASE" ] || { echo "URL no válida: '${2:-}'. Escribe algo como https://www.ejemplo.com"; exit 1; }
echo "Host usado: $BASE"
OUT="muestras-fuentes/portales/${NAME}"; mkdir -p "$OUT"
UA='Mozilla/5.0 (inmueblexus capture)'
get() { curl -sS -L -m 30 -A "$UA" -D "$OUT/$1.headers.txt" -o "$OUT/$1" -w "$1: HTTP %{http_code}, %{size_download} bytes\n" "$2" || echo "$1: ERROR de red"; sleep 1; }
get robots.txt "$BASE/robots.txt"
get portada.html "$BASE/"
date -u +"capturado (UTC): %Y-%m-%dT%H:%M:%SZ" > "$OUT/capturado.txt"
echo "-- enlaces legales en la portada:"
grep -a -o -i -E '<a [^>]*href="[^"]*"[^>]*>[^<]{0,80}</a>' "$OUT/portada.html" 2>/dev/null | grep -i -E 'aviso legal|condiciones|t[eé]rminos|legal|privacidad|cookies' | sed -E 's/<[^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/\2 -> \1/' | sort -u | head -15
echo "-- robots.txt (primeras 25 líneas):"; head -25 "$OUT/robots.txt" 2>/dev/null
echo "Guardado en $OUT"
