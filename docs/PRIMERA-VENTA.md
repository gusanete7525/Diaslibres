# Primera venta de DíasLibres

Auditoría del 1 de diciembre de 2026 · Presupuesto publicitario de 0 €.

## Producción

| Comprobación | Resultado |
| --- | --- |
| Portada, robots y sitemap | HTTP 200. El índice enlaza 7 sitemaps. El sitemap español contiene 3.224 URLs distintas e incluye /escapadas y /navidad. |
| Hoteles | Madrid, 11–13 de diciembre, 2 adultos, 1 habitación. El buscador devolvió 15 fichas en su primera página y LiteAPI cotizó 3 tarifas. |
| Vuelos | Madrid–Lisboa, 11 de diciembre, 2 adultos. Se mostraron 20 resultados y la verificación de una tarifa devolvió 62,04 € para los dos adultos. |
| Pago | Producción declara LiteAPI real, pago del cliente y PostgreSQL. Las pruebas automatizadas cubren presupuesto, prebloqueo, pago pendiente, confirmación, reintento, cancelación y conciliación. |
| Correo | Producción declara Resend y avisos al administrador habilitados. Las pruebas locales verifican el envío de confirmaciones, cancelaciones y alertas con un proveedor simulado. Falta comprobar la entrega a un buzón desde el entorno de pruebas. |
| Visitas y conversiones | El panel devuelve HTTP 401 sin sesión. Se requiere una cuenta de administrador para establecer la línea base de 7, 30 y 90 días. Search Console es la fuente de impresiones, clics y consultas de Google. |
| Versión | La portada pública contiene una tabla de precios que falta en todas las ramas Git recuperadas. La rama auditada parte de `codex/christmas-live`, que incluye las campañas de temporada y el paso de revisión previo al pago. Antes de desplegar hay que identificar la revisión y los cambios locales que sirve el dominio. |

## Precios

Cotizaciones consultadas para Madrid, 11–13 de diciembre de 2026, 2 adultos, 1 habitación, solo alojamiento, no reembolsable. DíasLibres informó que no había cargos adicionales en el hotel para estas tres tarifas. Booking devolvió las siguientes tarifas sin desayuno indicado.

