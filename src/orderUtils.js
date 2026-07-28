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

