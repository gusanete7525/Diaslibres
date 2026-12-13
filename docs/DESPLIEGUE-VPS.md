# Despliegue, comprobación y reversión en el VPS Gusansoft — DíasLibres

**Fecha:** 12/12/2026 · **Verificado en producción:** commit `8e62223`

> Hallazgo clave: `diaslibre.com` (82.223.122.167) **no sale de Render**. Sirve nginx → `node server.js` en el puerto 3000, gestionado por systemd (`diaslibres.service`). Render existe como blueprint (`render.yaml`) pero no es el origen del dominio.

## Arquitectura verificada

- Dominio: `diaslibre.com` → 82.223.122.167 (nginx, cabeceras `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).
- App: proceso `node server.js`, PID gestionado por systemd, `WorkingDirectory=/opt/apps/diaslibres-20261208` (override `/etc/systemd/system/diaslibres.service.d/99-release-20261208.conf`).
- Variables de entorno: `/opt/apps/Diaslibres/.env` (DATABASE_URL PostgreSQL local, LITEAPI_KEY, RESEND_API_KEY, SITE_URL=https://diaslibre.com…).
- Base de datos: PostgreSQL local (`diaslibres`), restaurada desde Render (`DATABASE_SOURCE=local-vps-restored-from-render`).
- Marcador de versión desplegada: `/opt/apps/diaslibres-20261208/.deployed-revision`.

## Procedimiento de despliegue (autorizado 12/12/2026)

```bash
ssh vps-mail                                   # 82.223.122.167, usuario root, clave ~/.ssh/id_ed25519
cd /opt/apps/diaslibres-20261208
git fetch origin main
git status --short                             # debe estar limpio salvo .deployed-revision
git checkout <SHA>                            # p. ej. 8e62223
echo <SHA> > .deployed-revision
# dependencias sin cambios (package.json intacto) → no hace falta npm ci
systemctl restart diaslibres
systemctl is-active diaslibres                # active
```

## Comprobación post-deploy (ejecutada el 12/12 con 8e62223)

```bash
curl -s https://diaslibre.com/api/health                 # ok:true, live:true, storage:postgres, payment:customer
curl -s https://diaslibre.com/navidad | grep -c black-friday   # 0 (enlace corregido)
curl -s https://diaslibre.com/app.js | grep -c "Quitar fechas"  # 1 (banner alternativas presente)
curl -s "https://diaslibre.com/api/hotels?destination=Gandía&nights=2" | jq '.total'  # 312 hoteles live
```

E2E (Playwright, solo lectura, sin reservar): home → búsqueda Gandía fechas agotadas → banner de fechas alternativas → «Quitar fechas» → resultados con calendario; móvil 360×640 sin desbordamiento; 0 errores de consola.

## Reversión

```bash
cd /opt/apps/diaslibres-20261208
git checkout d62c1aa          # SHA anterior verificado
echo d62c1aa > .deployed-revision
systemctl restart diaslibres
# comprobar: curl -s https://diaslibre.com/api/health
```

## Copias de seguridad existentes en el VPS

`/opt/apps/` conserva versiones anteriores (`diaslibres-20261101` … `diaslibres-20261208`) y backups temáticos (`diaslibres-*-backup-*`). Antes de un despliegue nuevo conviene crear backup: `cp -a /opt/apps/diaslibres-20261208 /opt/apps/diaslibres-backup-$(date +%Y%m%d)`.

## Pendiente (requiere autorización)

- Auto-deploy en el VPS (hook post-receive en el repo del VPS o cron con `git fetch && diff` contra `.deployed-revision`).
- Verificación de backups de PostgreSQL (`pg_dump`) con política de retención documentada.

## Copias de seguridad de PostgreSQL (probado el 13/12/2026)

Procedimiento verificado en el VPS (entorno aislado: BD temporal `diaslibres_restore_test`):

```bash
# Backup (formato comprimido)
pg_dump -h 127.0.0.1 -U diaslibres -d diaslibres -Fc -f /opt/apps/backups/postgres/diaslibres-$(date +%Y%m%d-%H%M%S).dump
# Restauración de prueba en BD aislada (como superusuario postgres)
su postgres -c "createdb diaslibres_restore_test && pg_restore -d diaslibres_restore_test <dump>"
# Verificación: filas prod vs restaurada (bookings: 12 = 12 ✅) y luego dropdb
```

Resultado 13/12/2026: dump de 419 KB, restauración correcta (12/12 filas en `bookings`), BD de prueba eliminada. Backup conservado en `/opt/apps/backups/postgres/`.

**Política recomendada (pendiente de autorización):** cron diario `pg_dump` a `/opt/apps/backups/postgres/` con retención 30 días + copia externa.
