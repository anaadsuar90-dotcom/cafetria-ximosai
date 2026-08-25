export const sendJson = (response, status, body) => {
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.status(status).json(body);
};

export const readBody = request => {
  if (request.body && typeof request.body === 'object') return request.body;
  if (typeof request.body === 'string') return JSON.parse(request.body || '{}');
  return {};
};

export async function callGoogleSheet(action, payload = {}) {
  const url = process.env.GOOGLE_APPS_SCRIPT_URL;
  const secret = process.env.GOOGLE_APPS_SCRIPT_SECRET;
  if (!url || !secret) {
    const error = new Error('El conector seguro de Google Sheets no está configurado.');
    error.code = 'sheets-not-configured';
    throw error;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const result = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ secret, action, ...payload }),
      redirect: 'follow',
      signal: controller.signal
    });
    const data = await result.json().catch(() => ({}));
    if (!result.ok || data.ok === false) {
      const error = new Error(data.error || 'Google Sheets no ha aceptado la operación.');
      error.code = data.code || 'sheets-request-failed';
      error.productId = data.productId;
      error.available = data.available;
      throw error;
    }
    return data;
  } finally {
    clearTimeout(timeout);
  }
}

export const publicError = error => ({
  ok: false,
  code: error.code || (error.name === 'AbortError' ? 'sheets-timeout' : 'sheets-unavailable'),
  error: error.name === 'AbortError'
    ? 'Google Sheets ha tardado demasiado en responder.'
    : error.message || 'No se pudo acceder a Google Sheets.',
  ...(error.productId ? { productId: error.productId } : {}),
  ...(Number.isInteger(error.available) ? { available: error.available } : {})
});
