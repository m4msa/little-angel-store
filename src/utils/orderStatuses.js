/**
 * Shared Order Status Catalog, Normalization, Archiving & Monthly Report Utilities
 * Used across both Express backend (server/) and React frontend (src/).
 */

export const ORDER_STATUS_OPTIONS = [
  {
    value: 'قيد الانتظار',
    label: 'قيد الانتظار',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    selectClass: 'bg-amber-50 text-amber-800 border-amber-200',
    stepIndex: 0,
    isPending: true,
    isOutgoing: false,
    isArchived: false,
    isCancelled: false
  },
  {
    value: 'قيد المراجعة',
    label: 'قيد المراجعة',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    selectClass: 'bg-sky-50 text-sky-800 border-sky-200',
    stepIndex: 0,
    isPending: true,
    isOutgoing: false,
    isArchived: false,
    isCancelled: false
  },
  {
    value: 'جاري المعالجة',
    label: 'جاري المعالجة',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    selectClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    stepIndex: 1,
    isPending: true,
    isOutgoing: false,
    isArchived: false,
    isCancelled: false
  },
  {
    value: 'قيد التجهيز',
    label: 'قيد التجهيز',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    selectClass: 'bg-amber-50 text-amber-800 border-amber-200',
    stepIndex: 1,
    isPending: true,
    isOutgoing: false,
    isArchived: false,
    isCancelled: false
  },
  {
    value: 'تم الشحن',
    label: 'تم الشحن',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    selectClass: 'bg-blue-50 text-blue-800 border-blue-200',
    stepIndex: 2,
    isPending: false,
    isOutgoing: true,
    isArchived: false,
    isCancelled: false
  },
  {
    value: 'تم التوصيل',
    label: 'تم التوصيل',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    selectClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    stepIndex: 3,
    isPending: false,
    isOutgoing: true,
    isArchived: false,
    isCancelled: false
  },
  {
    value: 'منتهية',
    label: 'منتهية (مؤرشفة)',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
    selectClass: 'bg-teal-50 text-teal-800 border-teal-200',
    stepIndex: 3,
    isPending: false,
    isOutgoing: true,
    isArchived: true,
    isCancelled: false
  },
  {
    value: 'ملغي',
    label: 'ملغي',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    selectClass: 'bg-rose-50 text-rose-800 border-rose-200',
    stepIndex: -1,
    isPending: false,
    isOutgoing: false,
    isArchived: false,
    isCancelled: true
  }
];

const STATUS_MAP = new Map(ORDER_STATUS_OPTIONS.map((opt) => [opt.value, opt]));

const LEGACY_STATUS_ALIASES = {
  pending: 'قيد الانتظار',
  waiting: 'قيد الانتظار',
  review: 'قيد المراجعة',
  under_review: 'قيد المراجعة',
  processing: 'جاري المعالجة',
  preparing: 'قيد التجهيز',
  shipped: 'تم الشحن',
  delivered: 'تم التوصيل',
  completed: 'منتهية',
  finished: 'منتهية',
  done: 'منتهية',
  archived: 'منتهية',
  'مكتمل': 'منتهية',
  'منتهي': 'منتهية',
  'مؤرشف': 'منتهية',
  'مؤرشفة': 'منتهية',
  'خلاص': 'منتهية',
  cancelled: 'ملغي',
  canceled: 'ملغي'
};

const ARABIC_MONTH_NAMES = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر'
];

/**
 * Normalize any legacy/raw order status string into the canonical Arabic status value.
 * @param {unknown} rawStatus
 * @returns {string}
 */
export function normalizeOrderStatus(rawStatus) {
  const trimmed = String(rawStatus || '').trim();
  if (!trimmed) return 'قيد الانتظار';
  if (STATUS_MAP.has(trimmed)) return trimmed;
  const lower = trimmed.toLowerCase();
  if (LEGACY_STATUS_ALIASES[lower]) return LEGACY_STATUS_ALIASES[lower];
  if (LEGACY_STATUS_ALIASES[trimmed]) return LEGACY_STATUS_ALIASES[trimmed];
  return trimmed;
}

