import { todayISO } from './availability.js';

const FIRST_DAY = '2026-12-18';
const LAST_DAY = '2026-12-20';
const OFFICIAL = 'https://www.ifema.es/gamergy/notas-prensa/gamergy-madrid-2026-entradas-venta';
const fares = {
  "hotels": [
    [
      "B&B HOTEL Madrid Aeropuerto T1 T2 T3",
      195.63,
      "/hoteles/madrid?escape=lite-lp655a5597&destination=Madrid&checkIn=2026-12-18&nights=2&hotel=lite-lp655a5597",
      0
    ],
    [
      "Travelodge Madrid Metropolitano",
      204.32,
      "/hoteles/madrid?escape=lite-lp6a5e1&destination=Madrid&checkIn=2026-12-18&nights=2&hotel=lite-lp6a5e1",
      0
    ],
    [
      "ITC Madrid by Soho Boutique",
      246.18,
      "/hoteles/madrid?escape=lite-lp658731c1&destination=Madrid&checkIn=2026-12-18&nights=2&hotel=lite-lp658731c1",
      26.69
    ]
  ],
  "incoming": [
    [
      "Palma de Mallorca → Madrid → Palma de Mallorca",
      91.12,
      "/?dealFlight=1&origin=PMI&destination=MAD&date=2026-12-18&returnDate=2026-12-20&adults=1#results"
    ],
    [
      "Málaga → Madrid → Málaga",
      109.21,
      "/?dealFlight=1&origin=AGP&destination=MAD&date=2026-12-18&returnDate=2026-12-20&adults=1#results"
    ]
  ],
  "outgoing": [
    [
      "Madrid → Palma de Mallorca → Madrid",
      61.04,
      "/?dealFlight=1&origin=MAD&destination=PMI&date=2026-12-18&returnDate=2026-12-20&adults=1#results"
    ],
    [
      "Madrid → Valencia → Madrid",
      107.16,
      "/?dealFlight=1&origin=MAD&destination=VLC&date=2026-12-18&returnDate=2026-12-20&adults=1#results"
    ]
  ]
};
const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });

export function gamergyHome(day = todayISO()) {
  if (day > LAST_DAY) return '';
  const lists = [
    ['Hoteles en Madrid', '2 noches, 2 adultos, 1 habitación', fares.hotels],
    ['Vuelos hacia Madrid', 'Ida y vuelta para 1 adulto', fares.incoming],
    ['Vuelos desde Madrid', 'Ida y vuelta para 1 adulto', fares.outgoing],
  ];
  return `<section id="gamergy-madrid" class="escape-featured" aria-labelledby="gamergy-heading">
    <h2 id="gamergy-heading">GAMERGY Madrid 2026</h2>
    <p>Del 18 al 20 de diciembre en el pabellón 6 de IFEMA MADRID. <a href="${OFFICIAL}">Información oficial del evento</a></p>
    ${day < FIRST_DAY ? `<p>Precios comprobados el 4 de diciembre para viajar del 18 al 20. Son ejemplos de las opciones consultadas y pueden cambiar según disponibilidad. Consulta el precio actualizado antes de reservar.</p>
    <div class="escape-list">${lists.map(([heading, detail, entries]) => `<article class="escape-card campaign-card"><div class="escape-summary">
      <h3>${heading}</h3><p>${detail}</p>
      <ul>${entries.map(([label, total, url, fees]) => `<li><a href="${url.replaceAll('&', '&amp;')}">${label.replaceAll('&', '&amp;')}</a> <strong>${euros.format(total)}</strong>${fees ? ` (incluye ${euros.format(fees)} a pagar en el alojamiento)` : ''}</li>`).join('')}</ul>
    </div></article>`).join('')}</div>` : `<p><a href="/hoteles/madrid">Buscar alojamiento en Madrid</a> · <a href="/vuelos">Consultar vuelos de ida y vuelta</a></p>`}
  </section>`;
}
