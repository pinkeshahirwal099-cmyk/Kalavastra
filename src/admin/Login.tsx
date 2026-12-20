import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react';
import { OWNER, STORAGE_KEYS } from '../config';
import { useI18n } from '../i18n';
import type { StoreSettings } from '../types';

interface LoginProps {
  settings: StoreSettings;
  onSuccess: () => void;
  onBackToShop: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function Login({ settings, onSuccess, onBackToShop }: LoginProps) {
  const { lang, setLang, t } = useI18n();
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [lockSeconds, setLockSeconds] = useState(0);

  // Restore active lockout timer from localStorage
  useEffect(() => {
    const checkLock = () => {
      try {
        const until = Number(localStorage.getItem(STORAGE_KEYS.loginLockedUntil) || '0');
        const remaining = Math.ceil((until - Date.now()) / 1000);
        setLockSeconds(remaining > 0 ? remaining : 0);
      } catch {
        setLockSeconds(0);
      }
    };
    checkLock();
    const timer = window.setInterval(checkLock, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (lockSeconds > 0) return;

    const nameOk = name.trim().toLowerCase() === OWNER.name.toLowerCase();
    const passOk = password === OWNER.password;

    if (nameOk && passOk) {
      try {
        localStorage.setItem(STORAGE_KEYS.ownerLoggedIn, 'true');
        localStorage.removeItem(STORAGE_KEYS.loginAttempts);
        localStorage.removeItem(STORAGE_KEYS.loginLockedUntil);
      } catch {
        // Ignore storage error
      }
      setError('');
      onSuccess();
      return;
    }

    try {
      const prev = Number(localStorage.getItem(STORAGE_KEYS.loginAttempts) || '0');
      const next = prev + 1;
      if (next >= 5) {
        const until = Date.now() + 60_000;
        localStorage.setItem(STORAGE_KEYS.loginLockedUntil, String(until));
        localStorage.setItem(STORAGE_KEYS.loginAttempts, '0');
        setLockSeconds(60);
      } else {
        localStorage.setItem(STORAGE_KEYS.loginAttempts, String(next));
      }
    } catch {
      // Ignore storage error
    }
    setError(t('wrongCredentials'));
  };

  return (
    <div className="min-h-screen bg-[#F7F4EF] dark:bg-[#0C0C0C] text-[#111111] dark:text-[#F4EFE6] flex flex-col justify-between p-5 sm:p-8">
      <div className="max-w-md w-full mx-auto flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToShop}
          className="inline-flex items-center gap-1.5 min-h-[40px] text-sm font-medium hover:text-[#B8893B] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('backToShop')}</span>
        </button>

        <div className="inline-flex items-center rounded-lg bg-white dark:bg-[#181818] border border-[#E2DACB] dark:border-neutral-800 p-0.5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`px-2 py-1 rounded-md ${
              lang === 'en' ? 'bg-[#111111] text-white dark:bg-[#B8893B]' : 'text-neutral-500'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLang('hi')}
            className={`px-2 py-1 rounded-md ${
              lang === 'hi' ? 'bg-[#111111] text-white dark:bg-[#B8893B]' : 'text-neutral-500'
            }`}
          >
            हिं
          </button>
        </div>
      </div>

      <div className="w-full max-w-md mx-auto bg-white dark:bg-[#151515] border border-[#E6DFD2] dark:border-neutral-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 my-8">
        <div className="text-center space-y-2">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-[#F7F4EF] dark:bg-[#1F1F1F] border border-[#E5DEC9] dark:border-neutral-700 flex items-center justify-center text-[#B8893B]">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold">
            {t('ownerLogin')}
          </h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">{settings.brandName}</p>
        </div>

        {/* Strict Password-Protected Owner Gate */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="owner-name" className="block text-sm font-medium mb-1.5">
              {t('ownerName')}
            </label>
            <input
              id="owner-name"
              type="text"
              autoComplete="username"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={lockSeconds > 0}
              placeholder="Pinkesh"
              className="w-full h-12 px-3.5 rounded-xl bg-[#F7F4EF] dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-[16px] focus:border-[#B8893B] focus:outline-none disabled:opacity-50"
            />
          </div>

          <div>
            <label htmlFor="owner-pass" className="block text-sm font-medium mb-1.5">
              {t('password')}
            </label>
            <div className="relative">
              <input
                id="owner-pass"
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={lockSeconds > 0}
                className="w-full h-12 pl-3.5 pr-12 rounded-xl bg-[#F7F4EF] dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-[16px] focus:border-[#B8893B] focus:outline-none disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                aria-label={showPass ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-neutral-500 hover:text-[#111111] dark:hover:text-white"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {lockSeconds > 0 && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400 font-medium text-center tabular-nums">
              {t('loginLocked')} {lockSeconds}s
            </p>
          )}

          {error && lockSeconds === 0 && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400 font-medium text-center">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={lockSeconds > 0}
            className="w-full min-h-[48px] rounded-xl bg-[#111111] text-white dark:bg-[#B8893B] font-semibold text-sm hover:bg-[#B8893B] dark:hover:bg-[#966D2B] active:scale-[0.98] transition-all disabled:opacity-50"
          >
            {t('loginBtn')}
          </button>
        </form>

        <p className="text-xs text-neutral-500 text-center leading-relaxed">
          {lang === 'hi'
            ? 'यह सेक्शन केवल ओनर के लिए पासवर्ड से सुरक्षित है। बिना सही पासवर्ड के कोई भी अंदर नहीं जा सकता।'
            : 'This section is locked behind the owner password. Nobody can access orders or delivery controls without it.'}
        </p>
      </div>

      <div className="h-4" />
    </div>
  );
}
