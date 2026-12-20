import { Lock, MapPin, PackageSearch, Play } from 'lucide-react';
import { useI18n } from '../i18n';
import type { StoreSettings } from '../types';

interface FooterProps {
  settings: StoreSettings;
  onOpenTrack: () => void;
  onReplayIntro: () => void;
  onOwnerLogin: () => void;
}

export function Footer({ settings, onOpenTrack, onReplayIntro, onOwnerLogin }: FooterProps) {
  const { lang, t } = useI18n();
  const brand = lang === 'hi' && settings.brandNameHi ? settings.brandNameHi : settings.brandName;

  return (
    <footer className="mt-16 border-t border-[#E6DFD2] dark:border-neutral-800 bg-white dark:bg-[#111111]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <p className="font-display text-2xl font-semibold text-[#111111] dark:text-[#F4EFE6]">
              {brand}
            </p>
            <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400">
              {lang === 'hi' ? settings.taglineHi : settings.taglineEn}
            </p>
            {settings.shopAddress && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-neutral-700 dark:text-neutral-300">
                <MapPin className="w-4 h-4 text-[#B8893B] shrink-0" />
                <span>{settings.shopAddress}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm">
            <button
              type="button"
              onClick={onOpenTrack}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl border border-[#E2DACB] dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 hover:border-[#B8893B] hover:text-[#B8893B] transition-colors font-medium"
            >
              <PackageSearch className="w-4 h-4 text-[#B8893B]" />
              <span>{t('trackOrder')}</span>
            </button>
            <button
              type="button"
              onClick={onReplayIntro}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl border border-[#E2DACB] dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-[#B8893B] transition-colors font-medium"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{t('replayIntro')}</span>
            </button>
            <button
              type="button"
              onClick={onOwnerLogin}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#111111] text-white dark:bg-[#B8893B] hover:bg-[#B8893B] dark:hover:bg-[#966D2B] transition-colors font-semibold"
            >
              <Lock className="w-4 h-4" />
              <span>{t('ownerLogin')}</span>
            </button>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-[#EFEAE1] dark:border-neutral-800/80 flex items-center justify-between gap-3 text-xs text-neutral-500">
          <p>© {new Date().getFullYear()} {settings.brandName}</p>
        </div>
      </div>
    </footer>
  );
}
