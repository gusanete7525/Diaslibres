# Auditoría independiente de producción — DíasLibres (Mistral, 13/12/2026)

Alcance: verificación de la versión desplegada, reproducción independiente de pruebas, simulación de perfiles de cliente (solo lectura), embudo real, vigilancia ampliada y SEO. **Sin reservas, pagos ni correos comerciales. No se duplica el trabajo de Codex.**

## 1. Versión desplegada

- VPS (`/opt/apps/diaslibres-20261208/.deployed-revision` y `git log`): **5be43b6** = local = origin/github/github-privado. Corresponde exactamente al diff auditado (8e62223..5bf542f + doc de backups).
- Prod: `/api/health` ok (live, postgres, payment=customer, mail Resend), TTFB home **0,09 s**, `support.email=reservas@diaslibre.com` visible, banner de alternativas presente, `/navidad` sin `/black-friday`.
- Hallazgo menor: `lastLiteApiError` = `"no availability found"` (HTTP 200) — consulta de un hotel sin plazas, benigno pero ruidoso; vigilar.

## 2. Simulación de clientes (Playwright, solo lectura, 0 errores de consola en todos)

| Perfil | Prueba | Resultado |
|---|---|---|
| Pareja romántica | IA: «escapada romántica para 2, 2 noches, playa, diciembre» | ✅ «Busco hoteles (playa, romántico) para 2 noches para 2 personas» + resultados con «Reservar por» |
| Familia económica | Alicante + filtro máx 60 €/noche | ✅ resultados filtrados |
| Última hora | Madrid 14–15 dic (1 noche) | ✅ resultados + banner de fechas alternativas cuando no hay plaza |
| Móvil 360×640 | home | ✅ sin desbordamiento horizontal |
| Conexión lenta (3G simulada por CDP) + móvil | home | ✅ carga, sin desbordamiento, 0 errores |
| Persona mayor / legibilidad | contraste y tamaños | ✅ texto 15 px sobre fondo claro (alto contraste), h1 44 px, botones 14 px |

Ninguna simulación tocó reserva/pago: no se llamó a `/api/bookings` ni `/api/checkout`.

## 3. Embudo comercial real (PostgreSQL `metric_counts`, 26/10–13/12)

- page_view **6.145**, user_search **62**, auto_search 54, calendar_view **91**, booking_start **2**, checkout_start/payment_return/confirmation_view **0**.
- Bookings: 12 en total, todas de octubre (periodo sandbox): 4 confirmadas, 2 canceladas, 6 caducadas. **Ninguna venta real reciente.**
- **Abandono detectado:** de 2 inicios de reserva, 0 llegaron a checkout. Con muestra pequeña, pero el patrón es claro: el cuello está entre «Reservar» y el pago. Revisar checkout Stripe/LiteAPI y los correos.
- Claridad de precios: OK (total antes de pagar, tasas del alojamiento marcadas, condiciones en `/legal.html`). Desconfianza: solo email de soporte (sin teléfono); valorable añadir FAQs visibles.

## 4. Vigilancia ampliada (preparada, pendiente de autorización)

`scripts/vigilar-produccion-v2.sh`: health + proveedor LiteAPI + Resend + páginas + búsqueda hoteles + búsqueda IA + TTFB + caducidad TLS (<15 días) + buzón mailcow + antigüedad del backup PostgreSQL + anomalía de embudo (booking_start sin confirmaciones en 7 días). Alertas **deduplicadas** por estado en `/var/lib/diaslibres-vigila/` con recomendación correctiva. Integración modular: el estado queda en ficheros y log; Centro de Control/María Cyber pueden consumir `/var/log/diaslibres-vigila.log` sin duplicar sistemas.

## 5. Probador sintético permanente (preparado)

`scripts/test-e2e-sintetico.mjs`: 14 comprobaciones de solo lectura contra prod (home, config, health, hoteles, IA, sitemap, robots, ciudad, navidad, estáticos). **Ejecutado hoy contra prod: 14/14 OK.** Usa UA de bot y solo GET: no genera métricas del embudo real. Exit 1 ante regresión → integrable en el mismo timer.

## 6. SEO técnico

- Home: title, description, canonical, JSON-LD (WebSite+TravelAgency), 8 hreflang, OG/Twitter OK. Sitemap es 3.237 URLs, robots OK.
- Oportunidad (para Codex/Alba, no implementada sin autorización): no existen `/ano-nuevo`, `/reyes` ni páginas de puentes de diciembre (404). `/navidad` y `/escapadas` sí existen y están en el sitemap. Posicionamiento orgánico claro para Navidad/Año Nuevo/Reyes creando esas landings + guías ES/FR/EN.

## 7. Riesgos y bloqueos

1. Cuello de conversión en checkout (0 checkout_start) — prioridad para Codex.
2. `lastLiteApiError` recurrente benigno — vigilar.
3. v2 de vigilancia y probador sintético, pendientes de autorización para instalar en el VPS.
4. Primera venta real: pendiente; embudo en cero de pagos.
