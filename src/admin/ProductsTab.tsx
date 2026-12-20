import { useMemo, useState } from 'react';
import {
  Eye,
  EyeOff,
  Loader2,
  PackageCheck,
  PackageX,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { deleteProduct, seedSampleCatalog, updateProduct } from '../firebase';
import { useI18n } from '../i18n';
import type { Category, Product } from '../types';
import { formatMoney } from '../utils';
import { ProductForm } from './ProductForm';

interface ProductsTabProps {
  products: Product[];
  loading: boolean;
  categories: Category[];
  isAdmin: boolean;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function ProductsTab({
  products,
  loading,
  categories,
  isAdmin,
  showToast,
}: ProductsTabProps) {
  const { pick, t } = useI18n();
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'out_of_stock'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Product | null | undefined>(undefined);
  const [deletingTarget, setDeletingTarget] = useState<Product | null>(null);
  const [seeding, setSeeding] = useState(false);

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const counts = useMemo(() => {
    let outCount = 0;
    for (const p of products) {
      if (p.stock <= 0) outCount++;
    }
    return { all: products.length, inStock: products.length - outCount, outOfStock: outCount };
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (stockFilter === 'in_stock' && p.stock <= 0) return false;
      if (stockFilter === 'out_of_stock' && p.stock > 0) return false;
      if (!q) return true;
      return `${p.nameEn} ${p.nameHi} ${p.descriptionEn} ${p.descriptionHi}`.toLowerCase().includes(q);
    });
  }, [products, search, stockFilter]);

  const ensureAdmin = () => {
    if (!isAdmin) {
      showToast(t('googleAdminConnectDesc'), 'info');
      return false;
    }
    return true;
  };

  const handleToggleActive = async (prod: Product) => {
    if (!ensureAdmin()) return;
    setBusyId(prod.id);
    try {
      await updateProduct(prod.id, { active: !prod.active });
    } catch {
      showToast(t('errGeneric'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleSetStockStatus = async (prod: Product, makeOutOfStock: boolean) => {
    if (!ensureAdmin()) return;
    setBusyId(prod.id);
    try {
      await updateProduct(prod.id, { stock: makeOutOfStock ? 0 : 10 });
      showToast(
        makeOutOfStock ? t('productMarkedOutOfStock') : t('productRestocked'),
        'success'
      );
    } catch {
      showToast(t('errGeneric'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTarget) return;
    try {
      await deleteProduct(deletingTarget.id);
      showToast(t('productDeleted'), 'success');
    } catch {
      showToast(t('errGeneric'), 'error');
    } finally {
      setDeletingTarget(null);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await seedSampleCatalog();
      if (res.seeded) showToast(t('seedDone'), 'success');
    } catch {
      showToast(t('errGeneric'), 'error');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('search')}
            className="w-full h-11 pl-10 pr-3 rounded-xl bg-white dark:bg-[#151515] border border-[#E2DACB] dark:border-neutral-800 text-sm focus:border-[#B8893B] focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            if (!ensureAdmin()) return;
            setEditing(null);
          }}
          className="min-h-[44px] px-5 rounded-xl bg-[#111111] text-white dark:bg-[#B8893B] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#B8893B] dark:hover:bg-[#966D2B] whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>{t('addNewProduct')}</span>
        </button>
      </div>

      {/* Stock Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {(
          [
            { key: 'all', label: `${t('filterAll')} (${counts.all})` },
            { key: 'in_stock', label: `${t('inStock')} (${counts.inStock})` },
            { key: 'out_of_stock', label: `${t('outOfStock')} (${counts.outOfStock})` },
          ] as const
        ).map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={() => setStockFilter(chip.key)}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors tabular-nums ${
              stockFilter === chip.key
                ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#B8893B] dark:border-[#B8893B]'
                : 'bg-white dark:bg-[#151515] text-neutral-700 dark:text-neutral-300 border-[#E2DACB] dark:border-neutral-800 hover:border-[#B8893B]'
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Explicit one-time sample catalog button when empty */}
      {isAdmin && !loading && products.length === 0 && (
        <div className="bg-white dark:bg-[#151515] border border-dashed border-[#B8893B]/60 rounded-2xl p-6 text-center space-y-3">
          <p className="text-sm text-neutral-700 dark:text-neutral-300">
            {t('noProductsFound')}
          </p>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="min-h-[44px] px-5 rounded-xl bg-[#B8893B] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#966D2B] disabled:opacity-60"
          >
            {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{t('seedSampleCatalog')}</span>
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-white dark:bg-[#151515] border border-[#E6DFD2] dark:border-neutral-800 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((prod) => {
            const cat = catMap.get(prod.categoryId);
            return (
              <div
                key={prod.id}
                className="bg-white dark:bg-[#151515] border border-[#E6DFD2] dark:border-neutral-800 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3.5"
              >
                <div className="flex items-center gap-3.5 flex-1 min-w-0">
                  <img
                    src={prod.images[0]}
                    alt={pick(prod.nameEn, prod.nameHi)}
                    referrerPolicy="no-referrer"
                    className={`w-16 h-20 rounded-xl object-cover bg-[#EFEAE1] shrink-0 ${
                      !prod.active ? 'opacity-50' : ''
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-sm sm:text-base truncate text-[#111111] dark:text-[#F4EFE6]">
                      {pick(prod.nameEn, prod.nameHi)}
                    </h3>
                    <p className="text-xs text-neutral-500 mt-0.5 truncate">
                      {cat ? pick(cat.nameEn, cat.nameHi) : prod.categoryId} ·{' '}
                      <span className="tabular-nums font-semibold text-[#111111] dark:text-[#F4EFE6]">
                        {formatMoney(prod.price)}
                      </span>{' '}
                      ·{' '}
                      <span
                        className={`tabular-nums font-medium ${
                          prod.stock <= 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {prod.stock <= 0 ? t('outOfStock') : `${prod.stock} ${t('leftInStock')}`}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#EFEAE1] dark:border-neutral-800">
                  <button
                    type="button"
                    disabled={busyId === prod.id}
                    onClick={() => handleToggleActive(prod)}
                    className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 disabled:opacity-50 ${
                      prod.active
                        ? 'border-emerald-300 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300'
                        : 'border-neutral-300 text-neutral-600 bg-neutral-100 dark:bg-neutral-800 dark:border-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    {prod.active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{prod.active ? 'Active' : t('hiddenLabel')}</span>
                  </button>

                  {prod.stock > 0 ? (
                    <button
                      type="button"
                      disabled={busyId === prod.id}
                      onClick={() => handleSetStockStatus(prod, true)}
                      className="min-h-[38px] px-3 rounded-lg border border-orange-300 bg-orange-50/70 dark:bg-orange-950/40 dark:border-orange-800 text-orange-700 dark:text-orange-300 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap hover:bg-orange-100 dark:hover:bg-orange-950/70 disabled:opacity-50"
                    >
                      <PackageX className="w-3.5 h-3.5" />
                      <span>{t('markOutOfStock')}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === prod.id}
                      onClick={() => handleSetStockStatus(prod, false)}
                      className="min-h-[38px] px-3 rounded-lg border border-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/40 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap hover:bg-emerald-100 dark:hover:bg-emerald-950/70 disabled:opacity-50"
                    >
                      <PackageCheck className="w-3.5 h-3.5" />
                      <span>{t('markInStock')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (!ensureAdmin()) return;
                      setEditing(prod);
                    }}
                    className="min-h-[38px] px-3 rounded-lg border border-[#E2DACB] dark:border-neutral-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:border-[#B8893B]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>{t('edit')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!ensureAdmin()) return;
                      setDeletingTarget(prod);
                    }}
                    className="min-h-[38px] px-3 rounded-lg border border-red-200 dark:border-red-800 bg-red-50/60 dark:bg-red-950/35 text-red-600 dark:text-red-400 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-red-100 dark:hover:bg-red-950/60 whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t('delete')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing !== undefined && (
        <ProductForm
          product={editing}
          categories={categories}
          onClose={() => setEditing(undefined)}
          onSaved={() => setEditing(undefined)}
          onDeleted={() => setEditing(undefined)}
          showToast={showToast}
        />
      )}

      {deletingTarget && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4"
          onClick={() => setDeletingTarget(null)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-[#161616] rounded-2xl p-6 space-y-4 border border-[#E6DFD2] dark:border-neutral-800 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-sm font-medium leading-relaxed">{t('confirmDelete')}</p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setDeletingTarget(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-[#DDD5C7] dark:border-neutral-700 text-sm font-semibold"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="flex-1 min-h-[44px] rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700"
              >
                {t('delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
