export const WHATSAPP_NUMBER = '34660853782';
export const money = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR'
});

const pad = value => String(value).padStart(2, '0');

export const dateInputValue = date =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const timeInputValue = date => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

export function nextHalfHour(now = new Date()) {
  const next = new Date(now);
  next.setSeconds(0, 0);
  const minutes = next.getMinutes();
  next.setMinutes(minutes < 30 ? 30 : 60);
  return { date: dateInputValue(next), time: timeInputValue(next) };
}

export const normalizePhone = value => {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.startsWith('34') && digits.length === 11 ? digits.slice(2) : digits;
};

export const isValidMobile = value => /^[67]\d{8}$/.test(normalizePhone(value));

export const createSlotKey = (tableId, date, time) =>
  `${tableId}_${date}_${time.replace(':', '-')}`;

export const createOrderCode = orderId =>
  `CX-${orderId.replace(/[^a-z0-9]/gi, '').slice(0, 6).toUpperCase()}`;

export function createOrderId() {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, byte => alphabet[byte % alphabet.length]).join('');
}

const roundMoney = value => Math.round((value + Number.EPSILON) * 100) / 100;

export function buildOrderDraft({
  cart,
  products,
  customerName,
  customerPhone,
  serviceType,
  tableId,
  source,
  orderId
}) {
  const quantities = Object.fromEntries(products.map(product => [product.id, 0]));
  const stockDeltas = Object.fromEntries(
    products.filter(product => product.trackStock).map(product => [product.id, 0])
  );
  const items = products
    .filter(product => Number(cart[product.id]) > 0)
    .map(product => {
      const quantity = Number(cart[product.id]);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
        throw new Error('La cantidad solicitada no es válida.');
      }
      if (product.trackStock && Number(product.stock) < quantity) {
        const error = new Error(`Solo quedan ${Math.max(0, Number(product.stock) || 0)} unidades de ${product.name}.`);
        error.code = 'stock-changed';
        error.productId = product.id;
        error.available = Math.max(0, Number(product.stock) || 0);
        throw error;
      }
      quantities[product.id] = quantity;
      if (product.trackStock) stockDeltas[product.id] = quantity;
      return {
        productId: product.id,
        name: product.name,
        quantity,
        unitPrice: Number(product.price),
        subtotal: roundMoney(Number(product.price) * quantity),
        trackStock: Boolean(product.trackStock)
      };
    });

  if (!items.length) throw new Error('El pedido está vacío.');
  const now = new Date().toISOString();
  return {
    id: orderId,
    orderCode: createOrderCode(orderId),
    source,
    serviceType,
    tableId: serviceType === 'table' ? tableId : null,
    customerName: customerName.trim(),
    customerPhone: normalizePhone(customerPhone),
    items,
    total: roundMoney(items.reduce((sum, item) => sum + item.subtotal, 0)),
    status: 'whatsapp_pending',
    stockCommitted: false,
    stockDeltas,
    quantities,
    whatsappOpenedAt: now,
    createdAt: now,
    updatedAt: now,
    storage: 'google_sheets'
  };
}

export function buildOrderText(order) {
  const source = order.source === 'waiter' ? 'Camarero' : 'Cliente';
  const service = order.serviceType === 'table'
    ? `Mesa ${order.tableId}`
    : 'Recoger';

  return [
    '☕ CAFETERÍA XIMOSAI',
    '',
    `NUEVO PEDIDO: ${order.orderCode}`,
    '',
    `Origen: ${source}`,
    `Servicio: ${service}`,
    `Cliente: ${order.customerName}`,
    `Teléfono: ${order.customerPhone}`,
    '',
    'PEDIDO',
    ...order.items.map(item =>
      `- ${item.quantity} × ${item.name} — ${money.format(item.subtotal)}`
    ),
    '',
    `TOTAL: ${money.format(order.total)}`
  ].join('\n');
}

export const whatsappUrl = order =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildOrderText(order))}`;

