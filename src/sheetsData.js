const API_URL = String(import.meta.env.VITE_SHEETS_API_URL || '').trim();
const POLL_INTERVAL = 15000;

export const isSheetsConfigured = /^https:\/\/script\.google\.com\//.test(API_URL);

let bootstrapPromise = null;
let bootstrapExpiresAt = 0;

function apiError(payload, fallback) {
  const error = new Error(payload?.error?.message || fallback);
  error.code = payload?.error?.code || 'sheets-error';
  return error;
}

async function request(action, options = {}) {
  if (!isSheetsConfigured) throw new Error('Falta la URL de Google Apps Script.');

  const isPost = Boolean(options.body);
  const url = new URL(API_URL);
  if (!isPost) {
    url.searchParams.set('action', action);
    for (const [key, value] of Object.entries(options.params || {})) {
      url.searchParams.set(key, value);
    }
  }

  const response = await fetch(url, isPost ? {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, payload: options.body })
  } : undefined);

  if (!response.ok) throw new Error('Google Sheets no respondió correctamente.');
  const payload = await response.json();
  if (!payload.ok) throw apiError(payload, 'No se pudo completar la operación.');
  return payload.data;
}

function getBootstrap(force = false) {
  const now = Date.now();
  if (!force && bootstrapPromise && now < bootstrapExpiresAt) return bootstrapPromise;
  bootstrapExpiresAt = now + 2000;
  bootstrapPromise = request('bootstrap').catch(error => {
    bootstrapPromise = null;
    throw error;
  });
  return bootstrapPromise;
}

function subscribe(loader, onData, onError) {
  let active = true;
  let timer;

  const refresh = async () => {
    try {
      const value = await loader();
      if (active) onData(value, false);
    } catch (error) {
      if (active) onError(error);
    }
  };

  refresh();
  timer = window.setInterval(refresh, POLL_INTERVAL);
  return () => {
    active = false;
    window.clearInterval(timer);
  };
}

export function subscribeProducts(onData, onError) {
  return subscribe(() => getBootstrap(true).then(data => data.products), onData, onError);
}

export function subscribeTables(onData, onError) {
  return subscribe(() => getBootstrap().then(data => data.tables), onData, onError);
}

export function subscribeReservationSlots(date, time, onData, onError) {
  return subscribe(
    () => request('reservationSlots', { params: { date, time } })
      .then(data => new Set(data.tableIds)),
    onData,
    onError
  );
}

export function createOrderId() {
  const source = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
  return source.replace(/[^a-z0-9]/gi, '').slice(0, 20).padEnd(20, '0');
}

export async function commitOrder({
  cart,
  customerName,
  customerPhone,
  serviceType,
  tableId,
  source,
  orderId
}) {
  const quantities = Object.fromEntries(
    Object.entries(cart).filter(([, quantity]) => Number(quantity) > 0)
  );
  const order = await request('commitOrder', {
    body: {
      orderId,
      quantities,
      customerName,
      customerPhone,
      serviceType,
      tableId,
      source
    }
  });
  bootstrapExpiresAt = 0;
  return order;
}

export function createReservation(payload) {
  return request('createReservation', { body: payload });
}
