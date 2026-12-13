import { bridgeHome, gandiaPhotos } from './bridge.js';
import { gamergyHome } from './gamergy.js';
// Páginas para buscadores, en cada idioma de la web:
//   /hoteles/<ciudad>, /hoteles/<ciudad>/<filtro> (con-piscina, todo-incluido…) y /vuelos/<origen>-<destino>
//   (en inglés /en/hotels/…, /en/flights/…; en francés /fr/hotels/…, /fr/vols/…; etc.).
// Sirven la misma web con título, textos, datos de la ciudad, preguntas frecuentes y enlaces propios.
import { CITIES, ROUTES } from './places.js';
import { RAIL_TABLE } from './rail-data.js';
import { LANGS, LANG_CODES, tr, translateHtml } from './i18n.js';
import { christmasCampaign } from './markets.js';
import { todayISO } from './availability.js';
import { CHRISTMAS_CITIES, CHRISTMAS_TRIP } from './christmas-cities.js';

const norm = (x) => String(x ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
export const slug = (x) => norm(x).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const cityName = (c, lang) => c[lang] || c.es;
const CITY_BY_SLUG = Object.fromEntries(LANG_CODES.map((l) => [l, new Map(CITIES.map((c) => [slug(cityName(c, l)), c]))]));
// Aeropuerto → ciudad (la primera de la lista con ese código es la suya).
const CITY_BY_IATA = new Map();
for (const c of CITIES) if (c.iata && !CITY_BY_IATA.has(c.iata)) CITY_BY_IATA.set(c.iata, c);
// Cualquier nombre, en cualquier idioma → ciudad.
const CITY_BY_NAME = new Map();
for (const l of LANG_CODES) for (const c of CITIES) if (!CITY_BY_NAME.has(norm(c[l]))) CITY_BY_NAME.set(norm(c[l]), c);

// El destino que se nombra en un texto libre (el nombre más largo que aparezca).
// Los nombres que también son palabras corrientes («Nice», «Split», «León») solo cuentan con mayúscula.
const PLACE_NAMES = [...CITY_BY_NAME].map(([n, c]) => [' ' + n.replace(/[^a-z0-9]+/g, ' ').trim() + ' ', c]).filter(([k]) => k.length > 4).sort((a, b) => b[0].length - a[0].length);
const COMMON_WORDS = new Set(['nice', 'split', 'leon', 'ronda', 'como', 'bath', 'faro', 'lagos', 'palma', 'santiago', 'granada']);
export function findPlaceIn(text) {
  const t = ' ' + norm(text).replace(/[^a-z0-9]+/g, ' ') + ' ';
  for (const [k, c] of PLACE_NAMES) {
    if (!t.includes(k)) continue;
    if (COMMON_WORDS.has(k.trim()) && !new RegExp(`(^|[^\\p{L}])${k.trim()[0].toUpperCase()}`, 'u').test(text.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))) continue;
    return c;
  }
  return null;
}
export const cityByIata = (code) => CITY_BY_IATA.get(String(code || '').toUpperCase()) || null;
export const cityByName = (text) => CITY_BY_NAME.get(norm(text)) || null;
export const cityKey = (c) => norm(c.es);
// Nombre de un aeropuerto en el idioma pedido (o el que se dé si no es un destino conocido).
export const placeName = (code, lang, fallback) => {
  const c = cityByIata(code);
  return c ? cityName(c, lang) : fallback || code;
};

// Páginas por filtro. title: frase en español (se traduce con los diccionarios).
// types: solo tienen sentido en esos destinos; count: cuántos hoteles cumplen (con los datos de la ciudad).
export const FILTERS = [
  { id: 'piscina', fac: ['piscina'], title: 'Hoteles con piscina en {city}', slug: { es: 'con-piscina', en: 'with-pool', fr: 'avec-piscine', de: 'mit-pool', it: 'con-piscina', pt: 'com-piscina', nl: 'met-zwembad' } },
  { id: 'todo-incluido', board: 'AI', types: ['beach', 'island'], title: 'Hoteles con todo incluido en {city}', slug: { es: 'todo-incluido', en: 'all-inclusive', fr: 'tout-compris', de: 'all-inclusive', it: 'all-inclusive', pt: 'tudo-incluido', nl: 'all-inclusive' } },
  { id: 'playa', fac: ['playa'], types: ['beach', 'island'], title: 'Hoteles en primera línea de playa en {city}', slug: { es: 'primera-linea-de-playa', en: 'beachfront', fr: 'bord-de-mer', de: 'am-strand', it: 'fronte-mare', pt: 'em-frente-a-praia', nl: 'aan-het-strand' } },
  { id: 'mascotas', fac: ['mascotas'], title: 'Hoteles que admiten mascotas en {city}', slug: { es: 'que-admiten-mascotas', en: 'pet-friendly', fr: 'animaux-acceptes', de: 'haustierfreundlich', it: 'animali-ammessi', pt: 'aceitam-animais', nl: 'huisdieren-toegestaan' } },
  { id: 'familias', fac: ['ninos'], title: 'Hoteles para familias con niños en {city}', slug: { es: 'para-familias', en: 'family-friendly', fr: 'pour-les-familles', de: 'familienfreundlich', it: 'per-famiglie', pt: 'para-familias', nl: 'gezinsvriendelijk' } },
  { id: 'adultos', fac: ['adultos'], title: 'Hoteles solo para adultos en {city}', slug: { es: 'solo-adultos', en: 'adults-only', fr: 'reserves-aux-adultes', de: 'nur-fuer-erwachsene', it: 'solo-adulti', pt: 'so-para-adultos', nl: 'alleen-volwassenen' } },
  { id: 'spa', fac: ['spa'], title: 'Hoteles con spa en {city}', slug: { es: 'con-spa', en: 'with-spa', fr: 'avec-spa', de: 'mit-spa', it: 'con-spa', pt: 'com-spa', nl: 'met-spa' } },
  { id: '5-estrellas', minStars: 5, title: 'Hoteles de 5 estrellas en {city}', slug: { es: '5-estrellas', en: '5-star', fr: '5-etoiles', de: '5-sterne', it: '5-stelle', pt: '5-estrelas', nl: '5-sterren' } },
  { id: 'desayuno', board: 'BI', title: 'Hoteles con desayuno incluido en {city}', slug: { es: 'con-desayuno', en: 'with-breakfast', fr: 'petit-dejeuner-inclus', de: 'mit-fruehstueck', it: 'con-colazione', pt: 'com-pequeno-almoco', nl: 'met-ontbijt' } },
  { id: 'parking', fac: ['parking'], title: 'Hoteles con parking en {city}', slug: { es: 'con-parking', en: 'with-parking', fr: 'avec-parking', de: 'mit-parkplatz', it: 'con-parcheggio', pt: 'com-estacionamento', nl: 'met-parkeren' } },
  { id: 'apartamentos', stay: 'apartment', title: 'Apartamentos en {city}', found: 'Hemos encontrado {n} apartamentos en {city}.', slug: { es: 'apartamentos', en: 'apartments', fr: 'appartements', de: 'ferienwohnungen', it: 'appartamenti', pt: 'apartamentos', nl: 'appartementen' } },
  { id: 'casas', stay: 'house', title: 'Casas y villas en {city}', found: 'Hemos encontrado {n} casas y villas en {city}.', slug: { es: 'casas-y-villas', en: 'villas-and-holiday-homes', fr: 'villas-et-maisons', de: 'ferienhaeuser', it: 'ville-e-case-vacanza', pt: 'casas-e-moradias', nl: 'vakantiehuizen' } },
  { id: 'baratos', sort: 'price', title: 'Hoteles baratos en {city}', slug: { es: 'baratos', en: 'cheap', fr: 'pas-chers', de: 'guenstig', it: 'economici', pt: 'baratos', nl: 'goedkoop' } },
];
const FILTER_BY_SLUG = Object.fromEntries(LANG_CODES.map((l) => [l, new Map(FILTERS.map((f) => [f.slug[l], f]))]));
export const filterFromSlug = (lang, s) => FILTER_BY_SLUG[lang]?.get(s) || null;
const matches = (f, h) => (f.fac || []).every((k) => h.facilities?.includes(k)) && (!f.minStars || (h.stars || 0) >= f.minStars) && (!f.stay || (h.stay || 'hotel') === f.stay);
// Filtros que se pueden comprobar con los datos del hotel (las comidas dependen de cada tarifa).
const checkable = (f) => !f.board && !f.sort;

