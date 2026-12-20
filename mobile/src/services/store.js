import {
  collection,
  addDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  setDoc
} from 'firebase/firestore';

import { db } from './firebase';

export const saveUser = (uid, data) =>
  setDoc(
    doc(db, 'users', uid),
    {
      ...data,
      createdAt: serverTimestamp()
    },
    { merge: true }
  );

export const getUser = async uid =>
  (await getDoc(doc(db, 'users', uid))).data();

export const watchProducts = callback =>
  onSnapshot(
    query(
      collection(db, 'products'),
      where('active', '==', true)
    ),
    s => callback(
      s.docs.map(d => ({
        id: d.id,
        ...d.data()
      }))
    )
  );

export const watchOrders = (uid, callback, admin = false) =>
  onSnapshot(
    query(
      collection(db, 'orders'),
      ...(admin ? [] : [where('customerId', '==', uid)])
    ),
    s => callback(
      s.docs.map(d => ({
        id: d.id,
        ...d.data()
      }))
    )
  );

export const placeOrder = async data =>
  addDoc(
    collection(db, 'orders'),
    {
      ...data,
      status: 'Placed',
      paymentStatus: data.paymentStatus || 'Pending',
      createdAt: serverTimestamp()
    }
  );

export const bookService = async data =>
  addDoc(
    collection(db, 'serviceRequests'),
    {
      ...data,
      status: 'Pending',
      createdAt: serverTimestamp()
    }
  );

export const watchServices = callback =>
  onSnapshot(
    collection(db, 'serviceRequests'),
    s => callback(
      s.docs.map(d => ({
        id: d.id,
        ...d.data()
      }))
    )
  );

export const watchUsers = callback =>
  onSnapshot(
    collection(db, 'users'),
    s => callback(
      s.docs.map(d => ({
        id: d.id,
        ...d.data()
      }))
    )
  );

export const updateOrder = (id, status) =>
  setDoc(
    doc(db, 'orders', id),
    { status },
    { merge: true }
  );

export const approveDealer = (id, approved) =>
  setDoc(
    doc(db, 'users', id),
    { approved },
    { merge: true }
  );

export const updateService = (id, status) =>
  setDoc(
    doc(db, 'serviceRequests', id),
    { status },
    { merge: true }
  );