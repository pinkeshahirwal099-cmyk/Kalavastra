import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  DEFAULT_SETTINGS,
  firebaseConfig,
  isFirebaseConfigured,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
} from './config';
import type {
  CartItem,
  Category,
  CustomerAddress,
  Order,
  OrderStatus,
  OrderTracking,
  PaymentMethod,
  PaymentStatus,
  Product,
  StoreSettings,
} from './types';
import { calcDeliveryCharge, generateOrderId, sanitizeText } from './utils';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const app = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;
export const db = app ? getFirestore(app, firebaseConfig.firestoreDatabaseId) : null;
export const auth = app ? getAuth(app) : null;

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const user = auth?.currentUser ?? null;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: user?.uid,
      email: user?.email,
      emailVerified: user?.emailVerified,
      isAnonymous: user?.isAnonymous,
      tenantId: user?.tenantId,
      providerInfo:
        user?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;
export async function testConnection(): Promise<void> {
  if (!db || connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration (client is offline).');
    }
  }
}

export function subscribeAuth(callback: (user: User | null) => void): Unsubscribe {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export function isVerifiedAdminUser(user: User | null): boolean {
  if (!user) return false;
  return Boolean(user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase());
}

export async function signInOwnerWithGoogle(): Promise<User> {
  if (!auth) throw new Error('Firebase Auth is not initialized.');
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutFirebase(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

// ---------------- Settings ----------------
export function subscribeSettings(
  onData: (settings: StoreSettings) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db) {
    onData(DEFAULT_SETTINGS);
    return () => {};
  }
  const ref = doc(db, 'settings', 'main');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        const raw = snap.data() as Partial<StoreSettings>;
        const isOldBrand =
          !raw.brandName || raw.brandName === 'KalaVastra' || raw.brandName === 'कलावस्त्र';
        const isOldBrandHi =
          !raw.brandNameHi || raw.brandNameHi === 'कलावस्त्र' || raw.brandNameHi === 'KalaVastra';
        onData({
          ...DEFAULT_SETTINGS,
          ...raw,
          brandName: isOldBrand ? DEFAULT_SETTINGS.brandName : raw.brandName!,
          brandNameHi: isOldBrandHi ? DEFAULT_SETTINGS.brandNameHi : raw.brandNameHi!,
          shopPhone: raw.shopPhone === '9876543210' ? '' : raw.shopPhone || '',
          whatsappNumber: raw.whatsappNumber === '919876543210' ? '' : raw.whatsappNumber || '',
          shopAddress:
            !raw.shopAddress ||
            raw.shopAddress === 'Shop 12, Johari Bazaar Road, Jaipur, Rajasthan 302003'
              ? DEFAULT_SETTINGS.shopAddress
              : raw.shopAddress,
          upiId:
            !raw.upiId || raw.upiId === 'pinkesh@upi'
              ? DEFAULT_SETTINGS.upiId
              : raw.upiId,
          freeDeliveryAbove: raw.freeDeliveryAbove ?? DEFAULT_SETTINGS.freeDeliveryAbove,
        });
      } else {
        onData(DEFAULT_SETTINGS);
      }
    },
    (error) => {
      console.error('Settings listener error:', error);
      onData(DEFAULT_SETTINGS);
      onError?.(error);
    }
  );
}

