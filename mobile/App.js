import React, { useEffect, useMemo, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Modal,
  Image
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { WebView } from 'react-native-webview';

import {
  registerPushNotifications,
  listenForForegroundMessages
} from './src/services/notifications';

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';

import {
  collection,
  doc,
  getDocs,
  writeBatch,
  updateDoc,
  onSnapshot,
  query,
  where
} from 'firebase/firestore';

import { auth, db } from './src/services/firebase';
import { products as seedProducts } from './src/data';
import { saveUser, placeOrder, bookService } from './src/services/store';

const C = {
  navy: '#12345A',
  blue: '#1677C8',
  pale: '#EAF5FF',
  bg: '#F5F8FC',
  ink: '#172B42',
  muted: '#66788A',
  white: '#FFFFFF',
  green: '#16845B',
  line: '#DCE5EF'
};

const s = StyleSheet.create({
  app: { flex: 1, backgroundColor: C.bg },
  center: {
    flex: 1,
    backgroundColor: C.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22
  },
  top: {
    padding: 16,
    backgroundColor: C.white,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: C.line
  },
  brand: { fontSize: 34, fontWeight: '900', color: C.navy },
  brandSmall: { fontSize: 23, fontWeight: '900', color: C.navy },
  subtitle: { color: C.muted, marginTop: 6, marginBottom: 16 },
  panel: {
    backgroundColor: C.white,
    padding: 20,
    borderRadius: 18,
    width: '100%',
    gap: 12
  },
  heading: {
    fontSize: 23,
    fontWeight: '800',
    color: C.navy,
    marginBottom: 14
  },
  label: { fontWeight: '700', color: C.ink, marginTop: 12, marginBottom: 6 },
  input: {
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 11,
    padding: 13,
    marginVertical: 6,
    color: C.ink
  },
  btn: {
    backgroundColor: C.blue,
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4
  },
  soft: { backgroundColor: C.pale },
  danger: { backgroundColor: '#B93838' },
  btnText: { color: C.white, fontWeight: '800' },
  row: { flexDirection: 'row', gap: 8 },
  note: { color: C.muted, textAlign: 'center', marginTop: 16 },
  cartIcon: { fontSize: 18, color: C.navy, fontWeight: '800' },
  hero: { backgroundColor: C.navy, padding: 22, borderRadius: 18, marginBottom: 14 },
  heroEyebrow: {
    color: '#A9D7FF',
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1
  },
  heroTitle: {
    color: C.white,
    fontSize: 27,
    fontWeight: '900',
    marginVertical: 8
  },
  heroText: { color: '#D6E8F8', lineHeight: 20 },
  chip: {
    paddingVertical: 9,
    paddingHorizontal: 13,
    backgroundColor: C.white,
    borderRadius: 30,
    marginRight: 8,
    marginVertical: 4,
    borderWidth: 1,
    borderColor: C.line,
    alignSelf: 'flex-start'
  },
  chipActive: { backgroundColor: C.blue, borderColor: C.blue },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  product: {
    width: '48%',
    backgroundColor: C.white,
    borderRadius: 14,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: C.line
  },
  productArt: {
    height: 90,
    backgroundColor: C.pale,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8
  },
  productArtLarge: {
    height: 150,
    backgroundColor: C.pale,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12
  },
  productName: { fontWeight: '800', color: C.ink, marginBottom: 4 },
  muted: { color: C.muted, fontSize: 12, marginBottom: 5 },
  price: { fontWeight: '900', color: C.blue, fontSize: 17, marginVertical: 7 },
  bottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: C.white,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 15,
    borderTopWidth: 1,
    borderColor: C.line
  },
  navItem: { paddingHorizontal: 4 },
  listItem: {
    backgroundColor: C.white,
    padding: 12,
    borderRadius: 12,
    marginVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7
  },
  card: {
    backgroundColor: C.white,
    padding: 15,
    borderRadius: 14,
    marginVertical: 7,
    borderWidth: 1,
    borderColor: C.line
  },
  total: { fontSize: 20, fontWeight: '900', color: C.navy, marginVertical: 12 },
  modalBg: { flex: 1, backgroundColor: '#0008', justifyContent: 'flex-end' },
  modal: {
    backgroundColor: C.white,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    minHeight: '60%'
  },
  body: { color: C.ink, lineHeight: 21, marginVertical: 12 }
});

