import { useEffect, useState } from 'react';
import { Lock, MapPin, PackageSearch, Search, ShoppingBag, X } from 'lucide-react';
import { useI18n } from '../i18n';
import type { StoreSettings } from '../types';
import { isSafeImageUrl } from '../utils';

interface HeaderProps {
  settings: StoreSettings;
  cartCount: number;
  cartBounceKey: number;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onOpenCart: () => void;
  onOpenTrack: () => void;
  onOpenAddress: () => void;
  onOwnerLogin: () => void;
  onBrandClick: () => void;
}

export function Header({
  settings,
  cartCount,
  cartBounceKey,
  searchQuery,
  onSearchChange,
  onOpenCart,
  onOpenTrack,
  onOpenAddress,
  onOwnerLogin,
  onBrandClick,
}: HeaderProps) {
  const { lang, setLang, t } = useI18n();
  const [bouncing, setBouncing] = useState(false);

  useEffect(() => {
    if (cartBounceKey === 0) return;
    setBouncing(true);
    const id = window.setTimeout(() => setBouncing(false), 450);
    return () => window.clearTimeout(id);
  }, [cartBounceKey]);

  const brandLabel = lang === 'hi' && settings.brandNameHi ? settings.brandNameHi : settings.brandName;

  return (
    <header className="sticky top-0 z-40 bg-[#F7F4EF]/95 dark:bg-[#0C0C0C]/95 backdrop-blur-md border-b border-[#E6DFD2] dark:border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main single row — brand, concise nav/search on desktop, language + cart */}
        <div className="h-16 flex items-center justify-between gap-4 sm:gap-6">
          {/* Zone 1: Brand wordmark / optional logo */}
          <button
            type="button"
            onClick={onBrandClick}
            className="flex items-center gap-2.5 text-left shrink-0 whitespace-nowrap focus-visible:rounded-lg"
            aria-label={settings.brandName}
          >
            {settings.logoUrl && isSafeImageUrl(settings.logoUrl) ? (
              <img
                src={settings.logoUrl}
                alt={settings.brandName}
                referrerPolicy="no-referrer"
                className="h-9 w-9 rounded-lg object-cover border border-[#E6DFD2] dark:border-neutral-700"
              />
            ) : null}
            <span className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#111111] dark:text-[#F4EFE6]">
              {brandLabel}
            </span>
          </button>

          {/* Zone 2: Desktop search input */}
          <div className="hidden md:flex flex-1 max-w-md mx-2 relative">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t('search')}
              aria-label={t('search')}
              className="w-full h-10 pl-10 pr-9 rounded-xl bg-white dark:bg-[#181818] border border-[#E2DACB] dark:border-neutral-800 text-sm text-[#111111] dark:text-[#F4EFE6] placeholder:text-neutral-500 focus:border-[#B8893B] focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label={t('close')}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-neutral-500 hover:text-[#111111] dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Zone 3: Quick actions + language toggle + cart */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenAddress}
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-2.5 rounded-lg text-sm text-neutral-700 dark:text-neutral-300 hover:text-[#111111] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
              title={t('addressProfile')}
            >
              <MapPin className="w-4 h-4 text-[#B8893B]" />
              <span className="hidden lg:inline">{t('addressProfile')}</span>
            </button>

            <button
              type="button"
              onClick={onOpenTrack}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-2.5 rounded-lg text-sm text-neutral-700 dark:text-neutral-300 hover:text-[#111111] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
              aria-label={t('trackOrder')}
              title={t('trackOrder')}
            >
              <PackageSearch className="w-4 h-4 text-[#B8893B]" />
              <span className="hidden lg:inline">{t('trackOrder')}</span>
            </button>

            <button
              type="button"
              onClick={onOwnerLogin}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-2.5 rounded-lg text-sm text-neutral-700 dark:text-neutral-300 hover:text-[#111111] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
              aria-label={t('ownerLogin')}
              title={t('ownerLogin')}
            >
              <Lock className="w-4 h-4 text-[#B8893B]" />
              <span className="hidden lg:inline">{t('ownerLogin')}</span>
            </button>

            <div
              className="inline-flex items-center rounded-lg bg-white dark:bg-[#181818] border border-[#E2DACB] dark:border-neutral-800 p-0.5 text-xs font-semibold shrink-0"
              role="group"
              aria-label="Language"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-[#111111] text-white dark:bg-[#B8893B] dark:text-white'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('hi')}
                className={`px-2 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                  lang === 'hi'
                    ? 'bg-[#111111] text-white dark:bg-[#B8893B] dark:text-white'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-white'
                }`}
              >
                हिं
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`${t('cart')} (${cartCount})`}
              className="relative inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[#111111] text-white dark:bg-[#F4EFE6] dark:text-[#111111] hover:bg-[#B8893B] dark:hover:bg-[#B8893B] dark:hover:text-white active:scale-95 transition-all shrink-0"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span
                  key={cartBounceKey}
                  className={`absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#B8893B] text-white text-[11px] font-bold flex items-center justify-center tabular-nums shadow-sm ${
                    bouncing ? 'cart-badge-bounce' : ''
                  }`}
                >
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile compact search bar */}
        <div className="md:hidden pb-2.5 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t('search')}
              aria-label={t('search')}
              className="w-full h-10 pl-9 pr-8 rounded-xl bg-white dark:bg-[#181818] border border-[#E2DACB] dark:border-neutral-800 text-sm text-[#111111] dark:text-[#F4EFE6] placeholder:text-neutral-500 focus:border-[#B8893B] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label={t('close')}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-neutral-500"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onOpenAddress}
            aria-label={t('addressProfile')}
            className="sm:hidden h-10 w-10 rounded-xl bg-white dark:bg-[#181818] border border-[#E2DACB] dark:border-neutral-800 flex items-center justify-center text-[#B8893B] shrink-0"
          >
            <MapPin className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
