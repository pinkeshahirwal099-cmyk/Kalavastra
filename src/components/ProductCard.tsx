import { useState } from 'react';
import { Shirt } from 'lucide-react';
import { useI18n } from '../i18n';
import type { Product } from '../types';
import { calcDiscountPercent, formatMoney, isSafeImageUrl } from '../utils';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
}

export function ProductCard({ product, onSelect }: ProductCardProps) {
  const { pick, t } = useI18n();
  const [imgFailed, setImgFailed] = useState(false);

  const name = pick(product.nameEn, product.nameHi);
  const image = product.images[0] || '';
  const discount = calcDiscountPercent(product.price, product.oldPrice);
  const isOut = product.stock <= 0;
  const showImage = Boolean(image && isSafeImageUrl(image) && !imgFailed);

  return (
    <button
      type="button"
      onClick={() => onSelect(product)}
      className={`group text-left flex flex-col w-full bg-white dark:bg-[#151515] border border-[#E8E1D5] dark:border-neutral-800/90 rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-[#B8893B] ${
        isOut ? 'opacity-70' : ''
      }`}
    >
      {/* 4:5 aspect image frame */}
      <div className="relative w-full aspect-[4/5] bg-[#EFEAE1] dark:bg-[#1F1F1F] overflow-hidden">
        {showImage ? (
          <img
            src={image}
            alt={name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-[#8B7E6B] dark:text-neutral-500">
            <Shirt className="w-9 h-9 mb-2 opacity-60" />
            <span className="text-xs line-clamp-2">{name}</span>
          </div>
        )}

        {/* Single subtle tag slot (discount OR out of stock ribbon) */}
        {isOut ? (
          <div className="absolute inset-x-0 bottom-0 bg-[#111111]/82 text-[#F7F4EF] text-xs font-semibold py-2 text-center tracking-wide">
            {t('outOfStock')}
          </div>
        ) : discount > 0 ? (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#111111]/85 text-[#F7F4EF] text-[11px] font-semibold tabular-nums">
            -{discount}%
          </span>
        ) : null}
      </div>

      {/* Product info with clean vertical alignment */}
      <div className="p-3 sm:p-4 flex flex-col flex-1 justify-between gap-2">
        <h3 className="text-[15px] sm:text-base font-semibold text-[#111111] dark:text-[#F4EFE6] leading-snug line-clamp-2">
          {name}
        </h3>

        <div className="flex items-baseline gap-2 flex-wrap pt-0.5">
          <span className="text-[16px] sm:text-[17px] font-bold text-[#111111] dark:text-[#F4EFE6] tabular-nums">
            {formatMoney(product.price)}
          </span>
          {product.oldPrice && product.oldPrice > product.price && (
            <span className="text-xs sm:text-sm text-neutral-500 line-through tabular-nums">
              {formatMoney(product.oldPrice)}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="bg-white dark:bg-[#151515] border border-[#E8E1D5] dark:border-neutral-800 rounded-2xl overflow-hidden animate-pulse">
      <div className="w-full aspect-[4/5] bg-[#E9E2D5] dark:bg-neutral-800" />
      <div className="p-3 sm:p-4 space-y-2.5">
        <div className="h-4 bg-[#E9E2D5] dark:bg-neutral-800 rounded w-4/5" />
        <div className="h-5 bg-[#E9E2D5] dark:bg-neutral-800 rounded w-1/3" />
      </div>
    </div>
  );
}