/**
 * Get styling, step index, and flags for an order status.
 * @param {unknown} rawStatus
 */
export function getOrderStatusMeta(rawStatus) {
  const value = normalizeOrderStatus(rawStatus);
  const exact = STATUS_MAP.get(value);
  if (exact) return exact;
  return {
    value,
    label: value,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    selectClass: 'bg-slate-50 text-slate-700 border-slate-200',
    stepIndex: 0,
    isPending: false,
    isOutgoing: false,
    isArchived: false,
    isCancelled: false
  };
}

/**
 * Determine whether an order is archived/completed.
 * @param {object} order
 * @returns {boolean}
 */
export function isOrderArchived(order) {
  if (!order) return false;
  return Boolean(order.isArchived) || normalizeOrderStatus(order.status) === 'منتهية';
}

/**
 * Determine whether an order is awaiting processing/shipping.
 * @param {object} order
 * @returns {boolean}
 */
export function isOrderPending(order) {
  if (!order || isOrderArchived(order)) return false;
  return getOrderStatusMeta(order.status).isPending;
}

/**
 * Determine whether an order counts as outgoing/dispatched in reports.
 * @param {object} order
 * @returns {boolean}
 */
export function isOrderOutgoing(order) {
  if (!order) return false;
  return isOrderArchived(order) || getOrderStatusMeta(order.status).isOutgoing;
}

/**
 * Normalize Saudi / international phone numbers to digits for exact comparison.
 * @param {unknown} raw
 * @returns {string}
 */
