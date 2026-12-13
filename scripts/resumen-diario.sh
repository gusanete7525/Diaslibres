#!/bin/bash
# resumen-diario.sh — resumen comercial diario de Díaslibres para Alba (solo lectura, sin PII).
# Preparado por Mistral el 13/12/2026. Lee los contadores agregados de PostgreSQL (metric_counts)
# y las reservas (bookings). No usa identificadores de visitante: solo día + evento + contador.
#
# Uso: ./resumen-diario.sh [YYYY-MM-DD]   (defecto: hoy, UTC)
# Salida: texto por stdout (reproducible) y opcionalmente CSV en $EXPORT_CSV.

set -u
DAY="${1:-$(date -u +%F)}"
EXPORT_CSV="${EXPORT_CSV:-}"
Q() { su postgres -c "psql -d diaslibres -t -A -c \"$1\"" 2>/dev/null | tr -d ' '; }

echo "# Resumen comercial Díaslibres — $DAY (UTC)"
echo "Fuente: contadores agregados (sin datos personales). Generado: $(date -u +%FT%TZ)"
echo
echo "## Embudo (eventos del día)"
for ev in page_view user_search auto_search calendar_view booking_start checkout_start checkout_error payment_form_mounted payment_error payment_return confirmation_view; do
  v=$(Q "select coalesce(sum(count),0) from metric_counts where day='$DAY' and event='$ev'")
  echo "- $ev: $v"
done
echo
echo "## Reservas (estado actual en BD)"
Q "select status || ': ' || count(*) from bookings group by status" | sed 's/^/- /'
echo
echo "## Abandono estimado"
bs=$(Q "select coalesce(sum(count),0) from metric_counts where day='$DAY' and event='booking_start'")
cv=$(Q "select coalesce(sum(count),0) from metric_counts where day='$DAY' and event='confirmation_view'")
cs=$(Q "select coalesce(sum(count),0) from metric_counts where day='$DAY' and event='checkout_start'")
echo "- inicios de reserva: $bs · inicios de pago: $cs · confirmaciones: $cv"
if [ "${bs:-0}" -gt 0 ]; then
  pct=$(( 100 * (bs - cv) / bs ))
  echo "- tasa de abandono entre inicio de reserva y confirmación: ${pct}%"
fi

if [ -n "$EXPORT_CSV" ]; then
  { echo "day,event,count"; Q "select day||','||event||','||sum(count) from metric_counts where day='$DAY' group by day,event order by event"; } > "$EXPORT_CSV"
  echo "CSV exportado en $EXPORT_CSV"
fi
