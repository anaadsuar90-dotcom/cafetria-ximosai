import { callGoogleSheet, publicError, sendJson } from './_googleSheet.js';

export default async function handler(request, response) {
  if (request.method !== 'GET') return sendJson(response, 405, { ok: false, error: 'Método no permitido.' });
  try {
    const result = await callGoogleSheet('catalog');
    return sendJson(response, 200, { ok: true, products: result.products });
  } catch (error) {
    return sendJson(response, error.code === 'sheets-not-configured' ? 503 : 502, publicError(error));
  }
}