const Btn = ({ title, onPress, kind = 'primary', disabled = false }) => (
  <TouchableOpacity
    disabled={disabled}
    onPress={onPress}
    style={[
      s.btn,
      kind === 'soft' && s.soft,
      kind === 'danger' && s.danger,
      disabled && { opacity: 0.5 }
    ]}
  >
    <Text style={[s.btnText, kind === 'soft' && { color: C.blue }]}>
      {title}
    </Text>
  </TouchableOpacity>
);

const Field = ({ value, onChangeText, placeholder, secureTextEntry, keyboardType }) => (
  <TextInput
    value={value}
    onChangeText={onChangeText}
    placeholder={placeholder}
    secureTextEntry={secureTextEntry}
    keyboardType={keyboardType}
    style={s.input}
    placeholderTextColor="#8A9AAC"
  />
);

export default function App() {
  const [user, setUser] = useState(auth.currentUser);
  const [profile, setProfile] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [tab, setTab] = useState('Home');
  const [cart, setCart] = useState([]);
  const [busy, setBusy] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [role, setRole] = useState('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [selected, setSelected] = useState(null);
  const [address, setAddress] = useState('');
  const [serviceIssue, setServiceIssue] = useState('Installation');
  const [dealerUsers, setDealerUsers] = useState([]);
  const [services, setServices] = useState([]);
  const [mapVisible, setMapVisible] = useState(false);
  const [paymentData, setPaymentData] = useState(null);
  const [paymentVisible, setPaymentVisible] = useState(false);

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  useEffect(() => {
  
  // Remove duplicate Firestore documents for the 50 known seed product IDs.
  // Keeps one document per product ID, preferring a document that already has an imageUrl.
  async function removeDuplicateProducts() {
    Alert.alert(
      'Remove duplicate products?',
      'This will keep one Firestore document for each known AquaPure product ID and delete only duplicate product documents. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          style: 'destructive',
          onPress: async () => {
            try {
              setBusy(true);

              const snap = await getDocs(collection(db, 'products'));
              const knownIds = new Set(seedProducts.map(p => p.id));
              const groups = new Map();

              snap.docs.forEach(productDoc => {
                const data = productDoc.data();
                const productId = data.id;

                if (!knownIds.has(productId)) return;

                if (!groups.has(productId)) groups.set(productId, []);
                groups.get(productId).push(productDoc);
              });

              const missingIds = seedProducts
                .map(p => p.id)
                .filter(id => !groups.has(id));

              const duplicateGroups = [...groups.entries()]
                .filter(([, docs]) => docs.length > 1);

              const duplicateCount = duplicateGroups.reduce(
                (sum, [, docs]) => sum + docs.length - 1,
                0
              );

              if (duplicateCount === 0) {
                Alert.alert(
                  'No duplicates found',
                  `Known products found: ${groups.size}. Missing known products: ${missingIds.length}. No documents were deleted.`
                );
                return;
              }

              // Firestore batch limit is 500 operations. This cleanup should
              // remove at most 200 duplicates from a 250-document / 50-product catalog.
              const batch = writeBatch(db);
              let deleted = 0;

              duplicateGroups.forEach(([, docs]) => {
                const sorted = [...docs].sort((a, b) => {
                  const aHasImage = Boolean(a.data().imageUrl);
                  const bHasImage = Boolean(b.data().imageUrl);
                  if (aHasImage !== bHasImage) return aHasImage ? -1 : 1;
                  return a.id.localeCompare(b.id);
                });

                // Keep the first document (prefer one with an image URL).
                sorted.slice(1).forEach(duplicateDoc => {
                  batch.delete(doc(db, 'products', duplicateDoc.id));
                  deleted += 1;
                });
              });

              await batch.commit();

              Alert.alert(
                'Duplicate cleanup complete',
                `${deleted} duplicate documents deleted. ${groups.size} unique known product IDs remain. Missing known product IDs: ${missingIds.length}.`
              );
            } catch (e) {
              Alert.alert('Cleanup error', e.message);
            } finally {
              setBusy(false);
            }
          }
        }
      ]
    );
  }

  if (!user) {
      setProfile(null);
      return;
    }

    return onSnapshot(doc(db, 'users', user.uid), d => {
      setProfile(d.exists() ? d.data() : null);
    });
  }, [user]);

  useEffect(() => {
    if (!user) return;

    registerPushNotifications(user.uid).catch(() => {});
    return listenForForegroundMessages(msg => Alert.alert(msg.title, msg.body));
  }, [user]);

  useEffect(() => {
    return onSnapshot(
      query(collection(db, 'products'), where('active', '==', true)),
      snap => {
        const p = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        setProducts(p.length ? p : seedProducts);
      },
      () => setProducts(seedProducts)
    );
  }, []);

  useEffect(() => {
    if (!user) return;

    return onSnapshot(
      query(collection(db, 'orders'), where('customerId', '==', user.uid)),
      snap => setOrders(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );
  }, [user]);

  useEffect(() => {
    if (profile?.role !== 'admin') return;

    const a = onSnapshot(collection(db, 'users'), snap => {
      setDealerUsers(
        snap.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .filter(x => x.role === 'dealer')
      );
    });

    const b = onSnapshot(collection(db, 'serviceRequests'), snap => {
      setServices(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    return () => {
      a();
      b();
    };
  }, [profile]);

  const cats = [
    'All',
    'Water Purifiers',
    'Water Dispensers',
    'Pumps',
    'Filters',
    'Spare Parts'
  ];

  const shown = useMemo(
    () =>
      products.filter(
        p =>
          (category === 'All' || p.category === category) &&
          p.name.toLowerCase().includes(search.toLowerCase())
      ),
    [products, category, search]
  );

  const total = cart.reduce(
    (a, p) =>
      a +
      (profile?.role === 'dealer'
        ? Number(p.dealerPrice || p.retailPrice)
        : Number(p.retailPrice)) *
        p.qty,
    0
  );

  async function submitAuth() {
    try {
      setBusy(true);

      let cred;

      if (authMode === 'register') {
        cred = await createUserWithEmailAndPassword(auth, email.trim(), password);

        await saveUser(cred.user.uid, {
          name,
          email: email.trim(),
          role,
          approved: role !== 'dealer'
        });
      } else {
        cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (e) {
      Alert.alert('Account error', e.message);
    } finally {
      setBusy(false);
    }
  }

  async function checkout() {
    if (!cart.length) return Alert.alert('Cart is empty');

    if (!address.trim()) {
      return Alert.alert('Delivery address', 'Please enter a delivery address.');
    }

    try {
      setBusy(true);

      const base = process.env.EXPO_PUBLIC_API_BASE_URL;

      const response = await fetch(`${base}/api/payments/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: total })
      });

      const data = await response.json();

      console.log('PAYMENT API:', response.status, data);

      if (!response.ok) {
        throw new Error(data.error || 'Unable to start Razorpay checkout');
      }

      setPaymentData({ ...data, cartSnapshot: cart, total, address });
      setPaymentVisible(true);
    } catch (e) {
      Alert.alert(
        'Payment setup',
        `${e.message}\n\nFor a physical Android device, set EXPO_PUBLIC_API_BASE_URL to your computer's LAN IP.`
      );
    } finally {
      setBusy(false);
    }
  }

  async function handlePaymentMessage(event) {
    try {
      const payload = JSON.parse(event.nativeEvent.data);

      if (payload.type === 'payment') {
        const base = process.env.EXPO_PUBLIC_API_BASE_URL;

        const r = await fetch(`${base}/api/payments/verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload.data)
        });

        const result = await r.json();

        if (!r.ok || !result.verified) {
          throw new Error(result.error || 'Payment verification failed');
        }

        const ref = await placeOrder({
          customerId: user.uid,
          customerName: profile?.name || user.email,
          role: profile?.role || 'customer',
          items: paymentData.cartSnapshot.map(p => ({
            productId: p.id,
            name: p.name,
            qty: p.qty,
            unitPrice:
              profile?.role === 'dealer' ? p.dealerPrice : p.retailPrice
          })),
          total: paymentData.total,
          address: paymentData.address,
          paymentMethod: 'Razorpay Test Mode',
          paymentStatus: 'Paid',
          razorpayPaymentId: result.paymentId
        });

        setPaymentVisible(false);
        setPaymentData(null);
        setCart([]);
        setTab('Orders');

        Alert.alert('Payment successful', `Order ID: ${ref.id}`);
      } else if (payload.type === 'failed') {
        throw new Error(payload.message || 'Payment failed');
      }
    } catch (e) {
      Alert.alert('Payment status', e.message);
    }
  }

  async function service() {
    if (!address.trim()) {
      return Alert.alert('Address required', 'Enter your service address first.');
    }

    try {
      await bookService({
        userId: user.uid,
        name: profile?.name || user.email,
        issue: serviceIssue,
        address
      });

      Alert.alert('Request submitted', 'Your service request has been sent.');
      setTab('Home');
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  }

  // Update images on existing Firestore products.
  // This does not create new product documents.
  async function updateProductImages() {
    try {
      setBusy(true);

      const snap = await getDocs(collection(db, 'products'));

      if (snap.empty) {
        Alert.alert('No products', 'Products not found in Firestore.');
        return;
      }

      const imageUrls = {
        ro: 'https://res.cloudinary.com/ptxdive3/image/upload/v1797750730/01_ro_purifier.jpg',
        uv: 'https://res.cloudinary.com/ptxdive3/image/upload/v1797750730/02_uv_purifier.jpg',
        dispenser: 'https://res.cloudinary.com/ptxdive3/image/upload/v1797750730/03_water_dispenser.jpg',
        pump: 'https://res.cloudinary.com/ptxdive3/image/upload/v1797750730/04_booster_pump.jpg',
        filter: 'https://res.cloudinary.com/ptxdive3/image/upload/v1797750730/05_water_filter_cartridge.jpg',
        spare: 'https://res.cloudinary.com/ptxdive3/image/upload/v1797750730/06_spare_parts.jpg',
        membrane: 'https://res.cloudinary.com/ptxdive3/image/upload/v1797750731/07_ro_membrane.jpg',
        sediment: 'https://res.cloudinary.com/ptxdive3/image/upload/v1797750731/08_sediment_filter.jpg',
        carbon: 'https://res.cloudinary.com/ptxdive3/image/upload/v1797750731/09_carbon_filter.jpg',
        uf: 'https://res.cloudinary.com/ptxdive3/image/upload/v1797750731/10_uf_membrane_filter.jpg'
      };

      function getProductImage(product) {
        const name = (product.name || '').toLowerCase();
        const category = product.category || '';

        if (name.includes('uv')) return imageUrls.uv;

        if (category === 'Water Purifiers') return imageUrls.ro;

        if (category === 'Water Dispensers') return imageUrls.dispenser;

        if (category === 'Pumps') return imageUrls.pump;

        if (category === 'Filters') {
          if (name.includes('ro membrane')) return imageUrls.membrane;
          if (name.includes('sediment')) return imageUrls.sediment;
          if (name.includes('carbon')) return imageUrls.carbon;
          if (name.includes('uf')) return imageUrls.uf;

          return imageUrls.filter;
        }

        if (category === 'Spare Parts') return imageUrls.spare;

        return imageUrls.ro;
      }

      // Firestore batches support up to 500 writes.
      // The catalog contains 50 products, so one batch is sufficient.
      const batch = writeBatch(db);

      snap.docs.forEach(productDoc => {
        const product = productDoc.data();

        batch.update(
          doc(db, 'products', productDoc.id),
          {
            imageUrl: getProductImage(product)
          }
        );
      });

      await batch.commit();

      Alert.alert(
        'Images updated successfully!',
        `${snap.size} product images updated in Firestore.`
      );
    } catch (e) {
      Alert.alert('Image update error', e.message);
    } finally {
      setBusy(false);
    }
  }


  // Remove duplicate Firestore documents for the 50 known seed product IDs.
  // Keeps one document per product ID, preferring a document that already has an imageUrl.
  async function removeDuplicateProducts() {
    Alert.alert(
      'Remove duplicate products?',
      'This will keep one Firestore document for each known AquaPure product ID and delete only duplicate product documents. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          style: 'destructive',
          onPress: async () => {
            try {
              setBusy(true);

              const snap = await getDocs(collection(db, 'products'));
              const knownIds = new Set(seedProducts.map(p => p.id));
              const groups = new Map();

              snap.docs.forEach(productDoc => {
                const data = productDoc.data();
                const productId = data.id;

                if (!knownIds.has(productId)) return;

                if (!groups.has(productId)) groups.set(productId, []);
                groups.get(productId).push(productDoc);
              });

              const missingIds = seedProducts
                .map(p => p.id)
                .filter(id => !groups.has(id));

              const duplicateGroups = [...groups.entries()]
                .filter(([, docs]) => docs.length > 1);

              const duplicateCount = duplicateGroups.reduce(
                (sum, [, docs]) => sum + docs.length - 1,
                0
              );

              if (duplicateCount === 0) {
                Alert.alert(
                  'No duplicates found',
                  `Known products found: ${groups.size}. Missing known products: ${missingIds.length}. No documents were deleted.`
                );
                return;
              }

              // Firestore batch limit is 500 operations. This cleanup should
              // remove at most 200 duplicates from a 250-document / 50-product catalog.
              const batch = writeBatch(db);
              let deleted = 0;

              duplicateGroups.forEach(([, docs]) => {
                const sorted = [...docs].sort((a, b) => {
                  const aHasImage = Boolean(a.data().imageUrl);
                  const bHasImage = Boolean(b.data().imageUrl);
                  if (aHasImage !== bHasImage) return aHasImage ? -1 : 1;
                  return a.id.localeCompare(b.id);
                });

                // Keep the first document (prefer one with an image URL).
                sorted.slice(1).forEach(duplicateDoc => {
                  batch.delete(doc(db, 'products', duplicateDoc.id));
                  deleted += 1;
                });
              });

              await batch.commit();

              Alert.alert(
                'Duplicate cleanup complete',
                `${deleted} duplicate documents deleted. ${groups.size} unique known product IDs remain. Missing known product IDs: ${missingIds.length}.`
              );
            } catch (e) {
              Alert.alert('Cleanup error', e.message);
            } finally {
              setBusy(false);
            }
          }
        }
      ]
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={s.center}>
        <StatusBar style="dark" />
        <Text style={s.brand}>AquaPure</Text>
        <Text style={s.subtitle}>Pure water. Better living.</Text>

        <View style={s.panel}>
          <Text style={s.heading}>
            {authMode === 'login' ? 'Welcome back' : 'Create account'}
          </Text>

          {authMode === 'register' && (
            <>
              <Field value={name} onChangeText={setName} placeholder="Full name" />

              <Text style={s.label}>Account type: customer / dealer</Text>

              <View style={s.row}>
                <Btn
                  title="Customer"
                  kind={role === 'customer' ? 'primary' : 'soft'}
                  onPress={() => setRole('customer')}
                />
                <Btn
                  title="Dealer"
                  kind={role === 'dealer' ? 'primary' : 'soft'}
                  onPress={() => setRole('dealer')}
                />
              </View>
            </>
          )}

          <Field
            value={email}
            onChangeText={setEmail}
            placeholder="Email address"
            keyboardType="email-address"
          />

          <Field
            value={password}
            onChangeText={setPassword}
            placeholder="Password (6+ characters)"
            secureTextEntry
          />

          <Btn
            title={
              busy
                ? 'Please wait...'
                : authMode === 'login'
                ? 'Sign in'
                : 'Create account'
            }
            onPress={submitAuth}
            disabled={busy}
          />

          <Btn
            title={
              authMode === 'login'
                ? 'New here? Create account'
                : 'Already registered? Sign in'
            }
            kind="soft"
            onPress={() =>
              setAuthMode(authMode === 'login' ? 'register' : 'login')
            }
          />
        </View>

        <Text style={s.note}>
          Dealer accounts require admin approval before wholesale ordering.
        </Text>
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={s.center}>
        <ActivityIndicator color={C.blue} />
        <Text>Loading your profileâ€¦</Text>
      </SafeAreaView>
    );
  }

  if (profile.role === 'dealer' && !profile.approved) {
    return (
      <SafeAreaView style={s.center}>
        <Text style={s.brand}>AquaPure</Text>
        <Text style={s.heading}>Dealer approval pending</Text>
        <Text style={s.subtitle}>
          Your account will show wholesale prices after admin approval.
        </Text>
        <Btn title="Sign out" kind="soft" onPress={() => signOut(auth)} />
      </SafeAreaView>
    );
  }

  const add = p =>
    setCart(old => {
      const f = old.find(x => x.id === p.id);

      return f
        ? old.map(x =>
            x.id === p.id ? { ...x, qty: x.qty + 1 } : x
          )
        : [...old, { ...p, qty: 1 }];
    });

  const productCard = p => (
    <TouchableOpacity
      key={p.id}
      style={s.product}
      onPress={() => setSelected(p)}
    >
      <View style={s.productArt}>
        {p.imageUrl ? (
          <Image
            source={{ uri: p.imageUrl }}
            style={{ width: '100%', height: '100%', borderRadius: 10 }}
            resizeMode="cover"
          />
        ) : (
          <Text style={{ fontSize: 30 }}>ðŸ’§</Text>
        )}
      </View>

      <Text style={s.productName}>{p.name}</Text>
      <Text style={s.muted}>{p.category}</Text>

      <Text style={s.price}>
        â‚¹{profile.role === 'dealer' ? p.dealerPrice : p.retailPrice}
      </Text>

      <Btn title="Add to cart" onPress={() => add(p)} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={s.app}>
      <StatusBar style="dark" />

      <View style={s.top}>
        <View>
          <Text style={s.brandSmall}>AquaPure</Text>
          <Text style={s.muted}>Hello, {profile.name || user.email}</Text>
        </View>

        <TouchableOpacity onPress={() => setTab('Cart')}>
          <Text style={s.cartIcon}>
            ðŸ›’ {cart.reduce((a, p) => a + p.qty, 0)}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 95 }}>
        {tab === 'Home' && (
          <>
            <View style={s.hero}>
              <Text style={s.heroEyebrow}>WATER CARE, MADE SIMPLE</Text>
              <Text style={s.heroTitle}>Pure water for every home.</Text>
              <Text style={s.heroText}>
                Explore trusted purification, filtration and service essentials.
              </Text>
            </View>

            <Field
              value={search}
              onChangeText={setSearch}
              placeholder="Search productsâ€¦"
            />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginVertical: 12 }}
            >
              {cats.map(c => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setCategory(c)}
                  style={[s.chip, category === c && s.chipActive]}
                >
                  <Text style={{ color: category === c ? C.white : C.ink }}>
                    {c}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={s.grid}>{shown.map(productCard)}</View>
          </>
        )}

        {tab === 'Cart' && (
          <>
            <Text style={s.heading}>Your cart</Text>

            {cart.map(p => (
              <View key={p.id} style={s.listItem}>
                <View style={{ flex: 1 }}>
                  <Text style={s.productName}>{p.name}</Text>
                  <Text style={s.muted}>Qty: {p.qty}</Text>
                </View>

                <Text style={s.price}>
                  â‚¹
                  {(profile.role === 'dealer' ? p.dealerPrice : p.retailPrice) *
                    p.qty}
                </Text>

                <Btn title="+" onPress={() => add(p)} />

                <Btn
                  title="âˆ’"
                  kind="soft"
                  onPress={() =>
                    setCart(c =>
                      c
                        .map(x =>
                          x.id === p.id ? { ...x, qty: x.qty - 1 } : x
                        )
                        .filter(x => x.qty > 0)
                    )
                  }
                />
              </View>
            ))}

            <Text style={s.heading}>Delivery address</Text>

            <Field
              value={address}
              onChangeText={setAddress}
              placeholder="Enter full delivery address"
            />

            <Btn
              title="Choose address on map (OpenStreetMap)"
              kind="soft"
              onPress={() => setMapVisible(true)}
            />

            <Text style={s.total}>Total: â‚¹{total}</Text>

            <Btn
              title={busy ? 'Processingâ€¦' : 'Place order (test flow)'}
              onPress={checkout}
              disabled={busy || !cart.length}
            />
          </>
        )}

        {tab === 'Orders' && (
          <>
            <Text style={s.heading}>Order history</Text>

            {orders.length ? (
              orders.map(o => (
                <View key={o.id} style={s.card}>
                  <Text style={s.productName}>
                    Order #{o.id.slice(0, 9)}
                  </Text>
                  <Text style={s.muted}>
                    {o.items?.length || 0} items Â· â‚¹{o.total}
                  </Text>
                  <Text style={s.price}>
                    {o.status} Â· {o.paymentStatus}
                  </Text>
                </View>
              ))
            ) : (
              <Text style={s.muted}>Your orders will appear here.</Text>
            )}
          </>
        )}

        {tab === 'Service' && (
          <>
            <Text style={s.heading}>Book a service</Text>
            <Text style={s.label}>Service type</Text>

            {['Installation', 'Repair', 'Maintenance', 'Filter replacement'].map(x => (
              <TouchableOpacity
                key={x}
                style={[s.chip, serviceIssue === x && s.chipActive]}
                onPress={() => setServiceIssue(x)}
              >
                <Text style={{ color: serviceIssue === x ? C.white : C.ink }}>
                  {x}
                </Text>
              </TouchableOpacity>
            ))}

            <Field
              value={address}
              onChangeText={setAddress}
              placeholder="Service address"
            />

            <Btn title="Submit service request" onPress={service} />
          </>
        )}

        {tab === 'Profile' && (
          <>
            <Text style={s.heading}>My profile</Text>

            <View style={s.card}>
              <Text style={s.productName}>
                {profile.name || 'AquaPure user'}
              </Text>
              <Text style={s.muted}>{user.email}</Text>
              <Text style={s.muted}>Role: {profile.role}</Text>
            </View>

            <Btn
              title="Sign out"
              kind="soft"
              onPress={() => signOut(auth)}
            />

            {profile.role === 'admin' && (
              <>
                <Text style={s.heading}>Admin tools</Text>

                <Btn
                  title={busy ? 'Updating images...' : 'Update 50 product images'}
                  onPress={updateProductImages}
                  disabled={busy}
                />                <Btn
                  title={busy ? 'Please wait...' : 'Remove duplicate products'}
                  onPress={removeDuplicateProducts}
                  disabled={busy}
                  kind="danger"
                />

                <Text style={s.label}>Dealer applications</Text>

                {dealerUsers.map(d => (
                  <View key={d.id} style={s.listItem}>
                    <Text style={{ flex: 1 }}>
                      {d.name || d.email} Â· {d.approved ? 'Approved' : 'Pending'}
                    </Text>

                    <Btn
                      title="Approve"
                      onPress={() =>
                        updateDoc(doc(db, 'users', d.id), { approved: true })
                      }
                    />
                  </View>
                ))}

                <Text style={s.label}>Service desk</Text>

                {services.map(x => (
                  <View key={x.id} style={s.listItem}>
                    <Text style={{ flex: 1 }}>
                      {x.issue} Â· {x.status}
                    </Text>

                    <Btn
                      title="Complete"
                      onPress={() =>
                        updateDoc(doc(db, 'serviceRequests', x.id), {
                          status: 'Completed'
                        })
                      }
                    />
                  </View>
                ))}
              </>
            )}
          </>
        )}
      </ScrollView>

      <View style={s.bottom}>
        {['Home', 'Cart', 'Orders', 'Service', 'Profile'].map(t => (
          <TouchableOpacity
            key={t}
            onPress={() => setTab(t)}
            style={s.navItem}
          >
            <Text
              style={{
                color: tab === t ? C.blue : C.muted,
                fontWeight: tab === t ? '800' : '500'
              }}
            >
              {t}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Modal
        visible={!!selected}
        transparent
        animationType="slide"
        onRequestClose={() => setSelected(null)}
      >
        <View style={s.modalBg}>
          <View style={s.modal}>
            <TouchableOpacity onPress={() => setSelected(null)}>
              <Text style={{ textAlign: 'right', fontSize: 20 }}>âœ•</Text>
            </TouchableOpacity>

            <View style={s.productArtLarge}>
              {selected?.imageUrl ? (
                <Image
                  source={{ uri: selected.imageUrl }}
                  style={{ width: '100%', height: '100%', borderRadius: 14 }}
                  resizeMode="contain"
                />
              ) : (
                <Text style={{ fontSize: 58 }}>ðŸ’§</Text>
              )}
            </View>

            <Text style={s.heading}>{selected?.name}</Text>
            <Text style={s.muted}>{selected?.category}</Text>

            <Text style={s.price}>
              â‚¹
              {profile.role === 'dealer'
                ? selected?.dealerPrice
                : selected?.retailPrice}
            </Text>

            <Text style={s.body}>{selected?.description}</Text>

            <Btn
              title="Add to cart"
              onPress={() => {
                add(selected);
                setSelected(null);
              }}
            />
          </View>
        </View>
      </Modal>

      <Modal
        visible={mapVisible}
        animationType="slide"
        onRequestClose={() => setMapVisible(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: C.white }}>
          <View
            style={{
              padding: 14,
              flexDirection: 'row',
              justifyContent: 'space-between'
            }}
          >
            <Text style={s.heading}>Choose delivery location</Text>
            <TouchableOpacity onPress={() => setMapVisible(false)}>
              <Text style={{ fontSize: 20 }}>âœ•</Text>
            </TouchableOpacity>
          </View>

          <WebView
            originWhitelist={['*']}
            javaScriptEnabled
            source={{
              html: `<!doctype html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<style>html,body,#map{height:100%;margin:0}</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
const map=L.map('map').setView([13.0827,80.2707],12);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{
attribution:'Â© OpenStreetMap'
}).addTo(map);
let marker;
map.on('click',e=>{
if(marker)map.removeLayer(marker);
marker=L.marker(e.latlng).addTo(map);
window.ReactNativeWebView.postMessage(JSON.stringify({
lat:e.latlng.lat,lng:e.latlng.lng
}));
});
</script>
</body>
</html>`
            }}
            onMessage={e => {
              const p = JSON.parse(e.nativeEvent.data);
              setAddress(
                `OpenStreetMap pin: ${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}`
              );
              setMapVisible(false);
            }}
          />

          <Text style={{ padding: 12, color: C.muted }}>
            Tap the map to select a delivery pin. Location defaults to Chennai;
            move the map to your delivery area.
          </Text>
        </SafeAreaView>
      </Modal>

      <Modal
        visible={paymentVisible}
        animationType="slide"
        onRequestClose={() => setPaymentVisible(false)}
      >
        <SafeAreaView style={{ flex: 1 }}>
          <View
            style={{
              padding: 12,
              flexDirection: 'row',
              justifyContent: 'space-between'
            }}
          >
            <Text style={s.heading}>Razorpay test checkout</Text>
            <TouchableOpacity onPress={() => setPaymentVisible(false)}>
              <Text style={{ fontSize: 20 }}>âœ•</Text>
            </TouchableOpacity>
          </View>

          {paymentData && (
            <WebView
              originWhitelist={['*']}
              javaScriptEnabled
              source={{
                html: `<!doctype html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1">
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
</head>
<body>
<p style="font-family:Arial;padding:20px">Opening secure Razorpay test checkoutâ€¦</p>
<script>
const options={
key:'${paymentData.keyId}',
amount:'${paymentData.amount}',
currency:'${paymentData.currency}',
name:'AquaPure',
description:'Water care products',
order_id:'${paymentData.orderId}',
handler:function(response){
window.ReactNativeWebView.postMessage(JSON.stringify({
type:'payment',data:response
}));
},
modal:{
ondismiss:function(){
window.ReactNativeWebView.postMessage(JSON.stringify({
type:'failed',message:'Checkout closed'
}));
}
}
};
const rzp=new Razorpay(options);
rzp.on('payment.failed',function(response){
window.ReactNativeWebView.postMessage(JSON.stringify({
type:'failed',message:response.error.description
}));
});
rzp.open();
</script>
</body>
</html>`
              }}
              onMessage={handlePaymentMessage}
            />
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
