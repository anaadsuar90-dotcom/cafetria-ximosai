import { initializeApp } from 'firebase/app';
import {
  collection,
  doc,
  getDocs,
  getFirestore,
  query,
  serverTimestamp,
  where,
  writeBatch
} from 'firebase/firestore';
import { INITIAL_PRODUCTS, INITIAL_TABLES } from '../src/catalog.js';

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID
};

if (Object.values(firebaseConfig).some(value => !value)) {
  throw new Error('Faltan variables VITE_FIREBASE_* en .env.local');
}

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const [productSnapshot, tableSnapshot] = await Promise.all([
  getDocs(query(collection(db, 'products'), where('active', '==', true))),
  getDocs(query(collection(db, 'tables'), where('active', '==', true)))
]);

const existingProducts = new Set(productSnapshot.docs.map(document => document.id));
const existingTables = new Set(tableSnapshot.docs.map(document => document.id));
const missingProducts = INITIAL_PRODUCTS.filter(product => !existingProducts.has(product.id));
const missingTables = INITIAL_TABLES.filter(table => !existingTables.has(table.id));

if (!missingProducts.length && !missingTables.length) {
  console.log('Datos iniciales ya presentes; no se realizaron escrituras.');
  process.exit(0);
}

const batch = writeBatch(db);

for (const product of missingProducts) {
  batch.set(
    doc(db, 'products', product.id),
    {
      ...product,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }
  );
}

for (const table of missingTables) {
  batch.set(
    doc(db, 'tables', table.id),
    {
      ...table,
      updatedAt: serverTimestamp()
    }
  );
}

await batch.commit();
console.log(`Creados ${missingProducts.length} productos y ${missingTables.length} mesas.`);
process.exit(0);