// «gandia» → Gandía si es conocida; si no, «villajoyosa» → { es: 'Villajoyosa' } (cualquier sitio del mundo).
export function cityFromSlug(lang, s) {
  const known = CITY_BY_SLUG[lang]?.get(s) || CITY_BY_SLUG.es.get(s);
  if (known) return known;
  const words = String(s).split('-').filter(Boolean).slice(0, 6);
  if (!words.length || words.some((w) => !/^[a-z0-9]+$/.test(w))) return null;
  const name = words.map((w, i) => (i && ['de', 'del', 'la', 'el', 'las', 'los'].includes(w) ? w : w[0].toUpperCase() + w.slice(1))).join(' ');
  return { es: name, adhoc: true };
}

const ROUTE_CITIES = ROUTES.map(([o, d]) => [cityByIata(o), cityByIata(d)]).filter(([o, d]) => o && d);
export function routeFromSlug(lang, s) {
  for (const [o, d] of ROUTE_CITIES) if (`${slug(cityName(o, lang))}-${slug(cityName(d, lang))}` === s) return { o, d };
  // Cualquier otra pareja de destinos con aeropuerto.
  const parts = String(s).split('-');
  for (let i = 1; i < parts.length; i++) {
    const a = CITY_BY_SLUG[lang].get(parts.slice(0, i).join('-'));
    const b = CITY_BY_SLUG[lang].get(parts.slice(i).join('-'));
    if (a?.iata && b?.iata && a.iata !== b.iata) return { o: a, d: b };
  }
  return null;
}

// ---------- Direcciones ----------
export const homeUrl = (lang) => LANGS[lang].prefix + '/';
export const cityUrl = (lang, city, filter) => `${LANGS[lang].prefix}/${LANGS[lang].hotels}/${slug(cityName(city, lang))}${filter ? '/' + filter.slug[lang] : ''}`;
export const routeUrl = (lang, o, d) => `${LANGS[lang].prefix}/${LANGS[lang].flights}/${slug(cityName(o, lang))}-${slug(cityName(d, lang))}`;
// Páginas generales: /hoteles, /vuelos, /escapadas y /donde-viajar (con su palabra en cada idioma).
export const HUBS = ['hotels', 'flights', 'escapes', 'whereTo'];
export const hubUrl = (lang, kind) => `${LANGS[lang].prefix}/${LANGS[lang][kind]}`;
const urlOf = (lang, key) => (key.type === 'city' ? cityUrl(lang, key.city, key.filter) : key.type === 'route' ? routeUrl(lang, key.o, key.d) : key.type === 'hub' ? hubUrl(lang, key.kind) : key.path || homeUrl(lang));

export function seasonalPage(kind, day = todayISO()) {
  if (kind === 'ano-nuevo' || kind === 'reyes') {
    const reyes = kind === 'reyes';
    const year = Number(day.slice(0, 4)) + (day.slice(5) > (reyes ? '01-05' : '01-01') ? 1 : 0);
    const arrival = reyes ? `${year}-01-05` : `${year - 1}-12-31`;
    const departure = reyes ? `${year}-01-07` : `${year}-01-02`;
    const crumb = reyes ? 'Reyes' : 'Año Nuevo';
    const h1 = `Hoteles para ${crumb} ${year}`;
    const description = reyes
      ? 'Elige dónde dormir después de la cabalgata del 5 de enero. Consulta las tarifas y las condiciones de cada habitación para Reyes.'
      : 'Busca alojamiento para Nochevieja y Año Nuevo. Elige destino y fechas para consultar el precio de la estancia y la cancelación.';
    return {
      key: { type: 'seasonal', path: '/' + kind }, title: h1 + ' | DíasLibres', h1, crumb,
      description, hub: kind, view: 'hotels', stay: { arrival: arrival < day ? day : arrival, departure },
      html: `<h2>${reyes ? 'Viajar con niños en Reyes' : 'Antes de reservar para Nochevieja'}</h2>
        <p>${reyes ? 'Indica las edades de los niños en la búsqueda manual para consultar la ocupación correcta. Comprueba el recorrido de la cabalgata antes de elegir zona.' : 'Comprueba la hora límite de llegada si viajas el 31 de diciembre. Consulta con el hotel si la tarifa incluye la cena de fin de año.'}</p>
        <p>Revisa el total, los gastos que se pagan en el alojamiento y la política de cancelación antes de continuar al pago.</p>
        ${links([reyes ? ['/ano-nuevo', 'Hoteles para Año Nuevo'] : ['/reyes', 'Hoteles para Reyes'], ['/navidad', 'Viajes de Navidad']])}`,
    };
  }
  const blackFriday = kind === 'black-friday';
  const active = blackFriday ? day >= '2026-11-23' && day <= '2026-11-30' : Boolean(christmasCampaign('es', day, null));
  const heading = blackFriday ? 'Black Friday de viajes' : 'Viajes de Navidad y escapadas a la nieve';
  const description = blackFriday
    ? 'Compara hoteles con descuentos comprobados para dos adultos. Consulta el precio anterior, el precio actual y las fechas de estancia.'
    : active
      ? 'Compara vuelos y hoteles para Navidad 2026. Explora los mercadillos de Colmar, Viena o Praga, viajes a Laponia y escapadas de esquí.'
      : 'Encuentra escapadas de Navidad en España y el extranjero. Compara vuelos y consulta alojamiento en Sierra Nevada, Baqueira Beret y Andorra.';
  const skiLinks = ['sierra-nevada', 'baqueira-beret', 'andorra'].map(slug => cityFromSlug('es', slug))
    .filter(Boolean).map(city => [cityUrl('es', city), cityName(city, 'es')]);
  return {
    key: { type: 'seasonal', path: blackFriday ? '/black-friday' : '/navidad' },
    title: !blackFriday && active ? 'Viajes en Navidad 2026: mercadillos, vuelos y esquí | DíasLibres' : `${heading} | DíasLibres`, h1: heading, crumb: blackFriday ? 'Black Friday' : 'Navidad',
    description, hub: kind, view: 'hotels', image: { path: `/img/${kind}-2026.jpg`, width: 1200, height: 600 },
    seasonal: { kind, active, guide: blackFriday ? '' : christmasCityGuide(day) },
    html: blackFriday
      ? `<h2>Cómo comprobamos los descuentos</h2><p>Mostramos el precio anterior y el actual de la misma tarifa cuando el proveedor facilita ambos. El importe se vuelve a comprobar antes de pagar.</p><p><a href="/navidad">Ver viajes de Navidad y escapadas a la nieve</a></p>`
      : `<h2>Destinos de esquí</h2><img class="ski-illustration" src="/img/esqui-2026.jpg" width="1200" height="600" alt="Ilustración de una estación de esquí en una montaña nevada" loading="lazy" />${links(skiLinks)}<p>Comprueba la ubicación del hotel antes de reservar. Las tarifas de alojamiento no incluyen forfait, alquiler de equipo ni clases. Consulta la apertura de pistas con la estación.</p><h2>Más viajes para estas fechas</h2>${links([['/escapadas','Escapadas en España y el extranjero'],['/vuelos','Comparar vuelos por fecha']])}`,
  };
}

