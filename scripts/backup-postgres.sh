#!/bin/bash
# backup-postgres.sh — política automatizada de backups de la BD `diaslibres` (VPS Gusansoft).
# Preparado por Mistral el 13/12/2026. Solo escribe dumps y, con RESTORE_TEST=1, restaura en una BD
# temporal aislada que verifica y elimina. Sin gastos ni cambios en la app.
#
# Variables:
#   BACKUP_DIR        (defecto /opt/apps/backups/postgres)
#   RETENTION_DAYS    (defecto 30) — borra dumps más antiguos
#   RESTORE_TEST      (defecto 0) — si es 1, restaura el dump en `diaslibres_restore_test` y comprueba filas
#   DB                (defecto diaslibres), PGUSER (defecto diaslibres), PGHOST (defecto 127.0.0.1)
#
# Instalación (con autorización): timer systemd `diaslibres-backup.timer` (OnCalendar=daily).

set -u
BACKUP_DIR="${BACKUP_DIR:-/opt/apps/backups/postgres}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
RESTORE_TEST="${RESTORE_TEST:-0}"
DB="${DB:-diaslibres}"
PGUSER_NAME="${PGUSER:-diaslibres}"
PGHOST_NAME="${PGHOST:-127.0.0.1}"
STAMP=$(date +%Y%m%d-%H%M%S)
# Contraseña desde el .env del despliegue si no está en el entorno
if [ -z "${PGPASSWORD:-}" ] && [ -f /opt/apps/Diaslibres/.env ]; then
  PGPASSWORD=$(grep '^DATABASE_URL=' /opt/apps/Diaslibres/.env | sed -E 's#.*://[^:]+:([^@]+)@.*#\1#')
  export PGPASSWORD
fi
mkdir -p "$BACKUP_DIR"
LOG="${BACKUP_LOG:-/var/log/diaslibres-backup.log}"
log() { echo "$(date -u +%FT%TZ) $*" >> "$LOG"; }

DUMP="$BACKUP_DIR/diaslibres-$STAMP.dump"
if pg_dump -h "$PGHOST_NAME" -U "$PGUSER_NAME" -d "$DB" -Fc -f "$DUMP" 2>>"$LOG"; then
  SIZE=$(stat -c %s "$DUMP")
  log "OK backup $DUMP ($SIZE bytes)"
else
  log "ALERTA fallo pg_dump (exit $?)"
  rm -f "$DUMP"
  exit 1
fi

# Retención configurable
find "$BACKUP_DIR" -name 'diaslibres-*.dump' -mtime +"$RETENTION_DAYS" -delete -print >> "$LOG" 2>&1
log "OK retención: eliminados dumps > ${RETENTION_DAYS} días; quedan $(ls "$BACKUP_DIR"/diaslibres-*.dump 2>/dev/null | wc -l)"

# Restauración periódica en entorno aislado (verificación de recuperabilidad)
if [ "$RESTORE_TEST" = "1" ]; then
  TEST_DB="diaslibres_restore_test"
  su postgres -c "dropdb --if-exists $TEST_DB && createdb $TEST_DB && pg_restore -d $TEST_DB '$DUMP'" >>"$LOG" 2>&1
  PROD=$(su postgres -c "psql -d $DB -t -A -c 'select count(*) from bookings'" 2>/dev/null | tr -d ' ')
  TEST=$(su postgres -c "psql -d $TEST_DB -t -A -c 'select count(*) from bookings'" 2>/dev/null | tr -d ' ')
  if [ "$PROD" = "$TEST" ] && [ -n "$PROD" ]; then
    log "OK restore-test: bookings prod=$PROD restaurada=$TEST (coinciden)"
    RC=0
  else
    log "ALERTA restore-test: prod=$PROD restaurada=$TEST (no coinciden)"
    RC=1
  fi
  su postgres -c "dropdb $TEST_DB" >>"$LOG" 2>&1
  exit $RC
fi
exit 0
