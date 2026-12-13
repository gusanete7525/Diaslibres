const labels = {
  page_view: 'Páginas vistas por personas',
  user_search: 'Búsquedas hechas por la persona',
  auto_search: 'Búsquedas automáticas al abrir la página',
  // Contador antiguo (hasta el 26-11-2026 mezclaba las búsquedas automáticas y las de la persona). Se sigue
  // aceptando mientras haya navegadores con la versión anterior de la web en caché.
  search: 'Consultas (contador antiguo, mezclado)',
  calendar_view: 'Calendarios consultados',
  booking_start: 'Formularios abiertos (incluye vuelos y demostraciones)',
  hotel_payment_start: 'Hoteles con pago por tarjeta habilitado',
  hotel_quote_ready: 'Tarifas verificadas para el pago',
  hotel_unavailable: 'Tarifas sin disponibilidad',
  hotel_quote_error: 'Fallos de consulta o de presentación de tarifa',
  hotel_invalid: 'Intentos con datos incompletos o inválidos',
  hotel_review: 'Revisiones antes del pago',
  hotel_closed: 'Cierres explícitos antes de solicitar el pago',
  escape_search: 'Búsquedas por días libres',
  hotel_checkout_ready: 'Respuestas de checkout recibidas en el navegador',
  checkout_start: 'Intentos de preparar el pago',
  checkout_error: 'Errores al preparar el pago',
  payment_form_mounted: 'Formularios de pago montados',
  payment_form_error: 'Errores de carga del formulario',
  payment_error: 'Errores al intentar pagar',
  payment_return: 'Regresos desde la pasarela',
  confirmation_view: 'Confirmaciones mostradas',
};
export const METRIC_EVENTS = Object.keys(labels);

// Quién no cuenta: robots que se declaran, herramientas de medición (PageSpeed/Lighthouse), clientes de línea de
// órdenes, el navegador de la app de Claude (las vigilancias) y Chrome falsos muy antiguos (Baidu y otros
// rastreadores se presentan como Chrome 99 o anterior). El navegador, además, solo envía la visita tras un gesto de
// la persona o 3 s con la página a la vista, así que los rastreadores que no esperan no cuentan.
const NOT_A_PERSON = /bot\b|bot\/|crawler|spider|crawl|slurp|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|curl\/|wget|python|httpclient|okhttp|java\/|go-http|node-fetch|undici|axios|postman|insomnia|preview|yandex|baidu|bytespider|petalbot|facebookexternalhit|adwords|mediapartners|adsbot|SEBot|Claude\/|Electron\/|PowerShell|phantomjs|selenium|puppeteer|playwright/i;
const plainIp = (ip) => String(ip || '').replace(/^::ffff:/i, '').trim();
// METRICS_EXCLUDE_IPS: IP exactas («1.2.3.4») o prefijos («116.179.33.*»), separadas por comas o espacios.
export function parseExcludedIps(text = '') {
  return String(text || '').split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean);
}
export function ipExcluded(ip, excluded = []) {
  const v = plainIp(ip);
  if (!v) return false;
  return excluded.some((e) => (e.endsWith('*') ? v.startsWith(e.slice(0, -1)) : v === plainIp(e)));
}
export function countsAsPerson({ ip, userAgent, excluded = [] } = {}) {
  const ua = String(userAgent || '');
  if (!ua.trim() || NOT_A_PERSON.test(ua)) return false;
  const chrome = /(?:Chrome|CriOS)\/(\d+)/.exec(ua);
  if (chrome && Number(chrome[1]) < 100) return false;
  return !ipExcluded(ip, excluded);
}

const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function metricsHtml(data) {
  const totals = Object.fromEntries(METRIC_EVENTS.map(e => [e, data.rows.filter(r => r.event === e).reduce((n,r)=>n+Number(r.count),0)]));
  return `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex,nofollow"><title>Estadísticas · DíasLibres</title><link rel="stylesheet" href="/styles.css"><main style="max-width:960px;margin:40px auto;padding:24px"><a href="/">← DíasLibres</a><h1>Estadísticas de DíasLibres</h1><p>${esc(data.start)} — ${esc(data.end)} · Fechas UTC</p><p>Contadores agregados desde su activación. Desde el 26-11-2026 se separan las búsquedas manuales y automáticas. Para comparar periodos completos usa fechas desde el 27-11-2026. Se aplican filtros de tráfico: se descartan robots, PageSpeed/Lighthouse, Chrome falsos antiguos, las IP excluidas (METRICS_EXCLUDE_IPS) y las visitas sin un gesto ni 3 segundos con la página a la vista. Las páginas vistas no son visitantes únicos. Las búsquedas automáticas son las que lanza la página al abrirse; las de la persona, las que pide ella. Los eventos no están enlazados. Un cierre no demuestra abandono y las consultas pueden repetirse. Las confirmaciones mostradas pueden repetirse. Volver desde la pasarela no acredita un cobro. Antes de esta actualización, el inicio de pago se registraba al cargar el SDK.</p><table style="width:100%;text-align:left;border-spacing:12px"><thead><tr><th>Acción</th><th>Total</th></tr></thead><tbody>${METRIC_EVENTS.map(e=>`<tr><td>${labels[e]}</td><td>${totals[e]}</td></tr>`).join('')}<tr><td>Reservas reales actualmente confirmadas, creadas en este periodo</td><td>${data.confirmedBookings}</td></tr></tbody></table><p>Solo se guardan el día, el tipo de acción y su contador. No se guardan identificadores de visitante, emails, textos de búsqueda ni direcciones IP en estas estadísticas.</p><h2>Visibilidad en Google</h2><p>Estos contadores no miden impresiones ni posiciones en Google. Consulta <a href="https://search.google.com/search-console">Search Console</a> para revisar búsquedas, clics e indexación.</p></main></html>`;
}
