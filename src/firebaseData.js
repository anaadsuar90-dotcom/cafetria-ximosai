import {
  collection,
  doc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  where
} from 'firebase/firestore';
import { FOOD_IDS, PRODUCT_IDS } from './catalog.js';
import { db, isFirebaseConfigured } from './firebase.js';
import {
  createOrderCode,
  createSlotKey,
  normalizePhone
} from './orderUtils.js';

const roundMoney = value => Math.round((value + Number.EPSILON) * 100) / 100;

const requireFirebase = () => {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Falta la configuración pública de Firebase.');
  }
};

export function subscribeProducts(onData, onError) {
  requireFirebase();
  const productsQuery = query(
    collection(db, 'products'),
    where('active', '==', true)
  );

  return onSnapshot(
    productsQuery,
    { includeMetadataChanges: true },
    snapshot => {
      const order = new Map([
        ['bocadillo_tortilla', 0],
        ['coca_tomate', 1],
        ['croissants', 2],
        ['tostadas', 3],
        ['cafe', 4],
        ['manzanilla', 5]
      ]);
      const products = snapshot.docs
        .map(productDoc => ({ id: productDoc.id, ...productDoc.data() }))
        .sort((a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99));
      onData(products, snapshot.metadata.fromCache);
    },
    onError
  );
}

export function subscribeTables(onData, onError) {
  requireFirebase();
  const tablesQuery = query(
    collection(db, 'tables'),
    where('active', '==', true)
  );

  return onSnapshot(
    tablesQuery,
    { includeMetadataChanges: true },
    snapshot => {
      const tableOrder = new Map([['T1', 0], ['T2', 1], ['I1', 2], ['I2', 3]]);
      const tables = snapshot.docs
        .map(tableDoc => ({ id: tableDoc.id, ...tableDoc.data() }))
        .sort((a, b) => (tableOrder.get(a.id) ?? 99) - (tableOrder.get(b.id) ?? 99));
      onData(tables, snapshot.metadata.fromCache);
    },
    onError
  );
}

export function subscribeReservationSlots(date, time, onData, onError) {
  requireFirebase();
  const slotsQuery = query(
    collection(db, 'reservationSlots'),
    where('date', '==', date),
    where('time', '==', time),
    where('status', '==', 'active')
  );

  return onSnapshot(
    slotsQuery,
    { includeMetadataChanges: true },
    snapshot => {
      onData(
        new Set(snapshot.docs.map(slotDoc => slotDoc.data().tableId)),
        snapshot.metadata.fromCache
      );
    },
    onError
  );
}

export function createOrderId() {
  requireFirebase();
  return doc(collection(db, 'orders')).id;
}

export async function commitOrder({
  cart,
  products,
  customerName,
  customerPhone,
  serviceType,
  tableId,
  source,
  orderId
}) {
  requireFirebase();
  const requested = products
    .filter(product => Number(cart[product.id]) > 0)
    .map(product => ({ id: product.id, quantity: Number(cart[product.id]) }));

  if (!requested.length) throw new Error('El pedido está vacío.');

  const orderRef = doc(db, 'orders', orderId);

  return runTransaction(db, async transaction => {
    const productReads = await Promise.all(
      requested.map(item => transaction.get(doc(db, 'products', item.id)))
    );

    const stockDeltas = Object.fromEntries(FOOD_IDS.map(id => [id, 0]));
    const quantities = Object.fromEntries(PRODUCT_IDS.map(id => [id, 0]));
    const items = requested.map((requestedItem, index) => {
      const snapshot = productReads[index];
      if (!snapshot.exists()) throw new Error('Un producto ya no está disponible.');

      const product = snapshot.data();
      if (!product.active) throw new Error(`${product.name} ya no está disponible.`);
      if (!Number.isInteger(requestedItem.quantity) || requestedItem.quantity < 1) {
        throw new Error('La cantidad solicitada no es válida.');
      }

      if (product.trackStock) {
        if (!Number.isInteger(product.stock) || product.stock < requestedItem.quantity) {
          const error = new Error(`Solo quedan ${Math.max(0, product.stock || 0)} unidades de ${product.name}.`);
          error.code = 'stock-changed';
          error.productId = requestedItem.id;
          error.available = Math.max(0, product.stock || 0);
          throw error;
        }
        stockDeltas[requestedItem.id] = requestedItem.quantity;
      }
      quantities[requestedItem.id] = requestedItem.quantity;

      return {
        productId: requestedItem.id,
        name: product.name,
        quantity: requestedItem.quantity,
        unitPrice: product.price,
        subtotal: roundMoney(product.price * requestedItem.quantity),
        trackStock: product.trackStock
      };
    });

    for (const [index, requestedItem] of requested.entries()) {
      const product = productReads[index].data();
      if (!product.trackStock) continue;
      transaction.update(doc(db, 'products', requestedItem.id), {
        stock: product.stock - requestedItem.quantity,
        lastOrderId: orderId,
        updatedAt: serverTimestamp()
      });
    }

    const total = roundMoney(items.reduce((sum, item) => sum + item.subtotal, 0));
    const order = {
      id: orderId,
      orderCode: createOrderCode(orderId),
      source,
      serviceType,
      tableId: serviceType === 'table' ? tableId : null,
      customerName: customerName.trim(),
      customerPhone: normalizePhone(customerPhone),
      items,
      total,
      status: 'whatsapp_pending',
      stockCommitted: true,
      stockDeltas,
      quantities,
      whatsappOpenedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    const stockCommit = {
      id: orderId,
      orderId,
      stockDeltas,
      createdAt: serverTimestamp()
    };

    transaction.set(orderRef, order);
    transaction.set(doc(db, 'stockCommits', orderId), stockCommit);

    return {
      ...order,
      whatsappOpenedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date()
    };
  });
}

export async function createReservation({
  tableId,
  customerName,
  customerPhone,
  date,
  time,
  people
}) {
  requireFirebase();
  const slotKey = createSlotKey(tableId, date, time);
  const slotRef = doc(db, 'reservationSlots', slotKey);
  const reservationRef = doc(db, 'reservations', slotKey);
  const tableRef = doc(db, 'tables', tableId);

  return runTransaction(db, async transaction => {
    const [tableSnapshot, slotSnapshot] = await Promise.all([
      transaction.get(tableRef),
      transaction.get(slotRef)
    ]);

    if (!tableSnapshot.exists() || !tableSnapshot.data().active) {
      throw new Error('La mesa seleccionada ya no está disponible.');
    }
    if (tableSnapshot.data().status !== 'free') {
      throw new Error('La mesa está ocupada o bloqueada.');
    }
    if (slotSnapshot.exists() && slotSnapshot.data().status === 'active') {
      const error = new Error('Esa mesa acaba de reservarse para el mismo horario.');
      error.code = 'slot-taken';
      throw error;
    }

    const reservation = {
      id: slotKey,
      tableId,
      customerName: customerName.trim(),
      customerPhone: normalizePhone(customerPhone),
      date,
      time,
      people: Number(people),
      status: 'active',
      slotKey,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    const publicSlot = {
      id: slotKey,
      tableId,
      date,
      time,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    transaction.set(reservationRef, reservation);
    transaction.set(slotRef, publicSlot);

    return { ...reservation, createdAt: new Date(), updatedAt: new Date() };
  });
}
