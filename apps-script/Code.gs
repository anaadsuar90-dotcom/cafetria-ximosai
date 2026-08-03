const SHEET_NAMES = Object.freeze({
  products: 'Productos',
  orders: 'Pedidos',
  tables: 'Mesas',
  reservations: 'Reservas',
  config: 'Configuración'
});

const DATA_START_ROW = 4;

function doGet(event) {
  try {
    const action = String(event?.parameter?.action || 'bootstrap');
    if (action === 'health') return success_({ source: 'google-sheets', time: new Date().toISOString() });
    if (action === 'bootstrap') {
      return success_({ products: products_(), tables: tables_(), config: config_() });
    }
    if (action === 'reservationSlots') {
      return success_({
        tableIds: reservedTables_(event.parameter.date, event.parameter.time)
      });
    }
    throw apiError_('unknown-action', 'La operación solicitada no existe.');
  } catch (error) {
    return failure_(error);
  }
}

function doPost(event) {
  try {
    const request = JSON.parse(event?.postData?.contents || '{}');
    if (request.action === 'commitOrder') {
      return success_(withLock_(function () { return commitOrder_(request.payload || {}); }));
    }
    if (request.action === 'createReservation') {
      return success_(withLock_(function () { return createReservation_(request.payload || {}); }));
    }
    throw apiError_('unknown-action', 'La operación solicitada no existe.');
  } catch (error) {
    return failure_(error);
  }
}

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('CAFETERÍA XIMOSAI')
    .addItem('Comprobar conexión', 'prepararConexion')
    .addToUi();
}

function prepararConexion() {
  const sheet = sheet_(SHEET_NAMES.config);
  sheet.getRange('B11').setValue('Google Sheets preparado');
  SpreadsheetApp.getActive().toast('La hoja está preparada para la aplicación.', 'CAFETERÍA XIMOSAI');
}

function withLock_(callback) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw apiError_('busy', 'Hay otra operación en curso. Inténtalo de nuevo.');
  try {
    return callback();
  } finally {
    lock.releaseLock();
  }
}

function products_() {
  const sheet = sheet_(SHEET_NAMES.products);
  const rows = dataRows_(sheet, 12);
  return rows
    .filter(function (row) { return row[0] && yes_(row[6]); })
    .map(function (row) {
      const trackStock = yes_(row[7]);
      return {
        id: String(row[0]).trim(),
        name: String(row[1]).trim(),
        category: normalizeCategory_(row[2]),
        price: number_(row[3]),
        initialStock: trackStock ? integer_(row[4]) : null,
        stock: trackStock ? integer_(row[5]) : null,
        active: true,
        trackStock: trackStock,
        description: String(row[9] || '').trim(),
        imageUrl: String(row[10] || '').trim(),
        order: integer_(row[11])
      };
    })
    .sort(function (a, b) { return a.order - b.order; });
}

function tables_() {
  return dataRows_(sheet_(SHEET_NAMES.tables), 5)
    .filter(function (row) { return row[0]; })
    .map(function (row) {
      return {
        id: String(row[0]).trim(),
        label: String(row[1]).trim(),
        zone: normalizeZone_(row[2]),
        status: normalizeTableStatus_(row[3]),
        active: true
      };
    });
}

function config_() {
  const rows = dataRows_(sheet_(SHEET_NAMES.config), 2);
  return Object.fromEntries(rows.filter(function (row) { return row[0]; }).map(function (row) {
    return [String(row[0]), row[1]];
  }));
}

function reservedTables_(date, time) {
  if (!validDate_(date) || !validTime_(time)) return [];
  return dataRows_(sheet_(SHEET_NAMES.reservations), 8)
    .filter(function (row) {
      const status = normalize_(row[6]);
      return dateValue_(row[0]) === date && timeValue_(row[1]) === time &&
        ['activa', 'confirmada'].includes(status);
    })
    .map(function (row) { return String(row[2]); });
}

