import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Loader2, PackageCheck, PackageX, Plus, Star, Trash2, Upload, X } from 'lucide-react';
import { ALL_SIZE_CHIPS } from '../config';
import { addProduct, deleteProduct, updateProduct } from '../firebase';
import { useI18n } from '../i18n';
import type { Category, Product } from '../types';
import { calcDiscountPercent, compressImageFile, isSafeImageUrl } from '../utils';

interface ProductFormProps {
  product: Product | null;
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
  onDeleted?: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function ProductForm({
  product,
  categories,
  onClose,
  onSaved,
  onDeleted,
  showToast,
}: ProductFormProps) {
  const { pick, t } = useI18n();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [nameEn, setNameEn] = useState(product?.nameEn || '');
  const [nameHi, setNameHi] = useState(product?.nameHi || '');
  const [descriptionEn, setDescriptionEn] = useState(product?.descriptionEn || '');
  const [descriptionHi, setDescriptionHi] = useState(product?.descriptionHi || '');
  const [price, setPrice] = useState(product ? String(product.price) : '');
  const [oldPrice, setOldPrice] = useState(product?.oldPrice ? String(product.oldPrice) : '');
  const [categoryId, setCategoryId] = useState(product?.categoryId || categories[0]?.id || '');
  const [sizes, setSizes] = useState<string[]>(product?.sizes || ['M', 'L', 'XL']);
  const [customSize, setCustomSize] = useState('');
  const [stock, setStock] = useState(product ? String(product.stock) : '10');
  const [images, setImages] = useState<string[]>(product?.images || []);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [active, setActive] = useState(product ? product.active : true);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleDeleteProduct = async () => {
    if (!product) return;
    setDeleting(true);
    try {
      await deleteProduct(product.id);
      showToast(t('productDeleted'), 'success');
      if (onDeleted) onDeleted();
      else onClose();
    } catch (err) {
      console.error('Delete product error:', err);
      showToast(t('errGeneric'), 'error');
    } finally {
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  const numericPrice = Number(price) || 0;
  const numericOld = oldPrice.trim() ? Number(oldPrice) : null;
  const liveDiscount = calcDiscountPercent(numericPrice, numericOld);

  const toggleSize = (size: string) => {
    setSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const addCustom = () => {
    const clean = customSize.trim().slice(0, 20);
    if (!clean) return;
    if (!sizes.includes(clean)) setSizes((prev) => [...prev, clean]);
    setCustomSize('');
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const remaining = 5 - images.length;
    if (remaining <= 0) {
      showToast('Max 5 images allowed', 'error');
      return;
    }
    setUploading(true);
    try {
      const added: string[] = [];
      for (const file of Array.from(files).slice(0, remaining)) {
        const compressed = await compressImageFile(file, 900, 0.7);
        added.push(compressed);
      }
      setImages((prev) => [...prev, ...added].slice(0, 5));
    } catch (err) {
      console.error('Image compress error:', err);
      showToast(t('errGeneric'), 'error');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const url = imageUrlInput.trim();
    if (!url || !isSafeImageUrl(url)) {
      setError('Enter a valid image URL (https://...)');
      return;
    }
    if (images.length >= 5) return;
    setImages((prev) => [...prev, url]);
    setImageUrlInput('');
    setError('');
  };

  const makePrimary = (idx: number) => {
    if (idx === 0) return;
    setImages((prev) => {
      const target = prev[idx];
      const rest = prev.filter((_, i) => i !== idx);
      return [target, ...rest];
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const finalEn = nameEn.trim() || nameHi.trim();
    const finalHi = nameHi.trim() || nameEn.trim();
    if (!finalEn) return setError(`${t('nameEn')} / ${t('nameHi')} required`);
    if (numericPrice <= 0) return setError(t('priceLabel'));
    if (!categoryId) return setError(t('categoryLabel'));
    if (sizes.length === 0) return setError(t('selectSize'));
    if (images.length === 0) return setError(t('imagesLabel'));

    setSaving(true);
    try {
      const payload = {
        nameEn: finalEn,
        nameHi: finalHi,
        descriptionEn: descriptionEn.trim(),
        descriptionHi: descriptionHi.trim(),
        price: Math.round(numericPrice),
        oldPrice: numericOld && numericOld > 0 ? Math.round(numericOld) : null,
        categoryId,
        sizes,
        stock: Math.max(0, Math.round(Number(stock) || 0)),
        images,
        active,
      };
      if (product) {
        await updateProduct(product.id, payload);
      } else {
        await addProduct(payload);
      }
      showToast(t('productSaved'), 'success');
      onSaved();
    } catch (err) {
      console.error('Save product error:', err);
      setError(t('errGeneric'));
      showToast(t('errGeneric'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const allChipOptions = Array.from(new Set([...ALL_SIZE_CHIPS, ...sizes]));

  return (
    <div
      className="fixed inset-0 z-[95] bg-black/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="sheet-enter w-full sm:max-w-2xl h-[94vh] sm:h-auto sm:max-h-[92vh] bg-[#F7F4EF] dark:bg-[#141414] rounded-t-3xl sm:rounded-3xl border border-[#E6DFD2] dark:border-neutral-800 flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="h-16 px-5 border-b border-[#E6DFD2] dark:border-neutral-800 flex items-center justify-between shrink-0">
          <h2 className="font-display text-xl font-semibold">
            {product ? t('editProduct') : t('addNewProduct')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="w-10 h-10 rounded-full hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Names */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-sm font-medium mb-1">{t('nameEn')} *</label>
              <input
                type="text"
                maxLength={120}
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-white dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-sm focus:border-[#B8893B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t('nameHi')} *</label>
              <input
                type="text"
                maxLength={160}
                value={nameHi}
                onChange={(e) => setNameHi(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-white dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-sm focus:border-[#B8893B] focus:outline-none"
              />
            </div>
          </div>

          {/* Descriptions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <div className="flex justify-between mb-1">
                <label className="text-sm font-medium">{t('descEn')}</label>
                <span className="text-[11px] text-neutral-500 tabular-nums">{descriptionEn.length}/1200</span>
              </div>
              <textarea
                rows={3}
                maxLength={1200}
                value={descriptionEn}
                onChange={(e) => setDescriptionEn(e.target.value)}
                className="w-full p-3 rounded-xl bg-white dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-sm focus:border-[#B8893B] focus:outline-none resize-none"
              />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <label className="text-sm font-medium">{t('descHi')}</label>
                <span className="text-[11px] text-neutral-500 tabular-nums">{descriptionHi.length}/1600</span>
              </div>
              <textarea
                rows={3}
                maxLength={1600}
                value={descriptionHi}
                onChange={(e) => setDescriptionHi(e.target.value)}
                className="w-full p-3 rounded-xl bg-white dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-sm focus:border-[#B8893B] focus:outline-none resize-none"
              />
            </div>
          </div>

          {/* Pricing + Discount Preview + Stock */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">{t('priceLabel')} *</label>
              <input
                type="number"
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-white dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t('oldPriceLabel')}</label>
              <input
                type="number"
                min={0}
                value={oldPrice}
                onChange={(e) => setOldPrice(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-white dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-sm tabular-nums"
              />
              {liveDiscount > 0 && (
                <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5 tabular-nums">
                  -{liveDiscount}% off
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t('stockLabel')} *</label>
              <input
                type="number"
                min={0}
                step={1}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-white dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-sm tabular-nums"
              />
              <button
                type="button"
                onClick={() => setStock(Number(stock) > 0 ? '0' : '10')}
                className={`mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold ${
                  Number(stock) > 0
                    ? 'text-orange-700 dark:text-orange-400 hover:underline'
                    : 'text-emerald-700 dark:text-emerald-400 hover:underline'
                }`}
              >
                {Number(stock) > 0 ? (
                  <>
                    <PackageX className="w-3.5 h-3.5" />
                    <span>{t('markOutOfStock')}</span>
                  </>
                ) : (
                  <>
                    <PackageCheck className="w-3.5 h-3.5" />
                    <span>{t('markInStock')}</span>
                  </>
                )}
              </button>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t('categoryLabel')} *</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-11 px-2.5 rounded-xl bg-white dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-sm"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {pick(cat.nameEn, cat.nameHi)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Sizes */}
          <div>
            <label className="block text-sm font-medium mb-2">{t('sizesLabel')} *</label>
            <div className="flex flex-wrap gap-2 mb-2.5">
              {allChipOptions.map((size) => {
                const selected = sizes.includes(size);
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => toggleSize(size)}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold border transition-colors ${
                      selected
                        ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#B8893B] dark:border-[#B8893B]'
                        : 'bg-white dark:bg-[#1E1E1E] border-[#DDD5C7] dark:border-neutral-700 text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2 max-w-xs">
              <input
                type="text"
                placeholder={t('addCustomSize')}
                value={customSize}
                onChange={(e) => setCustomSize(e.target.value)}
                className="flex-1 h-10 px-3 rounded-xl bg-white dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-xs"
              />
              <button
                type="button"
                onClick={addCustom}
                className="h-10 px-3 rounded-xl border border-[#DDD5C7] dark:border-neutral-700 text-xs font-semibold inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                {t('addUrl')}
              </button>
            </div>
          </div>

          {/* Images upload + URL */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm font-medium">{t('imagesLabel')} *</label>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading || images.length >= 5}
                onClick={() => fileRef.current?.click()}
                className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45"
              >
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4 text-[#B8893B]" />}
                <span>{t('uploadFromGallery')}</span>
              </button>
            </div>

            <div className="flex gap-2">
              <input
                type="url"
                placeholder={t('pasteImageUrl')}
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                className="flex-1 h-10 px-3 rounded-xl bg-white dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-xs"
              />
              <button
                type="button"
                disabled={images.length >= 5}
                onClick={handleAddImageUrl}
                className="h-10 px-4 rounded-xl bg-[#111111] text-white dark:bg-[#B8893B] text-xs font-semibold disabled:opacity-45"
              >
                {t('addUrl')}
              </button>
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {images.map((src, idx) => (
                  <div
                    key={idx}
                    className={`relative aspect-[4/5] rounded-xl overflow-hidden border ${
                      idx === 0 ? 'border-[#B8893B] ring-2 ring-[#B8893B]/40' : 'border-[#DDD5C7] dark:border-neutral-700'
                    }`}
                  >
                    <img src={src} alt="" className="w-full h-full object-cover" />
                    <div className="absolute inset-x-0 bottom-0 p-1 bg-black/55 flex items-center justify-between">
                      {idx === 0 ? (
                        <span className="text-[10px] text-[#E4C994] font-semibold px-1">1st</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => makePrimary(idx)}
                          title={t('makeFirst')}
                          className="p-1 text-white/90 hover:text-[#E4C994]"
                        >
                          <Star className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={t('remove')}
                        className="p-1 text-white/90 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active toggle */}
          <label className="flex items-center justify-between p-3.5 rounded-xl bg-white dark:bg-[#1E1E1E] border border-[#E2DACB] dark:border-neutral-700 cursor-pointer">
            <span className="text-sm font-medium">{t('activeLabel')}</span>
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="w-5 h-5 accent-[#B8893B]"
            />
          </label>

          {/* Delete existing product danger action */}
          {product && (
            <div className="pt-2 border-t border-[#E6DFD2] dark:border-neutral-800">
              {!confirmingDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="w-full min-h-[44px] px-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 text-red-600 dark:text-red-400 text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-red-100 dark:hover:bg-red-950/60"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{t('deleteProduct')}</span>
                </button>
              ) : (
                <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 space-y-2.5">
                  <p className="text-xs font-medium text-red-800 dark:text-red-200">
                    {t('confirmDelete')}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => setConfirmingDelete(false)}
                      className="flex-1 min-h-[40px] rounded-lg bg-white dark:bg-[#1E1E1E] border border-[#DDD5C7] dark:border-neutral-700 text-xs font-semibold"
                    >
                      {t('cancel')}
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={handleDeleteProduct}
                      className="flex-1 min-h-[40px] rounded-lg bg-red-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-red-700 disabled:opacity-60"
                    >
                      {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                      <span>{t('delete')}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400 font-medium">
              {error}
            </p>
          )}
        </div>

        <div className="p-4 sm:p-5 border-t border-[#E6DFD2] dark:border-neutral-800 bg-white dark:bg-[#161616] flex gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] px-5 rounded-xl border border-[#DDD5C7] dark:border-neutral-700 text-sm font-semibold"
          >
            {t('cancel')}
          </button>
          <button
            type="submit"
            disabled={saving || uploading || deleting}
            className="flex-1 min-h-[46px] rounded-xl bg-[#111111] text-white dark:bg-[#B8893B] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#B8893B] dark:hover:bg-[#966D2B] disabled:opacity-60"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{saving ? t('saving') : t('save')}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
