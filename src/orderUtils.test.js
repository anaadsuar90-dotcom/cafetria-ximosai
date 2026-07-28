import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrderText,
  createOrderCode,
  createSlotKey,
  isValidMobile,
  normalizePhone,
  whatsappUrl
} from './orderUtils.js';

const sampleOrder = {
  orderCode: 'CX-AB12CD',
  source: 'waiter',
  serviceType: 'table',
  tableId: 'T1',
  customerName: 'Ana',
  customerPhone: '600000000',
  items: [
    { name: 'Coca de tomate', quantity: 1, subtotal: 4.2 },
    { name: 'Café', quantity: 1, subtotal: 1.8 }
  ],
  total: 6
};

test('normaliza y valida móviles españoles', () => {
  assert.equal(normalizePhone('+34 600 000 000'), '600000000');
  assert.equal(isValidMobile('+34 600 000 000'), true);
  assert.equal(isValidMobile('123'), false);
});

test('genera identificadores deterministas', () => {
  assert.equal(createSlotKey('T1', '2026-08-10', '10:30'), 'T1_2026-08-10_10-30');
  assert.equal(createOrderCode('ab12cd-xyz'), 'CX-AB12CD');
});

test('genera el mismo pedido para texto y WhatsApp', () => {
  const text = buildOrderText(sampleOrder);
  assert.match(text, /Origen: Camarero/);
  assert.match(text, /Servicio: Mesa T1/);
  assert.match(text, /TOTAL: 6,00/);
  assert.equal(decodeURIComponent(whatsappUrl(sampleOrder).split('?text=')[1]), text);
});

