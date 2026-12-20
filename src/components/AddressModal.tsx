import { useState, type FormEvent } from 'react';
import { MapPin, Trash2, X } from 'lucide-react';
import { useI18n } from '../i18n';
import type { SavedCustomerProfile } from '../types';
import { isValidPhone, isValidPincode } from '../utils';

interface AddressModalProps {
  open: boolean;
  profile: SavedCustomerProfile | null;
  onSave: (profile: SavedCustomerProfile) => void;
  onClear: () => void;
  onClose: () => void;
}

export function AddressModal({ open, profile, onSave, onClear, onClose }: AddressModalProps) {
  const { t } = useI18n();
  const [customerName, setCustomerName] = useState(profile?.customerName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [line1, setLine1] = useState(profile?.address.line1 || '');
  const [area, setArea] = useState(profile?.address.area || '');
  const [city, setCity] = useState(profile?.address.city || '');
  const [pincode, setPincode] = useState(profile?.address.pincode || '');
  const [err, setErr] = useState('');

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (customerName.trim().length < 3) return setErr(t('errName'));
    if (!isValidPhone(phone)) return setErr(t('errPhone'));
    if (line1.trim().length < 3) return setErr(t('errAddress'));
    if (city.trim().length < 2) return setErr(t('errCity'));
    if (!isValidPincode(pincode)) return setErr(t('errPincode'));
    setErr('');
    onSave({
      customerName: customerName.trim(),
      phone: phone.trim(),
      address: {
        line1: line1.trim(),
        area: area.trim(),
        city: city.trim(),
        pincode: pincode.trim(),
      },
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[85] bg-black/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('addressProfile')}
    >
      <div
        className="sheet-enter w-full sm:max-w-md max-h-[90vh] overflow-y-auto bg-[#F7F4EF] dark:bg-[#141414] rounded-t-3xl sm:rounded-3xl border border-[#E6DFD2] dark:border-neutral-800 p-5 sm:p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#B8893B]" />
            {t('addressProfile')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="w-9 h-9 rounded-full hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            placeholder={t('fullName')}
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-sm"
          />
          <input
            type="tel"
            inputMode="numeric"
            maxLength={10}
            placeholder={t('mobile')}
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
            className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-sm tabular-nums"
          />
          <input
            type="text"
            placeholder={t('address')}
            value={line1}
            onChange={(e) => setLine1(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-sm"
          />
          <input
            type="text"
            placeholder={t('areaLandmark')}
            value={area}
            onChange={(e) => setArea(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              placeholder={t('city')}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-sm"
            />
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder={t('pincode')}
              value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-sm tabular-nums"
            />
          </div>

          {err && <p className="text-xs text-red-600 dark:text-red-400 font-medium">{err}</p>}

          <div className="flex gap-2.5 pt-2">
            {profile && (
              <button
                type="button"
                onClick={() => {
                  onClear();
                  onClose();
                }}
                className="min-h-[46px] px-3.5 rounded-xl border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-sm inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t('clearSavedAddress')}</span>
              </button>
            )}
            <button
              type="submit"
              className="flex-1 min-h-[46px] rounded-xl bg-[#111111] text-white dark:bg-[#B8893B] font-semibold text-sm hover:bg-[#B8893B] dark:hover:bg-[#966D2B] transition-colors"
            >
              {t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
