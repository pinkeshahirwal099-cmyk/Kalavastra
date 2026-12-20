import { useEffect, useState, type FormEvent } from 'react';
import { Check, Loader2, PackageSearch, X, XCircle } from 'lucide-react';
import { useI18n } from '../i18n';
import { trackOrderLookup } from '../firebase';
import type { OrderTracking } from '../types';
import { formatDateTime, formatMoney, isValidPhone, ORDER_STATUS_ORDER } from '../utils';

interface TrackOrderProps {
  open: boolean;
  lastOrder: { orderId: string; phone: string } | null;
  onClose: () => void;
}

export function TrackOrder({ open, lastOrder, onClose }: TrackOrderProps) {
  const { lang, pick, t } = useI18n();
  const [orderId, setOrderId] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<OrderTracking | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const statusLabel = (s: string) => {
    switch (s) {
      case 'new':
        return t('statusNew');
      case 'confirmed':
        return t('statusConfirmed');
      case 'shipped':
        return t('statusShipped');
      case 'delivered':
        return t('statusDelivered');
      case 'cancelled':
        return t('statusCancelled');
      default:
        return s;
    }
  };

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);
    const cleanId = orderId.trim().toUpperCase();
    const cleanPhone = phone.trim();

    if (!cleanId || !isValidPhone(cleanPhone)) {
      setError(t('orderNotFound'));
      return;
    }

    setLoading(true);
    try {
      const found = await trackOrderLookup(cleanId, cleanPhone);
      if (!found) {
        setError(t('orderNotFound'));
      } else {
        setResult(found);
      }
    } catch {
      setError(t('errGeneric'));
    } finally {
      setLoading(false);
    }
  };

  const currentStepIdx = result ? ORDER_STATUS_ORDER.indexOf(result.status) : -1;

  return (
    <div
      className="fixed inset-0 z-[85] bg-black/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('trackOrder')}
    >
      <div
        className="sheet-enter w-full sm:max-w-lg max-h-[90vh] overflow-y-auto bg-[#F7F4EF] dark:bg-[#141414] rounded-t-3xl sm:rounded-3xl border border-[#E6DFD2] dark:border-neutral-800 p-5 sm:p-7 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#111111] dark:text-[#F4EFE6]">
              {t('trackOrder')}
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
              {t('trackSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="w-10 h-10 rounded-full hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {lastOrder && (
          <button
            type="button"
            onClick={() => {
              setOrderId(lastOrder.orderId);
              setPhone(lastOrder.phone);
              setError('');
            }}
            className="text-xs font-semibold text-[#966D2B] dark:text-[#DFB468] underline underline-offset-4"
          >
            {t('useLastOrder')}: {lastOrder.orderId}
          </button>
        )}

        <form onSubmit={handleSearch} className="space-y-3.5">
          <div>
            <label htmlFor="trk-id" className="block text-sm font-medium mb-1">
              {t('orderNumber')}
            </label>
            <input
              id="trk-id"
              type="text"
              placeholder="ORD-261219-4821"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value.toUpperCase())}
              className="w-full h-12 px-3.5 rounded-xl bg-white dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 font-mono text-[15px] focus:border-[#B8893B] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="trk-phone" className="block text-sm font-medium mb-1">
              {t('mobile')}
            </label>
            <input
              id="trk-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="9876543210"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              className="w-full h-12 px-3.5 rounded-xl bg-white dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 tabular-nums text-[16px] focus:border-[#B8893B] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] rounded-xl bg-[#111111] text-white dark:bg-[#B8893B] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#B8893B] dark:hover:bg-[#966D2B] transition-colors disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <PackageSearch className="w-4 h-4" />}
            <span>{t('findOrder')}</span>
          </button>
        </form>

        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400 font-medium text-center">
            {error}
          </p>
        )}

        {result && (
          <div className="bg-white dark:bg-[#1A1A1A] border border-[#E6DFD2] dark:border-neutral-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono font-bold text-[#111111] dark:text-[#F4EFE6]">
                  {result.orderId}
                </p>
                <p className="text-xs text-neutral-500 mt-0.5">
                  {formatDateTime(result.createdAt, lang)}
                </p>
              </div>
              <span className="text-base font-bold tabular-nums text-[#111111] dark:text-[#F4EFE6]">
                {formatMoney(result.total)}
              </span>
            </div>

            {result.status === 'cancelled' ? (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 text-sm">
                <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{t('orderCancelledNote')}</span>
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-1 pt-2">
                {ORDER_STATUS_ORDER.map((step, idx) => {
                  const done = idx <= currentStepIdx;
                  return (
                    <div key={step} className="flex flex-col items-center text-center gap-1.5">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border transition-colors ${
                          done
                            ? 'bg-[#B8893B] border-[#B8893B] text-white'
                            : 'bg-transparent border-[#DDD5C7] dark:border-neutral-700 text-neutral-400'
                        }`}
                      >
                        {done ? <Check className="w-4 h-4" /> : idx + 1}
                      </div>
                      <span
                        className={`text-[11px] leading-tight font-medium ${
                          done ? 'text-[#111111] dark:text-[#F4EFE6]' : 'text-neutral-500'
                        }`}
                      >
                        {statusLabel(step)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-3 border-t border-[#EFEAE1] dark:border-neutral-800 space-y-1.5 text-sm">
              {result.itemsSummary?.map((item, i) => (
                <div key={i} className="flex justify-between gap-2 text-neutral-700 dark:text-neutral-300">
                  <span className="truncate">
                    {pick(item.nameEn, item.nameHi)} ({item.size}) × {item.qty}
                  </span>
                  <span className="tabular-nums shrink-0">{formatMoney(item.price * item.qty)}</span>
                </div>
              ))}
              <p className="text-xs text-neutral-500 pt-1">
                {result.paymentMethod === 'cod'
                  ? t('payCod')
                  : `${t('payOnline')} · ${
                      result.paymentStatus === 'verified' ? t('paymentVerified') : t('paymentPendingVerify')
                    }`}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
