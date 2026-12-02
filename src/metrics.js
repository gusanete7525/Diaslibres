const funnel = {
  page_view: 'Páginas vistas',
  search: 'Consultas realizadas',
  escape_search: 'Búsquedas por días libres enviadas',
  calendar_view: 'Calendarios consultados',
  booking_start: 'Inicios de reserva',
  checkout_start: 'Intentos de preparar el pago',
  checkout_error: 'Errores al preparar el pago',
  payment_form_mounted: 'Formularios de pago montados',
  payment_form_error: 'Errores de carga del formulario',
  payment_error: 'Errores al intentar pagar',
  payment_return: 'Regresos desde la pasarela',
  confirmation_view: 'Confirmaciones mostradas',
};

const acquisition = {
  organic_instagram: 'Instagram',
  organic_facebook: 'Facebook',
  organic_tiktok: 'TikTok',
  organic_gusansoft: 'Gusansoft',
  organic_community: 'Comunidades',
};

export const METRIC_EVENTS = [...Object.keys(funnel), ...Object.keys(acquisition)];
export const METRIC_PERIODS = [7, 30, 90];

export function metricsHtml(data) {
  const totals = Object.fromEntries(METRIC_EVENTS.map(event => [event, 0]));
  for (const { event, count } of data.rows) {
    if (Object.hasOwn(totals, event)) totals[event] += Number(count);
  }
  const row = (label, total) => `<tr><th scope="row">${label}</th><td>${total}</td></tr>`;
  const eventRows = group => Object.entries(group).map(([event, label]) => row(label, totals[event])).join('');
  const table = (label, rows) => `<table style="width:100%;text-align:left;border-spacing:12px">
    <thead><tr><th scope="col">${label}</th><th scope="col">Total</th></tr></thead><tbody>${rows}</tbody></table>`;
  const periods = METRIC_PERIODS.map(days =>
    `<a href="?days=${days}"${data.days === days ? ' aria-current="page"' : ''}>${days} días</a>`
  ).join(' · ');
  return `<!doctype html>
<html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<meta name="robots" content="noindex,nofollow"><title>Estadísticas · DíasLibres</title>
<link rel="stylesheet" href="/styles.css">
<main style="max-width:960px;margin:40px auto;padding:24px">
  <a href="/">← DíasLibres</a><h1>Estadísticas de DíasLibres</h1>
  <nav aria-label="Periodo">${periods}</nav>
  <p>${data.start} — ${data.end} · Fechas UTC</p>
  <h2>Reservas con pago registrado</h2>
  ${table('Reservas reales por fecha de pago', [
    row('Total confirmado por el proveedor', data.paidBookings),
    row('Hoteles', data.paidHotels),
    row('Vuelos', data.paidFlights),
    row('De las anteriores, canceladas posteriormente', data.cancelledPaidBookings),
  ].join(''))}
  <p>Cuenta cada reserva una vez, con confirmación del proveedor y fecha de pago registrada. Las reservas históricas sin fecha de pago quedan fuera.</p>
  <h2>Uso y pasos de reserva</h2>
  ${table('Acción', eventRows(funnel))}
  <p>Las páginas vistas pueden repetirse. Las consultas incluyen filtros y búsquedas automáticas. Los eventos de pago miden interacciones y pueden repetirse. El inicio de pago se registraba originalmente al cargar el formulario.</p>
  <h2>Campañas orgánicas</h2>
  ${table('Canal etiquetado', eventRows(acquisition))}
  <p>Visitas a enlaces etiquetados. Se guardan el día, la acción y su contador agregado.</p>
  <h2>Visibilidad en Google</h2>
  <p>Consulta clics, impresiones, consultas e indexación en <a href="https://search.google.com/search-console">Search Console</a>.</p>
</main></html>`;
}