function christmasCityGuide(day) {
  const { checkIn, checkOut, adults, nights, origin } = CHRISTMAS_TRIP;
  const active = day < checkIn;
  const card = city => {
    const hotelQuery = new URLSearchParams({ tripHotel: '1', destination: `${city.name}, ${city.country}`, checkIn, nights });
    const flightQuery = new URLSearchParams({ dealFlight: '1', origin, destination: city.airport, date: checkIn, returnDate: checkOut, adults });
    return `<article class="escape-card christmas-city" data-christmas-city="${city.slug}">
      <img src="/img/navidad-${city.slug}.jpg" alt="Ilustración de ${esc(city.name)} en Navidad" width="1200" height="600" loading="lazy" />
      <h3>${esc(city.name)}</h3><p>${esc(city.description)}</p>
      <p>Vuelo desde Madrid a ${esc(city.airportName)} (${city.airport}).${city.transfer ? ' ' + esc(city.transfer) : ''}</p>
      ${active ? '<button class="btn primary" type="button" data-quote-city>Consultar precios para dos</button><div data-city-prices aria-live="polite"></div>' : ''}
      <div class="seasonal-actions"><a href="${active ? '/?' + esc(hotelQuery) : '/hoteles'}">Buscar alojamiento</a>
      <a href="${active ? '/?' + esc(flightQuery) : '/vuelos'}">Buscar vuelos</a></div>
    </article>`;
  };
  return `<section id="europa-en-navidad" class="christmas-guide">
    <h2>Europa en Navidad</h2>
    <p>${active ? 'Propuesta del 18 al 21 de diciembre de 2026. Vuelo de ida y vuelta desde Madrid para dos adultos y tres noches de alojamiento. Se reservan por separado.' : 'Explora estos destinos y elige tus fechas para comparar vuelos y alojamiento.'}</p>
    <div class="escape-list">${CHRISTMAS_CITIES.filter(city => city.country !== 'US').map(card).join('')}</div>
    <h2>Nueva York en Navidad</h2><div class="escape-list">${CHRISTMAS_CITIES.filter(city => city.country === 'US').map(card).join('')}</div>
  </section>`;
}

function homePromotionCards(gamergy) {
  const chips = [
    ['/navidad#europa-en-navidad', 'Europa en Navidad', 'christmas'],
    ['/navidad#escapeFeatured', 'Escapadas de esquí', 'ski'],
    ...(gamergy ? [['#gamergy-madrid', 'GAMERGY Madrid', 'event']] : []),
  ];
  return `<nav class="home-promo-chips" aria-label="Ideas rápidas"><span class="promo-label">Ideas rápidas:</span>${chips.map(([href, label, kind]) =>
    `<a class="promo-chip promo-chip--${kind}" href="${esc(href)}"><span>${esc(label)}</span></a>`
  ).join('')}</nav>`;
}

// ---------- Datos de cada ciudad (de la lista completa de sus hoteles) ----------
const brief = (h) => ({ name: h.name, stars: h.stars || null, rating: h.rating || null, reviews: h.reviewCount || 0 });
const best = (list, n) => [...list].sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.reviewCount || 0) - (a.reviewCount || 0))
  .filter((h) => h.rating).slice(0, n).map(brief);
