import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LiteApi } from '../src/liteapi.js';

const rateOffer = (offerId, amount, refundable, name = 'Doble', board = 'RO') => ({
  offerId, offerRetailRate: { amount },
  rates: [{ name, boardType: board, boardName: 'Room Only', cancellationPolicies: { refundableTag: refundable ? 'RFN' : 'NRFN', cancelPolicyInfos: refundable ? [{ cancelTime: '2026-12-09 12:00:00' }] : [] } }],
});
async function quoteWith(roomTypes, opts = {}) {
  const fetchImpl = async (url) => {
    const u = String(url);
    if (u.includes('/data/places')) return Response.json({ data: [{ placeId: 'P1', types: ['locality'] }] });
    if (u.includes('/data/hotels')) return Response.json({ data: [{ id: 'lpA', name: 'Hotel', city: 'Madrid', country: 'es', rating: 8.5, reviewCount: 100 }] });
    if (u.endsWith('/hotels/rates')) return Response.json({ data: [{ hotelId: 'lpA', roomTypes }] });
    return Response.json({ error: { description: 'no esperado' } }, { status: 400 });
  };
  const live = new LiteApi({ key: 'prod_test', fetchImpl });
  await live.hotels('Madrid');
  return live.quote({ itemId: 'lite-lpA', checkIn: '2026-12-11', checkOut: '2026-12-13', adults: 2, ...opts });
}

test('reserva: la tarifa reembolsable se elige por defecto si cuesta poco más (≤ 15 € o ≤ 5 %)', async () => {
  // 12 € más: se elige la reembolsable y se dice la diferencia.
  let q = await quoteWith([rateOffer('nr', 200, false), rateOffer('rf', 212, true)], { preferRefundable: true });
  assert.equal(q.refundable, true);
  assert.equal(q.total, 212);
  assert.deepEqual(q.refundablePick, { extra: 12, cheapestTotal: 200 });
  // 5 % de 800 = 40 €: 38 € más también.
  q = await quoteWith([rateOffer('nr', 800, false), rateOffer('rf', 838, true)], { preferRefundable: true });
  assert.equal(q.total, 838);
  // 30 € más sobre 200 (15 %): se queda la más barata.
  q = await quoteWith([rateOffer('nr', 200, false), rateOffer('rf', 230, true)], { preferRefundable: true });
  assert.equal(q.refundable, false);
  assert.equal(q.refundablePick, null);
  // Mejor la misma habitación y régimen que otra reembolsable algo más barata de otro tipo.
  q = await quoteWith([rateOffer('nr', 200, false), rateOffer('otra', 205, true, 'Individual'), rateOffer('rf', 210, true)], { preferRefundable: true });
  assert.equal(q.roomName, 'Doble');
  assert.equal(q.total, 210);
  // Sin preferRefundable (escapadas, precios «desde») o con habitación elegida: sin cambios.
  q = await quoteWith([rateOffer('nr', 200, false), rateOffer('rf', 212, true)]);
  assert.equal(q.total, 200);
  q = await quoteWith([rateOffer('nr', 200, false), rateOffer('rf', 212, true)], { preferRefundable: true, room: 'Doble|RO|N' });
  assert.equal(q.total, 200);
  assert.equal(q.refundablePick, null);
});
