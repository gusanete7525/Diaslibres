import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createApp } from '../server.js';
import { BookingStore } from '../src/store.js';
import { LiteApi } from '../src/liteapi.js';
import { fakeLiteApi } from '../test/fake-liteapi.js';

// Playwright externo. Todo el tráfico del navegador queda limitado al servidor efímero.
const { chromium } = createRequire(import.meta.url)('playwright');
const store = new BookingStore(null);
const live = new LiteApi({ key: 'sand_test', fetchImpl: fakeLiteApi([]) });
const mails = [];
const app = createApp({ store, live, osm: null, livePayment: 'customer', reconcileEveryMs: 0,
  mailer: { bookingConfirmed: async b => mails.push(b.code) } });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const server = app.listen(0, '127.0.0.1');
await new Promise(resolve => server.once('listening', resolve));
const base = 'http://127.0.0.1:' + server.address().port;
try {
  const page = await browser.newPage({ locale: 'es-ES', serviceWorkers: 'block' });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === base) return route.continue();
    if (url.hostname === 'payment-wrapper.liteapi.travel') {
      return route.fulfill({ contentType: 'application/javascript', body: `
        window.LiteAPIPayment = class {
          constructor(opts) { this.opts = opts; }
          handlePayment() {
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = 'Simular pago';
            button.onclick = () => location.assign('/' + new URL(this.opts.returnUrl).search);
            document.querySelector(this.opts.targetElement).append(button);
          }
        };` });
    }
    return route.abort();
  });
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 740 });
    for (const path of ['/ano-nuevo', '/reyes']) {
      await page.goto(base + path);
      await page.waitForLoadState('networkidle');
      assert.equal(await page.locator('h1').count(), 1);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path + ' ' + width);
      for (const name of ['Destino', 'Entrada', 'Salida', 'Adultos']) {
        assert.ok(await page.locator('#quickHotel').getByLabel(name, { exact: true }).isVisible(), name);
      }
      console.log(path, width, 'OK');
    }
  }
  await page.locator('#quickHotel input[name=destination]').fill('Granada');
  await page.locator('#quickHotel button').click();
  await page.locator('[data-act=book]:enabled').first().click();
  const confirm = page.locator('#bookConfirm');
  await page.waitForSelector('#bookConfirm:enabled');
  assert.match(await confirm.innerText(), /Revisa tu reserva/i);
  assert.match(await page.locator('#bookExtra').innerText(), /Tasa turística/i);
  await confirm.click();
  assert.equal(await page.locator('#bookReview').isVisible(), false);
  await page.locator('#bookForm input[name=name]').fill('Ana Prueba');
  await page.locator('#bookForm input[name=email]').fill('qa@example.invalid');
  await page.locator('#bookForm input[name=terms]').check();
  await confirm.click();
  assert.equal((await store.all()).length, 0);
  assert.match(await confirm.innerText(), /Continuar al pago/i);
  await confirm.click();
  const pay = page.getByText('Simular pago');
  await pay.waitFor();
  assert.equal((await store.all())[0].status, 'pendiente_pago');
  fakeLiteApi.paid = true;
  const response = page.waitForResponse(r => r.url().endsWith('/confirm'));
  await pay.click();
  assert.ok((await response).ok());
  const bookings = await store.all();
  assert.equal(bookings.length, 1);
  assert.equal(bookings[0].status, 'confirmada');
  assert.equal(bookings[0].sandbox, true);
  assert.deepEqual(mails, [bookings[0].code]);
  assert.deepEqual(errors, []);
  console.log('OK · formulario, revisión, pasarela simulada, retorno, confirmación y correo en memoria');
} finally {
  await browser.close();
  ser