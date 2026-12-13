#!/bin/bash
# vigilar-produccion-v2.sh — vigilancia ampliada de diaslibre.com (solo lectura, sin reservas ni pagos).
# Preparado por Mistral el 13/12/2026. Sustituye a vigilar-produccion.sh cuando se autorice su instalación.
# Las sondas usan GET y un UA de monitorización; no generan métricas del embudo real
# (el servidor solo cuenta POST /api/metrics enviados por navegadores humanos).
#
# Detecta: caídas, errores de búsqueda, fallos de proveedor (LiteAPI), certificado TLS,
# correo (mailcow), backups de PostgreSQL, rendimiento (TTFB) y anomalías del embudo.
# Alertas deduplicadas: solo se registra ALERTA cuando el estado cambia respecto a /var/lib/diaslibres-vigila/estado.

SITE="${SITE:-https://diaslibre.com}"
LOG="${VIGILA_LOG:-/var/log/diaslibres-vigila.log}"
STATE_DIR="${VIGILA_STATE:-/var/lib/diaslibres-vigila}"
UA="Mozilla/5.0 (compatible; DLMonitor/2.0; bot)"
mkdir -p "$STATE_DIR"
TS=$(date -u +%FT%TZ)
fail=0

alerta() { # nombre, mensaje, recomendación
  local nombre="$1" msg="$2" fix="$3"
  local prev=""; [ -f "$STATE_DIR/$nombre" ] && prev=$(cat "$STATE_DIR/$nombre")
  if [ "$prev" != "$msg" ]; then
    echo "$TS ALERTA $nombre: $msg | Fix: $fix" >> "$LOG"
    echo "$msg" > "$STATE_DIR/$nombre"
    fail=1
  fi
}
ok() { # nombre
  local nombre="$1"
  if [ -f "$STATE_DIR/$nombre" ]; then echo "$TS RECUPERADO $nombre" >> "$LOG"; rm -f "$STATE_DIR/$nombre"; fi
  echo "$TS OK $nombre" >> "$LOG"
}

# 1. Servicios y versión
code=$(curl -s -o /tmp/v2-health.json -w '%{http_code}' -A "$UA" --max-time 20 "$SITE/api/health")
if [ "$code" = "200" ] && grep -q '"ok":true' /tmp/v2-health.json; then
  ok "health"
  # proveedor externo: lastLiteApiError con status != 200 es fallo de proveedor
  if grep -q '"lastLiteApiError":null' /tmp/v2-health.json; then ok "proveedor-liteapi"; else
    err=$(python3 -c "import json;print(json.load(open('/tmp/v2-health.json'))['lastLiteApiError'])" 2>/dev/null)
    if echo "$err" | grep -qE "status['\"]?: *200"; then ok "proveedor-liteapi"; else alerta "proveedor-liteapi" "LiteAPI respondió con error: $err" "revisar LITEAPI_KEY y conectividad del VPS; comprobar panel LiteAPI"; fi
  fi
  # correo
  if grep -q '"enabled":true' /tmp/v2-health.json; then ok "correo-resend"; else alerta "correo-resend" "mail desactivado en /api/health" "revisar RESEND_API_KEY y dominio verificado en Resend"; fi
else
  alerta "health" "HTTP $code en /api/health" "systemctl status diaslibres; revisar logs del servicio y PostgreSQL"
fi

# 2. Páginas y búsqueda
for chk in "home:$SITE/" "sitemap:$SITE/sitemap.xml" "robots:$SITE/robots.txt" "navidad:$SITE/navidad"; do
  nombre="${chk%%:*}"; url="${chk#*:}"
  c=$(curl -s -o /dev/null -w '%{http_code}' -A "$UA" --max-time 20 "$url")
  [ "$c" = "200" ] && ok "$nombre" || alerta "$nombre" "HTTP $c en $url" "revisar nginx y servicio diaslibres"
