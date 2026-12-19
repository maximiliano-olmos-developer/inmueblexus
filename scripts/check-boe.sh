#!/usr/bin/env bash
# Comprueba contra el portal REAL de subastas del BOE que las pestañas que lee la extensión tienen las etiquetas que el lector espera.
# Uso: bash scripts/check-boe.sh SUB-JA-2026-258124      (cualquier identificador de subasta activa; sin argumento usa el de ejemplo)
# Qué hace: descarga ver=1 (información general) y ver=3 (bienes) y muestra qué etiquetas th/td encuentra y si aparece "Referencia catastral".
# Si algo falta, el portal ha cambiado de formato: ajusta src/core/boe.ts (LABELS / parseBienes) y guarda la página como fixture.
set -uo pipefail
ID="${1:-SUB-JA-2026-258124}"
for VER in 1 3; do
  URL="https://subastas.boe.es/detalleSubasta.php?idSub=${ID}&ver=${VER}"
  echo "=== ver=${VER}: ${URL}"
  HTML="$(curl -sS -m 30 -A 'Mozilla/5.0 (inmueblexus check)' -w '\n__HTTP__%{http_code}' "$URL")" || { echo "ERROR de red"; continue; }
  CODE="${HTML##*__HTTP__}"; HTML="${HTML%__HTTP__*}"
  echo "HTTP ${CODE}, ${#HTML} caracteres, charset: $(printf '%s' "$HTML" | grep -o -i 'charset=[A-Za-z0-9-]*' | head -1)"
  echo "-- etiquetas <th> encontradas:"
  printf '%s' "$HTML" | tr '\n' ' ' | grep -o -i '<th[^>]*>[^<]\{1,60\}</th>' | sed -e 's/<[^>]*>//g' | sort -u | head -40
  echo "-- cabeceras 'Bien N':"; printf '%s' "$HTML" | grep -o -i '<h[2-4][^>]*>[^<]*Bien[^<]*</h[2-4]>' | sed -e 's/<[^>]*>//g' | head
  echo "-- enlaces a lotes (idLote):"; printf '%s' "$HTML" | grep -o 'idLote=[0-9]*' | sort -u | head
  if [ "$VER" = 3 ]; then echo "-- referencias catastrales (20/14 car.):"; printf '%s' "$HTML" | grep -o -E '[0-9]{7}[A-Z]{2}[0-9]{4}[A-Z]([0-9]{4}[A-Z]{2})?|[0-9]{5}[A-Z][0-9]{8}' | sort -u | head; fi
done
echo; echo "Esperado en ver=1: Valor subasta, Tasación, Importe del depósito, Fecha de conclusión. En ver=3: Descripción, Referencia catastral, Dirección, Cargas."
