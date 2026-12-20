import { useEffect } from 'react';
import { AlertCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useI18n } from '../i18n';
import type { CartItem, Product, StoreSettings } from '../types';
import { calcDeliveryCharge, formatMoney } from '../utils';

interface CartDrawerProps {
  open: boolean;
  cart: CartItem[];
  products: Product[];
  settings: StoreSettings;
  onClose: () => void;
  onUpdateQty: (productId: string, size: string, qty: number) => void;
  onRemoveItem: (productId: string, size: string) => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  cart,
  products,
  settings,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
}: CartDrawerProps) {
  const { pick, t } = useI18n();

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

  const productMap = new Map(products.map((p) => [p.id, p]));
  const totalQtyByProduct = new Map<string, number>();
  for (const item of cart) {
    totalQtyByProduct.set(item.productId, (totalQtyByProduct.get(item.productId) || 0) + item.qty);
  }

  let hasBlockingIssue = false;
  const enriched = cart.map((item) => {
    const live = productMap.get(item.productId);
    let issue: string | null = null;
    if (!live || !live.active) {
      issue = t('cartIssueUnavailable');
      hasBlockingIssue = true;
    } else if (live.stock < (totalQtyByProduct.get(item.productId) || item.qty)) {
      issue = `${t('cartIssueStock')} ${live.stock}`;
      hasBlockingIssue = true;
    }
    const unitPrice = live ? live.price : item.price;
    return { item, live, unitPrice, issue };
  });

  const subtotal = enriched.reduce((sum, row) => sum + row.unitPrice * row.item.qty, 0);
  const delivery = calcDeliveryCharge(subtotal, settings.deliveryCharge, settings.freeDeliveryAbove);
  const grandTotal = subtotal + delivery;

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/55 backdrop-blur-[2px] flex justify-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('cart')}
    >
      <div
        className="drawer-enter w-full sm:max-w-md h-full bg-[#F7F4EF] dark:bg-[#121212] flex flex-col border-l border-[#E6DFD2] dark:border-neutral-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="h-16 px-5 border-b border-[#E6DFD2] dark:border-neutral-800 flex items-center justify-between shrink-0">
          <h2 className="font-display text-xl font-semibold text-[#111111] dark:text-[#F4EFE6]">
            {t('cart')} ({cart.reduce((s, i) => s + i.qty, 0)})
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="w-10 h-10 rounded-full hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center text-[#111111] dark:text-[#F4EFE6]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        {cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-white dark:bg-[#1E1E1E] border border-[#E6DFD2] dark:border-neutral-800 flex items-center justify-center text-[#B8893B] mb-4">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <p className="text-lg font-medium text-[#111111] dark:text-[#F4EFE6] mb-5">
              {t('emptyCart')}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] px-6 rounded-xl bg-[#111111] text-white dark:bg-[#B8893B] font-semibold text-sm hover:bg-[#B8893B] dark:hover:bg-[#966D2B] transition-colors"
            >
              {t('continueShopping')}
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
              {enriched.map(({ item, live, unitPrice, issue }) => {
                const maxStock = live ? live.stock : item.qty;
                return (
                  <div
                    key={`${item.productId}_${item.size}`}
                    className={`bg-white dark:bg-[#1A1A1A] border rounded-2xl p-3 flex gap-3.5 ${
                      issue ? 'border-red-400 dark:border-red-700' : 'border-[#E6DFD2] dark:border-neutral-800'
                    }`}
                  >
                    <img
                      src={live?.images[0] || item.image}
                      alt={pick(live?.nameEn || item.nameEn, live?.nameHi || item.nameHi)}
                      referrerPolicy="no-referrer"
                      className="w-20 h-24 rounded-xl object-cover bg-[#EFEAE1] dark:bg-neutral-800 shrink-0"
                    />
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[#111111] dark:text-[#F4EFE6] leading-snug line-clamp-2">
                            {pick(live?.nameEn || item.nameEn, live?.nameHi || item.nameHi)}
                          </h3>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.productId, item.size)}
                            aria-label={t('remove')}
                            className="p-1.5 text-neutral-400 hover:text-red-600 transition-colors shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                          {item.size} · <span className="tabular-nums">{formatMoney(unitPrice)}</span>
                        </p>
                      </div>

                      <div className="flex items-center justify-between mt-2">
                        <div className="inline-flex items-center rounded-lg border border-[#E2DACB] dark:border-neutral-700 bg-[#F7F4EF] dark:bg-[#141414]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.productId, item.size, Math.max(1, item.qty - 1))}
                            disabled={item.qty <= 1}
                            aria-label="Decrease quantity"
                            className="w-8 h-8 flex items-center justify-center disabled:opacity-35"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-sm font-semibold tabular-nums">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.productId, item.size, item.qty + 1)}
                            disabled={!live || item.qty >= maxStock}
                            aria-label="Increase quantity"
                            className="w-8 h-8 flex items-center justify-center disabled:opacity-35"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-bold text-[#111111] dark:text-[#F4EFE6] tabular-nums">
                          {formatMoney(unitPrice * item.qty)}
                        </span>
                      </div>

                      {issue && (
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400 font-medium">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{issue}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer totals */}
            <div className="border-t border-[#E6DFD2] dark:border-neutral-800 bg-white dark:bg-[#161616] p-5 space-y-3 shrink-0">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                  <span>{t('subtotal')}</span>
                  <span className="tabular-nums font-medium">{formatMoney(subtotal)}</span>
                </div>
                <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                  <span>{t('delivery')}</span>
                  <span className="tabular-nums font-medium text-emerald-700 dark:text-emerald-400">
                    {delivery === 0 ? t('free') : formatMoney(delivery)}
                  </span>
                </div>
                {settings.freeDeliveryAbove && settings.freeDeliveryAbove > 0 && delivery > 0 && (
                  <p className="text-xs text-[#966D2B] dark:text-[#DFB468]">
                    {formatMoney(settings.freeDeliveryAbove)} {t('freeDeliveryAboveNote')}
                  </p>
                )}
                <div className="pt-2 border-t border-[#EAE3D7] dark:border-neutral-800 flex justify-between text-base font-bold text-[#111111] dark:text-[#F4EFE6]">
                  <span>{t('grandTotal')}</span>
                  <span className="tabular-nums">{formatMoney(grandTotal)}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={hasBlockingIssue}
                onClick={onCheckout}
                className="w-full min-h-[48px] rounded-xl bg-[#111111] text-white dark:bg-[#B8893B] font-semibold text-sm hover:bg-[#B8893B] dark:hover:bg-[#966D2B] active:scale-[0.98] transition-all disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {t('proceedCheckout')}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
