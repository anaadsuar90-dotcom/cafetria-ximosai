const PRODUCT_SHEET = 'Productos';
const ORDER_SHEET = 'Pedidos';

function doPost(event) {
  try {
    const body = JSON.parse((event && event.postData && event.postData.contents) || '{}');
    const properties = PropertiesService.getScriptProperties();
    const expectedSecret = properties.getProperty('SHARED_SECRET');
    if (!expectedSecret || body.secret !== expectedSecret) {
      return jsonResponse({ ok: false, code: 'unauthorized', error: 'Solicitud no autorizada.' });
    }
    const spreadsheetId = properties.getProperty('SPREADSHEET_ID');
    const spreadsheet = spreadsheetId
      ? SpreadsheetApp.openById(spreadsheetId)
      : SpreadsheetApp.getActiveSpreadsheet();
    if (!spreadsheet) {
      return jsonResponse({ ok: false, code: 'not-configured', error: 'No se ha encontrado la hoja vinculada.' });
    }
    if (body.action === 'catalog') return jsonResponse({ ok: true, products: readProducts(spreadsheet) });
    if (body.action === 'order') return jsonResponse(saveOrder(spreadsheet, body.order));
    return jsonResponse({ ok: false, code: 'invalid-action', error: 'Acción no válida.' });
  } catch (error) {
    return jsonResponse({ ok: false, code: error.code || 'internal', error: error.message || String(error) });
  }
}

function jsonResponse(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function readProducts(spreadsheet) {
  const sheet = requiredSheet(spreadsheet, PRODUCT_SHEET);
  const lastRow = sheet.getLastRow();
  if (lastRow < 4) return [];
  return sheet.getRange(4, 1, lastRow - 3, 11).getValues()
    .filter(row => String(row[0] || '').trim())
    .map(productFromRow)
    .filter(product => product.active);
}

function productFromRow(row, index) {
  const trackStock = asBoolean(row[7]);
  return {
    id: String(row[0] || '').trim(),
    name: String(row[1] || '').trim(),
    description: String(row[2] || '').trim(),
    category: String(row[3] || '').trim(),
    price: Number(row[4]),
    imageUrl: String(row[5] || '').trim(),
    active: asBoolean(row[6]),
    trackStock,
    stock: trackStock ? Number(row[8]) : null,
    initialStock: trackStock ? Number(row[9]) : null,
    updatedAt: row[10] instanceof Date ? row[10].toISOString() : String(row[10] || ''),
    rowNumber: index == null ? null : index + 4
  };
}

function asBoolean(value) {
  return value === true || value === 1 || String(value).toLowerCase() === 'true';
}

function saveOrder(spreadsheet, incoming) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) {
    return { ok: false, code: 'busy', error: 'El registro está ocupado. Inténtalo de nuevo.' };
  }
  try {
    const orders = requiredSheet(spreadsheet, ORDER_SHEET);
    const products = requiredSheet(spreadsheet, PRODUCT_SHEET);
    const duplicate = findOrder(orders, incoming && incoming.id);
    if (duplicate) return { ok: true, duplicate: true, order: duplicate };

    const productLastRow = products.getLastRow();
    const productRows = productLastRow >= 4
      ? products.getRange(4, 1, productLastRow - 3, 11).getValues()
      : [];
    const productMap = {};
    productRows.forEach((row, index) => {
      const product = productFromRow(row, index);
      if (product.id) productMap[product.id] = product;
    });

    validateIncomingOrder(incoming);
    const seen = {};
    const stockChanges = [];
    const items = incoming.items.map(item => {
      const product = productMap[item.productId];
      if (!product || !product.active) throw codedError('product-unavailable', 'Un producto ya no está disponible.', item.productId);
      if (seen[product.id]) throw codedError('invalid-order', 'El pedido contiene un producto duplicado.');
      seen[product.id] = true;
      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
        throw codedError('invalid-order', 'La cantidad solicitada no es válida.');
      }
      if (product.trackStock) {
        if (!Number.isInteger(product.stock) || product.stock < quantity) {
          const error = codedError('stock-changed', 'No queda stock suficiente de ' + product.name + '.', product.id);
          error.available = Math.max(0, product.stock || 0);
          throw error;
        }
        stockChanges.push({ rowNumber: product.rowNumber, before: product.stock, after: product.stock - quantity });
      }
      return {
        productId: product.id,
        name: product.name,
        quantity,
        unitPrice: product.price,
        subtotal: roundMoney(product.price * quantity),
        trackStock: product.trackStock
      };
    });

    const now = new Date();
    const order = {
      id: incoming.id,
      orderCode: 'CX-' + incoming.id.slice(0, 6).toUpperCase(),
      source: incoming.source,
      serviceType: incoming.serviceType,
      tableId: incoming.serviceType === 'table' ? incoming.tableId : null,
      customerName: String(incoming.customerName).trim(),
      customerPhone: String(incoming.customerPhone),
      items,
      total: roundMoney(items.reduce((sum, item) => sum + item.subtotal, 0)),
      status: 'whatsapp_pending',
      stockCommitted: true,
      whatsappOpenedAt: incoming.whatsappOpenedAt || now.toISOString(),
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      storage: 'google_sheets'
    };

    const changed = [];
    try {
      stockChanges.forEach(change => {
        products.getRange(change.rowNumber, 9).setValue(change.after);
        products.getRange(change.rowNumber, 11).setValue(now);
        changed.push(change);
      });
      const articleText = items.map(item => item.quantity + ' × ' + item.name).join(' · ');
      orders.appendRow([
        now,
        order.orderCode,
        order.id,
        order.source,
        order.serviceType,
        order.tableId || '',
        order.customerName,
        order.customerPhone,
        articleText,
        order.total,
        order.status,
        order.stockCommitted,
        new Date(order.whatsappOpenedAt),
        JSON.stringify(order)
      ]);
      SpreadsheetApp.flush();
    } catch (error) {
      changed.forEach(change => products.getRange(change.rowNumber, 9).setValue(change.before));
      SpreadsheetApp.flush();
      throw error;
    }

    return { ok: true, duplicate: false, order };
  } catch (error) {
    return {
      ok: false,
      code: error.code || 'internal',
      error: error.message || String(error),
      productId: error.productId || undefined,
      available: Number.isInteger(error.available) ? error.available : undefined
    };
  } finally {
    lock.releaseLock();
  }
}

