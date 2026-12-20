import type { Order, OrderStatus } from './types';

export function formatMoney(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

export function sanitizeText(value: string, maxLength = 500): string {
  return value.replace(/[<>]/g, '').trim().slice(0, maxLength);
}

export function isValidPhone(phone: string): boolean {
  return /^[6-9][0-9]{9}$/.test(phone.trim());
}

export function isValidPincode(pin: string): boolean {
  return /^[0-9]{6}$/.test(pin.trim());
}

export function isValidUtr(utr: string): boolean {
  return /^[0-9]{12}$/.test(utr.trim());
}

export function isValidUpiId(upi: string): boolean {
  return /^[a-zA-Z0-9._\-]{2,}@[a-zA-Z0-9]{2,}$/.test(upi.trim());
}

export function isSafeImageUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/src/assets/')) return true;
  if (url.startsWith('data:image/jpeg;base64,')) return true;
  if (url.startsWith('data:image/png;base64,')) return true;
  if (url.startsWith('data:image/webp;base64,')) return true;
  if (url.startsWith('data:image/svg+xml')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function buildUpiUrl(params: {
  upiId: string;
  shopName: string;
  amount: number;
  note: string;
}): string {
  const pa = encodeURIComponent(params.upiId.trim());
  const pn = encodeURIComponent(params.shopName.trim().slice(0, 40));
  const am = params.amount.toFixed(2);
  const tn = encodeURIComponent(params.note.trim().slice(0, 45));
  return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&cu=INR&tn=${tn}`;
}

export function generateOrderId(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `ORD-${yy}${mm}${dd}-${rand}`;
}

export function calcDiscountPercent(price: number, oldPrice: number | null): number {
  if (!oldPrice || oldPrice <= price || oldPrice <= 0) return 0;
  return Math.round(((oldPrice - price) / oldPrice) * 100);
}

export function calcDeliveryCharge(
  itemsTotal: number,
  deliveryCharge: number,
  freeDeliveryAbove: number | null
): number {
  if (itemsTotal <= 0) return 0;
  if (freeDeliveryAbove !== null && freeDeliveryAbove > 0 && itemsTotal >= freeDeliveryAbove) {
    return 0;
  }
  return Math.max(0, Math.round(deliveryCharge));
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '');
  const fullNumber = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
}

export function formatDateTime(ts: unknown, lang: 'hi' | 'en'): string {
  let date: Date | null = null;
  if (!ts) return '—';
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    date = (ts as { toDate: () => Date }).toDate();
  } else if (ts instanceof Date) {
    date = ts;
  } else if (typeof ts === 'number' || typeof ts === 'string') {
    date = new Date(ts);
  }
  if (!date || Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getTimestampMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  if (ts instanceof Date) return ts.getTime();
  return 0;
}

/**
 * Compresses an uploaded image in the browser to maxWidth=900px JPEG
 * and steps quality down if needed so it stays safely under Firestore doc limits.
 */
export async function compressImageFile(file: File, maxWidth = 900, initialQuality = 0.7): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selected file is not an image.');
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Failed to load image for compression.'));
    image.src = dataUrl;
  });

  const canvas = document.createElement('canvas');
  let width = img.width;
  let height = img.height;
  if (width > maxWidth) {
    height = Math.round((height * maxWidth) / width);
    width = maxWidth;
  }
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported.');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  let quality = initialQuality;
  let output = canvas.toDataURL('image/jpeg', quality);
  // Keep each compressed image <= ~170KB so up to 5 images fit cleanly in a single Firestore doc (< 1MB)
  while (output.length > 175000 && quality > 0.35) {
    quality -= 0.1;
    output = canvas.toDataURL('image/jpeg', quality);
  }
  if (output.length > 215000) {
    const smallerCanvas = document.createElement('canvas');
    const ratio = 0.65;
    smallerCanvas.width = Math.round(width * ratio);
    smallerCanvas.height = Math.round(height * ratio);
    const sCtx = smallerCanvas.getContext('2d');
    if (sCtx) {
      sCtx.fillStyle = '#FFFFFF';
      sCtx.fillRect(0, 0, smallerCanvas.width, smallerCanvas.height);
      sCtx.drawImage(canvas, 0, 0, smallerCanvas.width, smallerCanvas.height);
      output = smallerCanvas.toDataURL('image/jpeg', 0.6);
    }
  }
  return output;
}

export function playOrderChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(660, now);
    osc1.frequency.exponentialRampToValueAtTime(880, now + 0.14);
    gain1.gain.setValueAtTime(0.001, now);
    gain1.gain.linearRampToValueAtTime(0.18, now + 0.02);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.6);
  } catch {
    // Ignore autoplay errors silently
  }
}

export function exportOrdersToCsv(orders: Order[], lang: 'hi' | 'en'): void {
  const headers = [
    'Order ID',
    'Date',
    'Status',
    'Payment Method',
    'Payment Status',
    'UTR',
    'Customer Name',
    'Phone',
    'Address',
    'City',
    'Pincode',
    'Items',
    'Items Total',
    'Delivery Charge',
    'Grand Total',
    'Owner Note',
  ];

  const escapeCsv = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;

  const rows = orders.map((order) => {
    const itemDesc = order.items
      .map((i) => `${i.nameEn} (${i.size}) x${i.qty} = ${i.price * i.qty}`)
      .join(' | ');
    const addr = `${order.address.line1}${order.address.area ? ', ' + order.address.area : ''}`;
    return [
      order.orderId,
      formatDateTime(order.createdAt, lang),
      order.status,
      order.paymentMethod,
      order.paymentStatus,
      order.utr,
      order.customerName,
      order.phone,
      addr,
      order.address.city,
      order.address.pincode,
      itemDesc,
      order.itemsTotal,
      order.deliveryCharge,
      order.total,
      order.ownerNote,
    ]
      .map(escapeCsv)
      .join(',');
  });

  const csv = [headers.map(escapeCsv).join(','), ...rows].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const ORDER_STATUS_ORDER: OrderStatus[] = ['new', 'confirmed', 'shipped', 'delivered'];
