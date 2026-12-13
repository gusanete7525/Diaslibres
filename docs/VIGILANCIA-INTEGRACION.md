# Integración modular de la vigilancia — María Cyber / Centro de Control (13/12/2026, Mistral)

Objetivo: que María Cyber y el Centro de Control consuman las alertas de DíasLibres **sin duplicar** el sistema de vigilancia existente (Vigía ya vigila otros proyectos).

## Contrato de salida (ya estable)

- **Log estructurado:** `/var/log/diaslibres-vigila.log` — líneas `UTC ALERTA|OK|RECUPERADO <nombre>: <mensaje> | Fix: <recomendación>`.
- **Estado deduplicado:** `/var/lib/diaslibres-vigila/<nombre>` — un fichero por check mientras la alerta siga activa (al leerlo y desaparecer, la condición se resolvió).
- **Timers systemd:** `diaslibres-vigila.timer` (cada 5 min, `vigilar-produccion-v2.sh`), `diaslibres-e2e.timer` (cada 30 min, `test-e2e-sintetico.mjs`, exit 1 = regresión).
- **Backups:** `/var/log/diaslibres-backup.log` + dumps en `/opt/apps/backups/postgres/` (retención configurable `RETENTION_DAYS`).
- **Resumen comercial diario:** `scripts/resumen-diario.sh` → CSV en `/opt/apps/reportes/embudo-YYYY-MM-DD.csv`.

## Puntos de integración (elige uno, sin duplicar)

1. **Consumo de log/estado (recomendado):** María Cyber lee `/var/log/diaslibres-vigila.log` y `/var/lib/diaslibres-vigila/` por SSH (usuario de solo lectura) y traduce ALERTA a incidencia en Centro de Control. Cero cambios en DíasLibres.
2. **Webhook opcional:** si se habilita, el script puede añadir `curl -X POST $VIGILA_WEBHOOK -d ...` al detectar ALERTA nueva. Desactivado por defecto; no se instala sin autorización.

## Métricas de fiabilidad verificadas 13/12

- Deduplicación: 1ª ejecución con fallo → 9 ALERTAs; 2ª igual → 0 nuevas; recuperación → 7 RECUPERADO.
- Falso positivo corregido (LiteAPI status 200 benigno) y desplegado.
- El probador sintético no contamina el embudo real: hoy 3 filas en `metric_counts` (7 page_view, 7 auto_search, 3 user_search), todas de tráfico humano; el sintético usa solo GET con UA de bot.