function findOrder(sheet, orderId) {
  if (!orderId || sheet.getLastRow() < 4) return null;
  const rows = sheet.getRange(4, 3, sheet.getLastRow() - 3, 12).getValues();
  for (let index = 0; index < rows.length; index += 1) {
    if (String(rows[index][0]) === String(orderId)) {
      try {
        return JSON.parse(rows[index][11]);
      } catch (error) {
        return null;
      }
    }
  }
  return null;
}

function validateIncomingOrder(order) {
  if (!order || !/^[A-Za-z0-9]{20}$/.test(String(order.id || ''))) throw codedError('invalid-order', 'Identificador de pedido no válido.');
  if (['customer', 'waiter'].indexOf(order.source) === -1) throw codedError('invalid-order', 'Origen no válido.');
  if (['pickup', 'table'].indexOf(order.serviceType) === -1) throw codedError('invalid-order', 'Servicio no válido.');
  if (order.serviceType === 'table' && ['T1', 'T2', 'I1', 'I2'].indexOf(order.tableId) === -1) throw codedError('invalid-order', 'Mesa no válida.');
  const name = String(order.customerName || '').trim();
  if (name.length < 2 || name.length > 60) throw codedError('invalid-order', 'Nombre no válido.');
  if (!/^[67][0-9]{8}$/.test(String(order.customerPhone || ''))) throw codedError('invalid-order', 'Teléfono no válido.');
  if (!Array.isArray(order.items) || order.items.length < 1 || order.items.length > 6) throw codedError('invalid-order', 'Artículos no válidos.');
}

function requiredSheet(spreadsheet, name) {
  const sheet = spreadsheet.getSheetByName(name);
  if (!sheet) throw codedError('not-configured', 'Falta la pestaña ' + name + '.');
  return sheet;
}

function codedError(code, message, productId) {
  const error = new Error(message);
  error.code = code;
  error.productId = productId;
  return error;
}

function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}
