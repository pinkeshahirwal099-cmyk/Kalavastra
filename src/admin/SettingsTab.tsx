import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Loader2, Play, Save, Upload } from 'lucide-react';
import { saveSettings } from '../firebase';
import { useI18n } from '../i18n';
import type { StoreSettings } from '../types';
import { compressImageFile, isValidUpiId } from '../utils';

interface SettingsTabProps {
  settings: StoreSettings;
  isAdmin: boolean;
  onPreviewIntro: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function SettingsTab({ settings, isAdmin, onPreviewIntro, showToast }: SettingsTabProps) {
  const { t } = useI18n();
  const introFileRef = useRef<HTMLInputElement | null>(null);
  const logoFileRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState({
    brandName: settings.brandName,
    brandNameHi: settings.brandNameHi || '',
    estLabelEn: settings.estLabelEn || '',
    estLabelHi: settings.estLabelHi || '',
    taglineEn: settings.taglineEn,
    taglineHi: settings.taglineHi,
    introImageUrl: settings.introImageUrl,
    introVideoUrl: settings.introVideoUrl || '',
    logoUrl: settings.logoUrl || '',
    upiId: settings.upiId,
    shopPhone: settings.shopPhone,
    whatsappNumber: settings.whatsappNumber,
    shopAddress: settings.shopAddress,
    deliveryCharge: String(settings.deliveryCharge ?? 0),
    freeDeliveryAbove: settings.freeDeliveryAbove ? String(settings.freeDeliveryAbove) : '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>, key: 'introImageUrl' | 'logoUrl') => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, key === 'logoUrl' ? 400 : 900, 0.7);
      setForm((prev) => ({ ...prev, [key]: compressed }));
    } catch {
      showToast(t('errGeneric'), 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.brandName.trim()) return setError(t('brandNameLabel'));
    if (form.upiId.trim() && !isValidUpiId(form.upiId)) return setError(t('errUpiId'));

    setSaving(true);
    try {
      await saveSettings({
        brandName: form.brandName.trim(),
        brandNameHi: form.brandNameHi.trim(),
        estLabelEn: form.estLabelEn.trim(),
        estLabelHi: form.estLabelHi.trim(),
        taglineEn: form.taglineEn.trim(),
        taglineHi: form.taglineHi.trim(),
        introImageUrl: form.introImageUrl.trim(),
        introVideoUrl: form.introVideoUrl.trim(),
        logoUrl: form.logoUrl.trim(),
        upiId: form.upiId.trim(),
        shopPhone: '',
        whatsappNumber: '',
        shopAddress: form.shopAddress.trim(),
        deliveryCharge: Math.max(0, Math.round(Number(form.deliveryCharge) || 0)),
        freeDeliveryAbove: form.freeDeliveryAbove.trim()
          ? Math.max(0, Math.round(Number(form.freeDeliveryAbove) || 0))
          : null,
      });
      showToast(t('settingsSaved'), 'success');
    } catch {
      showToast(t('errGeneric'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full h-11 px-3.5 rounded-xl bg-[#F7F4EF] dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-sm focus:border-[#B8893B] focus:outline-none';

  return (
    <form onSubmit={handleSubmit} className="space-y-5 max-w-3xl">
      <div className="bg-white dark:bg-[#151515] border border-[#E6DFD2] dark:border-neutral-800 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold">{t('settings')}</h2>
          <button
            type="button"
            onClick={onPreviewIntro}
            className="min-h-[38px] px-3.5 rounded-xl border border-[#DDD5C7] dark:border-neutral-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:border-[#B8893B]"
          >
            <Play className="w-3.5 h-3.5 text-[#B8893B]" />
            <span>{t('previewIntro')}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">{t('brandNameLabel')}</label>
            <input
              type="text"
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">{t('brandNameHiLabel')}</label>
            <input
              type="text"
              value={form.brandNameHi}
              onChange={(e) => setForm({ ...form, brandNameHi: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">{t('taglineEnLabel')}</label>
            <input
              type="text"
              value={form.taglineEn}
              onChange={(e) => setForm({ ...form, taglineEn: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">{t('taglineHiLabel')}</label>
            <input
              type="text"
              value={form.taglineHi}
              onChange={(e) => setForm({ ...form, taglineHi: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium mb-1">{t('introImageLabel')}</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={form.introImageUrl}
                onChange={(e) => setForm({ ...form, introImageUrl: e.target.value })}
                className={inputClass}
              />
              <input
                ref={introFileRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleUpload(e, 'introImageUrl')}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => introFileRef.current?.click()}
                className="h-11 px-3.5 rounded-xl border border-[#DDD5C7] dark:border-neutral-700 text-xs font-semibold shrink-0 inline-flex items-center gap-1"
              >
                <Upload className="w-4 h-4 text-[#B8893B]" />
              </button>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium mb-1">{t('introVideoLabel')}</label>
            <input
              type="url"
              value={form.introVideoUrl}
              onChange={(e) => setForm({ ...form, introVideoUrl: e.target.value })}
              placeholder="https://.../fashion.mp4"
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium mb-1">{t('logoLabel')}</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={form.logoUrl}
                onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                className={inputClass}
              />
              <input
                ref={logoFileRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleUpload(e, 'logoUrl')}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => logoFileRef.current?.click()}
                className="h-11 px-3.5 rounded-xl border border-[#DDD5C7] dark:border-neutral-700 text-xs font-semibold shrink-0 inline-flex items-center gap-1"
              >
                <Upload className="w-4 h-4 text-[#B8893B]" />
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">{t('upiIdLabel')}</label>
            <input
              type="text"
              value={form.upiId}
              onChange={(e) => setForm({ ...form, upiId: e.target.value })}
              placeholder="8982138955@fam"
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">{t('deliveryChargeLabel')}</label>
            <input
              type="number"
              min={0}
              value={form.deliveryCharge}
              onChange={(e) => setForm({ ...form, deliveryCharge: e.target.value })}
              className={`${inputClass} tabular-nums`}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">{t('freeDeliveryAboveLabel')}</label>
            <input
              type="number"
              min={0}
              value={form.freeDeliveryAbove}
              onChange={(e) => setForm({ ...form, freeDeliveryAbove: e.target.value })}
              placeholder="999"
              className={`${inputClass} tabular-nums`}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium mb-1">{t('shopAddressLabel')}</label>
            <input
              type="text"
              value={form.shopAddress}
              onChange={(e) => setForm({ ...form, shopAddress: e.target.value })}
              placeholder="Ujjain, Surasa"
              className={inputClass}
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400 font-medium">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={!isAdmin || saving}
          className="min-h-[48px] px-6 rounded-xl bg-[#111111] text-white dark:bg-[#B8893B] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#B8893B] dark:hover:bg-[#966D2B] disabled:opacity-45"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{saving ? t('saving') : t('save')}</span>
        </button>
      </div>

      <p className="text-xs text-neutral-500 leading-relaxed px-1">
        {t('passwordChangeNote')}
      </p>
    </form>
  );
}