| Hotel y habitación | DíasLibres | Booking | Diferencia para DíasLibres |
| --- | ---: | ---: | --- |
| [Barceló Imagine, Deluxe](https://www.booking.com/hotel/es/barcelo-imagine.html?aid=2438770&checkin=2026-12-11&checkout=2026-12-13&no_rooms=1&group_adults=2&label=mcp_rid-18cfeafed9b5b933) | 446,75 € | 458,10 € | 11,35 € menos. Booking indica condiciones especiales. |
| [VP Plaza España Design, Doble Deluxe](https://www.booking.com/hotel/es/vp-plaza-espana-design.html?aid=2438770&checkin=2026-12-11&checkout=2026-12-13&no_rooms=1&group_adults=2&label=mcp_rid-d16adc1fe7acaddb) | 629,76 € | 664,00 € | 34,24 € menos, ambas no reembolsables. |
| [El Autor, Deluxe King](https://www.booking.com/hotel/es/el-autor-madrid-autograph-collection.html?aid=2438770&checkin=2026-12-11&checkout=2026-12-13&no_rooms=1&group_adults=2&label=mcp_rid-3f54420b35a5c677) | 655,28 € | 576,00 € | 79,28 € más, ambas no reembolsables. |

La portada pública muestra dos comparaciones del 26 de noviembre, con diferencias de 163,57 € en Hotel Único Madrid y 84,78 € en Room Mate Alba. Les faltan los datos de habitación, régimen, tasas y cancelación que permiten comprobar la equivalencia. La muestra actual indica que la ventaja depende de la tarifa. Antes de publicar una diferencia, comprobar los cargos finales en Booking y las condiciones especiales de Barceló Imagine. [La web oficial de Barceló](https://www.barcelo.com/es-es/barcelo-imagine/) publica un precio orientativo por noche.

Para cada nueva muestra, anotar fecha y hora, hotel, habitación, ocupación, noches, régimen, cancelación, impuestos, pagos en destino, descuentos de socio y total final. Consultar DíasLibres, Booking y el hotel directo en la misma sesión de revisión. Priorizar Valencia, Granada y Sevilla para la campaña inicial. Publicar ahorros únicamente cuando las dos tarifas sean equivalentes y ambas fuentes puedan comprobarse.

[Skyscanner](https://www.skyscanner.es/noticias/como-funciona-el-calendario-de-precios-de-skyscanner) ofrece calendario de precios de vuelos y búsqueda a cualquier destino. La propuesta inicial de DíasLibres se centra en el total de dos noches según el presupuesto, con opción de comparar fechas antes de reservar.

## Campaña orgánica de 14 días

Usar [Escapadas](https://diaslibre.com/escapadas) como página de entrada. La página responde a «¿Dónde ir si tienes 3 días libres?» y enlaza al buscador de fechas y presupuesto. Los enlaces etiquetados pasan por la misma página canónica y cuentan vistas agregadas por canal.

| Canal | Enlace |
| --- | --- |
| Instagram | [Escapadas · Instagram](https://diaslibre.com/escapadas?utm_source=instagram&utm_medium=organic&utm_campaign=escapadas_3_dias) |
| Facebook | [Escapadas · Facebook](https://diaslibre.com/escapadas?utm_source=facebook&utm_medium=organic&utm_campaign=escapadas_3_dias) |
| Web Gusansoft | [Escapadas · Gusansoft](https://diaslibre.com/escapadas?utm_source=gusansoft&utm_medium=organic&utm_campaign=escapadas_3_dias) |
| Comunidades | [Escapadas · Comunidades](https://diaslibre.com/escapadas?utm_source=community&utm_medium=organic&utm_campaign=escapadas_3_dias) |

- **Días 1–3.** Colocar un enlace en Gusansoft y publicar un vídeo corto en los perfiles propios con una búsqueda real. Mostrar al usuario cómo introducir 3 días, elegir un mes y comprobar el total de dos noches.
- **Días 4–7.** Publicar una comparación real de dos fines de semana en Valencia, Granada o Sevilla. Responder a consultas concretas en comunidades que permiten enlaces, indicando la relación con DíasLibres.
- **Días 8–14.** Revisar qué canal trae visitas y repetir la publicación con más interés. Registrar las preguntas de quienes están decidiendo su próxima escapada y usar una pregunta real para mejorar la página o el formulario.

Texto para el primer vídeo o publicación:

> ¿Tienes tres días libres y todavía no sabes adónde ir? Elige el mes y lo que quieres gastar en alojamiento. DíasLibres te muestra opciones para dos adultos y dos noches. Si puedes mover el fin de semana, compara el total antes de reservar.

Cada semana, contrastar vistas etiquetadas, búsquedas por días libres, aperturas de calendario, inicios de reserva, formularios de pago y reservas reales confirmadas por el proveedor. Los contadores son interacciones agregadas. Un mismo viajero puede generar varias y los datos carecen de atribución de compra a un canal. Consultar también clics, impresiones, consultas y páginas de destino en [Search Console](https://support.google.com/webmasters/answer/7576553?hl=es).

Si hay visitas sin búsquedas, probar otro ejemplo y revisar el buscador móvil. Si hay búsquedas sin reservas, revisar disponibilidad, tiempo de respuesta y total para las fechas anunciadas. Si se abre el formulario de pago sin reservas confirmadas, priorizar el diagnóstico de pasarela y conciliación. La primera venta se verifica con la reserva real, su identificador de proveedor y el pago registrado, y se cruza con el panel de Nuitée.

## Publicación y comprobación

1. Identificar dónde corre el dominio y guardar la revisión y los cambios locales desplegados. Crear una compilación desde esa fuente con este cambio integrado. Conservar la versión anterior como opción de reversión.
2. Probar con proveedor en sandbox, base de datos separada y un buzón de pruebas. Completar un pago de prueba de hotel y vuelo, revisar la confirmación y el localizador, abrir «Mis reservas», cancelar según la tarifa y comprobar el correo correspondiente. Comprobar también un pago abandonado, un reintento y el aviso al administrador.
3. Ejecutar `npm ci`, `npm test` y la comprobación en navegador móvil y escritorio. Verificar el informe protegido, el total de una cotización, el canonical de /escapadas con UTM y las rutas de Navidad y vuelos.
4. Promover el mismo artefacto probado. Comprobar salud, cotización, assets y páginas principales desde el dominio. Revertir a la versión guardada si falla una comprobación crítica. Revisar la entrega de correo y Search Console desde sus paneles.

### Reversión

Con autorización para desplegar, anotar el identificador de despliegue y SHA actualmente servidos, confirmar la plataforma que responde al dominio y conservar ese artefacto. Preparar la versión candidata en un servicio de pruebas con variables y almacenamiento separados. El cambio no introduce migraciones de esquema.

Si fallan salud, cotización, confirmación, cancelación o entrega de correo tras la promoción, restaurar el artefacto anterior mediante la función de rollback de la plataforma, conservando el almacenamiento de reservas para evitar perder pagos. Comprobar de nuevo salud, rutas y cotización. Conciliar las reservas pendientes con Nuitée antes de repetir un pago o una cancelación. Las comprobaciones de producción anteriores al permiso se limitan a peticiones públicas de lectura.

### Resultado de validación del 2 de diciembre de 2026

- `npm test`: 125 pruebas correctas. Las pruebas de reservas, pagos, cancelaciones y correo usan dobles de prueba. Se verificaron también los siete idiomas, datos estructurados y sitemap.
- Chromium: 320, 360, 390 (oscuro), 768 y 1440 px. Se comprobaron los tres modos de búsqueda, el enlace directo de la oferta, el importe y las tasas, el contador TikTok y la ausencia de desplazamiento horizontal. Las tarjetas del navegador usaron una respuesta de prueba.
- El dominio público respondió 200 en salud, robots, sitemap, escapadas y Navidad. El sitemap enlazó siete archivos y la API pública devolvió cuatro ofertas de alojamiento. Estas consultas fueron de lectura.
- El candidato está disponible en local en el puerto 4319. La previsualización no dispone de proveedor ni de correo externos. Queda pendiente recorrer hotel, vuelo, pago, confirmación, correo y cancelación con la clave sandbox de Nuitée y un buzón de pruebas. No se ha registrado una primera venta ni se ha publicado la campaña desde este trabajo.

### Páginas prioritarias según Search Console

Del 3 al 30 de noviembre, Google registró 19.279 impresiones y 4 clics. La primera iteración cubre Costa Adeje y Magaluf con todo incluido en inglés y Madrid–Ibiza y Madrid–Londres en español. Se eligieron cuatro páginas para probar las dos intenciones de búsqueda. Las impresiones indican visibilidad y los cuatro clics son insuficientes para atribuir preferencias o ventas.

En la previsualización, abrir esas cuatro rutas y comprobar que el formulario aparece con destino y modalidad ya preparados. Con una clave sandbox, comprobar que el resultado de alojamiento respeta el régimen y que el calendario de vuelos corresponde a la ruta. Tras cualquier despliegue autorizado, comparar impresiones, clics, CTR y posición de cada URL en Search Console y contrastar el volumen global de inicios de reserva y ventas confirmadas.