// LiteAPI a veces mete en una ciudad alojamientos de otra (p. ej. uno de Cuenca en Madrid).
// Para los «mejor valorados» solo cuentan los que están a menos de 50 km del centro de la lista.
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
function nearCenter(hotels, km = 50) {
  const geo = hotels.filter((h) => Number.isFinite(h.lat) && Number.isFinite(h.lng));
  if (geo.length < 5) return () => true;
  const lat = median(geo.map((h) => h.lat)), lng = median(geo.map((h) => h.lng));
  const rad = Math.PI / 180;
  return (h) => !Number.isFinite(h.lat) || !Number.isFinite(h.lng)
    || 6371 * Math.hypot((h.lat - lat) * rad, (h.lng - lng) * rad * Math.cos(lat * rad)) <= km;
}
export function cityStats(hotels) {
  const near = nearCenter(hotels);
  const rated = hotels.filter((h) => h.rating && near(h));
  const trusted = rated.filter((h) => (h.reviewCount || 0) >= 20);
  const fac = {};
  for (const h of hotels) for (const k of h.facilities || []) fac[k] = (fac[k] || 0) + 1;
  const filters = {};
  for (const f of FILTERS) {
    const list = checkable(f) ? hotels.filter((h) => matches(f, h)) : f.sort ? hotels.filter((h) => h.stars && h.stars <= 3) : hotels;
    filters[f.id] = { count: checkable(f) ? list.length : null, top: best(list.filter((h) => near(h) && (h.reviewCount || 0) >= 10).length >= 3 ? list.filter((h) => near(h) && (h.reviewCount || 0) >= 10) : list.filter(near), 8) };
  }
  return {
    at: Date.now(),
    total: hotels.length,
    stars: [1, 2, 3, 4, 5].map((n) => hotels.filter((h) => h.stars === n).length),
    rating: rated.length ? Math.round((rated.reduce((s, h) => s + h.rating, 0) / rated.length) * 10) / 10 : null,
    fac,
    stay: hotels.reduce((o, h) => ({ ...o, [h.stay || 'hotel']: (o[h.stay || 'hotel'] || 0) + 1 }), {}),
    top: best(trusted.length >= 5 ? trusted : rated, 10),
    // Foto de portada de la ciudad (para «Para ti»): la del alojamiento mejor valorado que tenga foto.
    cover: [...(trusted.length >= 5 ? trusted : rated)].sort((a, b) => (b.rating || 0) - (a.rating || 0)).find((h) => /^https:\/\//.test(h.photo || ''))?.photo || null,
    filters,
  };
}

// ---------- Contenido de cada página ----------
const num = (lang, n) => Number(n).toLocaleString(LANGS[lang].locale);
const hotelLine = (lang, h) => `${h.name}${h.stars ? ' ' + '★'.repeat(h.stars) : ''}${h.rating ? ` · ${num(lang, h.rating)}/10` : ''}${h.reviews ? ` (${tr(lang, h.reviews === 1 ? '{n} opinión' : '{n} opiniones', { n: num(lang, h.reviews) })})` : ''}`;
const links = (items) => `<ul class="seo-links">${items.map(([href, text]) => `<li><a href="${esc(href)}">${esc(text)}</a></li>`).join('')}</ul>`;
const relatedCities = (city) => CITIES.filter((c) => c !== city && c.country === city.country).slice(0, 10);

function faq(lang, name, s) {
  const t = (k, v = {}) => tr(lang, k, { city: name, ...v });
  const items = [[t('¿Cuántos hoteles hay en {city}?'), t('En DíasLibres hay {total} hoteles en {city}, de los que {n} tienen 4 o 5 estrellas.', { total: num(lang, s.total), n: num(lang, s.stars[3] + s.stars[4]) })]];
  if (s.top[0]) items.push([t('¿Cuál es el hotel mejor valorado de {city}?'), t('{name}, con una puntuación de {rating} sobre 10 según {reviews} opiniones.', { name: s.top[0].name, rating: num(lang, s.top[0].rating), reviews: num(lang, s.top[0].reviews) })]);
  const pool = s.fac.piscina || 0;
  items.push([t('¿Hay hoteles con piscina en {city}?'), pool ? t('Sí, {n} hoteles de {city} tienen piscina.', { n: num(lang, pool) }) : t('No hemos encontrado hoteles con piscina en {city}.')]);
  const pets = s.fac.mascotas || 0;
  items.push([t('¿Hay hoteles que admitan mascotas en {city}?'), pets ? t('Sí, {n} hoteles de {city} admiten mascotas.', { n: num(lang, pets) }) : t('No hemos encontrado hoteles que admitan mascotas en {city}.')]);
  items.push([t('¿Cuándo es más barato dormir en {city}?'), t('Depende del día. En DíasLibres cada hotel muestra el precio de cada noche de los próximos 30 días y marca con una estrella la noche más barata.')]);
  return items;
}

const HOTEL_SEARCH_COPY = {
  en: {
    warsaw: {
      piscina: {
        title: 'Warsaw Hotels with a Pool | Compare Nightly Rates',
        description: 'Find Warsaw hotels with a pool, compare nightly rates and check which dates are available. Check the hotel details for pool type and opening hours before booking.',
      },
      parking: {
        title: 'Warsaw Hotels with Parking | Compare Nightly Rates',
        description: 'Find Warsaw hotels with parking and compare nightly rates by date. Check the hotel’s parking fees and reservation requirements before you book.',
      },
    },
    helsinki: {
      spa: {
        title: 'Helsinki Hotels with a Spa | Compare Nightly Rates',
        description: 'Find Helsinki hotels with a spa and compare nightly rates and available dates. Check which spa facilities are included in your room rate before booking.',
      },
    },
    lima: {
      parking: {
        title: 'Lima Hotels with Parking | Compare by Date',
        description: 'Compare hotels with parking in Lima by travel date. Check nightly rates and availability, and ask the hotel whether parking costs extra or requires a reservation.',
      },
    },
    shanghai: {
      familias: {
        title: 'Family-Friendly Hotels in Shanghai | Compare Rates',
        description: 'Find Shanghai hotels for a family trip and compare rates by night. Enter your dates and the ages of your children to check room options.',
      },
      '5-estrellas': {
        title: '5-Star Hotels in Shanghai | Compare Nightly Rates',
        description: 'Compare five-star hotels in Shanghai by date. Check nightly rates, room availability and guest ratings before choosing where to stay.',
      },
    },
    cyprus: {
      'todo-incluido': {
        title: 'All-Inclusive Hotels in Cyprus | Compare by Date',
        description: 'Find all-inclusive hotels in Cyprus and compare rates for your travel dates. Check the meals and drinks included in each room rate before booking.',
      },
    },
    'costa-adeje': {
      'todo-incluido': {
        title: 'All-Inclusive Hotels in Costa Adeje, Tenerife',
        description: 'Compare all-inclusive hotels in Costa Adeje, Tenerife, by date. Check available rooms, nightly rates and what the meal plan includes.',
      },
    },
  },
  es: {
    benidorm: {
      'todo-incluido': {
        title: 'Hoteles todo incluido en Benidorm | Precios por fecha',
        description: 'Compara hoteles todo incluido en Benidorm por fechas. Consulta disponibilidad y precio por noche, y revisa qué comidas y bebidas incluye cada tarifa.',
      },
    },
  },
  de: {
    kreta: {
      'todo-incluido': {
        title: 'All-inclusive-Hotels auf Kreta | Preise vergleichen',
        description: 'Vergleiche All-inclusive-Hotels auf Kreta für deine Reisedaten. Prüfe verfügbare Zimmer, Preise pro Nacht und welche Mahlzeiten und Getränke enthalten sind.',
      },
    },
  },
};

// Página de hoteles de una ciudad (con filtro o sin él). stats: datos de la ciudad, si ya se tienen.
export function cityPage(lang, city, filter, stats) {
  const name = cityName(city, lang);
  const t = (k, v = {}) => tr(lang, k, { city: name, ...v });
  const fTitle = filter ? t(filter.title) : null;
  const fs = filter && stats?.filters?.[filter.id];
  const gandia = lang === 'es' && !filter && slug(name) === 'gandia';
  const searchCopy = gandia ? {
    title: 'Hoteles en Gandía: playa, centro y precios',
    description: 'Compara hoteles y apartamentos en la playa y el centro de Gandía. Consulta precios y disponibilidad para tus fechas, incluido el Senator Gandia.',
  } : filter ? HOTEL_SEARCH_COPY[lang]?.[slug(name)]?.[filter.id] : undefined;
  const intro = searchCopy?.description ?? (filter ? t('{title}: compara el precio de cada noche de los próximos 30 días y mira qué días están libres.', { title: fTitle }) : t('Todos los hoteles de {city} con su calendario de disponibilidad y el precio de cada noche de los próximos 30 días.'));
  const parts = [`<p>${esc(intro)}</p>`];
  let faqs = [];
  if (stats?.total) {
    if (!filter) {
      const facts = [t('En DíasLibres hay {total} hoteles en {city}.', { total: num(lang, stats.total) })];
      if (stats.stars[4] + stats.stars[3] + stats.stars[2]) facts.push(t('{n5} son de 5 estrellas, {n4} de 4 estrellas y {n3} de 3 estrellas.', { n5: num(lang, stats.stars[4]), n4: num(lang, stats.stars[3]), n3: num(lang, stats.stars[2]) }));
      if (stats.rating) facts.push(t('La puntuación media de los huéspedes es {avg} sobre 10.', { avg: num(lang, stats.rating) }));
      if (stats.stay?.apartment) facts.push(t('{n} son apartamentos.', { n: num(lang, stats.stay.apartment) }));
      facts.push(t('{pool} tienen piscina, {pets} admiten mascotas y {parking} tienen parking.', { pool: num(lang, stats.fac.piscina || 0), pets: num(lang, stats.fac.mascotas || 0), parking: num(lang, stats.fac.parking || 0) }));
      parts.push(`<p>${esc(facts.join(' '))}</p>`);
    } else if (fs?.count != null) {
      parts.push(`<p>${esc(t(filter.found || 'Hemos encontrado {n} hoteles en {city} que cumplen esta condición.', { n: num(lang, fs.count) }))}</p>`);
    }
    const top = filter ? fs?.top || [] : stats.top;
    if (top.length) parts.push(`<h2>${esc(filter ? t('{title}: los mejor valorados', { title: fTitle }) : t('Hoteles mejor valorados en {city}'))}</h2><ul>${top.map((h) => `<li>${esc(hotelLine(lang, h))}</li>`).join('')}</ul>`);
    if (!filter) {
      faqs = faq(lang, name, stats);
      parts.push(`<h2>${esc(t('Preguntas frecuentes'))}</h2>${faqs.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}`);
    }
  }
  if (!city.adhoc) {
    const fl = FILTERS.filter((f) => f !== filter && (!f.types || f.types.includes(city.type)) && (stats?.filters?.[f.id]?.count ?? 1) > 0);
    parts.push(`<h2>${esc(t('Más hoteles en {city}'))}</h2>${links([...(filter ? [[cityUrl(lang, city), t('Hoteles en {city}')]] : []), ...fl.map((f) => [cityUrl(lang, city, f), t(f.title)])])}`);
    const routes = ROUTE_CITIES.filter(([, d]) => d.iata === city.iata).slice(0, 12);
    if (routes.length) parts.push(`<h2>${esc(t('Vuelos a {city}'))}</h2>${links(routes.map(([o, d]) => [routeUrl(lang, o, d), t('Vuelos de {from} a {to}', { from: cityName(o, lang), to: cityName(d, lang) })]))}`);
    const near = relatedCities(city);
    if (near.length) parts.push(`<h2>${esc(t('Otros destinos'))}</h2>${links(near.map((c) => [cityUrl(lang, c, filter && (!filter.types || filter.types.includes(c.type)) ? filter : null), filter && (!filter.types || filter.types.includes(c.type)) ? tr(lang, filter.title, { city: cityName(c, lang) }) : tr(lang, 'Hoteles en {city}', { city: cityName(c, lang) })]))}`);
  }
  const ld = faqs.length ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] : [];
  return {
    key: { type: 'city', city, filter },
    resultsLink: searchCopy && ({ en: 'See hotels and prices', es: 'Ver hoteles y precios', de: 'Hotels und Preise ansehen' })[lang],
    title: searchCopy ? `${searchCopy.title} | DíasLibres` : filter ? `${fTitle} · ${t('Precios y disponibilidad')} | DíasLibres` : t('Hoteles en {city} · Precios por día y disponibilidad | DíasLibres'),
    description: searchCopy?.description ?? (filter ? t('{title}: compara precios de cada noche, mira qué días están libres y reserva con pago seguro.', { title: fTitle }) : t('Hoteles en {city} con calendario de días libres y precio de cada noche. Compara, elige las fechas más baratas y reserva con pago seguro.')),
    h1: filter ? fTitle : t('Hoteles en {city}: mira qué días están libres y cuándo es más barato'),
    crumb: fTitle || t('Hoteles en {city}'),
    view: 'hotels',
    destination: name,
    filters: filter ? { fac: filter.fac, board: filter.board, minStars: filter.minStars, sort: filter.sort, stay: filter.stay } : null,
    html: parts.join(''),
    guide: gandia ? `<section class="seo-intro gandia-guide">${gandiaPhotos()}</section>` : '',
    ld,
    // Un filtro sin hoteles que lo cumplan no es una página útil para Google. Si aún no hay datos de la ciudad (por
    // ejemplo justo después de reiniciar el servidor) no se sabe: la página se deja indexable.
    noindex: city.adhoc ? !stats?.total : filter ? fs?.count === 0 : false,
  };
}

