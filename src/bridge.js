import { todayISO } from './availability.js';

const CHECKOUT = '2026-12-08';
const HOTEL = 'https://www.senatorhr.com/senator-gandia-spa-hotel/';
const TRAIN_TIMETABLE = 'https://www.renfe.com/es/es/cercanias/cercanias-valencia/horarios';
const TRAIN_TARIFFS = 'https://www.renfe.com/es/es/cercanias/cercanias-valencia/tarifas/billetes';
const offers = {
  "senator": [
    {
      "name": "Senator Gandia",
      "city": "Gandía",
      "first": "2026-12-05",
      "nights": 3,
      "total": 305.69,
      "fees": 0,
      "url": "/hoteles/gandia?escape=lite-lp6556cf59&destination=Gand%C3%ADa&checkIn=2026-12-05&nights=3&hotel=lite-lp6556cf59"
    },
    {
      "name": "Senator Gandia",
      "city": "Gandía",
      "first": "2026-12-06",
      "nights": 2,
      "total": 176.95,
      "fees": 0,
      "url": "/hoteles/gandia?escape=lite-lp6556cf59&destination=Gand%C3%ADa&checkIn=2026-12-06&nights=2&hotel=lite-lp6556cf59"
    },
    {
      "name": "Senator Gandia",
      "city": "Gandía",
      "first": "2026-12-07",
      "nights": 1,
      "total": 87.63,
      "fees": 0,
      "url": "/hoteles/gandia?escape=lite-lp6556cf59&destination=Gand%C3%ADa&checkIn=2026-12-07&nights=1&hotel=lite-lp6556cf59"
    }
  ],
  "gandia": [
    {
      "name": "Hotel Clibomar Jamaica",
      "city": "Gandía",
      "first": "2026-12-05",
      "nights": 3,
      "total": 201.09,
      "fees": 0,
      "url": "/hoteles/gandia?escape=lite-lpeed5c&destination=Gand%C3%ADa&checkIn=2026-12-05&nights=3&hotel=lite-lpeed5c"
    }
  ],
  "other": [
    {
      "name": "B&B HOTEL Murcia",
      "city": "Murcia",
      "first": "2026-12-07",
      "nights": 1,
      "total": 68.03,
      "fees": 0,
      "url": "/hoteles/murcia?escape=lite-lp655a4622&destination=Murcia&checkIn=2026-12-07&nights=1&hotel=lite-lp655a4622"
    },
    {
      "name": "Aparthotel Milord's Suites",
      "city": "Benidorm",
      "first": "2026-12-07",
      "nights": 1,
      "total": 68.45,
      "fees": 0,
      "url": "/hoteles/benidorm?escape=lite-lp65543af5&destination=Benidorm&checkIn=2026-12-07&nights=1&hotel=lite-lp65543af5"
    },
    {
      "name": "Casual Socarrat Valencia by Casual Hoteles",
      "city": "Valencia",
      "first": "2026-12-07",
      "nights": 1,
      "total": 80.01,
      "fees": 0,
      "url": "/hoteles/valencia?escape=lite-lp214874&destination=Valencia&checkIn=2026-12-07&nights=1&hotel=lite-lp214874"
    },
    {
      "name": "Hotel La Milagrosa",
      "city": "Alicante",
      "first": "2026-12-07",
      "nights": 1,
      "total": 85.34,
      "fees": 0,
      "url": "/hoteles/alicante?escape=lite-lp60aa1&destination=Alicante&checkIn=2026-12-07&nights=1&hotel=lite-lp60aa1"
    }
  ]
};
const euro = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
const escapeText = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

export const gandiaPhotos = () => `<div class="gandia-photos" aria-label="Fotos de Gandía">
      <figure>
        <img src="/img/gandia-playa-puente.webp" width="1050" height="700" loading="lazy" decoding="async" alt="Playa de Gandía al atardecer" />
        <figcaption>Playa de Gandía · <a href="https://commons.wikimedia.org/wiki/File:Gandia_Platja_01.jpg">Jan Harenburg</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> (redimensionada)</figcaption>
      </figure>
      <figure>
        <img src="/img/gandia-palau-puente.webp" width="1050" height="788" loading="lazy" decoding="async" alt="Patio del Palacio Ducal de Gandía" />
        <figcaption>Palacio Ducal · <a href="https://commons.wikimedia.org/wiki/File:Palau_Ducal_Gandia_pati.JPG">Joanbanjo</a>, dominio público</figcaption>
      </figure>
    </div>`;

export function bridgeHome(day = todayISO()) {
  if (day >= CHECKOUT) return '';
  const groups = [
    ['Senator Gandia', offers.senator],
    ['Otro hotel en Gandía', offers.gandia],
    ['Otros destinos', offers.other],
  ];
  return `<section class="escape-featured" id="puente-diciembre" aria-labelledby="puente-heading">
    <h2 id="puente-heading">Puente de diciembre: Gandía y otras escapadas</h2>
    <p>Del 5 al 8 de diciembre. Precios comprobados el 4 de diciembre para 2 adultos en 1 habitación. El transporte se paga aparte. Consulta el precio actualizado al abrir cada hotel.</p>
    ${gandiaPhotos()}
    <p><a href="/hoteles/gandia">Ver todos los hoteles de Gandía</a></p>
    <div class="escape-list">${groups.map(([heading, entries]) => {
      const current = entries.filter(offer => offer.first >= day);
      if (!current.length) return '';
      return `<article class="escape-card campaign-card"><div class="escape-summary">
        <h3>${heading}</h3>
        <ul>${current.map(offer => `<li><a href="${escapeText(offer.url)}">${escapeText(offer.name)}${heading === 'Otros destinos' ? ' · ' + escapeText(offer.city) : ''}</a> · ${Number(offer.first.slice(-2))}–8 dic (${offer.nights} ${offer.nights === 1 ? 'noche' : 'noches'}) · <strong>${euro.format(offer.total)}</strong>${offer.fees ? ` (incluye ${euro.format(offer.fees)} a pagar en el alojamiento)` : ''}</li>`).join('')}</ul>
        ${heading === 'Senator Gandia' ? `<p><a href="${HOTEL}">Web oficial del Senator Gandia</a></p>` : ''}
      </div></article>`;
    }).join('')}</div>
    <p><strong>Cómo llegar desde València:</strong> Cercanías C1 de València Nord a Gandía. Renfe publica una tarifa de <strong>5,80 € por trayecto y persona</strong> para seis zonas. Para volver otro día, compra un sencillo por trayecto. <a href="${TRAIN_TIMETABLE}">Consultar horarios</a> · <a href="${TRAIN_TARIFFS}">Ver tarifas de Renfe</a></p>
  </section>`;
}
