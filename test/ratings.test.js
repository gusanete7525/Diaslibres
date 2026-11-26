import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LiteApi } from '../src/liteapi.js';

// LiteAPI da a veces un 10 exacto con miles de opiniones (UMusic Madrid: 10 con 4.909; Booking 9,0).
test('valoraciones: un 10 exacto se cambia por la media de las opiniones; sin datos fiables, sin nota', async () => {
  const asked = [];
  const fetchImpl = async (url) => {
    const u = String(url);
    if (u.includes('/data/places')) return Response.json({ data: [{ placeId: 'P1', types: ['locality'] }] });
    if (u.includes('/data/hotels')) return Response.json({ data: [
      { id: 'lpTen', name: 'Hotel Diez', city: 'Madrid', country: 'es', rating: 10, reviewCount: 4909 },
      { id: 'lpTenFew', name: 'Diez sin opiniones', city: 'Madrid', country: 'es', rating: 10, reviewCount: 4000 },
      { id: 'lpOk', name: 'Hotel Normal', city: 'Madrid', country: 'es', rating: 8.66, reviewCount: 8223 },
      { id: 'lpFew', name: 'Pocas opiniones', city: 'Madrid', country: 'es', rating: 9.4, reviewCount: 3 },
      { id: 'lpNone', name: 'Sin nota', city: 'Madrid', country: 'es', rating: 0, reviewCount: 0 },
    ] });
    if (u.includes('/data/reviews')) {
      asked.push(new URL(u).searchParams.get('hotelId'));
      if (u.includes('lpTenFew')) return Response.json({ data: [{ averageScore: 10 }, { averageScore: 9 }] });
      return Response.json({ data: Array.from({ length: 200 }, (_, i) => ({ averageScore: i % 10 === 0 ? 10 : 9 })) });
    }
    return Response.json({ error: { description: 'no esperado ' + u } }, { status: 400 });
  };
  const live = new LiteApi({ key: 'prod_test', fetchImpl });
  const first = await live.hotels('Madrid');
  const by = (l, id) => l.find((h) => h.liteId === id);
  // Mientras no se ha comprobado, el 10 no se enseña.
  assert.equal(by(first, 'lpTen').rating, null);
  assert.equal(by(first, 'lpOk').rating, 8.7);
  assert.equal(by(first, 'lpOk').reviewCount, 8223);
  assert.equal(by(first, 'lpFew').rating, null);
  assert.equal(by(first, 'lpNone').rating, null);
  await live.settleReviews();
  assert.deepEqual(asked.sort(), ['lpTen', 'lpTenFew']);
  // Comprobado: la media real (9,1) en la ficha ya guardada y en las listas siguientes; con solo 2 opiniones, nada.
  assert.equal(live.hotel('lite-lpTen').rating, 9.1);
  assert.equal(live.hotel('lite-lpTenFew').rating, null);
  const again = await live.hotels('Madrid', { keep: false });
  assert.equal(by(again, 'lpTen').rating, 9.1);
  assert.equal(by(again, 'lpTenFew').rating, null);
  await live.settleReviews();
  assert.equal(asked.length, 2, 'no repite la consulta de opiniones ya comprobadas');
});

test('valoraciones: 9,5 o más con menos de 50 opiniones también se comprueba', async () => {
  const fetchImpl = async (url) => {
    const u = String(url);
    if (u.includes('/data/hotels')) return Response.json({ data: [
      { id: 'lpFew', name: 'Pocas', city: 'Lisbon', country: 'pt', rating: 9.9, reviewCount: 14 },
      { id: 'lpMany', name: 'Muchas', city: 'Lisbon', country: 'pt', rating: 9.6, reviewCount: 800 },
    ] });
    if (u.includes('/data/reviews')) return Response.json({ data: Array.from({ length: 14 }, () => ({ averageScore: 8.8 })) });
    return Response.json({ error: { description: 'no esperado' } }, { status: 400 });
  };
  const live = new LiteApi({ key: 'prod_test', fetchImpl });
  const list = await live.hotels('Lisboa, Portugal');
  assert.equal(list.find((h) => h.liteId === 'lpFew').rating, null);
  assert.equal(list.find((h) => h.liteId === 'lpMany').rating, 9.6);
  assert.equal(list[0].city, 'Lisboa');
  await live.settleReviews();
  assert.equal(live.hotel('lite-lpFew').rating, 8.8);
});
