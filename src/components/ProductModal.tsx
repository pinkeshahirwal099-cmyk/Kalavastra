import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Minus, Plus, Shirt, ShoppingBag, X, Zap } from 'lucide-react';
import { useI18n } from '../i18n';
import type { Product } from '../types';
import { calcDiscountPercent, formatMoney, isSafeImageUrl } from '../utils';

interface ProductModalProps {
  product: Product;
  onClose: () => void;
  onAddToCart: (product: Product, size: string, qty: number) => void;
  onBuyNow: (product: Product, size: string, qty: number) => void;
}

export function ProductModal({ product, onClose, onAddToCart, onBuyNow }: ProductModalProps) {
  const { pick, t } = useI18n();
  const [activeImage, setActiveImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>(
    product.sizes.length === 1 ? product.sizes[0] : ''
  );
  const [qty, setQty] = useState(1);
  const [sizeError, setSizeError] = useState('');
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const name = pick(product.nameEn, product.nameHi);
  const description = pick(product.descriptionEn, product.descriptionHi);
  const discount = calcDiscountPercent(product.price, product.oldPrice);
  const isOut = product.stock <= 0;
  const images = product.images.length > 0 ? product.images : [''];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const handleValidate = () => {
    if (!selectedSize) {
      setSizeError(t('pleaseSelectSize'));
      return false;
    }
    setSizeError('');
    return true;
  };

  const handleAdd = () => {
    if (isOut || !handleValidate()) return;
    onAddToCart(product, selectedSize, qty);
  };

  const handleBuy = () => {
    if (isOut || !handleValidate()) return;
    onBuyNow(product, selectedSize, qty);
  };

  const nextImg = () => setActiveImage((i) => (i + 1) % images.length);
  const prevImg = () => setActiveImage((i) => (i - 1 + images.length) % images.length);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={name}
    >
      <div
        className="sheet-enter relative w-full sm:max-w-3xl max-h-[92vh] bg-[#F7F4EF] dark:bg-[#141414] rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col sm:flex-row border border-[#E6DFD2] dark:border-neutral-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label={t('close')}
          className="absolute top-3.5 right-3.5 z-20 w-10 h-10 rounded-full bg-white/90 dark:bg-black/75 text-[#111111] dark:text-white flex items-center justify-center shadow-sm hover:bg-white dark:hover:bg-black transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Scrollable body wrapper on mobile, split columns on desktop */}
        <div className="overflow-y-auto flex-1 flex flex-col sm:flex-row">
          {/* Gallery */}
          <div
            className="relative w-full sm:w-1/2 aspect-[4/4.2] sm:aspect-auto sm:min-h-[460px] bg-[#EFEAE1] dark:bg-[#1C1C1C] shrink-0 overflow-hidden"
            onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touchStartX === null || images.length <= 1) return;
              const diff = e.changedTouches[0].clientX - touchStartX;
              if (Math.abs(diff) > 45) {
                if (diff < 0) nextImg();
                else prevImg();
              }
              setTouchStartX(null);
            }}
          >
            {images[activeImage] && isSafeImageUrl(images[activeImage]) && !failedImages[activeImage] ? (
              <img
                src={images[activeImage]}
                alt={name}
                referrerPolicy="no-referrer"
                onError={() => setFailedImages((prev) => ({ ...prev, [activeImage]: true }))}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-[#8B7E6B] dark:text-neutral-500 p-6">
                <Shirt className="w-12 h-12 mb-2 opacity-60" />
                <span className="text-sm">{name}</span>
              </div>
            )}

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevImg}
                  aria-label="Previous image"
                  className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 dark:bg-black/65 text-[#111111] dark:text-white items-center justify-center shadow"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={nextImg}
                  aria-label="Next image"
                  className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 dark:bg-black/65 text-[#111111] dark:text-white items-center justify-center shadow"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/35 px-2.5 py-1.5 rounded-full">
                  {images.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveImage(idx)}
                      aria-label={`Image ${idx + 1}`}
                      className={`h-2 rounded-full transition-all ${
                        idx === activeImage ? 'w-5 bg-[#B8893B]' : 'w-2 bg-white/65'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Contiguous Purchase Module */}
          <div className="w-full sm:w-1/2 p-5 sm:p-7 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl sm:text-[26px] font-semibold text-[#111111] dark:text-[#F4EFE6] leading-snug pr-8">
                  {name}
                </h2>
                <div className="mt-2.5 flex items-baseline gap-2.5 flex-wrap">
                  <span className="text-2xl font-bold text-[#111111] dark:text-[#F4EFE6] tabular-nums">
                    {formatMoney(product.price)}
                  </span>
                  {product.oldPrice && product.oldPrice > product.price && (
                    <span className="text-sm text-neutral-500 line-through tabular-nums">
                      {formatMoney(product.oldPrice)}
                    </span>
                  )}
                  {discount > 0 && (
                    <span className="text-sm font-semibold text-[#966D2B] dark:text-[#DFB468] tabular-nums">
                      -{discount}%
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs font-medium text-neutral-600 dark:text-neutral-400 tabular-nums">
                  {isOut
                    ? t('outOfStock')
                    : `${t('inStock')} · ${product.stock} ${t('leftInStock')}`}
                </p>
              </div>

              {description && (
                <p className="text-[15px] text-neutral-700 dark:text-neutral-300 leading-relaxed">
                  {description}
                </p>
              )}

              {/* Size Selector */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-[#111111] dark:text-[#F4EFE6]">
                    {t('selectSize')}
                  </span>
                  {selectedSize && (
                    <span className="text-xs font-medium text-[#966D2B] dark:text-[#DFB468]">
                      {selectedSize}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((size) => {
                    const active = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={isOut}
                        onClick={() => {
                          setSelectedSize(size);
                          setSizeError('');
                        }}
                        className={`min-w-[48px] min-h-[44px] px-3.5 rounded-xl text-sm font-semibold border transition-all active:scale-95 ${
                          active
                            ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#B8893B] dark:border-[#B8893B] dark:text-white'
                            : 'bg-white dark:bg-[#1E1E1E] text-[#111111] dark:text-[#F4EFE6] border-[#DDD5C7] dark:border-neutral-700 hover:border-[#B8893B]'
                        } disabled:opacity-45`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
                {sizeError && (
                  <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400 font-medium">
                    {sizeError}
                  </p>
                )}
              </div>

              {/* Quantity stepper */}
              {!isOut && (
                <div>
                  <span className="block text-sm font-semibold text-[#111111] dark:text-[#F4EFE6] mb-2">
                    {t('quantity')}
                  </span>
                  <div className="inline-flex items-center rounded-xl bg-white dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      disabled={qty <= 1}
                      aria-label="Decrease quantity"
                      className="w-11 h-11 flex items-center justify-center text-[#111111] dark:text-[#F4EFE6] disabled:opacity-35"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-10 text-center text-base font-semibold tabular-nums text-[#111111] dark:text-[#F4EFE6]">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                      disabled={qty >= product.stock}
                      aria-label="Increase quantity"
                      className="w-11 h-11 flex items-center justify-center text-[#111111] dark:text-[#F4EFE6] disabled:opacity-35"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Action buttons: Add to Cart + Direct Buy Now */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                disabled={isOut}
                onClick={handleAdd}
                className="min-h-[48px] px-4 rounded-xl border border-[#111111] dark:border-[#F4EFE6] bg-white dark:bg-transparent text-[#111111] dark:text-[#F4EFE6] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-black/5 dark:hover:bg-white/10 active:scale-[0.98] transition-all disabled:opacity-45"
              >
                <ShoppingBag className="w-4 h-4" />
                {isOut ? t('outOfStock') : t('addToCart')}
              </button>
              <button
                type="button"
                disabled={isOut}
                onClick={handleBuy}
                className="min-h-[48px] px-4 rounded-xl bg-[#111111] text-white dark:bg-[#B8893B] dark:text-white font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#B8893B] dark:hover:bg-[#966D2B] active:scale-[0.98] transition-all disabled:opacity-45"
              >
                <Zap className="w-4 h-4" />
                {t('buyNow')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