function commitOrder_(payload) {
  const orderId = String(payload.orderId || '').replace(/[^a-z0-9]/gi, '').slice(0, 20);
  const orderCode = 'CX-' + orderId.slice(0, 6).toUpperCase();
  if (orderId.length < 6) throw apiError_('invalid-order', 'El identificador del pedido no es válido.');

  const name = String(payload.customerName || '').trim();
  const phone = normalizePhone_(payload.customerPhone);
  const source = payload.source === 'waiter' ? 'waiter' : 'customer';
  const serviceType = payload.serviceType === 'table' ? 'table' : 'pickup';
  const tableId = serviceType === 'table' ? String(payload.tableId || '').trim() : '';
  if (name.length < 2 || name.length > 60) throw apiError_('invalid-name', 'Escribe un nombre válido.');
  if (!/^[67][0-9]{8}$/.test(phone)) throw apiError_('invalid-phone', 'Escribe un móvil español válido.');
  if (serviceType === 'table' && !availableTable_(tableId)) {
    throw apiError_('table-unavailable', 'La mesa no está disponible.');
  }

  const orderSheet = sheet_(SHEET_NAMES.orders);
  const existingCodes = dataRows_(orderSheet, 1).map(function (row) { return String(row[0]); });
  if (existingCodes.includes(orderCode)) {
    throw apiError_('duplicate-order', 'Este pedido ya se había registrado.');
  }

  const productSheet = sheet_(SHEET_NAMES.products);
  const productRows = dataRows_(productSheet, 12);
  const quantities = payload.quantities || {};
  const items = [];
  const stockChanges = [];

  productRows.forEach(function (row, index) {
    const id = String(row[0] || '').trim();
    const quantity = Number(quantities[id] || 0);
    if (!quantity) return;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      throw apiError_('invalid-quantity', 'Una cantidad del pedido no es válida.');
    }
    if (!yes_(row[6])) throw apiError_('inactive-product', String(row[1]) + ' ya no está disponible.');
    const trackStock = yes_(row[7]);
    const currentStock = trackStock ? integer_(row[5]) : null;
    if (trackStock && currentStock < quantity) {
      throw apiError_('stock-changed', 'Solo quedan ' + currentStock + ' unidades de ' + row[1] + '.');
    }
    const price = number_(row[3]);
    items.push({
      productId: id,
      name: String(row[1]),
      quantity: quantity,
      unitPrice: price,
      subtotal: roundMoney_(price * quantity),
      trackStock: trackStock
    });
    if (trackStock) stockChanges.push({ row: DATA_START_ROW + index, before: currentStock, after: currentStock - quantity });
  });

  const unknownProducts = Object.keys(quantities).filter(function (id) {
    return Number(quantities[id]) > 0 && !productRows.some(function (row) { return String(row[0]) === id; });
  });
  if (unknownProducts.length) throw apiError_('unknown-product', 'Un producto ya no existe en la carta.');
  if (!items.length) throw apiError_('empty-order', 'El pedido está vacío.');

  const now = new Date();
  const total = roundMoney_(items.reduce(function (sum, item) { return sum + item.subtotal; }, 0));
  const productText = items.map(function (item) { return item.quantity + '× ' + item.name; }).join(' · ');

  try {
    stockChanges.forEach(function (change) {
      productSheet.getRange(change.row, 6).setValue(change.after);
      productSheet.getRange(change.row, 9).setValue(now);
    });
    orderSheet.appendRow([
      orderCode,
      new Date(now.getFullYear(), now.getMonth(), now.getDate()),
      Utilities.formatDate(now, timeZone_(), 'HH:mm'),
      source === 'waiter' ? 'Camarero' : 'Cliente',
      serviceType === 'table' ? 'Mesa' : 'Recogida',
      tableId,
      name,
      phone,
      productText,
      total,
      'Pendiente'
    ]);
    SpreadsheetApp.flush();
  } catch (error) {
    stockChanges.forEach(function (change) { productSheet.getRange(change.row, 6).setValue(change.before); });
    throw error;
  }

  return {
    id: orderId,
    orderCode: orderCode,
    source: source,
    serviceType: serviceType,
    tableId: tableId || null,
    customerName: name,
    customerPhone: phone,
    items: items,
    total: total,
    status: 'pending',
    createdAt: now.toISOString()
  };
}