export function routePage(lang, o, d) {
  const from = cityName(o, lang);
  const to = cityName(d, lang);
  const t = (k, v = {}) => tr(lang, k, { from, to, city: to, ...v });
  const parts = [`<p>${esc(t('Compara el precio de los vuelos de {from} a {to} día a día y reserva el más barato.'))}</p>`];
  parts.push(`<h2>${esc(t('Aeropuertos de referencia'))}</h2><p>${esc(t('Origen: {from} ({code}). Destino: {to} ({arrival}). Los aeropuertos concretos se confirman en la oferta elegida.', {code:o.iata,arrival:d.iata}))}</p>`);
  const train = RAIL_TABLE.find(([a,b]) => (a === o.es && b === d.es) || (b === o.es && a === d.es));
  if (train) parts.push(`<h2>${esc(t('Alternativa en tren'))}</h2><p>${esc(t('Duración orientativa del tren directo: {minutes} min. Operadores: {operators}. Consulta horarios y disponibilidad antes de reservar.', {minutes:num(lang,train[2]),operators:train[3]}))}</p>`);
  parts.push(`<h2>${esc(t('Antes de elegir tu vuelo'))}</h2><p>${esc(t('Compara el importe total para todos los pasajeros y revisa el equipaje, las escalas y las condiciones de cambios y cancelación de cada tarifa. El precio final se comprueba de nuevo antes del pago.'))}</p>`);
  const back = ROUTE_CITIES.find(([a, b]) => a.iata === d.iata && b.iata === o.iata);
  const others = ROUTE_CITIES.filter(([a, b]) => a.iata === o.iata && b.iata !== d.iata).slice(0, 12);
  parts.push(`<h2>${esc(t('Hoteles en {city}'))}</h2>${links([[cityUrl(lang, d), t('Hoteles en {city}')], ...FILTERS.filter((f) => !f.types || f.types.includes(d.type)).slice(0, 5).map((f) => [cityUrl(lang, d, f), t(f.title)])])}`);
  if (back || others.length) {
    parts.push(`<h2>${esc(t('Más vuelos'))}</h2>${links([...(back ? [[routeUrl(lang, d, o), t('Vuelos de {from} a {to}', { from: to, to: from })]] : []), ...others.map(([a, b]) => [routeUrl(lang, a, b), t('Vuelos de {from} a {to}', { from: cityName(a, lang), to: cityName(b, lang) })])])}`);
  }
  return {
    key: { type: 'route', o, d },
    title: t('Vuelos baratos de {from} a {to} | DíasLibres'),
    description: t('Vuelos de {from} a {to}: precio de cada día de las próximas dos semanas, gráfica de precios y reserva con pago seguro.'),
    h1: t('Vuelos de {from} a {to}: el día más barato de un vistazo'),
    crumb: t('Vuelos {from} – {to}'),
    view: 'flights',
    origin: from,
    destination: to,
    html: parts.join(''),
  };
}

export function homePage(lang, noindex, day = todayISO()) {
  const christmas = Boolean(christmasCampaign('es', day, null));
  const blackFriday = day >= '2026-11-23' && day <= '2026-11-30';
  const bridge = lang === 'es' ? bridgeHome(day) : '';
  const gamergy = lang === 'es' ? gamergyHome(day) : '';
  return {
    key: { type: 'home' },
    title: tr(lang, 'DíasLibres · Escapadas según tus días libres y presupuesto'),
    description: tr(lang, 'Dinos cuántos días tienes libres y tu presupuesto. Descubre destinos con fechas flexibles y compara el total del alojamiento antes de reservar.'),
    noindex,
    homeCampaign: { christmas, blackFriday, bridge, gamergy },
  };
}

