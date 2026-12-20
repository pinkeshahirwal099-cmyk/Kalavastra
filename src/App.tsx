import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { ArrowDown, Package } from 'lucide-react';
import { Dashboard } from './admin/Dashboard';
import { Login } from './admin/Login';
import { AddressModal } from './components/AddressModal';
import { CartDrawer } from './components/CartDrawer';
import { Checkout } from './components/Checkout';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Intro } from './components/Intro';
import { OrderSuccess } from './components/OrderSuccess';
import { ProductCard, ProductCardSkeleton } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { ToastContainer } from './components/Toast';
import { TrackOrder } from './components/TrackOrder';
import {
  DEFAULT_SETTINGS,
  isFirebaseConfigured,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
  STORAGE_KEYS,
} from './config';
import {
  subscribeAuth,
  subscribeCategories,
  subscribeProducts,
  subscribeSettings,
  testConnection,
} from './firebase';
import { LanguageProvider, useI18n } from './i18n';
import type {
  AppView,
  CartItem,
  Category,
  PaymentMethod,
  Product,
  SavedCustomerProfile,
  StoreSettings,
  ToastMessage,
} from './types';

type SortOption = 'newest' | 'priceLow' | 'priceHigh';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function StoreApp() {
  const { pick, t } = useI18n();
  const collectionRef = useRef<HTMLElement | null>(null);

  const [view, setView] = useState<AppView>(() => {
    const hash = window.location.hash;
    if (hash === '#/admin') {
      try {
        return localStorage.getItem(STORAGE_KEYS.ownerLoggedIn) === 'true' ? 'admin' : 'admin-login';
      } catch {
        return 'admin-login';
      }
    }
    try {
      return sessionStorage.getItem(STORAGE_KEYS.introSeen) === 'true' ? 'shop' : 'intro';
    } catch {
      return 'intro';
    }
  });

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState<Category[]>(SEED_CATEGORIES);
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cart, setCart] = useState<CartItem[]>(() => readJson<CartItem[]>(STORAGE_KEYS.cart, []));
  const [cartOpen, setCartOpen] = useState(false);
  const [cartBounceKey, setCartBounceKey] = useState(0);

  const [checkoutMode, setCheckoutMode] = useState(false);
  const [successOrder, setSuccessOrder] = useState<{
    orderId: string;
    total: number;
    paymentMethod: PaymentMethod;
  } | null>(null);

  const [trackOpen, setTrackOpen] = useState(false);
  const [addressOpen, setAddressOpen] = useState(false);
  const [savedProfile, setSavedProfile] = useState<SavedCustomerProfile | null>(() =>
    readJson<SavedCustomerProfile | null>(STORAGE_KEYS.profile, null)
  );
  const [lastOrder, setLastOrder] = useState<{ orderId: string; phone: string } | null>(() =>
    readJson<{ orderId: string; phone: string } | null>(STORAGE_KEYS.lastOrder, null)
  );

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  // Boot Firebase listeners
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    testConnection();
    const unsubAuth = subscribeAuth(setFirebaseUser);
    const unsubSettings = subscribeSettings(setSettings);
    const unsubCategories = subscribeCategories((cats) => {
      setCategories(cats.length > 0 ? cats : SEED_CATEGORIES);
    });
    const unsubProducts = subscribeProducts(
      false,
      (list) => {
        setProducts(list);
        setProductsLoading(false);
      },
      () => setProductsLoading(false)
    );
    return () => {
      unsubAuth();
      unsubSettings();
      unsubCategories();
      unsubProducts();
    };
  }, []);

  // Sync cart to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
    } catch {
      // Ignore storage error
    }
  }, [cart]);

  // Keep page hash in sync for admin route
  useEffect(() => {
    if (view === 'admin' || view === 'admin-login') {
      window.location.hash = '#/admin';
    } else if (window.location.hash === '#/admin') {
      window.location.hash = '';
    }
  }, [view]);

  // If Firestore catalog is completely empty on first launch, gracefully display curated showcase items
  // with zero automatic writes from customer sessions. Admin can seed them to Firestore in one tap.
  const displayProducts: Product[] = useMemo(() => {
    if (products.length > 0) return products;
    if (productsLoading) return [];
    return SEED_PRODUCTS.map((p) => ({
      ...p,
      createdAt: null,
      updatedAt: null,
    }));
  }, [products, productsLoading]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = displayProducts.filter((p) => {
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (q) {
        const hay = `${p.nameEn} ${p.nameHi} ${p.descriptionEn} ${p.descriptionHi}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (sortBy === 'priceLow') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'priceHigh') return [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [displayProducts, selectedCategory, searchQuery, sortBy]);

  const handleEnterStore = () => {
    try {
      sessionStorage.setItem(STORAGE_KEYS.introSeen, 'true');
    } catch {
      // Ignore storage error
    }
    setView('shop');
  };

  const handleAddToCart = (product: Product, size: string, qty: number, silent = false) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id && i.size === size);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          qty: Math.min(product.stock, next[idx].qty + qty),
          price: product.price,
        };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          nameEn: product.nameEn,
          nameHi: product.nameHi,
          size,
          qty,
          price: product.price,
          image: product.images[0] || '',
        },
      ];
    });
    setCartBounceKey((k) => k + 1);
    if (!silent) showToast(t('addedToCart'), 'success');
  };

  const handleBuyNow = (product: Product, size: string, qty: number) => {
    handleAddToCart(product, size, qty, true);
    setSelectedProduct(null);
    setCartOpen(false);
    setSuccessOrder(null);
    setCheckoutMode(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateQty = (productId: string, size: string, qty: number) => {
    setCart((prev) =>
      prev.map((i) => (i.productId === productId && i.size === size ? { ...i, qty } : i))
    );
  };

  const handleRemoveItem = (productId: string, size: string) => {
    setCart((prev) => prev.filter((i) => !(i.productId === productId && i.size === size)));
  };

  const handleSaveProfile = (profile: SavedCustomerProfile) => {
    setSavedProfile(profile);
    try {
      localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    } catch {
      // Ignore storage error
    }
    showToast(t('profileSaved'), 'success');
  };

  const handleClearProfile = () => {
    setSavedProfile(null);
    try {
      localStorage.removeItem(STORAGE_KEYS.profile);
    } catch {
      // Ignore storage error
    }
  };

  const handleOrderSuccess = (payload: {
    orderId: string;
    total: number;
    paymentMethod: PaymentMethod;
    phone: string;
  }) => {
    setCart([]);
    setCheckoutMode(false);
    setSuccessOrder({
      orderId: payload.orderId,
      total: payload.total,
      paymentMethod: payload.paymentMethod,
    });
    const last = { orderId: payload.orderId, phone: payload.phone };
    setLastOrder(last);
    try {
      localStorage.setItem(STORAGE_KEYS.lastOrder, JSON.stringify(last));
    } catch {
      // Ignore storage error
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOwnerLoginClick = () => {
    try {
      const logged = localStorage.getItem(STORAGE_KEYS.ownerLoggedIn) === 'true';
      setView(logged ? 'admin' : 'admin-login');
    } catch {
      setView('admin-login');
    }
    window.scrollTo({ top: 0 });
  };

  const handleOwnerLogout = () => {
    try {
      localStorage.removeItem(STORAGE_KEYS.ownerLoggedIn);
    } catch {
      // Ignore storage error
    }
    setView('shop');
  };

  // Friendly setup guard if Firebase keys were ever placeholders
  if (!isFirebaseConfigured) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F4EF] dark:bg-[#0C0C0C] p-6">
        <div className="max-w-md w-full bg-white dark:bg-[#151515] border border-[#E6DFD2] dark:border-neutral-800 rounded-3xl p-8 text-center space-y-3">
          <h1 className="font-display text-2xl font-semibold">{t('setupMissingTitle')}</h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">{t('setupMissingBody')}</p>
        </div>
      </div>
    );
  }

  const cartCount = cart.reduce((sum, i) => sum + i.qty, 0);

  return (
    <>
      <ToastContainer toasts={toasts} />

      {view === 'intro' && <Intro settings={settings} onEnter={handleEnterStore} />}

      {view === 'admin-login' && (
        <Login
          settings={settings}
          onSuccess={() => setView('admin')}
          onBackToShop={() => setView('shop')}
          showToast={showToast}
        />
      )}

      {view === 'admin' && (
        <Dashboard
          firebaseUser={firebaseUser}
          categories={categories}
          settings={settings}
          onViewShop={() => setView('shop')}
          onPreviewIntro={() => setView('intro')}
          onLogout={handleOwnerLogout}
          showToast={showToast}
        />
      )}

      {view === 'shop' && (
        <div className="min-h-screen flex flex-col bg-[#F7F4EF] dark:bg-[#0C0C0C] text-[#111111] dark:text-[#F4EFE6]">
          {checkoutMode ? (
            <Checkout
              cart={cart}
              products={displayProducts}
              settings={settings}
              savedProfile={savedProfile}
              onSaveProfile={handleSaveProfile}
              onCancel={() => setCheckoutMode(false)}
              onOrderSuccess={handleOrderSuccess}
              showToast={showToast}
            />
          ) : successOrder ? (
            <>
              <Header
                settings={settings}
                cartCount={cartCount}
                cartBounceKey={cartBounceKey}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onOpenCart={() => setCartOpen(true)}
                onOpenTrack={() => setTrackOpen(true)}
                onOpenAddress={() => setAddressOpen(true)}
                onOwnerLogin={handleOwnerLoginClick}
                onBrandClick={() => {
                  setSuccessOrder(null);
                  setSelectedCategory('all');
                }}
              />
              <OrderSuccess
                orderId={successOrder.orderId}
                total={successOrder.total}
                paymentMethod={successOrder.paymentMethod}
                onTrackOrder={() => setTrackOpen(true)}
                onContinue={() => setSuccessOrder(null)}
              />
              <Footer
                settings={settings}
                onOpenTrack={() => setTrackOpen(true)}
                onReplayIntro={() => setView('intro')}
                onOwnerLogin={handleOwnerLoginClick}
              />
            </>
          ) : (
            <>
              <Header
                settings={settings}
                cartCount={cartCount}
                cartBounceKey={cartBounceKey}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onOpenCart={() => setCartOpen(true)}
                onOpenTrack={() => setTrackOpen(true)}
                onOpenAddress={() => setAddressOpen(true)}
                onOwnerLogin={handleOwnerLoginClick}
                onBrandClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />

              <main className="flex-1">
                {/* Compact Editorial Hero Strip — keeps products visible right away */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-5 sm:pt-8 sm:pb-7">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6DFD2] dark:border-neutral-800 pb-6">
                    <div className="max-w-2xl">
                      <h1
                        className="font-display font-semibold tracking-tight text-[#111111] dark:text-[#F4EFE6]"
                        style={{ fontSize: 'clamp(1.75rem, 3.8vw, 2.75rem)', textWrap: 'balance' }}
                      >
                        {t('heroHeadline')}
                      </h1>
                      <p className="mt-2 text-sm sm:text-base text-neutral-600 dark:text-neutral-400">
                        {t('heroSubline')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => collectionRef.current?.scrollIntoView({ behavior: 'smooth' })}
                      className="self-start sm:self-auto min-h-[44px] px-6 rounded-xl bg-[#111111] text-white dark:bg-[#B8893B] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#B8893B] dark:hover:bg-[#966D2B] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
                    >
                      <span>{t('shopNow')}</span>
                      <ArrowDown className="w-4 h-4" />
                    </button>
                  </div>
                </section>

                {/* Category chips & Sort */}
                <section
                  ref={collectionRef}
                  className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div
                      className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
                      role="tablist"
                      aria-label={t('categories')}
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={selectedCategory === 'all'}
                        onClick={() => setSelectedCategory('all')}
                        className={`min-h-[40px] px-4 rounded-xl text-sm font-semibold border whitespace-nowrap shrink-0 transition-colors ${
                          selectedCategory === 'all'
                            ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#B8893B] dark:border-[#B8893B]'
                            : 'bg-white dark:bg-[#151515] text-neutral-700 dark:text-neutral-300 border-[#E2DACB] dark:border-neutral-800 hover:border-[#B8893B]'
                        }`}
                      >
                        {t('all')}
                      </button>
                      {categories.map((cat) => {
                        const active = selectedCategory === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setSelectedCategory(cat.id)}
                            className={`min-h-[40px] px-4 rounded-xl text-sm font-semibold border whitespace-nowrap shrink-0 transition-colors ${
                              active
                                ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#B8893B] dark:border-[#B8893B]'
                                : 'bg-white dark:bg-[#151515] text-neutral-700 dark:text-neutral-300 border-[#E2DACB] dark:border-neutral-800 hover:border-[#B8893B]'
                            }`}
                          >
                            {pick(cat.nameEn, cat.nameHi)}
                          </button>
                        );
                      })}
                    </div>

                    <select
                      aria-label="Sort products"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      className="h-10 px-3.5 rounded-xl bg-white dark:bg-[#151515] border border-[#E2DACB] dark:border-neutral-800 text-sm font-medium self-start sm:self-auto shrink-0 focus:border-[#B8893B] focus:outline-none"
                    >
                      <option value="newest">{t('sortNewest')}</option>
                      <option value="priceLow">{t('sortPriceLow')}</option>
                      <option value="priceHigh">{t('sortPriceHigh')}</option>
                    </select>
                  </div>

                  {/* Responsive Product Grid: 2 cols mobile, 3 cols tablet, 4 cols desktop */}
                  {productsLoading ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5 lg:gap-6">
                      {Array.from({ length: 8 }).map((_, idx) => (
                        <ProductCardSkeleton key={idx} />
                      ))}
                    </div>
                  ) : filteredProducts.length === 0 ? (
                    <div className="py-16 text-center space-y-4 bg-white dark:bg-[#151515] border border-[#E6DFD2] dark:border-neutral-800 rounded-3xl">
                      <Package className="w-10 h-10 mx-auto text-[#B8893B]/70" />
                      <p className="text-base font-medium text-neutral-700 dark:text-neutral-300">
                        {t('noProductsFound')}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setSelectedCategory('all');
                        }}
                        className="min-h-[44px] px-5 rounded-xl bg-[#111111] text-white dark:bg-[#B8893B] text-sm font-semibold"
                      >
                        {t('resetFilters')}
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5 lg:gap-6">
                      {filteredProducts.map((product) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          onSelect={setSelectedProduct}
                        />
                      ))}
                    </div>
                  )}
                </section>
              </main>

              <Footer
                settings={settings}
                onOpenTrack={() => setTrackOpen(true)}
                onReplayIntro={() => setView('intro')}
                onOwnerLogin={handleOwnerLoginClick}
              />
            </>
          )}

          {/* Modals & Drawers */}
          {selectedProduct && (
            <ProductModal
              product={selectedProduct}
              onClose={() => setSelectedProduct(null)}
              onAddToCart={(prod, size, qty) => handleAddToCart(prod, size, qty)}
              onBuyNow={handleBuyNow}
            />
          )}

          <CartDrawer
            open={cartOpen}
            cart={cart}
            products={displayProducts}
            settings={settings}
            onClose={() => setCartOpen(false)}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveItem}
            onCheckout={() => {
              setCartOpen(false);
              setSuccessOrder(null);
              setCheckoutMode(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />

          <TrackOrder
            open={trackOpen}
            lastOrder={lastOrder}
            onClose={() => setTrackOpen(false)}
          />

          <AddressModal
            open={addressOpen}
            profile={savedProfile}
            onSave={handleSaveProfile}
            onClear={handleClearProfile}
            onClose={() => setAddressOpen(false)}
          />
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <StoreApp />
      </LanguageProvider>
    </ErrorBoundary>
  );
}
