import { callGoogleSheet, publicError, readBody, sendJson } from './_googleSheet.js';

const validOrder = order => {
  if (!order || typeof order !== 'object') return false;
  if (!/^[A-Za-z0-9]{20}$/.test(order.id || '')) return false;
  if (!['customer', 'waiter'].includes(order.source)) return false;
  if (!['pickup', 'table'].includes(order.serviceType)) return false;
  if (order.serviceType === 'table' && !['T1', 'T2', 'I1', 'I2'].includes(order.tableId)) return false;
  if (typeof order.customerName !== 'string' || order.customerName.trim().length < 2 || order.customerName.length > 60) return false;
  if (!/^[67][0-9]{8}$/.test(order.customerPhone || '')) return false;
  if (!Array.isArray(order.items) || order.items.length < 1 || order.items.length > 6) return false;
  const ids = new Set();
  return order.items.every(item => {
    if (!item || typeof item.productId !== 'string' || ids.has(item.productId)) return false;
    ids.add(item.productId);
    return Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 20;
  });
};

export default async function handler(request, response) {
  if (request.method !== 'POST') return sendJson(response, 405, { ok: false, error: 'Método no permitido.' });
  try {
    const body = readBody(request);
    if (!validOrder(body.order)) return sendJson(response, 400, { ok: false, code: 'invalid-order', error: 'El pedido no tiene un formato válido.' });
    const result = await callGoogleSheet('order', { order: body.order });
    return sendJson(response, result.duplicate ? 200 : 201, { ok: true, order: result.order, duplicate: Boolean(result.duplicate) });
  } catch (error) {
    return sendJson(response, error.code === 'sheets-not-configured' ? 503 : 502, publicError(error));
  }
}