// ---------- Páginas generales (/hoteles, /vuelos, /escapadas, /donde-viajar) ----------
// Solo enlaces y datos reales de la web: destinos, rutas y filtros que ya tienen su página.
const EUROPE = new Set(['ES', 'PT', 'FR', 'IT', 'DE', 'GB', 'IE', 'NL', 'BE', 'LU', 'CH', 'AT', 'GR', 'HR', 'SI', 'CZ', 'SK', 'PL', 'HU', 'RO', 'BG', 'DK', 'SE', 'NO', 'FI', 'IS', 'EE', 'LV', 'LT', 'MT', 'CY', 'ME', 'AL', 'RS', 'BA', 'MK', 'MC', 'AD', 'SM', 'VA', 'LI']);
const FILTER = Object.fromEntries(FILTERS.map((f) => [f.id, f]));
const HUB_TEXT = {
  hotels: { title: 'Hoteles en España, Europa y todo el mundo · Precio por noche | DíasLibres', description: 'Hoteles en {n} destinos con calendario de días libres y el precio de cada noche. Elige ciudad, compara fechas y reserva con pago seguro.', h1: 'Hoteles: mira qué días están libres en cada destino', crumb: 'Hoteles', view: 'hotels' },
  flights: { title: 'Vuelos baratos: compara el precio de cada día | DíasLibres', description: 'Vuelos baratos en {n} rutas con el precio de cada día de las próximas dos semanas y una gráfica para ver el día más barato. Reserva con pago seguro.', h1: 'Vuelos: encuentra el día más barato para volar', crumb: 'Vuelos', view: 'flights' },
  escapes: { title: 'Escapadas de playa, montaña, spa y con niños · Hoteles | DíasLibres', description: 'Ideas de escapada con el precio de cada noche: hoteles en la playa, en la montaña, con spa, para familias o que admiten mascotas. Mira qué días están libres.', h1: 'Escapadas: elige el plan y mira qué días están libres', crumb: 'Escapadas', view: 'hotels' },
  whereTo: { title: '¿Dónde viajar? Ideas y buscador de viajes con IA | DíasLibres', description: 'Cuéntale a la IA de DíasLibres cómo quieres viajar y te propone hoteles y vuelos con el precio de cada día. Ideas de playa, islas, montaña y ciudades.', h1: '¿Dónde viajar? Cuéntaselo a la IA y mira qué días están libres', crumb: '¿Dónde viajar?', view: 'hotels' },
};
const AI_EXAMPLES = ['Escapada romántica de fin de semana', 'Hotel de montaña menos de 100 €', 'Vuelos directos de Madrid a Lisboa', 'Playa con niños en Canarias 5 noches'];
const HUB_IMAGES = {
  escapes: { path: '/img/ex-playa.jpg', width: 640, height: 400 },
  flights: { path: '/img/ex-vuelos.jpg', width: 640, height: 400 },
};

export function hubPage(lang, kind) {
  const t = (k, v = {}) => tr(lang, k, v);
  const cityLinks = (list, filter) => links(list.map((c) => [cityUrl(lang, c, filter), filter ? t(filter.title, { city: cityName(c, lang) }) : t('Hoteles en {city}', { city: cityName(c, lang) })]));
  const section = (title, html) => `<h2>${esc(t(title))}</h2>${html}`;
  const es = CITIES.filter((c) => c.country === 'ES');
  const parts = [];
  let n = 0;
  if (kind === 'hotels') {
    n = CITIES.length;
    parts.push(`<p>${esc(t('Elige un destino para ver todos sus hoteles con el calendario de disponibilidad y el precio de cada noche de los próximos 30 días.'))}</p>`);
    parts.push(section('Hoteles en España', cityLinks(es)));
    parts.push(section('Hoteles en Europa', cityLinks(CITIES.filter((c) => c.country !== 'ES' && EUROPE.has(c.country)))));
    const rest = CITIES.filter((c) => !EUROPE.has(c.country));
    if (rest.length) parts.push(section('Hoteles en el resto del mundo', cityLinks(rest)));
  } else if (kind === 'flights') {
    n = ROUTE_CITIES.length;
    parts.push(`<p>${esc(t('Elige una ruta para ver el precio de cada día de las próximas dos semanas. En el buscador puedes consultar cualquier otro origen y destino.'))}</p>`);
    const byOrigin = new Map();
    for (const [o, d] of ROUTE_CITIES) byOrigin.set(o, [...(byOrigin.get(o) || []), d]);
    for (const [o, ds] of byOrigin) {
      parts.push(`<h2>${esc(t('Vuelos desde {city}', { city: cityName(o, lang) }))}</h2>${links(ds.map((d) => [routeUrl(lang, o, d), t('Vuelos de {from} a {to}', { from: cityName(o, lang), to: cityName(d, lang) })]))}`);
    }
  } else if (kind === 'escapes') {
    parts.push(`<p>${esc(t('Ideas para una escapada de fin de semana o unas vacaciones. Cada enlace muestra los hoteles con su calendario y el precio de cada noche.'))}</p>`);
    if (lang === 'es') {
      const select = (codes) => codes.map((code) => CITIES.find((city) => city.iata === code)).filter(Boolean);
      parts.push(section('Escapadas en España', cityLinks(select(['MAD', 'VLC', 'SVQ', 'GRX']))));
      parts.push(section('Escapadas al extranjero', cityLinks(select(['LIS', 'OPO', 'CDG', 'FCO', 'LHR', 'RAK']))));
      parts.push(links([['/ano-nuevo', 'Hoteles para Año Nuevo'], ['/reyes', 'Hoteles para Reyes']]));
      if (christmasCampaign('es', todayISO(), null)) {
        parts.push('<p><a href="/navidad">Viajes en Navidad 2026: mercadillos, vuelos y escapadas de esquí</a></p>');
      }
      parts.push(`<p>Si aún no has elegido cómo llegar, <a href="${hubUrl(lang, 'flights')}">compara vuelos por fecha</a>.</p>`);
    }
    const sea = es.filter((c) => c.type === 'beach' || c.type === 'island');
    parts.push(section('Hoteles en la playa', cityLinks(sea.slice(0, 16), FILTER.playa)));
    parts.push(section('Escapadas a la montaña', cityLinks(CITIES.filter((c) => c.type === 'mountain').slice(0, 16))));
    parts.push(section('Escapadas con spa', cityLinks(es.filter((c) => c.type === 'city').slice(0, 16), FILTER.spa)));
    parts.push(section('Vacaciones con niños', cityLinks(sea.slice(0, 12), FILTER.familias)));
    parts.push(section('Viajar con mascotas', cityLinks(es.slice(0, 12), FILTER.mascotas)));
    parts.push(section('Todo incluido en las islas', cityLinks(es.filter((c) => c.type === 'island').slice(0, 12), FILTER['todo-incluido'])));
  } else if (kind === 'whereTo') {
    parts.push(`<p>${esc(t('Escribe en el buscador lo que buscas, con tus palabras. La IA entiende el destino, las fechas, el presupuesto y lo que quieres, y te enseña hoteles y vuelos con su calendario.'))}</p>`);
    parts.push(`<p>${esc(t('Por ejemplo:'))}</p><ul>${AI_EXAMPLES.map((x) => `<li>${esc(t(x))}</li>`).join('')}</ul>`);
    const pick = (type) => CITIES.filter((c) => c.type === type).slice(0, 16);
    parts.push(section('Destinos de playa', cityLinks(pick('beach'))));
    parts.push(section('Islas', cityLinks(pick('island'))));
    parts.push(section('Montaña', cityLinks(pick('mountain'))));
    parts.push(section('Ciudades', cityLinks(pick('city'))));
  } else {
    return null;
  }
  const others = HUBS.filter((k) => k !== kind);
  parts.push(section('Más ideas', links(others.map((k) => [hubUrl(lang, k), t(HUB_TEXT[k].crumb)]))));
  const x = HUB_TEXT[kind];
  const spanishGetaways = kind === 'escapes' && lang === 'es';
  return {
    key: { type: 'hub', kind },
    title: spanishGetaways ? 'Escapadas de fin de semana en España y el extranjero | DíasLibres' : t(x.title),
    description: spanishGetaways ? 'Encuentra escapadas de fin de semana en España y el extranjero. Descubre destinos y compara hoteles por noche y vuelos por fecha.' : t(x.description, { n: num(lang, n) }),
    h1: spanishGetaways ? 'Escapadas de fin de semana en España y el extranjero' : t(x.h1),
    resultsLink: spanishGetaways ? 'Ver destinos y hoteles' : null,
    image: HUB_IMAGES[kind],
    crumb: t(x.crumb),
    view: x.view,
    hub: kind,
    html: parts.join(''),
  };
}

