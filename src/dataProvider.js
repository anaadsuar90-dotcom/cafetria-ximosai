import { isFirebaseConfigured } from './firebase.js';
import * as firebaseData from './firebaseData.js';
import * as sheetsData from './sheetsData.js';

const provider = sheetsData.isSheetsConfigured ? sheetsData : firebaseData;

export const dataSource = sheetsData.isSheetsConfigured ? 'google-sheets' : 'firebase';
export const isDataConfigured = sheetsData.isSheetsConfigured || isFirebaseConfigured;

export const commitOrder = provider.commitOrder;
export const createOrderId = provider.createOrderId;
export const createReservation = provider.createReservation;
export const subscribeProducts = provider.subscribeProducts;
export const subscribeReservationSlots = provider.subscribeReservationSlots;
export const subscribeTables = provider.subscribeTables;
