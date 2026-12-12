# Entrega comercial para Alba — DíasLibres (12/12/2026, preparado por Mistral)

Documento de apoyo para la captación. Todo lo stated aquí está verificado en producción (`8e62223`) o en pruebas locales; nada inventado.

## Argumentos de venta (verificados)

1. **Diferenciador real:** el calendario de días libres por hotel (verde/rojo con precio por noche) y la gráfica de precios de 60 días. El cliente ve qué días puede ir y cuánto le cuesta *antes* de elegir fechas.
2. **Inventario real:** 312 hoteles en Gandía solo vía LiteAPI en producción (health: `live:true`, `bookingEnabled:true`); hoteles de cualquier ciudad vía OpenStreetMap sin clave.
3. **Pago real y seguro:** Stripe/LiteAPI en modo "customer" (el cargo aparece a nombre del comerciante Nuitée), total mostrado antes de pagar, 3DS según emisor.
4. **Confirmación inmediata** con código `DL-XXXXXXXX` + email (Resend activo en prod) y gestión/cancelación en «Mis reservas» (verificado en pruebas: reserva de prueba creada y cancelada en local).
5. **Precios transparentes:** en cada tarjeta se indica si hay importe a pagar en el alojamiento; condiciones de cancelación y RGPD en `/legal.html`.
6. **SEO técnico saneado:** sitemap multiidioma (es 3.237 URLs, en 3.235, fr/de/it/pt/nl 371), hreflang en 7 idiomas, JSON-LD, TTFB ~0,11 s, móvil 360 px OK.
7. **Búsqueda con IA en lenguaje natural** (Claude si hay clave; intérprete local sin clave) — probada: «escapada romántica en la playa para 2 noches en diciembre».
8. **Confianza visible:** «Pago seguro con Stripe», «Reservas gestionadas por Nuitée (LiteAPI)», y ahora **canal de atención por email visible** (reservas@diaslibre.com).

## Ventajas competitivas frente a comparadores

- No hace falta elegir fechas para ver disponibilidad: el calendario responde "qué días puedes ir".
- Precios por noche visibles en el calendario, no solo por estancia.
- Alternativas automáticas cuando las fechas pedidas están completas (fechas más cercanas con plaza y diferencia de precio) — feature desplegado en `8e62223`.
- 7 idiomas con páginas de ciudad traducidas.

## Limitaciones verificadas (decirlas con honestidad)

- **Primera venta real aún no producida**: la web está operativa pero el embudo comercial está en cero (métricas en `/estadisticas`, admin).
- Inventario de vuelos: solo rutas con datos reales vía LiteAPI; los demás resultados son simulados (la web lo indica).
- No hay teléfono/WhatsApp de soporte configurado (solo email reservas@diaslibre.com).
- Cancelación de vuelos: el reembolso estimado no está garantizado (lo decide la aerolínea).
- El despliegue en el VPS es manual (sin auto-deploy todavía).

## Métricas para seguir el objetivo (primera venta)

`/api/metrics` (privacy-first, sin cookies): `page_view → user_search → calendar_view → booking_start → checkout_start → payment_return → confirmation_view`, más reservas confirmadas del periodo en `/estadisticas` (admin). Diferenciar siempre reservas de prueba (sandbox/local) de reales (prod `sandbox:false`).

## Acciones gratuitas preparadas (pendientes de ejecutar por Fernando/Alba con sus cuentas)

- Google Search Console: enviar sitemaps de los 7 idiomas (la propiedad de dominio ya está verificada).
- Guías estacionales ES/FR/EN: puentes y festivos 2027, escapadas de fin de semana, vacaciones económicas, ofertas de última hora.
- Directorios turísticos gratuitos, redes y comunidades de viajeros (publicaciones puntuales, sin spam), Google Business Profile solo si DíasLibres cumple los requisitos de elegibilidad de Google.

## Contacto comercial autorizado

- Email público: **reservas@diaslibre.com** (reply-to de confirmaciones) · Admin: contact@gusansoft.com