// Enlaces de «Destinos populares» al pie de todas las páginas.
function popular(lang) {
  const hotels = CITIES.filter((c) => c.country === 'ES').slice(0, 12).concat(CITIES.filter((c) => c.country !== 'ES').slice(0, 8));
  const routes = ROUTE_CITIES.slice(0, 8);
  return `<p><strong>${esc(tr(lang, 'Explora:'))}</strong> ${HUBS.map((k) => `<a href="${esc(hubUrl(lang, k))}">${esc(tr(lang, HUB_TEXT[k].crumb))}</a>`).join(' · ')}</p>` +
    `<p><strong>${esc(tr(lang, 'Hoteles:'))}</strong> ${hotels.map((c) => `<a href="${esc(cityUrl(lang, c))}">${esc(cityName(c, lang))}</a>`).join(' · ')}</p>` +
    `<p><strong>${esc(tr(lang, 'Vuelos:'))}</strong> ${routes.map(([o, d]) => `<a href="${esc(routeUrl(lang, o, d))}">${esc(cityName(o, lang))} – ${esc(cityName(d, lang))}</a>`).join(' · ')}</p>`;
}

// Inserta en index.html (traducido) los datos de la página.
export function renderPage(html, page, { site, verification, facebookAppId, lang = 'es' } = {}) {
  const key = page.key || { type: 'home' };
  const url = site + urlOf(lang, key);
  // Versiones en otros idiomas (no para destinos inventados: su nombre no se traduce).
  const alternates = key.city?.adhoc || key.type === 'seasonal' ? [] : LANG_CODES.map((l) => [l, site + urlOf(l, key)]);
  const ld = [{
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'DíasLibres',
    url: site + homeUrl(lang),
    inLanguage: lang,
  }, {
    '@context': 'https://schema.org',
    '@type': 'TravelAgency',
    name: 'DíasLibres',
    url: site + '/',
    email: 'contact@gusansoft.com',
    logo: site + '/icon-512.png',
    parentOrganization: { '@type': 'Organization', name: 'Gusansoft', url: 'https://gusansoft.com/' },
  }, ...(page.ld || [])];
  if (page.crumb) {
    ld.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'DíasLibres', item: site + homeUrl(lang) },
        { '@type': 'ListItem', position: 2, name: page.crumb, item: url },
      ],
    });
  }
  const head = [
    `<link rel="canonical" href="${esc(url)}" />`,
    ...(page.noindex ? [] : alternates.map(([l, u]) => `<link rel="alternate" hreflang="${l}" href="${esc(u)}" />`)),
    page.noindex || !alternates.length ? '' : `<link rel="alternate" hreflang="x-default" href="${esc(alternates[0][1])}" />`,
    page.noindex ? '<meta name="robots" content="noindex" />' : '',
    verification ? `<meta name="google-site-verification" content="${esc(verification)}" />` : '',
    typeof facebookAppId === 'string' && /^\d+$/.test(facebookAppId) ? `<meta property="fb:app_id" content="${facebookAppId}" />` : '',
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="DíasLibres" />`,
    `<meta property="og:locale" content="${LANGS[lang].og}" />`,
    `<meta property="og:title" content="${esc(page.title)}" />`,
    `<meta property="og:description" content="${esc(page.description)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(site + (page.image?.path || '/og.png'))}" />`,
    `<meta property="og:image:width" content="${page.image?.width ?? 1200}" />`,
    `<meta property="og:image:height" content="${page.image?.height ?? 630}" />`,
    `<meta property="og:image:alt" content="${esc(page.title)}" />`,
    `<meta name="twitter:title" content="${esc(page.title)}" />`,
    `<meta name="twitter:description" content="${esc(page.description)}" />`,
    `<meta name="twitter:image" content="${esc(site + (page.image?.path || '/og.png'))}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
  ].filter(Boolean).join('\n  ');
  let out = translateHtml(html, lang)
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(page.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(page.description)}" />\n  ${head}`)
    .replace('href="/" data-view="hotels" data-home', `href="${homeUrl(lang)}" data-view="hotels" data-home`)
    .replace('<span>ES</span></summary>', `<span>${lang.toUpperCase()}</span></summary>`)
    .replace('<!--LANG_LINKS-->', (alternates.length ? alternates : LANG_CODES.map((l) => [l, site + homeUrl(l)]))
      .map(([l, u]) => `<a href="${esc(u.slice(site.length) || '/')}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="true"' : ''}>${esc(LANGS[l].name)}</a>`).join(''))
    .replace('<!--POPULAR-->', popular(lang));
  if (page.h1) out = out.replace(/<h1( data-i18n)?>[\s\S]*?<\/h1>/, `<h1>${esc(page.h1)}</h1>`);
  if (page.stay) {
    out = out
      .replace(/<p class="eyebrow"[^>]*>[^<]*<\/p>/, `<p class="eyebrow">${esc(page.crumb)}</p>`)
      .replace(/<p class="sub"[^>]*>[^<]*<\/p>/, `<p class="sub">${esc(page.description)}</p>`)
      .replace('name="checkIn" type="date" required', `name="checkIn" type="date" required value="${page.stay.arrival}"`)
      .replace('name="checkOut" type="date" required', `name="checkOut" type="date" required value="${page.stay.departure}"`)
      .replace('<section id="escapeFeatured"', '<section id="escapeFeatured" hidden');
  } else if (page.seasonal) {
    const { kind, active, guide } = page.seasonal;
    const ski = kind === 'navidad';
    const label = ski ? 'Ver alojamientos para esquiar' : 'Ver descuentos de hoteles';
    // Black Friday terminó (la ruta /black-friday devuelve 410): en Navidad se enlaza a escapadas.
    const navigation = `<nav class="seasonal-actions" aria-label="Viajes de temporada">${ski ? '<a class="btn primary" href="#europa-en-navidad">Europa en Navidad</a>' : ''}<a class="btn ${ski ? 'ghost' : 'primary'}" href="${active ? '#escapeFeatured' : ski ? '#results' : '/hoteles'}">${label}</a><a class="btn ghost" href="${ski ? '/escapadas' : '/navidad'}">${ski ? 'Escapadas destacadas' : 'Viajes de Navidad'}</a></nav>`;
    out = out
      .replace('<body>', `<body data-seasonal="${kind}"${active ? ' data-seasonal-active="true"' : ''}>`)
      .replace(/<p class="eyebrow"[^>]*>[^<]*<\/p>/, `<p class="eyebrow">${esc(page.crumb)}</p>`)
      .replace(/<p class="sub"[^>]*>[^<]*<\/p>/, () => `<p class="sub">${esc(page.description)}</p>${navigation}`)
      .replace(/<figure class="hero-visual">[\s\S]*?<\/figure>/, () => `<figure class="hero-visual"><img src="${esc(page.image.path)}" width="1200" height="600" alt="" fetchpriority="high" /></figure>`)
      .replace(/<h2 id="escapeHeading"[^>]*>[^<]*<\/h2>/, `<h2 id="escapeHeading">${label}</h2>`)
      .replace(/<p id="escapeIntro"[^>]*>[^<]*<\/p>/, `<p id="escapeIntro">${ski
        ? 'Estancias de dos noches entre el 23 y el 28 de diciembre para dos adultos.'
        : 'Estancias de dos noches en fechas seleccionadas del 4 al 13 de diciembre para dos adultos.'}</p>`)
      .replace(/<p id="escapeMarket"[^>]*>[^<]*<\/p>/, '<p id="escapeMarket" class="market-note"></p>');
    if (guide) out = out.replace('<section id="escapeFeatured"', () => `${guide}<section id="escapeFeatured"`);
    if (!active) out = out.replace('<section id="escapeFeatured"', '<section id="escapeFeatured" hidden');
  } else if (page.homeCampaign?.christmas) {
    out = out.replace(/<img[^>]*src="\/img\/hero\.jpg"[^>]*>/, '<img class="hero-bg" src="/img/navidad-2026.jpg" width="1200" height="600" alt="" fetchpriority="high" />');
  }
  if (page.homeCampaign) {
    const { christmas, bridge = '', gamergy = '' } = page.homeCampaign;
    const seasonal = christmas && lang === 'es' ? homePromotionCards(gamergy) : '';
    out = out
      .replace('<body>', christmas ? '<body class="home-page christmas-theme">' : '<body class="home-page">')
      .replace('<!--HOME_PROMOTIONS-->', () => seasonal)
      .replace('<!--HOME_CAMPAIGNS-->', () => bridge + gamergy);
  }
  if (key.type === 'city' || key.type === 'route') {
    out = out.replace(/<p class="sub"[^>]*>[^<]*<\/p>/, () => `<p class="sub">${esc(page.description)}</p>${page.resultsLink ? `<a class="btn primary" href="#results">${esc(page.resultsLink)}</a>` : ''}`);
  }
  // data-hub: página general; la web no lanza una búsqueda al abrirla y deja visibles sus enlaces.
  if (page.view) out = out.replace(/<body(?=[ >])/, `<body data-start-view="${esc(page.view)}"${page.hub ? ` data-hub="${esc(page.hub)}"` : ''}${page.filters ? ` data-start-filters="${esc(JSON.stringify(page.filters))}"` : ''}`);
  // En el buscador rápido de hoteles y en el de la lista: la búsqueda que lanza la página es la de la ciudad (antes solo
  // se rellenaba el rápido y la lista pedía hoteles sin destino: «Ideas de hoteles en varias ciudades»). El de vuelos no.
  if (page.destination) out = out.replace(/<input name="destination" (?![^>]*data-kind="airport")/g, `<input name="destination" value="${esc(page.destination)}" `);
  if (page.origin) out = out.replace('<input name="origin" ', `<input name="origin" value="${esc(page.origin)}" `);
  // Texto visible para buscadores (y para quien entra antes de que cargue la web);
  // la búsqueda lo sustituye en cuanto llegan los resultados.
  if (page.html) {
    out = out.replace('<main id="results" class="results" aria-live="polite"></main>', `<main id="results" class="results" aria-live="polite"><section class="seo-intro">${page.html}</section></main>`);
  }
  if (page.guide) out = out.replace(/(<main id="results"[\s\S]*?<\/main>)/, (_, results) => results + page.guide);
  return out;
}

