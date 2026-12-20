import { useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { addCategory, deleteCategory, swapCategoryOrder, updateCategory } from '../firebase';
import { useI18n } from '../i18n';
import type { Category, Product } from '../types';

interface CategoriesTabProps {
  categories: Category[];
  products: Product[];
  isAdmin: boolean;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function CategoriesTab({ categories, products, isAdmin, showToast }: CategoriesTabProps) {
  const { pick, t } = useI18n();
  const [newEn, setNewEn] = useState('');
  const [newHi, setNewHi] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [editEn, setEditEn] = useState('');
  const [editHi, setEditHi] = useState('');

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const en = newEn.trim() || newHi.trim();
    const hi = newHi.trim() || newEn.trim();
    if (!en) return;
    try {
      const nextOrder = categories.length > 0 ? Math.max(...categories.map((c) => c.order)) + 1 : 1;
      await addCategory({ nameEn: en, nameHi: hi, order: nextOrder });
      setNewEn('');
      setNewHi('');
      showToast(t('save'), 'success');
    } catch {
      showToast(t('errGeneric'), 'error');
    }
  };

  const handleSaveEdit = async (cat: Category) => {
    const en = editEn.trim() || editHi.trim();
    const hi = editHi.trim() || editEn.trim();
    if (!en) return;
    try {
      await updateCategory(cat.id, { nameEn: en, nameHi: hi, order: cat.order });
      setEditId(null);
      showToast(t('save'), 'success');
    } catch {
      showToast(t('errGeneric'), 'error');
    }
  };

  const handleDelete = async (cat: Category) => {
    const count = products.filter((p) => p.categoryId === cat.id).length;
    if (count > 0) {
      showToast(t('categoryBlockedDelete'), 'error');
      return;
    }
    try {
      await deleteCategory(cat.id);
      showToast(t('delete'), 'success');
    } catch {
      showToast(t('errGeneric'), 'error');
    }
  };

  const move = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= categories.length) return;
    try {
      await swapCategoryOrder(categories[idx], categories[target]);
    } catch {
      showToast(t('errGeneric'), 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <form
        onSubmit={handleAdd}
        className="bg-white dark:bg-[#151515] border border-[#E6DFD2] dark:border-neutral-800 rounded-2xl p-4 sm:p-5 space-y-3"
      >
        <h2 className="text-base font-semibold">{t('addCategory')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            placeholder={t('nameEn')}
            value={newEn}
            onChange={(e) => setNewEn(e.target.value)}
            className="h-11 px-3 rounded-xl bg-[#F7F4EF] dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-sm"
          />
          <input
            type="text"
            placeholder={t('nameHi')}
            value={newHi}
            onChange={(e) => setNewHi(e.target.value)}
            className="h-11 px-3 rounded-xl bg-[#F7F4EF] dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={!isAdmin}
          className="min-h-[44px] px-5 rounded-xl bg-[#111111] text-white dark:bg-[#B8893B] text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-45"
        >
          <Plus className="w-4 h-4" />
          <span>{t('addCategory')}</span>
        </button>
      </form>

      <div className="space-y-2.5">
        {categories.map((cat, idx) => {
          const isEditing = editId === cat.id;
          const productCount = products.filter((p) => p.categoryId === cat.id).length;

          return (
            <div
              key={cat.id}
              className="bg-white dark:bg-[#151515] border border-[#E6DFD2] dark:border-neutral-800 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              {isEditing ? (
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={editEn}
                    onChange={(e) => setEditEn(e.target.value)}
                    className="h-10 px-3 rounded-xl bg-[#F7F4EF] dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-sm"
                  />
                  <input
                    type="text"
                    value={editHi}
                    onChange={(e) => setEditHi(e.target.value)}
                    className="h-10 px-3 rounded-xl bg-[#F7F4EF] dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-sm"
                  />
                </div>
              ) : (
                <div>
                  <p className="font-semibold text-sm">{pick(cat.nameEn, cat.nameHi)}</p>
                  <p className="text-xs text-neutral-500">
                    {cat.nameEn} / {cat.nameHi} · <span className="tabular-nums">{productCount}</span> {t('products')}
                  </p>
                </div>
              )}

              <div className="flex items-center gap-1.5 shrink-0">
                {isEditing ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleSaveEdit(cat)}
                      className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditId(null)}
                      className="w-9 h-9 rounded-lg border border-[#DDD5C7] dark:border-neutral-700 flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={!isAdmin || idx === 0}
                      onClick={() => move(idx, -1)}
                      aria-label="Move up"
                      className="w-9 h-9 rounded-lg border border-[#E2DACB] dark:border-neutral-700 flex items-center justify-center disabled:opacity-35"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={!isAdmin || idx === categories.length - 1}
                      onClick={() => move(idx, 1)}
                      aria-label="Move down"
                      className="w-9 h-9 rounded-lg border border-[#E2DACB] dark:border-neutral-700 flex items-center justify-center disabled:opacity-35"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={!isAdmin}
                      onClick={() => {
                        setEditId(cat.id);
                        setEditEn(cat.nameEn);
                        setEditHi(cat.nameHi);
                      }}
                      aria-label={t('edit')}
                      className="w-9 h-9 rounded-lg border border-[#E2DACB] dark:border-neutral-700 flex items-center justify-center"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={!isAdmin}
                      onClick={() => handleDelete(cat)}
                      aria-label={t('delete')}
                      className="w-9 h-9 rounded-lg border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
