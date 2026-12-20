import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  MessageCircle,
  Phone,
  Printer,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteOrder,
  toggleOrderPaymentVerified,
  updateOrderNote,
  updateOrderStatus,
} from '../firebase';
import { useI18n } from '../i18n';
import type { Order, OrderStatus, StoreSettings } from '../types';
import {
  buildWhatsAppLink,
  exportOrdersToCsv,
  formatDateTime,
  formatMoney,
  getTimestampMillis,
} from '../utils';

interface OrdersTabProps {
  orders: Order[];
  loading: boolean;
  settings: StoreSettings;
  highlightedIds: Set<string>;
  isAdmin: boolean;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

type FilterKey = 'all' | OrderStatus | 'cod' | 'online';
type DateRange = 'all' | 'today' | 'week' | 'month';

export function OrdersTab({
  orders,
  loading,
  settings,
  highlightedIds,
  isAdmin,
  showToast,
}: OrdersTabProps) {
  const { lang, pick, t } = useI18n();
  const [filter, setFilter] = useState<FilterKey>('all');
  const [dateRange, setDateRange] = useState<DateRange>('all');
  const [search, setSearch] = useState('');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [printOrder, setPrintOrder] = useState<Order | null>(null);

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfWeek = startOfToday - 6 * 86400_000;
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

  const stats = useMemo(() => {
    let cod = 0;
    let paid = 0;
    let waiting = 0;
    let totalSales = 0;
    let todayCount = 0;
    let todaySales = 0;
    for (const o of orders) {
      if (o.paymentMethod === 'cod') cod++;
      else paid++;
      if (o.status === 'new') waiting++;
      if (o.status !== 'cancelled') totalSales += o.total;
      const ms = getTimestampMillis(o.createdAt);
      if (ms >= startOfToday) {
        todayCount++;
        if (o.status !== 'cancelled') todaySales += o.total;
      }
    }
    return { total: orders.length, cod, paid, waiting, totalSales, todayCount, todaySales };
  }, [orders, startOfToday]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter === 'cod' && o.paymentMethod !== 'cod') return false;
      if (filter === 'online' && o.paymentMethod !== 'online') return false;
      if (['new', 'confirmed', 'shipped', 'delivered', 'cancelled'].includes(filter) && o.status !== filter) {
        return false;
      }
      const ms = getTimestampMillis(o.createdAt);
      if (dateRange === 'today' && ms < startOfToday) return false;
      if (dateRange === 'week' && ms < startOfWeek) return false;
      if (dateRange === 'month' && ms < startOfMonth) return false;
      if (q) {
        const hay = `${o.orderId} ${o.customerName} ${o.phone} ${o.address.city}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, filter, dateRange, search, startOfToday, startOfWeek, startOfMonth]);

  const statusBadgeClass = (s: OrderStatus) => {
    switch (s) {
      case 'new':
        return 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800';
      case 'confirmed':
        return 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800';
      case 'shipped':
        return 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800';
      case 'delivered':
        return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
      case 'cancelled':
        return 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300 border-red-200 dark:border-red-800';
    }
  };

  const statusText = (s: OrderStatus) => {
    switch (s) {
      case 'new':
        return t('statusNew');
      case 'confirmed':
        return t('statusConfirmed');
      case 'shipped':
        return t('statusShipped');
      case 'delivered':
        return t('statusDelivered');
      case 'cancelled':
        return t('statusCancelled');
    }
  };

  const handleStatusChange = async (order: Order, next: OrderStatus) => {
    if (next === 'cancelled' && !window.confirm(t('confirmCancelOrder'))) return;
    setBusyId(order.orderId);
    try {
      await updateOrderStatus(order, next);
      showToast(`${order.orderId} → ${statusText(next)}`, 'success');
    } catch {
      showToast(t('errGeneric'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleVerifyPayment = async (order: Order) => {
    setBusyId(order.orderId);
    try {
      const next = order.paymentStatus !== 'verified';
      await toggleOrderPaymentVerified(order, next);
      showToast(next ? t('paymentIsVerified') : t('paymentPendingVerify'), 'success');
    } catch {
      showToast(t('errGeneric'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveNote = async (order: Order) => {
    const val = noteDrafts[order.orderId] ?? order.ownerNote;
    setBusyId(order.orderId);
    try {
      await updateOrderNote(order.orderId, val);
      showToast(t('save'), 'success');
    } catch {
      showToast(t('errGeneric'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (order: Order) => {
    if (!window.confirm(t('confirmDeleteOrder'))) return;
    setBusyId(order.orderId);
    try {
      await deleteOrder(order);
      showToast(t('delete'), 'success');
    } catch {
      showToast(t('errGeneric'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const copyAddress = async (order: Order) => {
    const txt = `${order.customerName}\n${order.phone}\n${order.address.line1}${
      order.address.area ? ', ' + order.address.area : ''
    }\n${order.address.city} - ${order.address.pincode}`;
    try {
      await navigator.clipboard.writeText(txt);
      showToast(t('copied'), 'success');
    } catch {
      // Ignore clipboard failure
    }
  };

  const filterButtons: Array<{ key: FilterKey; label: string }> = [
    { key: 'all', label: t('filterAll') },
    { key: 'new', label: t('statusNew') },
    { key: 'confirmed', label: t('statusConfirmed') },
    { key: 'shipped', label: t('statusShipped') },
    { key: 'delivered', label: t('statusDelivered') },
    { key: 'cancelled', label: t('statusCancelled') },
    { key: 'cod', label: t('paymentCodBadge') },
    { key: 'online', label: t('paymentOnlineBadge') },
  ];

  const kpiCards = [
    { label: t('totalOrders'), value: stats.total },
    { label: t('newOrders'), value: stats.waiting, accent: 'text-blue-600 dark:text-blue-400' },
    { label: t('codOrders'), value: stats.cod, accent: 'text-orange-600 dark:text-orange-400' },
    { label: t('paidOrders'), value: stats.paid, accent: 'text-emerald-600 dark:text-emerald-400' },
    { label: t('totalSales'), value: formatMoney(stats.totalSales) },
    { label: t('todayOrders'), value: stats.todayCount },
    { label: t('todaySales'), value: formatMoney(stats.todaySales) },
  ];

  return (
    <div className="space-y-6">
      {/* Live KPI Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="bg-white dark:bg-[#151515] border border-[#E6DFD2] dark:border-neutral-800 rounded-2xl p-3.5"
          >
            <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 leading-snug">
              {card.label}
            </p>
            <p
              className={`mt-1 text-xl font-bold tabular-nums ${
                card.accent || 'text-[#111111] dark:text-[#F4EFE6]'
              }`}
            >
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Search, date filter & CSV export */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchOrders')}
            className="w-full h-11 pl-10 pr-3 rounded-xl bg-white dark:bg-[#151515] border border-[#E2DACB] dark:border-neutral-800 text-sm focus:border-[#B8893B] focus:outline-none"
          />
        </div>

        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value as DateRange)}
          className="h-11 px-3.5 rounded-xl bg-white dark:bg-[#151515] border border-[#E2DACB] dark:border-neutral-800 text-sm font-medium focus:border-[#B8893B] focus:outline-none"
        >
          <option value="all">{t('filterAll')}</option>
          <option value="today">{t('dateToday')}</option>
          <option value="week">{t('dateWeek')}</option>
          <option value="month">{t('dateMonth')}</option>
        </select>

        <button
          type="button"
          onClick={() => exportOrdersToCsv(filtered, lang)}
          disabled={filtered.length === 0}
          className="min-h-[44px] px-4 rounded-xl bg-[#111111] text-white dark:bg-[#B8893B] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#B8893B] dark:hover:bg-[#966D2B] disabled:opacity-45 whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          <span>{t('exportCsv')}</span>
        </button>
      </div>

      {/* Filter buttons row */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {filterButtons.map((btn) => (
          <button
            key={btn.key}
            type="button"
            onClick={() => setFilter(btn.key)}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors ${
              filter === btn.key
                ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#B8893B] dark:border-[#B8893B]'
                : 'bg-white dark:bg-[#151515] text-neutral-700 dark:text-neutral-300 border-[#E2DACB] dark:border-neutral-800 hover:border-[#B8893B]'
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Orders List */}
      {!isAdmin ? (
        <div className="bg-white dark:bg-[#151515] border border-[#E6DFD2] dark:border-neutral-800 rounded-2xl p-8 text-center text-sm text-neutral-600 dark:text-neutral-400">
          {t('googleAdminConnectDesc')}
        </div>
      ) : loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-white dark:bg-[#151515] border border-[#E6DFD2] dark:border-neutral-800 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#151515] border border-[#E6DFD2] dark:border-neutral-800 rounded-2xl p-10 text-center text-neutral-500">
          {t('noOrdersYet')}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const isHighlighted = highlightedIds.has(order.orderId);
            const busy = busyId === order.orderId;
            const noteValue = noteDrafts[order.orderId] ?? order.ownerNote;
            const waMsg =
              lang === 'hi'
                ? `नमस्ते ${order.customerName}, ${settings.brandName} से आपके ऑर्डर ${order.orderId} की वर्तमान स्थिति: ${statusText(order.status)} (कुल: ${formatMoney(order.total)})।`
                : `Hello ${order.customerName}, update from ${settings.brandName} for order ${order.orderId}: status is ${statusText(order.status)} (Total: ${formatMoney(order.total)}).`;

            return (
              <article
                key={order.orderId}
                className={`bg-white dark:bg-[#151515] border rounded-2xl p-4 sm:p-5 space-y-4 transition-all ${
                  isHighlighted
                    ? 'border-[#B8893B] ring-2 ring-[#B8893B]/35'
                    : 'border-[#E6DFD2] dark:border-neutral-800'
                }`}
              >
                {/* Top row: Order ID, badges, total */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-base text-[#111111] dark:text-[#F4EFE6]">
                        {order.orderId}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${statusBadgeClass(order.status)}`}>
                        {statusText(order.status)}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                          order.paymentMethod === 'cod'
                            ? 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                        }`}
                      >
                        {order.paymentMethod === 'cod' ? t('paymentCodBadge') : t('paymentOnlineBadge')}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-500 mt-1">
                      {formatDateTime(order.createdAt, lang)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xl font-bold tabular-nums text-[#111111] dark:text-[#F4EFE6]">
                      {formatMoney(order.total)}
                    </p>
                    <p className="text-[11px] text-neutral-500 tabular-nums">
                      {formatMoney(order.itemsTotal)} + {order.deliveryCharge === 0 ? t('free') : formatMoney(order.deliveryCharge)}
                    </p>
                  </div>
                </div>

                {/* Customer details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#EFEAE1] dark:border-neutral-800">
                  <div className="text-sm space-y-1">
                    <p className="font-semibold text-[#111111] dark:text-[#F4EFE6]">
                      {order.customerName}
                    </p>
                    <a
                      href={`tel:${order.phone}`}
                      className="inline-flex items-center gap-1.5 text-[#966D2B] dark:text-[#DFB468] font-medium tabular-nums"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {order.phone}
                    </a>
                    <p className="text-neutral-600 dark:text-neutral-400 leading-snug">
                      {order.address.line1}
                      {order.address.area ? `, ${order.address.area}` : ''}
                      <br />
                      {order.address.city} — {order.address.pincode}
                    </p>
                  </div>

                  {/* Items list */}
                  <div className="space-y-2">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2.5 text-sm">
                        <img
                          src={item.image}
                          alt={pick(item.nameEn, item.nameHi)}
                          referrerPolicy="no-referrer"
                          className="w-10 h-12 rounded-lg object-cover bg-[#EFEAE1] shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{pick(item.nameEn, item.nameHi)}</p>
                          <p className="text-xs text-neutral-500">
                            {item.size} × {item.qty}
                          </p>
                        </div>
                        <span className="font-semibold tabular-nums shrink-0">
                          {formatMoney(item.price * item.qty)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Online UPI UTR verification row */}
                {order.paymentMethod === 'online' && (
                  <div className="p-3 rounded-xl bg-[#F7F4EF] dark:bg-[#1D1D1D] flex flex-wrap items-center justify-between gap-3">
                    <div className="text-sm">
                      <span className="text-neutral-500 mr-2">UTR:</span>
                      <span className="font-mono font-bold tracking-wider">{order.utr}</span>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleVerifyPayment(order)}
                      className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors ${
                        order.paymentStatus === 'verified'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white dark:bg-[#151515] text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-700'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {order.paymentStatus === 'verified' ? t('paymentIsVerified') : t('markVerified')}
                      </span>
                    </button>
                  </div>
                )}

                {/* Status actions */}
                <div className="flex flex-wrap gap-2">
                  {order.status === 'new' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleStatusChange(order, 'confirmed')}
                      className="min-h-[40px] px-4 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                    >
                      {t('actionConfirm')}
                    </button>
                  )}
                  {(order.status === 'new' || order.status === 'confirmed') && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleStatusChange(order, 'shipped')}
                      className="min-h-[40px] px-4 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700"
                    >
                      {t('actionShip')}
                    </button>
                  )}
                  {order.status !== 'delivered' && order.status !== 'cancelled' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleStatusChange(order, 'delivered')}
                      className="min-h-[40px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                    >
                      {t('actionDeliver')}
                    </button>
                  )}
                  {order.status !== 'cancelled' && order.status !== 'delivered' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleStatusChange(order, 'cancelled')}
                      className="min-h-[40px] px-3.5 rounded-xl border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 text-xs font-semibold"
                    >
                      {t('actionCancel')}
                    </button>
                  )}
                </div>

                {/* Quick utilities row */}
                <div className="flex flex-wrap gap-2 pt-2 border-t border-[#EFEAE1] dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() => copyAddress(order)}
                    className="min-h-[38px] px-3 rounded-lg bg-[#F7F4EF] dark:bg-[#1E1E1E] text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{t('copyAddress')}</span>
                  </button>
                  <a
                    href={`tel:${order.phone}`}
                    className="min-h-[38px] px-3 rounded-lg bg-[#F7F4EF] dark:bg-[#1E1E1E] text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{t('callUs')}</span>
                  </a>
                  <a
                    href={buildWhatsAppLink(order.phone, waMsg)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[38px] px-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setPrintOrder(order)}
                    className="min-h-[38px] px-3 rounded-lg bg-[#F7F4EF] dark:bg-[#1E1E1E] text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{t('printSlip')}</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDelete(order)}
                    className="min-h-[38px] px-3 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-medium inline-flex items-center gap-1.5 ml-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t('delete')}</span>
                  </button>
                </div>

                {/* Owner private note */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder={t('ownerNoteLabel')}
                    value={noteValue}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [order.orderId]: e.target.value }))
                    }
                    className="flex-1 h-10 px-3 rounded-xl bg-[#F7F4EF] dark:bg-[#1E1E1E] border border-[#E2DACB] dark:border-neutral-700 text-xs focus:border-[#B8893B] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={busy || noteValue === order.ownerNote}
                    onClick={() => handleSaveNote(order)}
                    className="min-h-[40px] px-3 rounded-xl border border-[#DDD5C7] dark:border-neutral-700 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{t('save')}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Printable Order Slip Modal */}
      {printOrder && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4"
          onClick={() => setPrintOrder(null)}
        >
          <div
            className="w-full max-w-md bg-white text-black rounded-2xl p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div id="printable-order-slip" className="space-y-4 text-sm">
              <div className="flex items-start justify-between border-b pb-3">
                <div>
                  <h2 className="text-xl font-bold">{settings.brandName}</h2>
                  {settings.shopAddress && (
                    <p className="text-xs text-neutral-600 mt-0.5">{settings.shopAddress}</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-mono font-bold">{printOrder.orderId}</p>
                  <p className="text-xs text-neutral-600">{formatDateTime(printOrder.createdAt, lang)}</p>
                </div>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wider text-neutral-500">Deliver To</p>
                <p className="font-bold mt-0.5">{printOrder.customerName}</p>
                <p className="tabular-nums">{printOrder.phone}</p>
                <p>
                  {printOrder.address.line1}
                  {printOrder.address.area ? `, ${printOrder.address.area}` : ''}
                </p>
                <p>
                  {printOrder.address.city} — {printOrder.address.pincode}
                </p>
              </div>

              <div className="border-t pt-3 space-y-1.5">
                {printOrder.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between gap-2">
                    <span>
                      {item.nameEn} ({item.size}) × {item.qty}
                    </span>
                    <span className="tabular-nums font-medium">{formatMoney(item.price * item.qty)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t pt-2 space-y-1 text-right">
                <p className="text-xs">Delivery: {printOrder.deliveryCharge === 0 ? 'Free' : formatMoney(printOrder.deliveryCharge)}</p>
                <p className="text-lg font-bold tabular-nums">Total: {formatMoney(printOrder.total)}</p>
                <p className="text-xs font-semibold">
                  {printOrder.paymentMethod === 'cod' ? 'CASH ON DELIVERY' : `PAID ONLINE (UTR: ${printOrder.utr})`}
                </p>
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPrintOrder(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-neutral-300 text-sm font-medium inline-flex items-center justify-center gap-1"
              >
                <X className="w-4 h-4" />
                {t('close')}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 min-h-[44px] rounded-xl bg-black text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                {t('printSlip')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