export async function saveSettings(settings: Omit<StoreSettings, 'updatedAt'>): Promise<void> {
  if (!db) throw new Error('Firestore not initialized');
  const path = 'settings/main';
  try {
    const payload: Record<string, unknown> = {
      brandName: sanitizeText(settings.brandName, 60),
      brandNameHi: sanitizeText(settings.brandNameHi || '', 80),
      taglineEn: sanitizeText(settings.taglineEn, 140),
      taglineHi: sanitizeText(settings.taglineHi, 180),
      estLabelEn: sanitizeText(settings.estLabelEn || '', 60),
      estLabelHi: sanitizeText(settings.estLabelHi || '', 80),
      introImageUrl: (settings.introImageUrl || '').slice(0, 220000),
      introVideoUrl: (settings.introVideoUrl || '').trim().slice(0, 500),
      logoUrl: (settings.logoUrl || '').slice(0, 220000),
      upiId: sanitizeText(settings.upiId, 100),
      shopPhone: sanitizeText(settings.shopPhone, 20),
      whatsappNumber: sanitizeText(settings.whatsappNumber, 20),
      shopAddress: sanitizeText(settings.shopAddress, 300),
      deliveryCharge: Math.max(0, Math.round(Number(settings.deliveryCharge) || 0)),
      freeDeliveryAbove:
        settings.freeDeliveryAbove === null || settings.freeDeliveryAbove === undefined
          ? null
          : Math.max(0, Math.round(Number(settings.freeDeliveryAbove) || 0)),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'settings', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------------- Categories ----------------
export function subscribeCategories(
  onData: (categories: Category[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db) {
    onData(SEED_CATEGORIES);
    return () => {};
  }
  const q = query(collection(db, 'categories'), orderBy('order', 'asc'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const items: Category[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Category, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      console.error('Categories listener error:', error);
      onError?.(error);
    }
  );
}

export async function addCategory(input: { nameEn: string; nameHi: string; order: number }): Promise<string> {
  if (!db) throw new Error('Firestore not initialized');
  const id = `cat-${Date.now()}`;
  const path = `categories/${id}`;
  try {
    await setDoc(doc(db, 'categories', id), {
      nameEn: sanitizeText(input.nameEn, 60),
      nameHi: sanitizeText(input.nameHi, 80),
      order: Math.max(0, Math.round(input.order)),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCategory(
  id: string,
  input: { nameEn: string; nameHi: string; order: number }
): Promise<void> {
  if (!db) throw new Error('Firestore not initialized');
  const path = `categories/${id}`;
  try {
    await updateDoc(doc(db, 'categories', id), {
      nameEn: sanitizeText(input.nameEn, 60),
      nameHi: sanitizeText(input.nameHi, 80),
      order: Math.max(0, Math.round(input.order)),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCategory(id: string): Promise<void> {
  if (!db) throw new Error('Firestore not initialized');
  const path = `categories/${id}`;
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function swapCategoryOrder(a: Category, b: Category): Promise<void> {
  if (!db) throw new Error('Firestore not initialized');
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'categories', a.id), { order: b.order });
    batch.update(doc(db, 'categories', b.id), { order: a.order });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'categories');
  }
}

// ---------------- Products ----------------
export function subscribeProducts(
  includeInactive: boolean,
  onData: (products: Product[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db) {
    onData([]);
    return () => {};
  }
  const q = includeInactive
    ? query(collection(db, 'products'), limit(120))
    : query(collection(db, 'products'), where('active', '==', true), limit(120));

  return onSnapshot(
    q,
    (snap) => {
      const items: Product[] = snap.docs.map((d) => {
        const data = d.data() as Omit<Product, 'id'>;
        return {
          id: d.id,
          ...data,
          oldPrice: data.oldPrice ?? null,
        };
      });
      items.sort((a, b) => {
        const am = a.createdAt?.toMillis?.() ?? 0;
        const bm = b.createdAt?.toMillis?.() ?? 0;
        return bm - am;
      });
      onData(items);
    },
    (error) => {
      console.error('Products listener error:', error);
      onError?.(error);
    }
  );
}

export interface ProductInput {
  nameEn: string;
  nameHi: string;
  descriptionEn: string;
  descriptionHi: string;
  price: number;
  oldPrice: number | null;
  categoryId: string;
  sizes: string[];
  stock: number;
  images: string[];
  active: boolean;
}

export async function addProduct(input: ProductInput): Promise<string> {
  if (!db) throw new Error('Firestore not initialized');
  const id = `prod-${Date.now()}`;
  const path = `products/${id}`;
  try {
    const cleanOld =
      input.oldPrice !== null && Number.isFinite(input.oldPrice) && input.oldPrice > 0
        ? Math.round(input.oldPrice)
        : null;
    await setDoc(doc(db, 'products', id), {
      nameEn: sanitizeText(input.nameEn, 120),
      nameHi: sanitizeText(input.nameHi, 160),
      descriptionEn: sanitizeText(input.descriptionEn, 1200),
      descriptionHi: sanitizeText(input.descriptionHi, 1600),
      price: Math.max(1, Math.round(input.price)),
      oldPrice: cleanOld,
      categoryId: input.categoryId,
      sizes: input.sizes.slice(0, 20).map((s) => sanitizeText(s, 24)).filter(Boolean),
      stock: Math.max(0, Math.round(input.stock)),
      images: input.images.slice(0, 5),
      active: Boolean(input.active),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProduct(id: string, input: Partial<ProductInput>): Promise<void> {
  if (!db) throw new Error('Firestore not initialized');
  const path = `products/${id}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (input.nameEn !== undefined) payload.nameEn = sanitizeText(input.nameEn, 120);
    if (input.nameHi !== undefined) payload.nameHi = sanitizeText(input.nameHi, 160);
    if (input.descriptionEn !== undefined) payload.descriptionEn = sanitizeText(input.descriptionEn, 1200);
    if (input.descriptionHi !== undefined) payload.descriptionHi = sanitizeText(input.descriptionHi, 1600);
    if (input.price !== undefined) payload.price = Math.max(1, Math.round(input.price));
    if (input.oldPrice !== undefined) {
      payload.oldPrice =
        input.oldPrice !== null && Number.isFinite(input.oldPrice) && input.oldPrice > 0
          ? Math.round(input.oldPrice)
          : null;
    }
    if (input.categoryId !== undefined) payload.categoryId = input.categoryId;
    if (input.sizes !== undefined) {
      payload.sizes = input.sizes.slice(0, 20).map((s) => sanitizeText(s, 24)).filter(Boolean);
    }
    if (input.stock !== undefined) payload.stock = Math.max(0, Math.round(input.stock));
    if (input.images !== undefined) payload.images = input.images.slice(0, 5);
    if (input.active !== undefined) payload.active = Boolean(input.active);

    await updateDoc(doc(db, 'products', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProduct(id: string): Promise<void> {
  if (!db) throw new Error('Firestore not initialized');
  const path = `products/${id}`;
  try {
    await deleteDoc(doc(db, 'products', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------- Orders & Atomic Checkout ----------------
export interface PlaceOrderResult {
  ok: boolean;
  orderId?: string;
  total?: number;
  deliveryCharge?: number;
  itemsTotal?: number;
  shortItem?: {
    productId: string;
    nameEn: string;
    nameHi: string;
    available: number;
    unavailable?: boolean;
  };
}

export async function placeOrderTransaction(params: {
  customerName: string;
  phone: string;
  address: CustomerAddress;
  cart: CartItem[];
  paymentMethod: PaymentMethod;
  utr: string;
  settings: StoreSettings;
  orderId?: string;
}): Promise<PlaceOrderResult> {
  if (!db) throw new Error('Firestore not initialized');

  const orderId = params.orderId || generateOrderId();
  const cleanPhone = params.phone.trim();
  const trackingKey = `${orderId}_${cleanPhone}`;

  // Group quantities per product ID in case customer added multiple sizes of same product
  const requiredByProduct = new Map<string, number>();
  for (const item of params.cart) {
    requiredByProduct.set(item.productId, (requiredByProduct.get(item.productId) || 0) + item.qty);
  }

  let failingPath = `orders/${orderId}`;

  try {
    const result = await runTransaction(db, async (tx) => {
      const productSnaps = new Map<string, { prod: Product; persisted: boolean }>();
      for (const productId of requiredByProduct.keys()) {
        failingPath = `products/${productId}`;
        const snap = await tx.get(doc(db!, 'products', productId));
        if (!snap.exists()) {
          const seedFallback = SEED_PRODUCTS.find((p) => p.id === productId);
          if (seedFallback) {
            const needed = requiredByProduct.get(productId) || 0;
            if (seedFallback.stock < needed) {
              return {
                ok: false as const,
                shortItem: {
                  productId,
                  nameEn: seedFallback.nameEn,
                  nameHi: seedFallback.nameHi,
                  available: seedFallback.stock,
                },
              };
            }
            productSnaps.set(productId, {
              prod: { ...seedFallback, createdAt: null, updatedAt: null },
              persisted: false,
            });
            continue;
          }

          const item = params.cart.find((c) => c.productId === productId);
          return {
            ok: false as const,
            shortItem: {
              productId,
              nameEn: item?.nameEn || 'Item',
              nameHi: item?.nameHi || 'प्रोडक्ट',
              available: 0,
              unavailable: true,
            },
          };
        }
        const prod = { id: snap.id, ...(snap.data() as Omit<Product, 'id'>) };
        if (!prod.active) {
          return {
            ok: false as const,
            shortItem: {
              productId,
              nameEn: prod.nameEn,
              nameHi: prod.nameHi,
              available: 0,
              unavailable: true,
            },
          };
        }
        const needed = requiredByProduct.get(productId) || 0;
        if (prod.stock < needed) {
          return {
            ok: false as const,
            shortItem: {
              productId,
              nameEn: prod.nameEn,
              nameHi: prod.nameHi,
              available: prod.stock,
            },
          };
        }
        productSnaps.set(productId, { prod, persisted: true });
      }

      // Build authoritative order items & totals using server/seed prices
      const orderItems = params.cart.map((item) => {
        const live = productSnaps.get(item.productId)!.prod;
        return {
          productId: item.productId,
          nameEn: live.nameEn,
          nameHi: live.nameHi,
          size: item.size,
          qty: Math.max(1, Math.round(item.qty)),
          price: Math.round(live.price),
          image: live.images[0] || item.image || '',
        };
      });

      const itemsTotal = orderItems.reduce((sum, i) => sum + i.price * i.qty, 0);
      const deliveryCharge = calcDeliveryCharge(
        itemsTotal,
        params.settings.deliveryCharge,
        params.settings.freeDeliveryAbove
      );
      const total = itemsTotal + deliveryCharge;
      const itemsCount = orderItems.reduce((sum, i) => sum + i.qty, 0);

      // Deduct stock on each persisted Firestore product
      for (const [productId, needed] of requiredByProduct.entries()) {
        const entry = productSnaps.get(productId)!;
        if (!entry.persisted) continue;
        failingPath = `products/${productId}`;
        tx.update(doc(db!, 'products', productId), {
          stock: Math.max(0, Math.round(entry.prod.stock - needed)),
          updatedAt: serverTimestamp(),
        });
      }

      failingPath = `orders/${orderId}`;
      const paymentStatus: PaymentStatus =
        params.paymentMethod === 'cod' ? 'pay_on_delivery' : 'paid_pending_verification';

      // Create private order document (admin read-only)
      tx.set(doc(db!, 'orders', orderId), {
        orderId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        customerName: sanitizeText(params.customerName, 100),
        phone: cleanPhone,
        address: {
          line1: sanitizeText(params.address.line1, 240),
          area: sanitizeText(params.address.area || '', 160),
          city: sanitizeText(params.address.city, 80),
          pincode: params.address.pincode.trim(),
        },
        items: orderItems,
        itemsTotal,
        deliveryCharge,
        total,
        paymentMethod: params.paymentMethod,
        paymentStatus,
        utr: params.paymentMethod === 'online' ? params.utr.trim() : '',
        status: 'new',
        ownerNote: '',
        trackingKey,
      });

      // Create non-PII status mirror bound to the order atomically
      failingPath = `order_tracking/${trackingKey}`;
      tx.set(doc(db!, 'order_tracking', trackingKey), {
        orderId,
        status: 'new',
        paymentMethod: params.paymentMethod,
        paymentStatus,
        total,
        itemsCount: Math.round(itemsCount),
        itemsSummary: orderItems.map((i) => ({
          nameEn: i.nameEn,
          nameHi: i.nameHi,
          size: i.size,
          qty: i.qty,
          price: i.price,
        })),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return { ok: true as const, orderId, total, deliveryCharge, itemsTotal };
    });

    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, failingPath);
  }
}

export async function trackOrderLookup(
  orderId: string,
  phone: string
): Promise<OrderTracking | null> {
  if (!db) throw new Error('Firestore not initialized');
  const cleanId = orderId.trim().toUpperCase();
  const cleanPhone = phone.trim();
  if (!/^ORD-[0-9]{6}-[0-9]{4}$/.test(cleanId) || !/^[6-9][0-9]{9}$/.test(cleanPhone)) {
    return null;
  }
  const trackingKey = `${cleanId}_${cleanPhone}`;
  try {
    const snap = await getDoc(doc(db, 'order_tracking', trackingKey));
    if (!snap.exists()) return null;
    return snap.data() as OrderTracking;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `order_tracking/${trackingKey}`);
  }
}

export function subscribeOrders(
  onData: (orders: Order[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db) {
    onData([]);
    return () => {};
  }
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const orders: Order[] = snap.docs.map((d) => d.data() as Order);
      onData(orders);
    },
    (error) => {
      console.error('Orders listener error:', error);
      onError?.(error);
    }
  );
}

export async function updateOrderStatus(order: Order, nextStatus: OrderStatus): Promise<void> {
  if (!db) throw new Error('Firestore not initialized');
  const path = `orders/${order.orderId}`;
  try {
    await runTransaction(db, async (tx) => {
      const orderRef = doc(db!, 'orders', order.orderId);
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) return;
      const current = orderSnap.data() as Order;

      // Read products first if restoring stock on cancellation
      const restoreDocs = new Map<string, number>();
      if (nextStatus === 'cancelled' && current.status !== 'cancelled') {
        const grouped = new Map<string, number>();
        for (const item of current.items) {
          grouped.set(item.productId, (grouped.get(item.productId) || 0) + item.qty);
        }
        for (const [productId, qty] of grouped.entries()) {
          const pSnap = await tx.get(doc(db!, 'products', productId));
          if (pSnap.exists()) {
            const pData = pSnap.data() as Product;
            restoreDocs.set(productId, Math.max(0, Math.round((pData.stock || 0) + qty)));
          }
        }
      }

      for (const [productId, restoredStock] of restoreDocs.entries()) {
        tx.update(doc(db!, 'products', productId), {
          stock: restoredStock,
          updatedAt: serverTimestamp(),
        });
      }

      tx.update(orderRef, {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      tx.update(doc(db!, 'order_tracking', current.trackingKey), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleOrderPaymentVerified(order: Order, verified: boolean): Promise<void> {
  if (!db) throw new Error('Firestore not initialized');
  const nextPaymentStatus: PaymentStatus = verified ? 'verified' : 'paid_pending_verification';
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', order.orderId), {
      paymentStatus: nextPaymentStatus,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'order_tracking', order.trackingKey), {
      paymentStatus: nextPaymentStatus,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.orderId}`);
  }
}

export async function updateOrderNote(orderId: string, note: string): Promise<void> {
  if (!db) throw new Error('Firestore not initialized');
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      ownerNote: sanitizeText(note, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function deleteOrder(order: Order): Promise<void> {
  if (!db) throw new Error('Firestore not initialized');
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'orders', order.orderId));
    batch.delete(doc(db, 'order_tracking', order.trackingKey));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `orders/${order.orderId}`);
  }
}

// ---------------- Explicit Owner-Only Seed Action ----------------
export async function seedSampleCatalog(): Promise<{ seeded: boolean; count: number }> {
  if (!db) throw new Error('Firestore not initialized');
  try {
    const existingProds = await getDocs(query(collection(db, 'products'), limit(1)));
    if (!existingProds.empty) {
      return { seeded: false, count: 0 };
    }

    const batch = writeBatch(db);

    const settingsSnap = await getDoc(doc(db, 'settings', 'main'));
    if (!settingsSnap.exists()) {
      batch.set(doc(db, 'settings', 'main'), {
        ...DEFAULT_SETTINGS,
        updatedAt: serverTimestamp(),
      });
    }

    for (const cat of SEED_CATEGORIES) {
      batch.set(doc(db, 'categories', cat.id), {
        nameEn: cat.nameEn,
        nameHi: cat.nameHi,
        order: cat.order,
      });
    }

    for (const prod of SEED_PRODUCTS) {
      batch.set(doc(db, 'products', prod.id), {
        nameEn: prod.nameEn,
        nameHi: prod.nameHi,
        descriptionEn: prod.descriptionEn,
        descriptionHi: prod.descriptionHi,
        price: prod.price,
        oldPrice: prod.oldPrice,
        categoryId: prod.categoryId,
        sizes: prod.sizes,
        stock: prod.stock,
        images: prod.images,
        active: prod.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return { seeded: true, count: SEED_PRODUCTS.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed');
  }
}
