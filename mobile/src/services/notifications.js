import messaging from '@react-native-firebase/messaging';
import { PermissionsAndroid, Platform } from 'react-native';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

export async function registerPushNotifications(uid) {
  try {
    if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
      const permission = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
      );

      if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
        console.log('Notification permission denied');
        return null;
      }
    }

    await messaging().registerDeviceForRemoteMessages();

    const token = await messaging().getToken();

    await setDoc(
      doc(db, 'users', uid),
      {
        fcmToken: token,
        fcmTokenUpdatedAt: serverTimestamp()
      },
      { merge: true }
    );

    console.log('FCM token registered:', token);
    return token;
  } catch (error) {
    console.error('FCM registration failed:', error);
    return null;
  }
}

export function listenForForegroundMessages(onMessage) {
  return messaging().onMessage(async remoteMessage => {
    onMessage({
      title: remoteMessage.notification?.title || 'AquaPure',
      body: remoteMessage.notification?.body || ''
    });
  });
}