done
c=$(curl -s -o /tmp/v2-hotels.json -w '%{http_code}' -A "$UA" --max-time 30 "$SITE/api/hotels?destination=Gand%C3%ADa&nights=2")
if [ "$c" = "200" ] && grep -q '"results"' /tmp/v2-hotels.json; then ok "busqueda-hoteles"; else alerta "busqueda-hoteles" "HTTP $c o sin results en /api/hotels" "probar /api/hotels en local; revisar live.hotels de LiteAPI y caché OSM"; fi
c=$(curl -s -o /dev/null -w '%{http_code}' -A "$UA" --max-time 30 -X POST "$SITE/api/ai-search" -H 'Content-Type: application/json' -d '{"query":"hotel en madrid 2 noches"}')
[ "$c" = "200" ] && ok "busqueda-ia" || alerta "busqueda-ia" "HTTP $c en /api/ai-search" "revisar intérprete local/ANTHROPIC_API_KEY"

# 3. Rendimiento (TTFB home < 1,5 s)
ttfb=$(curl -s -o /dev/null -w '%{time_starttransfer}' -A "$UA" --max-time 20 "$SITE/")
if python3 -c "import sys; sys.exit(0 if float('$ttfb') < 1.5 else 1)"; then ok "rendimiento"; else alerta "rendimiento" "TTFB ${ttfb}s > 1,5 s" "medir carga del VPS (top), cachés y tamaño de respuesta"; fi

# 4. Certificado TLS (avisa si caduca en < 15 días)
exp=$(timeout 15 openssl s_client -connect diaslibre.com:443 -servername diaslibre.com </dev/null 2>/dev/null | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2)
if [ -n "$exp" ]; then
  dias=$(( ( $(date -d "$exp" +%s) - $(date +%s) ) / 86400 ))
  if [ "$dias" -lt 15 ]; then alerta "certificado-tls" "caduca en ${dias} días ($exp)" "renovar certificado (Let's Encrypt/autorenew en nginx/mailcow)"; else ok "certificado-tls"; fi
else
  alerta "certificado-tls" "no se pudo leer el certificado" "comprobar que nginx sirve 443 y el SNI diaslibre.com"
fi

# 5. Correo entrante (mailcow del VPS)
if command -v docker >/dev/null && docker exec mailcowdockerized-dovecot-mailcow-1 doveadm user reservas@diaslibre.com >/dev/null 2>&1; then
  ok "correo-mailcow"
else
  alerta "correo-mailcow" "buzón reservas@diaslibre.com no accesible en mailcow" "docker ps | grep mailcow; revisar dovecot/postfix"
fi

# 6. Backups de PostgreSQL (alerta si el más reciente tiene > 36 h)
last=$(ls -t /opt/apps/backups/postgres/*.dump 2>/dev/null | head -1)
if [ -n "$last" ]; then
  edad=$(( ( $(date +%s) - $(stat -c %Y "$last") ) / 3600 ))
  if [ "$edad" -lt 36 ]; then ok "backup-postgres"; else alerta "backup-postgres" "último dump hace ${edad} h ($last)" "ejecutar pg_dump a /opt/apps/backups/postgres/ e instalar cron diario"; fi
else
  alerta "backup-postgres" "no hay dumps en /opt/apps/backups/postgres/" "crear backup ahora: pg_dump -Fc diaslibres > /opt/apps/backups/postgres/diaslibres-\$(date +%Y%m%d).dump"
fi

# 7. Embudo comercial (anomalía: booking_start sin confirmaciones recientes)
if command -v psql >/dev/null; then
  stats=$(su postgres -c "psql -d diaslibres -t -A -c \"select coalesce(sum(count) filter (where event='booking_start'),0), coalesce(sum(count) filter (where event='confirmation_view'),0) from metric_counts where day >= current_date - 7\"" 2>/dev/null)
  bs=$(echo "$stats" | cut -d'|' -f1); cv=$(echo "$stats" | cut -d'|' -f2)
  if [ -n "$bs" ] && [ "${bs:-0}" -gt 0 ] && [ "${cv:-0}" -eq 0 ]; then
    alerta "embudo" "últimos 7 días: $bs inicios de reserva y 0 confirmaciones" "revisar checkout Stripe/LiteAPI y correos de confirmación; probar pago en sandbox"
  else
    ok "embudo"
  fi
fi

# exit code refleja el estado actual: 1 si queda alguna alerta activa (aunque no sea nueva)
ls "$STATE_DIR" 2>/dev/null | grep -q . && fail=1
exit $fail
