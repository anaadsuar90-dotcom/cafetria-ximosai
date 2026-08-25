import { INITIAL_PRODUCTS } from './catalog.js';

const requestJson = async (url, options = {}) => {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch(url, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      signal: controller.signal
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload.ok === false) {
      const error = new Error(payload.error || 'El registro de Google Sheets no está disponible.');
      error.code = payload.code || 'sheets-unavailable';
      error.productId = payload.productId;
      error.available = payload.available;
      throw error;
    }
    return payload;
  } finally {
    window.clearTimeout(timeout);
  }
};

export function subscribeProducts(onData, onError) {
  let cancelled = false;
  let timer;
  let loadedOnce = false;

  const refresh = async () => {
    try {
      const payload = await requestJson('/api/catalog', { method: 'GET' });
      if (!Array.isArray(payload.products)) {
        throw new Error('La API de catálogo no ha devuelto una lista válida.');
      }
      if (cancelled) return;
      loadedOnce = true;
      onData(payload.products, false);
    } catch (error) {
      if (cancelled) return;
      if (!loadedOnce) {
        loadedOnce = true;
        onData(INITIAL_PRODUCTS, true);
      }
      onError?.(error);
    } finally {
      if (!cancelled) timer = window.setTimeout(refresh, 30000);
    }
  };

  refresh();
  return () => {
    cancelled = true;
    window.clearTimeout(timer);
  };
}

export async function recordOrder(order) {
  const payload = await requestJson('/api/orders', {
    method: 'POST',
    body: JSON.stringify({ order })
  });
  if (!payload.order || typeof payload.order !== 'object') {
    throw new Error('La API de pedidos no ha confirmado el registro.');
  }
  return payload.order;
}
