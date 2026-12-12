# Auditoría comercial de diaslibre.com — 12/12/2026 (agente: Mistral)

Objetivo: conseguir la primera venta real. Alcance: auditoría del sitio en producción, recorrido completo del cliente en entorno de prueba local (sin reservas ni pagos reales), enlaces, integraciones, SEO/rendimiento/móvil, obstáculos de conversión, correcciones, captación gratuita y seguimiento de conversiones respetuoso con la privacidad.

## 1. Estado del despliegue (evidencia: `GET /api/health` en producción, 12/12/2026 06:17 UTC)

```json
{"ok":true,"live":true,"sandbox":false,"storage":"postgres","payment":"customer","flights":true,
 "mail":{"enabled":true,"via":"resend","from":"Reservas Diaslibre <reservas@diaslibres.gusansoft.com>"}}
```

- Hoteles y vuelos reales vía LiteAPI en **producción** (`sandbox:false`), pago por el cliente (`payment:"customer"`), PostgreSQL en Render y correo vía Resend activos.
- Todas las pruebas de reserva/pago de esta auditoría se hicieron en un servidor **local sin claves** (`live:false`, pago desactivado). Ninguna reserva, compra o pago real.

## 2. Recorrido del cliente verificado (local, modo simulado)

| Paso | Resultado | Evidencia |
|---|---|---|
| Home (1280×800 y 360×640) | OK, 0 errores de consola, sin desbordamiento horizontal (345 ≤ 360 px) | capturas `audit-home-desktop.png`, `audit-mobile-360.png` |
| Búsqueda de hotel por fechas (Gandía) | OK; con fechas completas (18–21 dic) muestra «No hay resultados» (ver obstáculo nº 2) | `audit-results.png` |
| Búsqueda «Por días libres» | OK | `audit-dias-libres.png` |
| Ficha `/hoteles/gandia` | OK: 24 hoteles reales de OpenStreetMap, calendario verde/rojo con precios, gráfica, «Reservar por X €» | `audit-gandia.png` |
| Selección de días + presupuesto | OK: «Reservar hotel» con total 680 €, habitaciones, nombre, email, consentimiento RGPD | `audit-reserva-form.png` |
| Confirmar reserva (prueba) | OK: `✅ Reserva confirmada · código DL-MK5NJN3G · 680 €` | `audit-reserva-ok.png` |
| Mis reservas (email + código) | OK: lista la reserva; `GET /api/bookings?email=` sin código devuelve error (buena privacidad) | `audit-mis-reservas.png` |
| Cancelación | OK vía API: `POST /api/bookings/DL-MK5NJN3G/cancel` → `status:"cancelada"` | respuesta JSON |
| Vuelos MAD→LIS | OK: resultados con TAP, desde 56 €, 0 errores de consola | `audit-vuelos.png` |
| Búsqueda con IA (local) | OK: «escapada romántica en la playa para 2 noches en diciembre» → filtros automáticos correctos | `audit-ia.png`, `POST /api/ai-search` |

Tests: **131/131 PASS** (`npm test`) tras corregir el test de fecha (ver §5).

## 3. Enlaces, integraciones y proveedores

- Rastreo de todos los enlaces internos de 10 páginas: **solo 1 roto**: `/black-friday` (410, promoción terminada) enlazado desde `/navidad` → **corregido** (ver §5).
- Enlaces externos verificados: Google Fonts, gusansoft.com, IFEMA GAMERGY, OpenStreetMap — todos legítimos.
- Proveedores en producción: LiteAPI (hoteles/vuelos/pago), Stripe (pago cliente), Resend (email), OpenStreetMap/Nominatim/Overpass (hoteles sin clave), PostgreSQL en Render.
- `robots.txt`, `sitemap.xml` (índice multiidioma, 3.237 URLs solo en `es`), `llms.txt`, `manifest.webmanifest`, hreflang en 7 idiomas: OK.

## 4. SEO, rendimiento y móvil

- TTFB home en producción: **0,11 s**; HTML 36 KB; cabeceras `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` presentes; `Cache-Control: public, max-age=300`.
- `<title>` y meta description específicos por página de ciudad (ej. Gandía); JSON-LD `WebSite` + `TravelAgency`; OG/Twitter completos; `theme-color`, iconos PWA.
- Móvil 360×640: buscador y botón visibles, sin desbordamiento horizontal, 0 errores de consola.
- Search Console: propiedad de dominio verificada (email de Google del 04/10/2026). IndexNow activo (`/<key>.txt`).

## 5. Obstáculos encontrados y correcciones (reproducibles)

