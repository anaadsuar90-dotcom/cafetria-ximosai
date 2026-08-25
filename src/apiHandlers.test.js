import test from 'node:test';
import assert from 'node:assert/strict';
import catalogHandler from '../api/catalog.js';
import ordersHandler from '../api/orders.js';

const responseMock = () => ({
  headers: {},
  statusCode: 200,
  body: null,
  setHeader(name, value) { this.headers[name] = value; },
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; }
});

test('rechaza pedidos inválidos antes de llamar a Google Sheets', async () => {
  const response = responseMock();
  await ordersHandler({ method: 'POST', body: { order: { id: 'corto' } } }, response);
  assert.equal(response.statusCode, 400);
  assert.equal(response.body.code, 'invalid-order');
});

test('responde de forma controlada cuando falta el conector seguro', async () => {
  const previousUrl = process.env.GOOGLE_APPS_SCRIPT_URL;
  const previousSecret = process.env.GOOGLE_APPS_SCRIPT_SECRET;
  delete process.env.GOOGLE_APPS_SCRIPT_URL;
  delete process.env.GOOGLE_APPS_SCRIPT_SECRET;

  try {
    const catalogResponse = responseMock();
    await catalogHandler({ method: 'GET' }, catalogResponse);
    assert.equal(catalogResponse.statusCode, 503);
    assert.equal(catalogResponse.body.code, 'sheets-not-configured');

    const orderResponse = responseMock();
    await ordersHandler({
      method: 'POST',
      body: {
        order: {
          id: 'Abcdef12345678901234',
          source: 'customer',
          serviceType: 'pickup',
          tableId: null,
          customerName: 'Ana',
          customerPhone: '600000000',
          items: [{ productId: 'cafe', quantity: 1 }]
        }
      }
    }, orderResponse);
    assert.equal(orderResponse.statusCode, 503);
    assert.equal(orderResponse.body.code, 'sheets-not-configured');
  } finally {
    if (previousUrl == null) delete process.env.GOOGLE_APPS_SCRIPT_URL;
    else process.env.GOOGLE_APPS_SCRIPT_URL = previousUrl;
    if (previousSecret == null) delete process.env.GOOGLE_APPS_SCRIPT_SECRET;
    else process.env.GOOGLE_APPS_SCRIPT_SECRET = previousSecret;
  }
});
