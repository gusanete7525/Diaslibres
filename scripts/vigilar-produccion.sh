#!/bin/bash
# vigilar-produccion.sh — vigilancia básica de diaslibre.com (solo lectura, sin reservas ni pagos).
# Preparado el 12/12/2026 por Mistral. NO instalado en el VPS: requiere autorización de Fernando
# (p. ej. como cron: */5 * * * * /opt/apps/Diaslibres/scripts/vigilar-produccion.sh >> /var/log/diaslibres-vigila.log 2>&1)
#
# Comprueba: health, página principal, sitemap, buscador de hoteles (live), errores 5xx.
# Si falla algo, escribe una línea de alerta con fecha (no envía nada externo por sí mismo;
# el aviso al administrador puede añadirse con mail/sendmail cuando se autorice).

SITE="https://diaslibre.com"
LOG="${VIGILA_LOG:-/tmp/diaslibres-vigila.log}"
UA="Mozilla/5.0 (compatible; VigilaDiaslibres/1.0)"
fail=0

check() { # nombre, url, patrón esperado (vacío = solo HTTP 200)
  local nombre="$1" url="$2" patron="$3"
  local code body
  body=$(curl -s -A "$UA" --max-time 25 -w '\n%{http_code}' "$url")
  code="${body##*$'\n'}"
  body="${body%$'\n'*}"
  if [ "$code" != "200" ]; then
    echo "$(date -u +%FT%TZ) ALERTA $nombre HTTP $code $url" >> "$LOG"; fail=1; return
  fi
  if [ -n "$patron" ] && ! printf '%s' "$body" | grep -q "$patron"; then
    echo "$(date -u +%FT%TZ) ALERTA $nombre falta patrón '$patron' en $url" >> "$LOG"; fail=1; return
  fi
  echo "$(date -u +%FT%TZ) OK $nombre HTTP 200" >> "$LOG"
}

check "health" "$SITE/api/health" '"ok":true'
check "home"   "$SITE/" 'DíasLibres'
check "sitemap" "$SITE/sitemap.xml" 'sitemapindex'
check "hoteles-live" "$SITE/api/hotels?destination=Gand%C3%ADa&nights=2" '"results"'
check "navidad-sin-410" "$SITE/navidad" 'Escapadas destacadas'

# ¿El commit servido es el esperado? (el banner de alternativas está en app.js desde 8e62223)
if curl -s -A "$UA" --max-time 25 "$SITE/app.js" | grep -q "Quitar fechas y ver todos los días libres"; then
  echo "$(date -u +%FT%TZ) OK build-8e62223 (banner de alternativas presente)" >> "$LOG"
else
  echo "$(date -u +%FT%TZ) ALERTA build: app.js sin banner de alternativas (¿build anterior?)" >> "$LOG"; fail=1
fi

exit $fail
