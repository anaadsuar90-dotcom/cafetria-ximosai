import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment
} from '@firebase/rules-unit-testing';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore';
import { INITIAL_PRODUCTS, INITIAL_TABLES } from '../src/catalog.js';

let environment;
let db;

const orderId = 'order123456789012345';
const slotKey = 'T1_2026-08-10_10-30';

async function seedData() {
  await environment.withSecurityRulesDisabled(async context => {
    const adminDb = context.firestore();
    await Promise.all([
      ...INITIAL_PRODUCTS.map(product => setDoc(doc(adminDb, 'products', product.id), {
        ...product,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      })),
      ...INITIAL_TABLES.map(table => setDoc(doc(adminDb, 'tables', table.id), {
        ...table,
        updatedAt: Timestamp.now()
      }))
    ]);
  });
}

function validOrderData(id = orderId) {
  return {
    id,
    orderCode: 'CX-ORDER1',
    source: 'customer',
    serviceType: 'table',
    tableId: 'T1',
    customerName: 'Ana',
    customerPhone: '600000000',
    items: [
      {
        productId: 'coca_tomate',
        name: 'Coca de tomate',
        quantity: 1,
        unitPrice: 4.2,
        subtotal: 4.2,
        trackStock: true
      },
      {
        productId: 'cafe',
        name: 'Café',
        quantity: 1,
        unitPrice: 1.8,
        subtotal: 1.8,
        trackStock: false
      }
    ],
    total: 6,
    status: 'whatsapp_pending',
    stockCommitted: true,
    stockDeltas: {
      bocadillo_tortilla: 0,
      coca_tomate: 1,
      croissants: 0,
      tostadas: 0
    },
    quantities: {
      bocadillo_tortilla: 0,
      coca_tomate: 1,
      croissants: 0,
      tostadas: 0,
      cafe: 1,
      manzanilla: 0
    },
    whatsappOpenedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
}

async function commitValidOrder(id = orderId) {
  return runTransaction(db, async transaction => {
    const productRef = doc(db, 'products', 'coca_tomate');
    const snapshot = await transaction.get(productRef);
    transaction.update(productRef, {
      stock: snapshot.data().stock - 1,
      lastOrderId: id,
      updatedAt: serverTimestamp()
    });
    const order = validOrderData(id);
    transaction.set(doc(db, 'orders', id), order);
    transaction.set(doc(db, 'stockCommits', id), {
      id,
      orderId: id,
      stockDeltas: order.stockDeltas,
      createdAt: serverTimestamp()
    });
  });
}

function validOrderForProducts(ids, id) {
  const selected = INITIAL_PRODUCTS.filter(product => ids.includes(product.id));
  const quantities = Object.fromEntries(INITIAL_PRODUCTS.map(product => [product.id, 0]));
  const stockDeltas = Object.fromEntries(
    INITIAL_PRODUCTS.filter(product => product.trackStock).map(product => [product.id, 0])
  );
  const items = selected.map(product => {
    quantities[product.id] = 1;
    if (product.trackStock) stockDeltas[product.id] = 1;
    return {
      productId: product.id,
      name: product.name,
      quantity: 1,
      unitPrice: product.price,
      subtotal: product.price,
      trackStock: product.trackStock
    };
  });

  return {
    id,
    orderCode: `CX-${id.slice(0, 6).toUpperCase()}`,
    source: 'customer',
    serviceType: 'pickup',
    tableId: null,
    customerName: 'Ana',
    customerPhone: '600000000',
    items,
    total: items.reduce((sum, item) => sum + item.subtotal, 0),
    status: 'whatsapp_pending',
    stockCommitted: true,
    stockDeltas,
    quantities,
    whatsappOpenedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
}

async function commitProducts(ids, id) {
  return runTransaction(db, async transaction => {
    const selected = INITIAL_PRODUCTS.filter(product => ids.includes(product.id));
    const snapshots = await Promise.all(
      selected.map(product => transaction.get(doc(db, 'products', product.id)))
    );
    snapshots.forEach((snapshot, index) => {
      const product = selected[index];
      if (!product.trackStock) return;
      transaction.update(snapshot.ref, {
        stock: snapshot.data().stock - 1,
        lastOrderId: id,
        updatedAt: serverTimestamp()
      });
    });
    const order = validOrderForProducts(ids, id);
    transaction.set(doc(db, 'orders', id), order);
    transaction.set(doc(db, 'stockCommits', id), {
      id,
      orderId: id,
      stockDeltas: order.stockDeltas,
      createdAt: serverTimestamp()
    });
  });
}

before(async () => {
  environment = await initializeTestEnvironment({
    projectId: 'cafeteria-ximosai',
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8')
    }
  });
  db = environment.unauthenticatedContext().firestore();
});

beforeEach(async () => {
  await environment.clearFirestore();
  await seedData();
});

after(async () => {
  await environment.cleanup();
});

test('permite carta activa y bloquea lectura de PII', async () => {
  const products = await assertSucceeds(
    getDocs(query(collection(db, 'products'), where('active', '==', true)))
  );
  assert.equal(products.size, 6);
  await assertFails(getDoc(doc(db, 'orders', orderId)));
  await assertFails(getDoc(doc(db, 'reservations', slotKey)));
});

test('confirma stock y pedido una sola vez en una transacción', async () => {
  await assertSucceeds(commitValidOrder());
  const coca = await assertSucceeds(getDoc(doc(db, 'products', 'coca_tomate')));
  assert.equal(coca.data().stock, 19);
  await assertFails(commitValidOrder());
  const afterReplay = await assertSucceeds(getDoc(doc(db, 'products', 'coca_tomate')));
  assert.equal(afterReplay.data().stock, 19);
});

test('diagnostica el límite de reglas según el tamaño del carrito', async () => {
  const ids = INITIAL_PRODUCTS.map(product => product.id);
  const results = [];

  for (let size = 1; size <= ids.length; size += 1) {
    await environment.clearFirestore();
    await seedData();
    const id = `diag${size}123456789012345`;
    try {
      await commitProducts(ids.slice(0, size), id);
      results.push({ size, allowed: true });
    } catch (error) {
      results.push({ size, allowed: false, code: error.code });
    }
  }

  console.log('order-rule-size-diagnostics', JSON.stringify(results));
  assert.equal(results[0].allowed, true);
});

test('rechaza aumento, stock negativo y descenso sin pedido asociado', async () => {
  const cocaRef = doc(db, 'products', 'coca_tomate');
  await assertFails(updateDoc(cocaRef, { stock: 21, updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(cocaRef, {
    stock: -1,
    lastOrderId: 'fake1234567890123456',
    updatedAt: serverTimestamp()
  }));
  await assertFails(updateDoc(cocaRef, {
    stock: 19,
    lastOrderId: 'fake1234567890123456',
    updatedAt: serverTimestamp()
  }));
});

test('rechaza precio falsificado, esquema extra y contenido sobredimensionado', async () => {
  const spoofed = validOrderData('spoof123456789012345');
  spoofed.items[0].unitPrice = 0.01;
  spoofed.items[0].subtotal = 0.01;
  spoofed.total = 1.81;
  spoofed.customerName = 'A'.repeat(1000);
  spoofed.extraData = 'no permitido';
  await assertFails(setDoc(doc(db, 'orders', spoofed.id), spoofed));
  await assertFails(updateDoc(doc(db, 'products', 'cafe'), { price: 0.01 }));
});

test('reserva un slot sin exponer PII y rechaza el duplicado', async () => {
  const reservation = {
    id: slotKey,
    tableId: 'T1',
    customerName: 'Ana',
    customerPhone: '600000000',
    date: '2026-08-10',
    time: '10:30',
    people: 2,
    status: 'active',
    slotKey,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  const slot = {
    id: slotKey,
    tableId: 'T1',
    date: '2026-08-10',
    time: '10:30',
    status: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  const reserve = () => runTransaction(db, async transaction => {
    transaction.set(doc(db, 'reservations', slotKey), reservation);
    transaction.set(doc(db, 'reservationSlots', slotKey), slot);
  });

  await assertSucceeds(reserve());
  await assertSucceeds(getDoc(doc(db, 'reservationSlots', slotKey)));
  await assertFails(getDoc(doc(db, 'reservations', slotKey)));
  await assertFails(reserve());
});
