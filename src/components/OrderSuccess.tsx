import { useState } from 'react';
import { Check, Copy, PackageSearch, ShoppingBag } from 'lucide-react';
import { useI18n } from '../i18n';
import type { PaymentMethod } from '../types';
import { formatMoney } from '../utils';

interface OrderSuccessProps {
  orderId: string;
  total: number;
  paymentMethod: PaymentMethod;
  onTrackOrder: () => void;
  onContinue: () => void;
}

export function OrderSuccess({
  orderId,
  total,
  paymentMethod,
  onTrackOrder,
  onContinue,
}: OrderSuccessProps) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(orderId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-5">
      <div className="w-full max-w-md bg-white dark:bg-[#151515] border border-[#E6DFD2] dark:border-neutral-800 rounded-3xl p-7 sm:p-9 text-center shadow-sm space-y-5">
        <div className="check-pop mx-auto w-20 h-20 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
          <Check className="w-10 h-10" strokeWidth={2.5} />
        </div>

        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#111111] dark:text-[#F4EFE6]">
            {t('orderPlaced')}
          </h1>
          <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
            {paymentMethod === 'cod' ? t('codSuccessNote') : t('onlineSuccessNote')}
          </p>
        </div>

        <div className="rounded-2xl bg-[#F7F4EF] dark:bg-[#1D1D1D] border border-[#E5DEC9] dark:border-neutral-700 p-4 space-y-2">
          <p className="text-xs text-neutral-500">{t('orderNumber')}</p>
          <p className="text-xl font-bold font-mono tracking-wide text-[#111111] dark:text-[#F4EFE6]">
            {orderId}
          </p>
          <div className="pt-2 border-t border-[#E5DEC9] dark:border-neutral-700 flex items-center justify-between text-sm">
            <span className="text-neutral-600 dark:text-neutral-400">
              {paymentMethod === 'cod' ? t('payCod') : t('payOnline')}
            </span>
            <span className="font-bold tabular-nums text-[#111111] dark:text-[#F4EFE6]">
              {formatMoney(total)}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[46px] px-4 rounded-xl border border-[#DDD5C7] dark:border-neutral-700 text-sm font-semibold text-[#111111] dark:text-[#F4EFE6] inline-flex items-center justify-center gap-2 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? t('copied') : t('copyOrderNumber')}</span>
          </button>

          <button
            type="button"
            onClick={onTrackOrder}
            className="min-h-[48px] px-4 rounded-xl bg-[#111111] text-white dark:bg-[#B8893B] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#B8893B] dark:hover:bg-[#966D2B] transition-colors"
          >
            <PackageSearch className="w-4 h-4" />
            <span>{t('trackOrder')}</span>
          </button>

          <button
            type="button"
            onClick={onContinue}
            className="min-h-[46px] px-4 rounded-xl text-sm font-medium text-neutral-700 dark:text-neutral-300 inline-flex items-center justify-center gap-2 hover:text-[#B8893B]"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{t('continueShopping')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
