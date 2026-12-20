import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  CreditCard,
  ExternalLink,
  Loader2,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useI18n } from '../i18n';
import { placeOrderTransaction } from '../firebase';
import type {
  CartItem,
  PaymentMethod,
  Product,
  SavedCustomerProfile,
  StoreSettings,
} from '../types';
import {
  buildUpiUrl,
  calcDeliveryCharge,
  formatMoney,
  generateOrderId,
  isValidPhone,
  isValidPincode,
  isValidUtr,
} from '../utils';

interface CheckoutProps {
  cart: CartItem[];
  products: Product[];
  settings: StoreSettings;
  savedProfile: SavedCustomerProfile | null;
  onSaveProfile: (profile: SavedCustomerProfile) => void;
  onCancel: () => void;
  onOrderSuccess: (payload: {
    orderId: string;
    total: number;
    paymentMethod: PaymentMethod;
    phone: string;
  }) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function Checkout({
  cart,
  products,
  settings,
  savedProfile,
  onSaveProfile,
  onCancel,
  onOrderSuccess,
  showToast,
}: CheckoutProps) {
  const { pick, t } = useI18n();

  const candidateOrderId = useMemo(() => generateOrderId(), []);
  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const itemsTotal = useMemo(
    () =>
      cart.reduce((sum, item) => {
        const live = productMap.get(item.productId);
        return sum + (live ? live.price : item.price) * item.qty;
      }, 0),
    [cart, productMap]
  );
  const deliveryCharge = calcDeliveryCharge(
    itemsTotal,
    settings.deliveryCharge,
    settings.freeDeliveryAbove
  );
  const grandTotal = itemsTotal + deliveryCharge;

  const [fullName, setFullName] = useState(savedProfile?.customerName || '');
  const [phone, setPhone] = useState(savedProfile?.phone || '');
  const [line1, setLine1] = useState(savedProfile?.address.line1 || '');
  const [area, setArea] = useState(savedProfile?.address.area || '');
  const [city, setCity] = useState(savedProfile?.address.city || '');
  const [pincode, setPincode] = useState(savedProfile?.address.pincode || '');
  const [saveAddress, setSaveAddress] = useState(true);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('online');
  const [utr, setUtr] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const upiLink = buildUpiUrl({
    upiId: settings.upiId || '8982138955@fam',
    shopName: settings.brandName,
    amount: grandTotal,
    note: candidateOrderId,
  });

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (fullName.trim().length < 3) next.fullName = t('errName');
    if (!isValidPhone(phone)) next.phone = t('errPhone');
    if (line1.trim().length < 3) next.line1 = t('errAddress');
    if (city.trim().length < 2) next.city = t('errCity');
    if (!isValidPincode(pincode)) next.pincode = t('errPincode');
    if (paymentMethod === 'online' && !isValidUtr(utr)) next.utr = t('errUtr');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const profileData: SavedCustomerProfile = {
        customerName: fullName.trim(),
        phone: phone.trim(),
        address: {
          line1: line1.trim(),
          area: area.trim(),
          city: city.trim(),
          pincode: pincode.trim(),
        },
      };
      if (saveAddress) {
        onSaveProfile(profileData);
      }

      const result = await placeOrderTransaction({
        customerName: profileData.customerName,
        phone: profileData.phone,
        address: profileData.address,
        cart,
        paymentMethod,
        utr: paymentMethod === 'online' ? utr.trim() : '',
        settings,
        orderId: candidateOrderId,
      });

      if (!result.ok && result.shortItem) {
        const itemLabel = pick(result.shortItem.nameEn, result.shortItem.nameHi);
        const msg = result.shortItem.unavailable
          ? `${itemLabel}: ${t('cartIssueUnavailable')}`
          : `${t('stockShortError')} ${itemLabel} (${result.shortItem.available} ${t('leftInStock')})`;
        setSubmitError(msg);
        showToast(msg, 'error');
        setSubmitting(false);
        return;
      }

      onOrderSuccess({
        orderId: result.orderId || candidateOrderId,
        total: result.total ?? grandTotal,
        paymentMethod,
        phone: profileData.phone,
      });
    } catch (err) {
      console.error('Order submit error:', err);
      setSubmitError(t('errGeneric'));
      showToast(t('errGeneric'), 'error');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F4EF] dark:bg-[#0C0C0C] pb-16">
      {/* Slim checkout top bar */}
      <div className="sticky top-0 z-30 h-16 bg-[#F7F4EF]/95 dark:bg-[#0C0C0C]/95 backdrop-blur-md border-b border-[#E6DFD2] dark:border-neutral-800 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto h-full flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 min-h-[40px] pr-2 text-sm font-medium text-[#111111] dark:text-[#F4EFE6] hover:text-[#B8893B]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('back')}</span>
          </button>
          <h1 className="font-display text-xl font-semibold text-[#111111] dark:text-[#F4EFE6]">
            {t('checkout')}
          </h1>
          <span className="text-sm font-bold tabular-nums text-[#111111] dark:text-[#F4EFE6]">
            {formatMoney(grandTotal)}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column: Address + Payment */}
        <div className="lg:col-span-7 space-y-6">
          {/* Delivery Address Card */}
          <section className="bg-white dark:bg-[#151515] border border-[#E6DFD2] dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-[#111111] dark:text-[#F4EFE6]">
                1. {t('address')}
              </h2>
              {savedProfile && (
                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  {t('savedProfileUsed')}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="chk-name" className="block text-sm font-medium mb-1.5">
                  {t('fullName')} *
                </label>
                <input
                  id="chk-name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setErrors((prev) => ({ ...prev, fullName: '' }));
                  }}
                  className="w-full h-12 px-3.5 rounded-xl bg-[#F7F4EF] dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-[16px] focus:border-[#B8893B] focus:outline-none"
                />
                {errors.fullName && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="chk-phone" className="block text-sm font-medium mb-1.5">
                  {t('mobile')} *
                </label>
                <input
                  id="chk-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                    setErrors((prev) => ({ ...prev, phone: '' }));
                  }}
                  placeholder="9876543210"
                  className="w-full h-12 px-3.5 rounded-xl bg-[#F7F4EF] dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-[16px] tabular-nums focus:border-[#B8893B] focus:outline-none"
                />
                {errors.phone && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.phone}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="chk-line1" className="block text-sm font-medium mb-1.5">
                  {t('address')} *
                </label>
                <input
                  id="chk-line1"
                  type="text"
                  autoComplete="street-address"
                  value={line1}
                  onChange={(e) => {
                    setLine1(e.target.value);
                    setErrors((prev) => ({ ...prev, line1: '' }));
                  }}
                  className="w-full h-12 px-3.5 rounded-xl bg-[#F7F4EF] dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-[16px] focus:border-[#B8893B] focus:outline-none"
                />
                {errors.line1 && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.line1}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="chk-area" className="block text-sm font-medium mb-1.5">
                  {t('areaLandmark')}
                </label>
                <input
                  id="chk-area"
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full h-12 px-3.5 rounded-xl bg-[#F7F4EF] dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-[16px] focus:border-[#B8893B] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="chk-city" className="block text-sm font-medium mb-1.5">
                  {t('city')} *
                </label>
                <input
                  id="chk-city"
                  type="text"
                  autoComplete="address-level2"
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    setErrors((prev) => ({ ...prev, city: '' }));
                  }}
                  className="w-full h-12 px-3.5 rounded-xl bg-[#F7F4EF] dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-[16px] focus:border-[#B8893B] focus:outline-none"
                />
                {errors.city && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.city}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="chk-pin" className="block text-sm font-medium mb-1.5">
                  {t('pincode')} *
                </label>
                <input
                  id="chk-pin"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  autoComplete="postal-code"
                  value={pincode}
                  onChange={(e) => {
                    setPincode(e.target.value.replace(/\D/g, '').slice(0, 6));
                    setErrors((prev) => ({ ...prev, pincode: '' }));
                  }}
                  placeholder="302003"
                  className="w-full h-12 px-3.5 rounded-xl bg-[#F7F4EF] dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-[16px] tabular-nums focus:border-[#B8893B] focus:outline-none"
                />
                {errors.pincode && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.pincode}
                  </p>
                )}
              </div>
            </div>

            <label className="inline-flex items-center gap-2.5 pt-1 text-sm text-neutral-700 dark:text-neutral-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={saveAddress}
                onChange={(e) => setSaveAddress(e.target.checked)}
                className="w-4 h-4 accent-[#B8893B] rounded"
              />
              <span>{t('saveAddressLabel')}</span>
            </label>
          </section>

          {/* Payment Selection Card */}
          <section className="bg-white dark:bg-[#151515] border border-[#E6DFD2] dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-semibold text-[#111111] dark:text-[#F4EFE6]">
              2. {t('paymentMethod')}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setPaymentMethod('online');
                  setErrors((prev) => ({ ...prev, utr: '' }));
                }}
                className={`text-left p-4 rounded-2xl border-2 transition-all flex items-start gap-3 ${
                  paymentMethod === 'online'
                    ? 'border-[#B8893B] bg-[#B8893B]/8'
                    : 'border-[#E6DFD2] dark:border-neutral-800 hover:border-[#B8893B]/60'
                }`}
              >
                <QrCode
                  className={`w-6 h-6 shrink-0 mt-0.5 ${
                    paymentMethod === 'online' ? 'text-[#B8893B]' : 'text-neutral-500'
                  }`}
                />
                <div>
                  <p className="font-semibold text-sm text-[#111111] dark:text-[#F4EFE6]">
                    {t('payOnline')}
                  </p>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5 leading-snug">
                    {t('payOnlineSub')}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPaymentMethod('cod');
                  setErrors((prev) => ({ ...prev, utr: '' }));
                }}
                className={`text-left p-4 rounded-2xl border-2 transition-all flex items-start gap-3 ${
                  paymentMethod === 'cod'
                    ? 'border-[#B8893B] bg-[#B8893B]/8'
                    : 'border-[#E6DFD2] dark:border-neutral-800 hover:border-[#B8893B]/60'
                }`}
              >
                <Banknote
                  className={`w-6 h-6 shrink-0 mt-0.5 ${
                    paymentMethod === 'cod' ? 'text-[#B8893B]' : 'text-neutral-500'
                  }`}
                />
                <div>
                  <p className="font-semibold text-sm text-[#111111] dark:text-[#F4EFE6]">
                    {t('payCod')}
                  </p>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5 leading-snug">
                    {t('payCodSub')}
                  </p>
                </div>
              </button>
            </div>

            {paymentMethod === 'online' && (
              <div className="pt-2 space-y-4">
                <div className="p-4 sm:p-5 rounded-2xl bg-[#F7F4EF] dark:bg-[#1D1D1D] border border-[#E5DEC9] dark:border-neutral-700 flex flex-col sm:flex-row items-center gap-5">
                  <div className="bg-white p-3 rounded-xl border border-[#E2DACB] shrink-0">
                    <QRCodeSVG value={upiLink} size={156} level="M" includeMargin={false} />
                  </div>

                  <div className="flex-1 text-center sm:text-left space-y-2.5">
                    <div>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        {t('upiAmountToPay')}
                      </p>
                      <p className="text-2xl font-bold text-[#111111] dark:text-[#F4EFE6] tabular-nums">
                        {formatMoney(grandTotal)}
                      </p>
                      <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5 font-mono break-all">
                        UPI: {settings.upiId}
                      </p>
                    </div>

                    <a
                      href={upiLink}
                      className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#111111] text-white dark:bg-[#B8893B] font-semibold text-sm hover:bg-[#B8893B] dark:hover:bg-[#966D2B] transition-colors w-full sm:w-auto"
                    >
                      <span>{t('payWithUpiApp')}</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>

                <div>
                  <label htmlFor="chk-utr" className="block text-sm font-semibold mb-1.5">
                    {t('upiUtrLabel')} *
                  </label>
                  <input
                    id="chk-utr"
                    type="text"
                    inputMode="numeric"
                    maxLength={12}
                    value={utr}
                    onChange={(e) => {
                      setUtr(e.target.value.replace(/\D/g, '').slice(0, 12));
                      setErrors((prev) => ({ ...prev, utr: '' }));
                    }}
                    placeholder="123456789012"
                    className="w-full h-12 px-3.5 rounded-xl bg-[#F7F4EF] dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-[16px] font-mono tracking-wider tabular-nums focus:border-[#B8893B] focus:outline-none"
                  />
                  <p className="mt-1.5 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {t('upiUtrHelper')}
                  </p>
                  {errors.utr && (
                    <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400 font-medium">
                      {errors.utr}
                    </p>
                  )}
                </div>

                {/* Honest card gateway notice */}
                <div className="flex items-start gap-2.5 text-xs text-neutral-600 dark:text-neutral-400 bg-neutral-100/80 dark:bg-neutral-900/60 p-3 rounded-xl">
                  <CreditCard className="w-4 h-4 shrink-0 mt-0.5 text-[#B8893B]" />
                  <span>{t('cardPaymentNote')}</span>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right column: Order Summary & Submit */}
        <aside className="lg:col-span-5">
          <div className="lg:sticky lg:top-24 bg-white dark:bg-[#151515] border border-[#E6DFD2] dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#111111] dark:text-[#F4EFE6]">
              {t('orders')} ({cart.reduce((s, i) => s + i.qty, 0)})
            </h2>

            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {cart.map((item) => {
                const live = productMap.get(item.productId);
                const price = live ? live.price : item.price;
                return (
                  <div key={`${item.productId}_${item.size}`} className="flex gap-3 text-sm">
                    <img
                      src={live?.images[0] || item.image}
                      alt={pick(live?.nameEn || item.nameEn, live?.nameHi || item.nameHi)}
                      referrerPolicy="no-referrer"
                      className="w-12 h-14 rounded-lg object-cover bg-[#EFEAE1] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-[#111111] dark:text-[#F4EFE6] truncate">
                        {pick(live?.nameEn || item.nameEn, live?.nameHi || item.nameHi)}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {item.size} × {item.qty}
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums shrink-0">
                      {formatMoney(price * item.qty)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-[#E6DFD2] dark:border-neutral-800 pt-3.5 space-y-2 text-sm">
              <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                <span>{t('subtotal')}</span>
                <span className="tabular-nums">{formatMoney(itemsTotal)}</span>
              </div>
              <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                <span>{t('delivery')}</span>
                <span className="tabular-nums text-emerald-700 dark:text-emerald-400 font-medium">
                  {deliveryCharge === 0 ? t('free') : formatMoney(deliveryCharge)}
                </span>
              </div>
              <div className="flex justify-between text-lg font-bold text-[#111111] dark:text-[#F4EFE6] pt-2 border-t border-[#EAE3D7] dark:border-neutral-800">
                <span>{t('grandTotal')}</span>
                <span className="tabular-nums">{formatMoney(grandTotal)}</span>
              </div>
            </div>

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 text-xs font-medium"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[52px] rounded-xl bg-[#111111] text-white dark:bg-[#B8893B] font-semibold text-base hover:bg-[#B8893B] dark:hover:bg-[#966D2B] active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>{t('placingOrder')}</span>
                </>
              ) : (
                <span>
                  {t('placeOrder')} · {formatMoney(grandTotal)}
                </span>
              )}
            </button>

            <p className="flex items-center justify-center gap-1.5 text-xs text-neutral-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>{settings.brandName}</span>
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
