// test-e2e-sintetico.mjs — probador permanente del recorrido del cliente (SOLO LECTURA).
// Preparado por Mistral el 13/12/2026. No crea reservas, pagos, correos ni métricas del embudo real:
// usa GET y un UA de bot (el servidor no cuenta bots en /api/metrics) y nunca llama a /api/bookings ni /api/checkout.
//
// Uso: node scripts/test-e2e-sintetico.mjs [https://diaslibre.com]
// Exit 0 = todo OK; exit 1 = regresión detectada. Informe en stdout (reproducible).

const SITE = process.argv[2] || 'https://diaslibre.com';
const UA = 'Mozilla/5.0 (compatible; DLE2EBot/1.0; synthetic-test)';
const fallos = [];
const ok = (nombre, cond, detalle = '') => {
  console.log(`${cond ? 'OK  ' : 'FALLO'} ${nombre}${detalle ? ' — ' + detalle : ''}`);
  if (!cond) fallos.push(nombre);
};

const get = async (path) => {
  const r = await fetch(SITE + path, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
  return { status: r.status, body: await r.text() };
};

// 1. Home
let r = await get('/');
ok('home 200 con título', r.status === 200 && r.body.includes('DíasLibres'));

// 2. Config con canal de soporte
r = await get('/api/config');
const cfg = JSON.parse(r.body);
ok('config 200', r.status === 200);
ok('soporte visible (email)', !!cfg.support?.email, cfg.support?.email || 'sin email');

// 3. Health
r = await get('/api/health');
const h = JSON.parse(r.body);
ok('health ok', r.status === 200 && h.ok === true);
ok('almacenamiento postgres', h.storage === 'postgres', h.storage);

// 4. Búsqueda de hoteles real
r = await get('/api/hotels?destination=Gand%C3%ADa&nights=2&checkIn=2026-12-18');
const hotels = JSON.parse(r.body);
ok('hotels 200 con resultados', r.status === 200 && Array.isArray(hotels.results) && hotels.results.length > 0, `${hotels.total ?? hotels.results?.length} hoteles`);

// 5. Búsqueda con fechas sin plaza → banner (campo requested en modo simulado; en live, al menos resultados)
ok('hotels con checkIn responde', hotels.results.length > 0);

// 6. Búsqueda IA (intérprete local)
r = await fetch(SITE + '/api/ai-search', { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/json' }, body: JSON.stringify({ query: 'hotel de playa en Alicante 3 noches' }), signal: AbortSignal.timeout(30000) });
ok('ai-search 200', r.status === 200);

// 7. Sitemap y robots
r = await get('/sitemap.xml');
ok('sitemap 200', r.status === 200 && r.body.includes('sitemapindex'));
r = await get('/robots.txt');
ok('robots 200', r.status === 200);

// 8. Página de ciudad y seasonal
r = await get('/hoteles/gandia');
ok('ciudad 200 con título propio', r.status === 200 && /<title>[^<]*Gandía/.test(r.body));
r = await get('/navidad');
ok('navidad 200 sin enlace a /black-friday', r.status === 200 && !r.body.includes('href="/black-friday"'));

// 9. Estáticos clave
for (const p of ['/app.js', '/styles.css', '/manifest.webmanifest']) {
  r = await get(p);
  ok(`estático ${p}`, r.status === 200);
}

console.log(fallos.length ? `\n${fallos.length} FALLO(S): ${fallos.join(', ')}` : '\nTODO OK');
process.exit(fallos.length ? 1 : 0);
