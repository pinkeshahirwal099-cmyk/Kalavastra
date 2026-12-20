import type { Timestamp } from 'firebase/firestore';

export type Lang = 'hi' | 'en';

export type OrderStatus = 'new' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';

export type PaymentMethod = 'online' | 'cod';

export type PaymentStatus = 'pay_on_delivery' | 'paid_pending_verification' | 'verified';

export interface Product {
  id: string;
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
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Category {
  id: string;
  nameEn: string;
  nameHi: string;
  order: number;
}

export interface StoreSettings {
  brandName: string;
  brandNameHi: string;
  taglineEn: string;
  taglineHi: string;
  estLabelEn: string;
  estLabelHi: string;
  introImageUrl: string;
  introVideoUrl: string;
  logoUrl: string;
  upiId: string;
  shopPhone: string;
  whatsappNumber: string;
  shopAddress: string;
  deliveryCharge: number;
  freeDeliveryAbove: number | null;
  updatedAt?: Timestamp | null;
}

export interface CartItem {
  productId: string;
  nameEn: string;
  nameHi: string;
  size: string;
  qty: number;
  price: number;
  image: string;
}

export interface CustomerAddress {
  line1: string;
  area: string;
  city: string;
  pincode: string;
}

export interface SavedCustomerProfile {
  customerName: string;
  phone: string;
  address: CustomerAddress;
}

export interface OrderItemSnapshot {
  productId: string;
  nameEn: string;
  nameHi: string;
  size: string;
  qty: number;
  price: number;
  image: string;
}

export interface Order {
  orderId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  customerName: string;
  phone: string;
  address: CustomerAddress;
  items: OrderItemSnapshot[];
  itemsTotal: number;
  deliveryCharge: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  utr: string;
  status: OrderStatus;
  ownerNote: string;
  trackingKey: string;
}

export interface TrackingItemSummary {
  nameEn: string;
  nameHi: string;
  size: string;
  qty: number;
  price: number;
}

export interface OrderTracking {
  orderId: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  total: number;
  itemsCount: number;
  itemsSummary: TrackingItemSummary[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ToastMessage {
  id: string;
  message: string;
  type?: 'success' | 'error' | 'info';
}

export type AppView = 'intro' | 'shop' | 'admin-login' | 'admin';
