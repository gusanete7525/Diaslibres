import assert from 'node:assert/strict';

// LiteAPI simulado con las mismas formas de respuesta que el entorno de pruebas real.
export function fakeLiteApi(log) {
  let calls429 = 1;
  return async (url, opts = {}) => {
    const u = String(url);
    const body = opts.body ? JSON.parse(opts.body) : null;
    log.push(`${opts.method} ${u.replace(/^https:\/\/[^/]+\/v3\.0/, '')}`);
    assert.ok(['sand_test', 'prod_test'].includes(opts.headers['X-API-Key']));
    if (u.includes('/data/places')) return Response.json({ data: [{ placeId: 'P1', types: ['locality'] }] });
    if (u.includes('/data/hotels')) {
      return Response.json({ data: [
        { id: 'lpA', name: 'Hotel Real Uno', city: 'Granada', country: 'es', address: 'Calle A 1', zip: '18001', stars: 4, rating: 9.1, reviewCount: 1200, thumbnail: 'https://img.test/a.jpg', hotelDescription: '<p><strong>Título</strong><br>Un hotel con piscina en la azotea y vistas a la Alhambra desde todas sus habitaciones.</p>', facilityIds: [4, 109, 107] },
        { id: 'lpB', name: 'Hotel Real Dos', city: 'Granada', country: 'es', stars: 2, rating: 0, reviewCount: 5000, thumbnail: 'javascript:x', facilityIds: [80] },
      ] });
    }
    if (u.endsWith('/hotels/min-rates')) {
      if (calls429-- > 0) return Response.json({ error: { code: 4290 } }, { status: 429 });
      // lpB no tiene tarifa los domingos => día completo
      const sunday = new Date(body.checkin + 'T00:00:00Z').getUTCDay() === 0;
      return Response.json({ data: body.hotelIds.filter((id) => id === 'lpA' || !sunday).map((id) => ({ hotelId: id, price: id === 'lpA' ? 120.4 : 60 })) });
    }
    if (u.endsWith('/hotels/rates')) {
      assert.equal(body.occupancies.length, 1);
      return Response.json({ data: [{ hotelId: 'lpA', roomTypes: [
        { offerId: 'caro', offerRetailRate: { amount: 500 }, rates: [{ name: 'Suite', boardName: 'Room Only', cancellationPolicies: { refundableTag: 'NRFN' } }] },
        { offerId: 'barato', offerRetailRate: { amount: 241.5 }, offerInitialPrice: { amount: 300, currency: 'EUR' }, rates: [{ name: 'Doble', boardName: 'Desayuno', retailRate: { taxesAndFees: [{ included: true, description: 'IVA', amount: 20 }, { included: false, description: 'Tasa turística', amount: 4.4, currency: 'EUR' }] }, cancellationPolicies: { refundableTag: 'RFN', cancelPolicyInfos: [{ cancelTime: '2026-12-01 12:00:00' }] } }] },
      ] }] });
    }
    if (u.endsWith('/rates/prebook')) {
      assert.equal(body.offerId, 'barato');
      if (body.usePaymentSdk) return Response.json({ data: { prebookId: 'PB2', price: 241.5, secretKey: 'pi_123_secret_abc', transactionId: 'tr_1' } });
      return Response.json({ data: { prebookId: 'PB1', price: 241.5 } });
    }
    if (u.endsWith('/rates/book') && body.prebookId === 'PB2') {
      assert.deepEqual(body.payment, { method: 'TRANSACTION_ID', transactionId: 'tr_1' });
      if (fakeLiteApi.paid === 'fail') return Response.json({ error: { code: 5000, description: 'supplier error' } }, { status: 500 });
      if (!fakeLiteApi.paid) return Response.json({ error: { code: 2014, description: 'payment not completed' } }, { status: 400 });
      return Response.json({ data: { bookingId: 'BK2', status: 'CONFIRMED', price: 241.5 } });
    }
    if (u.endsWith('/rates/book')) {
      assert.equal(body.prebookId, 'PB1');
      assert.deepEqual(body.payment, { method: 'ACC_CREDIT_CARD' });
      assert.deepEqual(body.holder, { firstName: 'Ana', lastName: 'García López', email: 'ana@test.com' });
      return Response.json({ data: { bookingId: 'BK1', status: 'CONFIRMED', price: 241.5 } });
    }
    if (u.includes('/bookings/BK1') && opts.method === 'PUT') return Response.json({ data: { status: 'CANCELLED', refund_amount: 241.5, cancellation_fee: 0 } });
    return Response.json({ error: { description: 'no esperado ' + u } }, { status: 400 });
  };
}