function createReservation_(payload) {
  const tableId = String(payload.tableId || '').trim();
  const name = String(payload.customerName || '').trim();
  const phone = normalizePhone_(payload.customerPhone);
  const date = String(payload.date || '');
  const time = String(payload.time || '');
  const people = Number(payload.people);

  if (!availableTable_(tableId)) throw apiError_('table-unavailable', 'La mesa no está disponible.');
  if (name.length < 2 || name.length > 60) throw apiError_('invalid-name', 'Escribe un nombre válido.');
  if (!/^[67][0-9]{8}$/.test(phone)) throw apiError_('invalid-phone', 'Escribe un móvil español válido.');
  if (!validDate_(date) || !validTime_(time)) throw apiError_('invalid-slot', 'La fecha o la hora no son válidas.');
  if (date < Utilities.formatDate(new Date(), timeZone_(), 'yyyy-MM-dd')) {
    throw apiError_('past-date', 'La fecha no puede estar en el pasado.');
  }
  if (!Number.isInteger(people) || people < 1 || people > 12) throw apiError_('invalid-people', 'Selecciona entre 1 y 12 personas.');
  if (reservedTables_(date, time).includes(tableId)) {
    throw apiError_('slot-taken', 'Otra persona acaba de reservar esa mesa.');
  }

  const parts = date.split('-').map(Number);
  sheet_(SHEET_NAMES.reservations).appendRow([
    new Date(parts[0], parts[1] - 1, parts[2]),
    time,
    tableId,
    name,
    phone,
    people,
    'Activa',
    'Creada desde la aplicación'
  ]);
  SpreadsheetApp.flush();

  return {
    id: tableId + '_' + date + '_' + time.replace(':', '-'),
    tableId: tableId,
    customerName: name,
    customerPhone: phone,
    date: date,
    time: time,
    people: people,
    status: 'active'
  };
}

function availableTable_(tableId) {
  return tables_().some(function (table) { return table.id === tableId && table.status === 'free'; });
}

function sheet_(name) {
  const sheet = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sheet) throw apiError_('missing-sheet', 'Falta la pestaña ' + name + '.');
  return sheet;
}

function dataRows_(sheet, columns) {
  const count = Math.max(0, sheet.getLastRow() - DATA_START_ROW + 1);
  return count ? sheet.getRange(DATA_START_ROW, 1, count, columns).getValues() : [];
}

function success_(data) {
  return ContentService.createTextOutput(JSON.stringify({ ok: true, data: data }))
    .setMimeType(ContentService.MimeType.JSON);
}

function failure_(error) {
  return ContentService.createTextOutput(JSON.stringify({
    ok: false,
    error: {
      code: error.code || 'internal-error',
      message: error.message || 'Se produjo un error inesperado.'
    }
  })).setMimeType(ContentService.MimeType.JSON);
}

function apiError_(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function normalize_(value) {
  return String(value || '').trim().toLocaleLowerCase('es-ES');
}

function yes_(value) {
  return ['si', 'sí', 'true', '1'].includes(normalize_(value));
}

function number_(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) throw apiError_('invalid-number', 'Hay un número no válido en la hoja.');
  return number;
}

function integer_(value) {
  const number = Number(value);
  return Number.isInteger(number) ? number : 0;
}

function normalizeCategory_(value) {
  return normalize_(value) === 'bebida' ? 'drink' : 'food';
}

function normalizeZone_(value) {
  return normalize_(value) === 'interior' ? 'indoor' : 'terrace';
}

function normalizeTableStatus_(value) {
  const status = normalize_(value);
  if (status === 'ocupada') return 'occupied';
  if (status === 'reservada') return 'reserved';
  return 'free';
}

function normalizePhone_(value) {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.indexOf('34') === 0 && digits.length === 11 ? digits.slice(2) : digits;
}

function validDate_(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || ''));
}

function validTime_(value) {
  return /^([01]\d|2[0-3]):(00|30)$/.test(String(value || ''));
}

function dateValue_(value) {
  if (value instanceof Date) return Utilities.formatDate(value, timeZone_(), 'yyyy-MM-dd');
  return String(value || '');
}

function timeValue_(value) {
  if (value instanceof Date) return Utilities.formatDate(value, timeZone_(), 'HH:mm');
  return String(value || '').slice(0, 5);
}

function timeZone_() {
  return SpreadsheetApp.getActive().getSpreadsheetTimeZone() || 'Europe/Madrid';
}

function roundMoney_(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