1. **CTA muerto en `/navidad`**: botón «Black Friday» → `/black-friday` devuelve 410. Corregido en `src/seo.js`: ahora enlaza a `/escapadas` («Escapadas destacadas»). Verificado en local.
2. **Estado vacío al buscar fechas agotadas**: si ningún hotel tiene libres las fechas exactas, la web muestra «No hay resultados con esos filtros» aunque el botón promete «el calendario te muestra los días más cercanos». Propuesta (pendiente de implementar): reintentar sin filtro de fecha y mostrar resultados con calendario para elegir días verdes.
3. **Test frágil por fecha**: `test/api.test.js` exigía `-12-01` para «una semana en diciembre»; desde el 12/12 el intérprete devuelve hoy (comportamiento correcto: «primer día futuro del mes»). Test corregido para aceptar el día 1 (si es futuro) o hoy. Suite: 131/131.

## 6. Sistema de seguimiento de conversiones (ya existente, respetuoso con la privacidad)

- `POST /api/metrics` con eventos de embudo: `page_view`, `user_search`, `calendar_view`, `booking_start`, `checkout_start`, `checkout_error`, `payment_form_mounted`, `payment_error`, `payment_return`, `confirmation_view`, más reservas confirmadas reales por periodo.
- Sin cookies ni identificadores: `credentials:'omit'`, solo día + tipo de evento + contador; se descartan robots/UA de herramientas/IP excluidas (`METRICS_EXCLUDE_IPS`) y visitas sin gesto ni 3 s de lectura. Panel admin en `/estadisticas` (requiere cuenta admin, `noindex`).
- Recomendación para la primera venta: vigilar el embudo `booking_start → checkout_start → payment_return → confirmation_view` y cruzar con `confirmedBookings`.

## 7. Acciones gratuitas de captación propuestas

1. **Google Business Profile** de Gusansoft/DíasLibres en Gandía con enlace a diaslibre.com y fotos de destinos.
2. **Search Console**: enviar sitemaps restantes (en/fr/de/it/pt/nl), revisar cobertura e indexar páginas de ciudad nuevas; activar alertas de Core Web Vitals.
3. **Contenido estacional indexable**: la página `/navidad` y las 24 fichas de ciudad ya están en el sitemap; publicar 2–3 guías cortas (« escapadas de puente de diciembre», «dónde esquiar cerca de Madrid») con enlaces internos.
4. **Compartir en redes/comunidades** (sin pagar): foros de viajes (LosViajeros, Reddit r/travel), grupos de Facebook de escapadas, con enlace a fichas de ciudad concretas.
5. **Email transaccional como canal de retorno**: ya activo con Resend; añadir en la confirmación un enlace «Comparte tu escapada» y pedir valoración del hotel (contenido generado por usuarios).
6. **Listados gratuitos de agencias**: directorios de agencias de viajes online (p. ej. Turisespaña, comparadores que acepten altas gratuitas) y Wikipedia/Wikiviajes si procede.
7. **Programa de referidos**: código de descuento por recomendar (sin coste hasta que haya ventas).

## 8. Pendientes

- Desplegar la corrección de `/navidad` (push a `main` → Render despliega solo).
- Implementar la propuesta del obstáculo nº 2 (resultados con calendario cuando las fechas exactas fallan).
- Primera venta real: pendiente de verificar (prod tiene LiteAPI en vivo y pago customer; la prueba de pago sandbox usa tarjeta 4242… solo con clave `sand_…`).

---

# Fase 2 — 12/12/2026 (protocolo Gusansoft, coordinador ChatGPT)

## 1. Preparación del despliegue

- **SHA a desplegar:** `f41c790` (verificado: solo 3 archivos propios — `docs/AUDITORIA-COMERCIAL-2026-12-12.md`, `src/seo.js`, `test/api.test.js`; ningún cambio ajeno; árbol limpio).
- **SHA nuevo local (pendiente de aprobación para push):** `2b0dfdb` — feature de alternativas de disponibilidad (ver §2).
- **Pruebas:** 135/135 PASS en local (`npm test`, incluye 4 nuevas de `test/nearest-stay.test.js`).
- **Reversión preparada:** `git revert <sha>` y push, o restaurar `origin/main` (`d62c1aa`) con `git push origin d62c1aa:main --force-with-lease`. Render despliega desde `main` con health check `/api/health`.
- **Render:** `render.yaml` correcto (web service `diaslibres`, Node 22, `npm ci` + `npm start`, healthCheck `/api/health`, claves con `sync:false`, DB `diaslibres-db`). `origin/main` está en `d62c1aa`; `f41c790` y `2b0dfdb` aún no se han enviado.
- **Push a main: BLOQUEADO hasta autorización expresa de Fernando.**