// ---------- Sitemaps: uno por idioma, con un índice en /sitemap.xml ----------
export function sitemapIndex(site) {
  const today = new Date().toISOString().slice(0, 10);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${LANG_CODES
    .map((l) => `  <sitemap><loc>${esc(`${site}/sitemap-${l}.xml`)}</loc><lastmod>${today}</lastmod></sitemap>`).join('\n')}\n</sitemapindex>\n`;
}

// statsOf(city): datos de la ciudad si ya se tienen. Los filtros solo entran con al menos 3 hoteles.
// Para un dominio nuevo, Google indexa mejor pocas páginas fuertes que miles parecidas: en el sitemap van la portada,
// las páginas generales y las ciudades en todos los idiomas; los filtros (solo con bastantes hoteles) y las rutas de
// vuelo, de momento solo en español e inglés. Las demás páginas siguen existiendo y enlazadas.
export const SITEMAP_FULL_LANGS = new Set(['es', 'en']);
export const SITEMAP_FILTER_MIN = 10;
export function sitemap(site, lang, statsOf = () => null) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = [[homeUrl(lang), 'daily', '1.0'], ...HUBS.map((k) => [hubUrl(lang, k), 'weekly', '0.9'])];
  if (lang === 'es') urls.push(['/navidad', 'weekly', '0.8'], ['/ano-nuevo', 'weekly', '0.8'], ['/reyes', 'weekly', '0.8']);
  for (const c of CITIES) {
    urls.push([cityUrl(lang, c), 'daily', '0.8']);
    const s = statsOf(c);
    if (!s || !SITEMAP_FULL_LANGS.has(lang)) continue;
    for (const f of FILTERS) {
      if (f.types && !f.types.includes(c.type)) continue;
      const n = s.filters?.[f.id]?.count;
      if (n != null && n >= SITEMAP_FILTER_MIN) urls.push([cityUrl(lang, c, f), 'weekly', '0.6']);
    }
  }
  if (SITEMAP_FULL_LANGS.has(lang)) for (const [o, d] of ROUTE_CITIES) urls.push([routeUrl(lang, o, d), 'daily', '0.7']);
  if (lang === 'es') urls.push(['/legal.html', 'yearly', '0.2']);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls
    .map(([p, f, pr]) => {
      const images = lang === 'es' && p === '/hoteles/gandia'
        ? ['gandia-playa-puente.webp', 'gandia-palau-puente.webp'].map((file) => `<image:image><image:loc>${esc(site + '/img/' + file)}</image:loc></image:image>`).join('')
        : '';
      return `  <url><loc>${esc(site + p)}</loc><lastmod>${today}</lastmod><changefreq>${f}</changefreq><priority>${pr}</priority>${images}</url>`;
    })
    .join('\n')}\n</urlset>\n`;
}

export { CITIES, ROUTES };
