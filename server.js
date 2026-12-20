
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import Razorpay from 'razorpay';
import crypto from 'crypto';

import {
  initializeApp,
  cert,
  getApps
} from 'firebase-admin/app';

import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// Firebase Admin Configuration
const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)
  : null;

if (serviceAccount && !getApps().length) {
  initializeApp({
    credential: cert(serviceAccount)
  });
}

const adminDb = serviceAccount ? getFirestore() : null;

// Razorpay Configuration
const keyId = process.env.RAZORPAY_KEY_ID;
const keySecret = process.env.RAZORPAY_KEY_SECRET;

const razorpay =
  keyId && keySecret
    ? new Razorpay({
        key_id: keyId,
        key_secret: keySecret
      })
    : null;

// Health Check
app.get('/health', (_, res) => {
  res.json({
    ok: true,
    service: 'AquaPure payment API'
  });
});

// Create Razorpay Order
app.post('/api/payments/create-order', async (req, res) => {
  try {
    if (!razorpay) {
      return res.status(503).json({
        error: 'Configure Razorpay test credentials on the backend.'
      });
    }

    const amount = Math.round(Number(req.body.amount) * 100);

    if (!Number.isFinite(amount) || amount < 100) {
      return res.status(400).json({
        error: 'Invalid amount. Minimum ₹1.'
      });
    }

    const order = await razorpay.orders.create({
      amount,
      currency: 'INR',
      receipt: `aqp_${Date.now()}`,
      notes: {
        app: 'AquaPure'
      }
    });

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId
    });

  } catch (e) {
    console.error('RAZORPAY CREATE ORDER ERROR:', e);

    res.status(500).json({
      error: e.message || String(e)
    });
  }
});

// Verify Razorpay Payment
app.post('/api/payments/verify', async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    } = req.body;

    const expected = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const received = String(razorpay_signature || '');

    const isValid =
      expected.length === received.length &&
      crypto.timingSafeEqual(
        Buffer.from(expected),
        Buffer.from(received)
      );

    if (!isValid) {
      return res.status(400).json({
        verified: false,
        error: 'Payment signature verification failed'
      });
    }

    res.json({
      verified: true,
      paymentId: razorpay_payment_id
    });

  } catch (e) {
    console.error('PAYMENT VERIFICATION ERROR:', e);

    res.status(500).json({
      verified: false,
      error: e.message
    });
  }
});

// Send Push Notifications
app.post('/api/notifications/send', async (req, res) => {
  try {
    if (!serviceAccount) {
      return res.status(503).json({
        error: 'Configure Firebase Admin service account.'
      });
    }

    const token = (req.headers.authorization || '')
      .replace('Bearer ', '');

    const decoded = await getAuth().verifyIdToken(token);

    const adminDoc = await adminDb
      .collection('users')
      .doc(decoded.uid)
      .get();

    if (!adminDoc.exists || adminDoc.data().role !== 'admin') {
      return res.status(403).json({
        error: 'Admin access required'
      });
    }

    const { userId, title, body } = req.body;

    const target = await adminDb
      .collection('users')
      .doc(userId)
      .get();

    const fcmToken = target.data()?.fcmToken;

    if (!fcmToken) {
      return res.status(404).json({
        error: 'User has no registered FCM token'
      });
    }

    const messageId = await getMessaging().send({
      token: fcmToken,
      notification: {
        title,
        body
      },
      data: {
        screen: 'Orders'
      }
    });

    res.json({
      sent: true,
      messageId
    });

  } catch (e) {
    console.error('NOTIFICATION ERROR:', e);

    res.status(500).json({
      error: e.message
    });
  }
});

// Start Server
const PORT = process.env.PORT || 4000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`AquaPure API running on ${PORT}`);
});
