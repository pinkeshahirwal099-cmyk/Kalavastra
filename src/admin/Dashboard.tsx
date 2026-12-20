import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ExternalLink,
  FolderKanban,
  LogOut,
  Package,
  Plus,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { STORAGE_KEYS } from '../config';
import {
  isVerifiedAdminUser,
  signInOwnerWithGoogle,
  signOutFirebase,
  subscribeOrders,
  subscribeProducts,
} from '../firebase';
import { useI18n } from '../i18n';
import type { Category, Order, Product, StoreSettings } from '../types';
import { playOrderChime } from '../utils';
import { CategoriesTab } from './CategoriesTab';
import { OrdersTab } from './OrdersTab';
import { ProductForm } from './ProductForm';
import { ProductsTab } from './ProductsTab';
import { SettingsTab } from './SettingsTab';

type AdminTab = 'orders' | 'products' | 'categories' | 'settings';

interface DashboardProps {
  firebaseUser: User | null;
  categories: Category[];
  settings: StoreSettings;
  onViewShop: () => void;
  onPreviewIntro: () => void;
  onLogout: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function Dashboard({
  firebaseUser,
  categories,
  settings,
  onViewShop,
  onPreviewIntro,
  onLogout,
  showToast,
}: DashboardProps) {
  const { lang, setLang, t } = useI18n();
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [highlightedIds, setHighlightedIds] = useState<Set<string>>(new Set());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.soundEnabled) !== 'false';
    } catch {
      return true;
    }
  });
  const [connectingGoogle, setConnectingGoogle] = useState(false);
  const [addingProduct, setAddingProduct] = useState(false);

  const isAdmin = isVerifiedAdminUser(firebaseUser);
  const initialOrdersLoadedRef = useRef(false);
  const knownOrderIdsRef = useRef<Set<string>>(new Set());

  const handleOpenAddProduct = () => {
    if (!isAdmin) {
      setActiveTab('products');
      showToast(t('googleAdminConnectDesc'), 'info');
      return;
    }
    setAddingProduct(true);
  };

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEYS.soundEnabled, String(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  // Subscribe to ALL products (including hidden) when verified admin, else public active products
  useEffect(() => {
    setProductsLoading(true);
    const unsub = subscribeProducts(
      isAdmin,
      (list) => {
        setProducts(list);
        setProductsLoading(false);
      },
      () => setProductsLoading(false)
    );
    return unsub;
  }, [isAdmin]);

  // Subscribe to private orders ONLY when verified admin (enforced by Firestore rules!)
  useEffect(() => {
    if (!isAdmin) {
      setOrders([]);
      setOrdersLoading(false);
      initialOrdersLoadedRef.current = false;
      knownOrderIdsRef.current.clear();
      return;
    }
    setOrdersLoading(true);
    const unsub = subscribeOrders(
      (list) => {
        setOrders(list);
        setOrdersLoading(false);

        if (!initialOrdersLoadedRef.current) {
          knownOrderIdsRef.current = new Set(list.map((o) => o.orderId));
          initialOrdersLoadedRef.current = true;
          return;
        }

        const freshIds: string[] = [];
        for (const o of list) {
          if (!knownOrderIdsRef.current.has(o.orderId)) {
            freshIds.push(o.orderId);
            knownOrderIdsRef.current.add(o.orderId);
          }
        }
        if (freshIds.length > 0) {
          if (soundEnabled) playOrderChime();
          showToast(t('newOrderAlert'), 'info');
          setHighlightedIds((prev) => new Set([...prev, ...freshIds]));
          window.setTimeout(() => {
            setHighlightedIds((prev) => {
              const copy = new Set(prev);
              freshIds.forEach((id) => copy.delete(id));
              return copy;
            });
          }, 8000);
        }
      },
      () => {
        setOrdersLoading(false);
      }
    );
    return unsub;
  }, [isAdmin, soundEnabled, showToast, t]);

  const handleConnectGoogle = async () => {
    setConnectingGoogle(true);
    try {
      const user = await signInOwnerWithGoogle();
      if (isVerifiedAdminUser(user)) {
        showToast(t('googleConnected'), 'success');
      } else {
        showToast(t('errGeneric'), 'error');
      }
    } catch (err) {
      console.error('Google connect failed:', err);
      showToast(t('errGeneric'), 'error');
    } finally {
      setConnectingGoogle(false);
    }
  };

  const handleFullLogout = async () => {
    try {
      await signOutFirebase();
    } catch {
      // Ignore signout error
    }
    onLogout();
  };

  const newOrderCount = orders.filter((o) => o.status === 'new').length;

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof ShoppingBag; badge?: number }> = [
    { id: 'orders', label: t('orders'), icon: ShoppingBag, badge: newOrderCount },
    { id: 'products', label: t('products'), icon: Package },
    { id: 'categories', label: t('categories'), icon: FolderKanban },
    { id: 'settings', label: t('settings'), icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F7F4EF] dark:bg-[#0C0C0C] text-[#111111] dark:text-[#F4EFE6] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[#E6DFD2] dark:border-neutral-800 bg-white dark:bg-[#121212] p-5 sticky top-0 h-screen">
        <div className="mb-6">
          <p className="font-display text-2xl font-semibold text-[#111111] dark:text-[#F4EFE6]">
            {lang === 'hi' && settings.brandNameHi ? settings.brandNameHi : settings.brandName}
          </p>
          <p className="text-xs text-neutral-500 mt-1">{t('welcomeOwner')}</p>
        </div>

        <button
          type="button"
          onClick={handleOpenAddProduct}
          className="mb-5 w-full min-h-[44px] px-3.5 rounded-xl bg-[#B8893B] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#966D2B] transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span className="truncate">{t('addNewProduct')}</span>
        </button>

        <nav className="flex-1 space-y-1.5" aria-label="Admin sections">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[46px] px-3.5 rounded-xl flex items-center justify-between text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#111111] text-white dark:bg-[#B8893B]'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-[#F7F4EF] dark:hover:bg-neutral-800'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </span>
                {item.badge && item.badge > 0 ? (
                  <span
                    className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center tabular-nums ${
                      active ? 'bg-[#B8893B] text-white dark:bg-[#111111]' : 'bg-blue-600 text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 pt-4 border-t border-[#EAE3D7] dark:border-neutral-800">
          <button
            type="button"
            onClick={onViewShop}
            className="w-full min-h-[42px] px-3.5 rounded-xl text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-[#F7F4EF] dark:hover:bg-neutral-800 flex items-center gap-2.5"
          >
            <ExternalLink className="w-4 h-4 text-[#B8893B]" />
            <span>{t('viewShop')}</span>
          </button>
          <button
            type="button"
            onClick={handleFullLogout}
            className="w-full min-h-[42px] px-3.5 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center gap-2.5"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('logout')}</span>
          </button>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-[#F7F4EF]/95 dark:bg-[#0C0C0C]/95 backdrop-blur-md border-b border-[#E6DFD2] dark:border-neutral-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-xl font-semibold truncate">
              {t('welcomeOwner')}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenAddProduct}
              className="min-h-[40px] px-3 sm:px-4 rounded-xl bg-[#B8893B] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-[#966D2B] transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{t('addNewProduct')}</span>
              <span className="sm:hidden">{t('products')}</span>
            </button>

            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? t('soundOn') : t('soundOff')}
              title={soundEnabled ? t('soundOn') : t('soundOff')}
              className="w-10 h-10 rounded-xl bg-white dark:bg-[#181818] border border-[#E2DACB] dark:border-neutral-800 flex items-center justify-center text-[#111111] dark:text-[#F4EFE6]"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#B8893B]" />
              ) : (
                <VolumeX className="w-4 h-4 text-neutral-400" />
              )}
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

            <button
              type="button"
              onClick={onViewShop}
              className="lg:hidden min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#181818] border border-[#E2DACB] dark:border-neutral-800 text-xs font-semibold whitespace-nowrap"
            >
              {t('viewShop')}
            </button>

            <button
              type="button"
              onClick={handleFullLogout}
              aria-label={t('logout')}
              className="lg:hidden w-10 h-10 rounded-xl bg-white dark:bg-[#181818] border border-[#E2DACB] dark:border-neutral-800 flex items-center justify-center text-red-600 dark:text-red-400"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Banner prompting verified Google Sign-In when only local password was entered */}
        {!isAdmin && (
          <div className="mx-4 sm:mx-6 mt-4 p-4 sm:p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#B8893B] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-sm text-[#111111] dark:text-[#F4EFE6]">
                  {t('googleAdminConnectTitle')}
                </p>
                <p className="text-xs text-neutral-700 dark:text-neutral-300 mt-0.5 leading-relaxed">
                  {t('googleAdminConnectDesc')}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={connectingGoogle}
              onClick={handleConnectGoogle}
              className="min-h-[44px] px-5 rounded-xl bg-[#111111] text-white dark:bg-[#B8893B] font-semibold text-sm whitespace-nowrap hover:bg-[#B8893B] dark:hover:bg-[#966D2B] transition-colors shrink-0"
            >
              {connectingGoogle ? '...' : t('googleSignInBtn')}
            </button>
          </div>
        )}

        {/* Active Tab Body */}
        <main className="flex-1 p-4 sm:p-6 pb-28 lg:pb-10 max-w-6xl w-full mx-auto">
          {activeTab === 'orders' && (
            <OrdersTab
              orders={orders}
              loading={ordersLoading}
              settings={settings}
              highlightedIds={highlightedIds}
              isAdmin={isAdmin}
              showToast={showToast}
            />
          )}
          {activeTab === 'products' && (
            <ProductsTab
              products={products}
              loading={productsLoading}
              categories={categories}
              isAdmin={isAdmin}
              showToast={showToast}
            />
          )}
          {activeTab === 'categories' && (
            <CategoriesTab
              categories={categories}
              products={products}
              isAdmin={isAdmin}
              showToast={showToast}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsTab
              settings={settings}
              isAdmin={isAdmin}
              onPreviewIntro={onPreviewIntro}
              showToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Admin tabs"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#121212]/95 backdrop-blur-md border-t border-[#E6DFD2] dark:border-neutral-800 grid grid-cols-4"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                active ? 'text-[#B8893B]' : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {item.badge && item.badge > 0 ? (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {item.badge}
                  </span>
                ) : null}
              </div>
              <span className="truncate max-w-[76px]">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {addingProduct && (
        <ProductForm
          product={null}
          categories={categories}
          onClose={() => setAddingProduct(false)}
          onSaved={() => {
            setAddingProduct(false);
            setActiveTab('products');
          }}
          showToast={showToast}
        />
      )}
    </div>
  );
}