export function normalizePhoneDigits(raw) {
  const digits = String(raw || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00966')) return '0' + digits.slice(5);
  if (digits.startsWith('966') && digits.length >= 12) return '0' + digits.slice(3);
  if (digits.startsWith('5') && digits.length === 9) return '0' + digits;
  return digits;
}

/**
 * Extract a reliable Date object from an order record.
 * @param {object} order
 * @returns {Date|null}
 */
export function getOrderDate(order) {
  if (!order) return null;
  if (order.createdAt) {
    const d = new Date(order.createdAt);
    if (!Number.isNaN(d.getTime())) return d;
  }
  if (order.updatedAt) {
    const d = new Date(order.updatedAt);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return null;
}

/**
 * Extract YYYY-MM month key from an order.
 * @param {object} order
 * @returns {string}
 */
export function getOrderMonthKey(order) {
  const d = getOrderDate(order);
  if (!d) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * Format YYYY-MM key into readable Arabic month & year label.
 * @param {string} monthKey
 * @returns {string}
 */
export function formatMonthKeyArabic(monthKey) {
  if (!monthKey || monthKey === 'all') return 'كافة الأشهر';
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) return monthKey;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const monthName = ARABIC_MONTH_NAMES[monthIdx] || match[2];
  return `${monthName} ${year}`;
}

/**
 * Escape HTML special characters before injecting text into print markup.
 * @param {unknown} val
 * @returns {string}
 */
export function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Extract local YYYY-MM-DD date string from a Date or order object.
 * @param {Date|null} dateObj
 * @returns {string}
 */
export function toLocalDateKey(dateObj) {
  if (!dateObj || Number.isNaN(dateObj.getTime())) return '';
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Derive a stable customer grouping key for an order.
 * @param {object} order
 * @returns {string}
 */
export function getOrderCustomerKey(order) {
  if (!order) return 'unknown';
  const phone = normalizePhoneDigits(order.customer?.phone);
  if (phone) return `phone:${phone}`;
  if (order.customerId && order.customerId !== 'guest') return `id:${order.customerId}`;
  const name = String(order.customer?.name || '').trim().toLowerCase();
  return name ? `name:${name}` : `order:${order.id || 'unknown'}`;
}

/**
 * Format item options (size, color, embroidery, thread) cleanly into one text line.
 * @param {object} item
 * @returns {string}
 */
export function formatOrderItemDetails(item) {
  if (!item) return '';
  const sizeVal = item.selectedSize || item.size || '';
  const colorVal = item.selectedColor || item.color || '';
  const embroideryVal = item.customBabyName || item.embroideryName || '';
  const threadVal = item.threadColor || '';

  const parts = [];
  if (sizeVal) parts.push(`المقاس: ${sizeVal}`);
  if (colorVal) parts.push(`اللون: ${colorVal}`);
  if (embroideryVal) {
    parts.push(`تطريز: "${embroideryVal}"${threadVal ? ` (${threadVal})` : ''}`);
  }
  return parts.join(' • ');
}

/**
 * Build structured itemized, product-grouped, category-grouped, and customer-grouped report data.
 * Supports multi-select customers, categories, products, statuses, cities, payment methods,
 * feature distinctions (embroidery/coupons/shipping), user types, and flexible date ranges.
 * @param {Array} orders
 * @param {object} options
 */
export function buildOrdersReportData(
  orders = [],
  {
    products = [],
    categories = [],
    users = [],
    periodType = 'all',
    monthKey = 'all',
    dateFrom = '',
    dateTo = '',
    selectedStatuses = [],
    selectedCustomers = [],
    selectedCategories = [],
    selectedProducts = [],
    selectedCities = [],
    selectedPaymentMethods = [],
    customerFilter = 'all',
    productFilter = 'all',
    featureFilter = 'all',
    userTypeFilter = 'all',
    sortBy = 'newest',
    search = ''
  } = {}
) {
  const safeOrders = Array.isArray(orders) ? orders.filter(Boolean) : [];
  const safeProducts = Array.isArray(products) ? products.filter(Boolean) : [];
  const safeCategories = Array.isArray(categories) ? categories.filter(Boolean) : [];
  const safeUsers = Array.isArray(users) ? users.filter(Boolean) : [];

  const now = new Date();
  const todayKey = toLocalDateKey(now);
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0);
  const weekEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  // Build product & category lookup maps
  const categoryNameById = new Map(
    safeCategories.filter((c) => c.id && c.id !== 'all').map((c) => [c.id, c.name || c.id])
  );
  const productById = new Map();
  const productByName = new Map();
  for (const p of safeProducts) {
    if (p.id !== undefined) productById.set(String(p.id), p);
    if (p.name) productByName.set(String(p.name).trim(), p);
  }

  const resolveItemCategory = (item) => {
    const prod =
      (item?.id !== undefined ? productById.get(String(item.id)) : null) ||
      (item?.name ? productByName.get(String(item.name).trim()) : null);
    const catId = prod?.category || item?.category || 'uncategorized';
    const catName = categoryNameById.get(catId) || (catId === 'uncategorized' ? 'أصناف أخرى' : catId);
    return { catId, catName };
  };

  // Build registered user lookup sets so we can distinguish registered users vs guests
  const registeredPhonesSet = new Set();
  const registeredIdsSet = new Set();
  const registeredEmailsSet = new Set();
  for (const u of safeUsers) {
    if (u.id) registeredIdsSet.add(u.id);
    const normPh = normalizePhoneDigits(u.phone);
    if (normPh) registeredPhonesSet.add(normPh);
    if (u.email) registeredEmailsSet.add(String(u.email).trim().toLowerCase());
  }

  const isRegisteredOrderCustomer = (ord) => {
    if (!ord) return false;
    if (ord.customerId && ord.customerId !== 'guest' && (registeredIdsSet.size === 0 || registeredIdsSet.has(ord.customerId))) {
      return true;
    }
    const ph = normalizePhoneDigits(ord.customer?.phone);
    if (ph && registeredPhonesSet.has(ph)) return true;
    const em = String(ord.customer?.email || '').trim().toLowerCase();
    if (em && registeredEmailsSet.has(em)) return true;
    return false;
  };

  // Collect metadata lists across orders + catalog + registered users
  const monthKeysSet = new Set([currentMonthKey]);
  const customersMap = new Map();
  const productsMap = new Map();
  const categoriesMap = new Map();
  const citiesMap = new Map();
  const paymentMethodsMap = new Map();

  for (const c of safeCategories) {
    if (c && c.id && c.id !== 'all') {
      categoriesMap.set(c.id, { id: c.id, name: c.name || c.id, totalQty: 0, ordersCount: 0, orderIds: new Set() });
    }
  }
  for (const p of safeProducts) {
    if (p?.name) {
      const catId = p.category || 'uncategorized';
      const catName = categoryNameById.get(catId) || 'أصناف أخرى';
      productsMap.set(p.name, { name: p.name, categoryId: catId, categoryName: catName, totalQty: 0, orderIds: new Set() });
    }
  }
  for (const u of safeUsers) {
    const ph = normalizePhoneDigits(u.phone);
    const cKey = ph ? `phone:${ph}` : `id:${u.id}`;
    customersMap.set(cKey, {
      key: cKey,
      name: u.name || 'مستخدم مسجل',
      phone: u.phone || '',
      city: u.city || '',
      isRegistered: true,
      ordersCount: 0,
      totalPieces: 0
    });
  }

  for (const ord of safeOrders) {
    const mk = getOrderMonthKey(ord);
    if (mk) monthKeysSet.add(mk);

    const cKey = getOrderCustomerKey(ord);
    const registered = isRegisteredOrderCustomer(ord);
    let custMeta = customersMap.get(cKey);
    if (!custMeta) {
      custMeta = {
        key: cKey,
        name: ord.customer?.name || 'عميل غير مسجل',
        phone: ord.customer?.phone || '',
        city: ord.customer?.city || '',
        isRegistered: registered,
        ordersCount: 0,
        totalPieces: 0
      };
      customersMap.set(cKey, custMeta);
    }
    custMeta.ordersCount += 1;
    if (registered) custMeta.isRegistered = true;

    const city = String(ord.customer?.city || '').trim();
    if (city) citiesMap.set(city, (citiesMap.get(city) || 0) + 1);

    const pay = String(ord.customer?.paymentMethod || ord.paymentMethod || '').trim();
    if (pay) paymentMethodsMap.set(pay, (paymentMethodsMap.get(pay) || 0) + 1);

    for (const it of Array.isArray(ord.items) ? ord.items : []) {
      if (!it?.name) continue;
      const qty = Math.max(1, Number(it.quantity) || 1);
      custMeta.totalPieces += qty;
      const { catId, catName } = resolveItemCategory(it);

      const catEntry = categoriesMap.get(catId) || {
        id: catId,
        name: catName,
        totalQty: 0,
        ordersCount: 0,
        orderIds: new Set()
      };
      catEntry.totalQty += qty;
      catEntry.orderIds.add(ord.id);
      catEntry.ordersCount = catEntry.orderIds.size;
      categoriesMap.set(catId, catEntry);

      const prodEntry = productsMap.get(it.name) || {
        name: it.name,
        categoryId: catId,
        categoryName: catName,
        totalQty: 0,
        orderIds: new Set()
      };
      prodEntry.totalQty += qty;
      prodEntry.orderIds.add(ord.id);
      productsMap.set(it.name, prodEntry);
    }
  }

  const availableMonths = Array.from(monthKeysSet)
    .sort((a, b) => b.localeCompare(a))
    .map((key) => ({ key, label: formatMonthKeyArabic(key) }));

  const availableCustomers = Array.from(customersMap.values()).sort(
    (a, b) => b.ordersCount - a.ordersCount || a.name.localeCompare(b.name, 'ar')
  );

  const availableCategories = Array.from(categoriesMap.values())
    .map((c) => ({ id: c.id, name: c.name, totalQty: c.totalQty, ordersCount: c.ordersCount }))
    .sort((a, b) => b.totalQty - a.totalQty || a.name.localeCompare(b.name, 'ar'));

  const availableProducts = Array.from(productsMap.values())
    .map((p) => ({
      name: p.name,
      categoryId: p.categoryId,
      categoryName: p.categoryName,
      totalQty: p.totalQty,
      ordersCount: p.orderIds.size
    }))
    .sort((a, b) => b.totalQty - a.totalQty || a.name.localeCompare(b.name, 'ar'));

  const availableCities = Array.from(citiesMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const availablePaymentMethods = Array.from(paymentMethodsMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  // Merge legacy single filters + new multi-select filters uniformly
  const effectiveCustomers =
    Array.isArray(selectedCustomers) && selectedCustomers.length > 0
      ? selectedCustomers
      : customerFilter && customerFilter !== 'all'
        ? [customerFilter]
        : [];

  const effectiveProducts =
    Array.isArray(selectedProducts) && selectedProducts.length > 0
      ? selectedProducts
      : productFilter && productFilter !== 'all'
        ? [productFilter]
        : [];

  const effectiveCategories = Array.isArray(selectedCategories) ? selectedCategories : [];
  const effectiveCities = Array.isArray(selectedCities) ? selectedCities : [];
  const effectivePayments = Array.isArray(selectedPaymentMethods) ? selectedPaymentMethods : [];

  const customerSet = effectiveCustomers.length > 0 ? new Set(effectiveCustomers) : null;
  const productSet = effectiveProducts.length > 0 ? new Set(effectiveProducts) : null;
  const categorySet = effectiveCategories.length > 0 ? new Set(effectiveCategories) : null;
  const citySet = effectiveCities.length > 0 ? new Set(effectiveCities) : null;
  const paymentSet = effectivePayments.length > 0 ? new Set(effectivePayments) : null;

  // 1. Filter by period
  const periodOrders = safeOrders.filter((ord) => {
    if (periodType === 'all') return true;
    const ordDate = getOrderDate(ord);
    if (!ordDate) return false;
    const ordDateKey = toLocalDateKey(ordDate);

    if (periodType === 'today') return ordDateKey === todayKey;
    if (periodType === 'week') return ordDate >= weekStart && ordDate <= weekEnd;
    if (periodType === 'month') {
      return !monthKey || monthKey === 'all' ? true : getOrderMonthKey(ord) === monthKey;
    }
    if (periodType === 'range') {
      if (dateFrom && ordDateKey < dateFrom) return false;
      if (dateTo && ordDateKey > dateTo) return false;
      return true;
    }
    return true;
  });

  // Status counts within current period + customer filter
  const statusCounts = {};
  for (const opt of ORDER_STATUS_OPTIONS) {
    statusCounts[opt.value] = 0;
  }
  for (const ord of periodOrders) {
    if (customerSet && !customerSet.has(getOrderCustomerKey(ord))) continue;
    const st = normalizeOrderStatus(ord.status);
    statusCounts[st] = (statusCounts[st] || 0) + 1;
  }

  // 2. Apply status, customer, city, payment, order-level feature & search filters
  const statusSet =
    Array.isArray(selectedStatuses) && selectedStatuses.length > 0
      ? new Set(selectedStatuses.map((s) => normalizeOrderStatus(s)))
      : null;
  const cleanSearch = String(search || '').trim().toLowerCase();

  const itemMatchesFilters = (item) => {
    if (!item) return false;
    if (productSet && !productSet.has(item.name)) return false;
    if (categorySet) {
      const { catId } = resolveItemCategory(item);
      if (!categorySet.has(catId)) return false;
    }
    const hasEmbroidery = Boolean((item.customBabyName || item.embroideryName || '').trim());
    if (featureFilter === 'embroidery_only' && !hasEmbroidery) return false;
    if (featureFilter === 'no_embroidery' && hasEmbroidery) return false;
    return true;
  };

  const filteredOrders = periodOrders.filter((ord) => {
    const normStatus = normalizeOrderStatus(ord.status);
    if (statusSet && !statusSet.has(normStatus)) return false;

    const cKey = getOrderCustomerKey(ord);
    if (customerSet && !customerSet.has(cKey)) return false;

    const custMeta = customersMap.get(cKey);
    if (userTypeFilter === 'registered' && !custMeta?.isRegistered) return false;
    if (userTypeFilter === 'guest' && custMeta?.isRegistered) return false;
    if (userTypeFilter === 'repeat' && (custMeta?.ordersCount || 0) < 2) return false;

    if (citySet) {
      const city = String(ord.customer?.city || '').trim();
      if (!citySet.has(city)) return false;
    }
    if (paymentSet) {
      const pay = String(ord.customer?.paymentMethod || ord.paymentMethod || '').trim();
      if (!paymentSet.has(pay)) return false;
    }

    if (featureFilter === 'coupon_only' && !(ord.appliedCoupon || Number(ord.discountAmount) > 0)) {
      return false;
    }
    const shipVal = Number(ord.shippingCost ?? ord.shippingFee ?? 0) || 0;
    if (featureFilter === 'free_shipping' && shipVal > 0) return false;
    if (featureFilter === 'paid_shipping' && shipVal <= 0) return false;

    const ordItems = Array.isArray(ord.items) ? ord.items : [];
    const matchingItems = ordItems.filter(itemMatchesFilters);
    if (matchingItems.length === 0) return false;

    if (!cleanSearch) return true;
    const customerMatch =
      (ord.customer?.name && ord.customer.name.toLowerCase().includes(cleanSearch)) ||
      (ord.customer?.phone && String(ord.customer.phone).includes(cleanSearch)) ||
      (ord.customer?.city && ord.customer.city.toLowerCase().includes(cleanSearch)) ||
      (ord.id && ord.id.toLowerCase().includes(cleanSearch));
    if (customerMatch) return true;

    return matchingItems.some(
      (it) =>
        (it?.name && it.name.toLowerCase().includes(cleanSearch)) ||
        (it?.customBabyName && it.customBabyName.toLowerCase().includes(cleanSearch)) ||
        (it?.embroideryName && it.embroideryName.toLowerCase().includes(cleanSearch))
    );
  });

  const sortedOrders = [...filteredOrders].sort((a, b) => {
    if (sortBy === 'oldest') {
      return (getOrderDate(a)?.getTime() || 0) - (getOrderDate(b)?.getTime() || 0);
    }
    if (sortBy === 'amount_desc') {
      return (Number(b.total) || 0) - (Number(a.total) || 0);
    }
    if (sortBy === 'qty_desc') {
      const qa = (a.items || []).reduce((s, it) => s + (Number(it?.quantity) || 1), 0);
      const qb = (b.items || []).reduce((s, it) => s + (Number(it?.quantity) || 1), 0);
      return qb - qa;
    }
    return (getOrderDate(b)?.getTime() || 0) - (getOrderDate(a)?.getTime() || 0);
  });

  const rows = [];
  const productSummaryMap = new Map();
  const categorySummaryMap = new Map();
  const customerSummaryMap = new Map();

  let totalPieces = 0;
  let grossSubtotal = 0;
  let totalDiscounts = 0;
  let totalShipping = 0;
  let netTotal = 0;

  const isItemScoped = Boolean(
    productSet || categorySet || featureFilter === 'embroidery_only' || featureFilter === 'no_embroidery'
  );

  for (const ord of sortedOrders) {
    const ordDate = getOrderDate(ord);
    const dateLabel = ord.date || (ordDate ? ordDate.toLocaleDateString('ar-SA') : '-');
    const isoDate = toLocalDateKey(ordDate);
    const normStatus = normalizeOrderStatus(ord.status);
    const archived = isOrderArchived(ord);

    const customerKey = getOrderCustomerKey(ord);
    const customerName = ord.customer?.name || 'عميل غير مسجل';
    const customerPhone = ord.customer?.phone || '-';
    const customerCity = ord.customer?.city || '';
    const customerAddress = ord.customer?.address || '';
    const paymentMethod = ord.customer?.paymentMethod || ord.paymentMethod || 'غير محدد';
    const isRegistered = Boolean(customersMap.get(customerKey)?.isRegistered);
    const orderTotal = Number(ord.total) || 0;
    const orderDiscount = Number(ord.discountAmount) || 0;
    const orderShipping = Number(ord.shippingCost ?? ord.shippingFee ?? 0) || 0;

    const allItems = Array.isArray(ord.items) ? ord.items : [];
    const matchingItems = allItems.filter(itemMatchesFilters);
    if (matchingItems.length === 0) continue;

    let orderMatchedSubtotal = 0;

    for (const item of matchingItems) {
      const qty = Math.max(1, Number(item.quantity) || 1);
      const unitPrice = Math.max(0, Number(item.price) || 0);
      const lineTotal = Math.round(unitPrice * qty * 100) / 100;
      const itemDetails = formatOrderItemDetails(item);
      const { catId, catName } = resolveItemCategory(item);
      const hasEmbroidery = Boolean((item.customBabyName || item.embroideryName || '').trim());

      totalPieces += qty;
      grossSubtotal += lineTotal;
      orderMatchedSubtotal += lineTotal;

      rows.push({
        rowNumber: rows.length + 1,
        orderId: ord.id || '-',
        orderDate: dateLabel,
        orderIsoDate: isoDate,
        orderStatus: normStatus,
        isArchived: archived,
        customerKey,
        customerName,
        customerPhone,
        customerCity,
        customerAddress,
        paymentMethod,
        isRegistered,
        categoryId: catId,
        categoryName: catName,
        itemName: item.name || 'صنف غير مسمى',
        itemDetails,
        hasEmbroidery,
        quantity: qty,
        unitPrice,
        lineTotal,
        appliedCoupon: ord.appliedCoupon || null,
        orderDiscount
      });

      // Product grouping
      const summaryKey = `${item.name || 'صنف غير مسمى'}__${unitPrice}`;
      const existingSummary = productSummaryMap.get(summaryKey);
      if (existingSummary) {
        existingSummary.totalQty += qty;
        existingSummary.totalAmount = Math.round((existingSummary.totalAmount + lineTotal) * 100) / 100;
        existingSummary.orderIds.add(ord.id);
        existingSummary.customerKeys.add(customerKey);
        existingSummary.recipients.push({
          customerName,
          qty,
          orderId: ord.id,
          orderStatus: normStatus
        });
      } else {
        productSummaryMap.set(summaryKey, {
          name: item.name || 'صنف غير مسمى',
          categoryName: catName,
          unitPrice,
          totalQty: qty,
          totalAmount: lineTotal,
          orderIds: new Set([ord.id]),
          customerKeys: new Set([customerKey]),
          recipients: [{ customerName, qty, orderId: ord.id, orderStatus: normStatus }]
        });
      }

      // Category grouping
      const catSummary = categorySummaryMap.get(catId);
      if (catSummary) {
        catSummary.totalQty += qty;
        catSummary.totalAmount = Math.round((catSummary.totalAmount + lineTotal) * 100) / 100;
        catSummary.orderIds.add(ord.id);
        catSummary.productNames.add(item.name || 'صنف غير مسمى');
      } else {
        categorySummaryMap.set(catId, {
          categoryId: catId,
          categoryName: catName,
          totalQty: qty,
          totalAmount: lineTotal,
          orderIds: new Set([ord.id]),
          productNames: new Set([item.name || 'صنف غير مسمى'])
        });
      }

      // Customer grouping
      let custEntry = customerSummaryMap.get(customerKey);
      if (!custEntry) {
        custEntry = {
          customerKey,
          customerName,
          customerPhone,
          customerCity,
          customerAddress,
          isRegistered,
          orderIds: new Set(),
          totalPieces: 0,
          itemsGross: 0,
          totalPaid: 0,
          items: []
        };
        customerSummaryMap.set(customerKey, custEntry);
      }
      custEntry.totalPieces += qty;
      custEntry.itemsGross = Math.round((custEntry.itemsGross + lineTotal) * 100) / 100;
      custEntry.items.push({
        orderId: ord.id || '-',
        orderDate: dateLabel,
        orderStatus: normStatus,
        isArchived: archived,
        categoryName: catName,
        itemName: item.name || 'صنف غير مسمى',
        itemDetails,
        quantity: qty,
        unitPrice,
        lineTotal
      });
    }

    const custEntry = customerSummaryMap.get(customerKey);
    if (custEntry && !custEntry.orderIds.has(ord.id)) {
      custEntry.orderIds.add(ord.id);
      custEntry.totalPaid = Math.round(
        (custEntry.totalPaid + (isItemScoped ? orderMatchedSubtotal : orderTotal)) * 100
      ) / 100;
    }

    if (!isItemScoped) {
      totalDiscounts += orderDiscount;
      totalShipping += orderShipping;
      netTotal += orderTotal;
    } else {
      netTotal += orderMatchedSubtotal;
    }
  }

  const productSummary = Array.from(productSummaryMap.values())
    .map((entry) => ({
      name: entry.name,
      categoryName: entry.categoryName,
      unitPrice: entry.unitPrice,
      totalQty: entry.totalQty,
      totalAmount: entry.totalAmount,
      ordersCount: entry.orderIds.size,
      customersCount: entry.customerKeys.size,
      recipients: entry.recipients
    }))
    .sort((a, b) => b.totalQty - a.totalQty || b.totalAmount - a.totalAmount);

  const categorySummary = Array.from(categorySummaryMap.values())
    .map((entry) => ({
      categoryId: entry.categoryId,
      categoryName: entry.categoryName,
      totalQty: entry.totalQty,
      totalAmount: entry.totalAmount,
      ordersCount: entry.orderIds.size,
      productsCount: entry.productNames.size
    }))
    .sort((a, b) => b.totalQty - a.totalQty || b.totalAmount - a.totalAmount);

  const customerSummary = Array.from(customerSummaryMap.values())
    .map((entry) => ({
      customerKey: entry.customerKey,
      customerName: entry.customerName,
      customerPhone: entry.customerPhone,
      customerCity: entry.customerCity,
      customerAddress: entry.customerAddress,
      isRegistered: entry.isRegistered,
      ordersCount: entry.orderIds.size,
      totalPieces: entry.totalPieces,
      itemsGross: entry.itemsGross,
      totalPaid: entry.totalPaid,
      items: entry.items
    }))
    .sort((a, b) => b.totalPieces - a.totalPieces || b.totalPaid - a.totalPaid);

  return {
    availableMonths,
    availableCustomers,
    availableCategories,
    availableProducts,
    availableCities,
    availablePaymentMethods,
    statusCounts,
    isItemScoped,
    isSingleProductScoped: isItemScoped,
    rows,
    productSummary,
    categorySummary,
    customerSummary,
    totals: {
      ordersCount: sortedOrders.length,
      uniqueCustomersCount: customerSummary.length,
      uniqueProductsCount: productSummary.length,
      uniqueCategoriesCount: categorySummary.length,
      itemsLinesCount: rows.length,
      totalPieces,
      grossSubtotal: Math.round(grossSubtotal * 100) / 100,
      totalDiscounts: Math.round(totalDiscounts * 100) / 100,
      totalShipping: Math.round(totalShipping * 100) / 100,
      netTotal: Math.round(netTotal * 100) / 100
    }
  };
}