## 2. Búsqueda de disponibilidad mejorada (entorno aislado, sin datos inventados)

- `src/availability.js`: nueva `nearestStay(calendar, nights, target)` — ventana de noches **realmente libres** más cercana a la fecha pedida (empate: más barata). `/api/hotels` con `checkIn` devuelve además `requested: {checkIn, checkOut, nights, freeHotels}` y `nearestStay` por hotel con `wantedTotal` para calcular la diferencia de precio.
- `public/app.js`: si ninguna ficha tiene plaza en las fechas pedidas, banner «Sin plazas libres del X al Y» con las **fechas más cercanas con disponibilidad**, precio total y diferencia (±€) de hasta 5 alojamientos, y botón «Quitar fechas y ver todos los días libres».
- Verificado en local (Playwright, 0 errores de consola): búsqueda Gandía 18–21 dic (0 libres) → banner con alternativas (p. ej. Hotel Tres Anclas 15–18 dic, 383 € frente a 554 € pedidos) → al pulsar «Quitar fechas» se muestran todos los días libres. API: `requested.freeHotels: 0`, `nearestStay` coherente con el calendario.
- Tests: 4 nuevas (135/135 PASS). No se inventa disponibilidad ni precios: todo sale del calendario real.

## 3. Revisión de conversión (hallazgos)

- **Precios claros:** el total se muestra antes de pagar («Total: 680,00 €» en el diálogo) y en cada tarjeta («incluye X € a pagar en el alojamiento» cuando aplica). OK.
- **Confianza:** «🔒 Pago seguro con tarjeta, procesado por Stripe», «✓ Reservas gestionadas por nuestro socio Nuitee (LiteAPI)», enlaces a condiciones y privacidad con checkbox obligatorio. OK.
- **Cancelación:** «Mis reservas» con doble confirmación + API `cancel` verificada. OK.
- **Email:** Resend activo en producción (`reservas@diaslibres.gusansoft.com`). OK.
- **Móvil:** 360×640 sin desbordamiento, CTA visible. OK.
- **GAP:** `support.phone` y `support.whatsapp` son `null` en `/api/config` — no hay canal de atención visible. Recomendación: configurar al menos email de soporte visible.
- **Abandono:** embudo medible con métricas existentes (booking_start → checkout_start → payment_return → confirmation_view).

## 4. Captación gratuita (verificado/preparado)

- Sitemaps: `es` 3.237 URLs, `en` 3.235, `fr/de/it/pt/nl` 371 (hubs + ciudades traducidas) — todos HTTP 200; `robots.txt` OK; IndexNow activo.
- GSC: la propiedad de dominio ya está verificada (email Google 04/10/2026); pendiente enviar sitemaps restantes desde la consola (requiere acceso de Fernando).
- Guías (puentes/festivos 2027, escapadas de fin de semana, vacaciones económicas, última hora) en ES/FR/EN: **plan preparado**, pendiente de creación de páginas y aprobación de despliegue.
- Directorios turísticos gratuitos, redes y comunidades de viajeros, y Google Business Profile (solo si cumple los requisitos de elegibilidad de Google): **pendientes de ejecutar por Fernando** (requieren sus cuentas); no se ha publicado nada externo.

## 5. Seguimiento comercial

- Métricas existentes (`/api/metrics`, `/estadisticas` admin): visitantes (page_view), búsquedas (user_search), calendarios, inicios de reserva, inicios/errores de pago, regresos de pasarela, confirmaciones y reservas confirmadas reales del periodo.
- Diferenciación prueba/real: en producción `live.sandbox=false`; las reservas de esta auditoría se hicieron solo en local (`live:false`) y quedaron en el store local, no en producción.
- Ingresos reales y comisiones netas: dependen de LiteAPI/Stripe; se leerán del panel de LiteAPI cuando exista la primera venta.

## 6. Validación

- Unitarias+integración: 135/135 PASS. E2E local (Playwright): home, búsquedas, ficha, reserva de prueba, mis reservas, cancelación, vuelos, IA, banner de alternativas, móvil 360×640 — 0 errores de consola. Seguridad: suite `security.test.js` PASS. Rendimiento: TTFB prod 0,11 s. Regresión: suite completa PASS tras cada cambio.

## Bloqueos

1. Push a `main` pendiente de **autorización expresa de Fernando** (f41c790 y 2b0dfdb).
2. GSC, directorios, redes y GBP requieren las cuentas de Fernando.
3. Primera reserva comercial real pendiente de producirse y verificarse.
