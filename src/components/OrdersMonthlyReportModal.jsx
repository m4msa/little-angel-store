import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Printer,
  Calendar,
  Search,
  Package,
  ShoppingBag,
  Users,
  DollarSign,
  CheckCircle2,
  FileText,
  Sliders,
  RotateCcw,
  Layers,
  MapPin,
  CreditCard,
  Sparkles,
  Check,
  ArrowRight
} from 'lucide-react';
import {
  ORDER_STATUS_OPTIONS,
  buildOrdersReportData,
  escapeHtml,
  formatMonthKeyArabic,
  getOrderStatusMeta,
  toLocalDateKey
} from '../utils/orderStatuses';
import { sanitizeUrl } from '../utils/security';

const REPORT_LAYOUTS = [
  { id: 'detailed', label: 'تفصيلي (قطعة بقطعة)', desc: 'كل قطعة مع العميل والسعر' },
  { id: 'by_product', label: 'إجمالي الأصناف', desc: 'كم قطعة خرجت من كل صنف' },
  { id: 'by_customer', label: 'حسب الأشخاص (العملاء)', desc: 'كل عميل وماذا وكم اشترى' },
  { id: 'by_category', label: 'حسب الأقسام', desc: 'توزيع المبيعات حسب القسم' },
  { id: 'combined', label: 'التقرير الشامل الكامل', desc: 'كافة الأقسام في PDF واحد' }
];

const STATUS_PRESETS = [
  { id: 'all', label: 'كل الحالات', statuses: [] },
  { id: 'outgoing', label: 'الصادرة والمشحونة والمنتهية', statuses: ['تم الشحن', 'تم التوصيل', 'منتهية'] },
  { id: 'preparing', label: 'المجهزة وقيد المعالجة', statuses: ['قيد الانتظار', 'قيد المراجعة', 'قيد التجهيز', 'جاري المعالجة'] },
  { id: 'archived', label: 'المنتهية والمؤرشفة', statuses: ['منتهية'] },
  { id: 'cancelled', label: 'الملغية فقط', statuses: ['ملغي'] }
];

const PERIOD_OPTIONS = [
  { id: 'all', label: 'كل الفترات' },
  { id: 'today', label: 'اليوم' },
  { id: 'week', label: 'آخر أسبوع' },
  { id: 'month', label: 'شهر محدد' },
  { id: 'range', label: 'من تاريخ إلى تاريخ' }
];

const FEATURE_OPTIONS = [
  { id: 'all', label: 'كافة الخصائص' },
  { id: 'embroidery_only', label: 'تطريز اسم خاص فقط' },
  { id: 'no_embroidery', label: 'بدون تطريز' },
  { id: 'coupon_only', label: 'طلبات بكوبون خصم' },
  { id: 'free_shipping', label: 'شحن مجاني' },
  { id: 'paid_shipping', label: 'شحن مدفوع' }
];

const USER_TYPE_OPTIONS = [
  { id: 'all', label: 'كل العملاء' },
  { id: 'registered', label: 'مسجلون بحساب' },
  { id: 'guest', label: 'ضيوف' },
  { id: 'repeat', label: 'متكررو الشراء (+2)' }
];

function setsEqual(a, b) {
  if (a.length !== b.length) return false;
  const setB = new Set(b);
  return a.every((x) => setB.has(x));
}

function toggleArrayItem(list, item) {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

/**
 * Full-control Admin Report & PDF Builder Modal.
 * Supports multi-select users, categories, products, statuses, cities, payment methods,
 * feature distinctions, flexible periods, and 5 printable PDF layouts.
 */
export default function OrdersMonthlyReportModal({
  isOpen = false,
  onClose = () => {},
  orders = [],
  products = [],
  categories = [],
  users = [],
  storeSettings = {}
}) {
  const safeOrders = useMemo(() => (Array.isArray(orders) ? orders.filter(Boolean) : []), [orders]);

  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const todayKey = toLocalDateKey(now);

  // Period & Status
  const [periodType, setPeriodType] = useState('all');
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);
  const [dateFrom, setDateFrom] = useState(todayKey);
  const [dateTo, setDateTo] = useState(todayKey);
  const [selectedStatuses, setSelectedStatuses] = useState([]);

  // Multi-select Users, Categories, Products (empty array = ALL)
  const [userPickerOpen, setUserPickerOpen] = useState(false);
  const [selectedCustomers, setSelectedCustomers] = useState([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [userTypeFilter, setUserTypeFilter] = useState('all');

  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState([]);

  const [productPickerOpen, setProductPickerOpen] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [productSearch, setProductSearch] = useState('');

  // Extra Granular Distinctions
  const [selectedCities, setSelectedCities] = useState([]);
  const [selectedPaymentMethods, setSelectedPaymentMethods] = useState([]);
  const [featureFilter, setFeatureFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [reportSearch, setReportSearch] = useState('');

  // Output Layout & PDF Preferences
  const [layoutMode, setLayoutMode] = useState('detailed');
  const [orientation, setOrientation] = useState('portrait');
  const [showCustomerContact, setShowCustomerContact] = useState(true);
  const [showItemSpecs, setShowItemSpecs] = useState(true);
  const [showFinancialFooter, setShowFinancialFooter] = useState(true);

  const resetFilters = () => {
    setPeriodType('all');
    setSelectedMonth(currentMonthKey);
    setDateFrom(todayKey);
    setDateTo(todayKey);
    setSelectedStatuses([]);
    setSelectedCustomers([]);
    setUserPickerOpen(false);
    setCustomerSearch('');
    setUserTypeFilter('all');
    setSelectedCategories([]);
    setCategoryPickerOpen(false);
    setSelectedProducts([]);
    setProductPickerOpen(false);
    setProductSearch('');
    setSelectedCities([]);
    setSelectedPaymentMethods([]);
    setFeatureFilter('all');
    setSortBy('newest');
    setReportSearch('');
  };

  useEffect(() => {
    if (!isOpen) return;
    setSelectedMonth(currentMonthKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, currentMonthKey]);

  const reportData = useMemo(
    () =>
      buildOrdersReportData(safeOrders, {
        products,
        categories,
        users,
        periodType,
        monthKey: selectedMonth,
        dateFrom,
        dateTo,
        selectedStatuses,
        selectedCustomers,
        selectedCategories,
        selectedProducts,
        selectedCities,
        selectedPaymentMethods,
        featureFilter,
        userTypeFilter,
        sortBy,
        search: reportSearch
      }),
    [
      safeOrders,
      products,
      categories,
      users,
      periodType,
      selectedMonth,
      dateFrom,
      dateTo,
      selectedStatuses,
      selectedCustomers,
      selectedCategories,
      selectedProducts,
      selectedCities,
      selectedPaymentMethods,
      featureFilter,
      userTypeFilter,
      sortBy,
      reportSearch
    ]
  );

  if (!isOpen) return null;

  const filteredCustomersPicker = reportData.availableCustomers.filter((c) => {
    if (userTypeFilter === 'registered' && !c.isRegistered) return false;
    if (userTypeFilter === 'guest' && c.isRegistered) return false;
    if (userTypeFilter === 'repeat' && c.ordersCount < 2) return false;
    const q = customerSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.phone && String(c.phone).includes(q)) ||
      (c.city && c.city.toLowerCase().includes(q))
    );
  });

  const filteredProductsPicker = reportData.availableProducts.filter((p) => {
    if (selectedCategories.length > 0 && !selectedCategories.includes(p.categoryId)) {
      return false;
    }
    const q = productSearch.trim().toLowerCase();
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || (p.categoryName && p.categoryName.toLowerCase().includes(q));
  });

  const storeName = storeSettings?.storeName || 'شركة تجهيز المواليد';
  const storeSubtitle = storeSettings?.storeSubtitle || 'شركة تجهيز المواليد';
  const safeLogoUrl = sanitizeUrl(storeSettings?.logoUrl || '');

  const getPeriodDescription = () => {
    if (periodType === 'today') return `اليوم (${todayKey})`;
    if (periodType === 'week') return 'آخر 7 أيام (الأسبوع الحالي)';
    if (periodType === 'month') return `شهر ${formatMonthKeyArabic(selectedMonth)}`;
    if (periodType === 'range') return `من ${dateFrom || 'البداية'} إلى ${dateTo || 'الآن'}`;
    return 'كافة الفترات الزمنية';
  };

  const getStatusesDescription = () =>
    selectedStatuses.length === 0 ? 'جميع حالات الطلب' : selectedStatuses.join('، ');

  const getCustomersDescription = () => {
    if (selectedCustomers.length === 0) {
      const ut = USER_TYPE_OPTIONS.find((x) => x.id === userTypeFilter);
      return userTypeFilter === 'all' ? 'جميع المستخدمين' : `جميع (${ut?.label})`;
    }
    const names = selectedCustomers.map(
      (k) => reportData.availableCustomers.find((c) => c.key === k)?.name || k
    );
    return `${names.length} عميل: ${names.join('، ')}`;
  };

  const getCategoriesDescription = () => {
    if (selectedCategories.length === 0) return 'جميع الأقسام';
    const names = selectedCategories.map(
      (id) => reportData.availableCategories.find((c) => c.id === id)?.name || id
    );
    return `${names.length} قسم: ${names.join('، ')}`;
  };

  const getProductsDescription = () => {
    if (selectedProducts.length === 0) return 'جميع الأصناف';
    if (selectedProducts.length <= 3) return selectedProducts.join('، ');
    return `${selectedProducts.length} أصناف محددة`;
  };

  const handlePrintReport = () => {
    const printDate = new Date().toLocaleString('ar-SA');
    const layoutInfo = REPORT_LAYOUTS.find((l) => l.id === layoutMode) || REPORT_LAYOUTS[0];

    const includeDetailed = layoutMode === 'detailed' || layoutMode === 'combined';
    const includeProductSummary = layoutMode === 'by_product' || layoutMode === 'combined';
    const includeCustomerSummary = layoutMode === 'by_customer' || layoutMode === 'combined';
    const includeCategorySummary = layoutMode === 'by_category' || layoutMode === 'combined';

    const detailRowsHtml = reportData.rows.length
      ? reportData.rows
          .map(
            (r) => `
          <tr>
            <td class="num">${r.rowNumber}</td>
            <td>
              <div class="bold">${escapeHtml(r.orderId)}</div>
              <div class="muted">${escapeHtml(r.orderDate)}</div>
              <span class="status-pill">${escapeHtml(r.orderStatus)}${r.isArchived ? ' • مؤرشف' : ''}</span>
            </td>
            <td>
              <div class="bold">${escapeHtml(r.itemName)}</div>
              <div class="muted">${escapeHtml(r.categoryName)}${showItemSpecs && r.itemDetails ? ` • ${escapeHtml(r.itemDetails)}` : ''}</div>
            </td>
            <td>
              <div class="bold">${escapeHtml(r.customerName)}</div>
              ${
                showCustomerContact
                  ? `<div class="muted" dir="ltr" style="text-align:right">${escapeHtml(r.customerPhone)}</div>
                     <div class="muted">${escapeHtml([r.customerCity, r.customerAddress].filter(Boolean).join(' - '))}</div>`
                  : ''
              }
            </td>
            <td class="num bold">${r.quantity}</td>
            <td class="num">${r.unitPrice.toLocaleString('en-US')} ر.س</td>
            <td class="num bold">${r.lineTotal.toLocaleString('en-US')} ر.س</td>
          </tr>
        `
          )
          .join('')
      : `<tr><td colspan="7" class="empty-cell">لا توجد بيانات مطابقة للتفضيلات المحددة</td></tr>`;

    const productRowsHtml = reportData.productSummary.length
      ? reportData.productSummary
          .map((s, idx) => {
            const recipientsText = s.recipients.map((rec) => `${rec.customerName} (${rec.qty})`).join('، ');
            return `
          <tr>
            <td class="num">${idx + 1}</td>
            <td>
              <div class="bold">${escapeHtml(s.name)}</div>
              <div class="muted">${escapeHtml(s.categoryName)}${showCustomerContact ? ` | المستلمون: ${escapeHtml(recipientsText)}` : ''}</div>
            </td>
            <td class="num">${s.unitPrice.toLocaleString('en-US')} ر.س</td>
            <td class="num bold">${s.totalQty} قطعة</td>
            <td class="num">${s.ordersCount} طلب / ${s.customersCount} عميل</td>
            <td class="num bold">${s.totalAmount.toLocaleString('en-US')} ر.س</td>
          </tr>
        `;
          })
          .join('')
      : `<tr><td colspan="6" class="empty-cell">لا توجد أصناف مطابقة للتفضيلات المحددة</td></tr>`;

    const categoryRowsHtml = reportData.categorySummary.length
      ? reportData.categorySummary
          .map(
            (cat, idx) => `
          <tr>
            <td class="num">${idx + 1}</td>
            <td class="bold">${escapeHtml(cat.categoryName)}</td>
            <td class="num">${cat.productsCount} صنف</td>
            <td class="num">${cat.ordersCount} طلب</td>
            <td class="num bold">${cat.totalQty} قطعة</td>
            <td class="num bold">${cat.totalAmount.toLocaleString('en-US')} ر.س</td>
          </tr>
        `
          )
          .join('')
      : `<tr><td colspan="6" class="empty-cell">لا توجد أقسام مطابقة للتفضيلات المحددة</td></tr>`;

    const customerCardsHtml = reportData.customerSummary.length
      ? reportData.customerSummary
          .map((c, idx) => {
            const itemsHtml = c.items
              .map(
                (it) => `
              <tr>
                <td>
                  <div class="bold">${escapeHtml(it.itemName)}</div>
                  <div class="muted">${escapeHtml(it.categoryName)}${showItemSpecs && it.itemDetails ? ` • ${escapeHtml(it.itemDetails)}` : ''}</div>
                </td>
                <td class="num">${escapeHtml(it.orderId)}<div class="muted">${escapeHtml(it.orderDate)}</div></td>
                <td class="num"><span class="status-pill">${escapeHtml(it.orderStatus)}</span></td>
                <td class="num bold">${it.quantity}</td>
                <td class="num">${it.unitPrice.toLocaleString('en-US')} ر.س</td>
                <td class="num bold">${it.lineTotal.toLocaleString('en-US')} ر.س</td>
              </tr>
            `
              )
              .join('');

            return `
          <div class="customer-card">
            <div class="customer-card-head">
              <div>
                <span class="cust-index">#${idx + 1}</span>
                <strong style="font-size:12px;">${escapeHtml(c.customerName)}</strong>
                <span class="status-pill">${c.isRegistered ? 'عميل مسجل' : 'طلب ضيف'}</span>
                ${
                  showCustomerContact
                    ? `<span class="muted" style="margin-right:8px;" dir="ltr">${escapeHtml(c.customerPhone)}</span>
                       <span class="muted" style="margin-right:8px;">${escapeHtml([c.customerCity, c.customerAddress].filter(Boolean).join(' - '))}</span>`
                    : ''
                }
              </div>
              <div class="cust-metrics">
                <span>${c.ordersCount} طلب</span> •
                <span><strong>${c.totalPieces} قطعة</strong></span> •
                <span style="color:#8f2338;"><strong>${c.totalPaid.toLocaleString('en-US')} ر.س</strong></span>
              </div>
            </div>
            <table style="margin-bottom:0;">
              <thead>
                <tr>
                  <th>الصنف والمواصفات</th>
                  <th class="num" style="width:95px">الطلب والتاريخ</th>
                  <th class="num" style="width:82px">الحالة</th>
                  <th class="num" style="width:45px">الكمية</th>
                  <th class="num" style="width:70px">السعر</th>
                  <th class="num" style="width:76px">الإجمالي</th>
                </tr>
              </thead>
              <tbody>${itemsHtml}</tbody>
            </table>
          </div>
        `;
          })
          .join('')
      : `<div class="empty-cell" style="border:1px solid #e2e8f0;border-radius:8px;">لا توجد بيانات عملاء مطابقة للتفضيلات المحددة</div>`;

    const featureLabel = FEATURE_OPTIONS.find((f) => f.id === featureFilter)?.label || 'كافة الخصائص';

    const financialFooterHtml = showFinancialFooter
      ? `
  <div class="totals-box">
    <div><span class="muted">إجمالي قيمة الأصناف:</span><br/><strong>${reportData.totals.grossSubtotal.toLocaleString('en-US')} ر.س</strong></div>
    <div><span class="muted">${reportData.isItemScoped ? 'نطاق الأصناف:' : 'إجمالي الخصومات:'}</span><br/><strong>${
      reportData.isItemScoped ? 'مخصص حسب الأقسام/الأصناف' : `-${reportData.totals.totalDiscounts.toLocaleString('en-US')} ر.س`
    }</strong></div>
    <div><span class="muted">${reportData.isItemScoped ? 'القطع المشمولة:' : 'إجمالي الشحن:'}</span><br/><strong>${
      reportData.isItemScoped ? `${reportData.totals.totalPieces} قطعة` : `${reportData.totals.totalShipping.toLocaleString('en-US')} ر.س`
    }</strong></div>
    <div><span class="muted">الصافي النهائي:</span><br/><strong style="color:#8f2338;font-size:13px;">${reportData.totals.netTotal.toLocaleString('en-US')} ر.س</strong></div>
  </div>`
      : '';

    const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>تقرير ${escapeHtml(storeName)} - ${escapeHtml(layoutInfo.label)}</title>
  <style>
    @page { size: A4 ${orientation === 'landscape' ? 'landscape' : 'portrait'}; margin: 11mm; }
    * { box-sizing: border-box; }
    body {
      font-family: 'Cairo', 'Tajawal', 'Segoe UI', Tahoma, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 0;
      font-size: 10.5px;
      line-height: 1.45;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #df7e93;
      padding-bottom: 10px;
      margin-bottom: 10px;
    }
    .brand { display: flex; align-items: center; gap: 10px; }
    .brand img { width: 44px; height: 44px; object-fit: contain; border-radius: 10px; border: 1px solid #f1f5f9; }
    .brand h1 { margin: 0; font-size: 16px; color: #8f2338; }
    .brand p { margin: 2px 0 0; font-size: 9.5px; color: #64748b; }
    .meta { text-align: left; font-size: 9.5px; color: #475569; }
    .filters-strip {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 7px 10px;
      margin-bottom: 10px;
      display: flex;
      flex-wrap: wrap;
      gap: 6px 12px;
      font-size: 9px;
      color: #334155;
    }
    .kpis {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      margin-bottom: 12px;
    }
    .kpi { border: 1px solid #e2e8f0; border-radius: 8px; padding: 7px 9px; background: #ffffff; }
    .kpi-label { font-size: 9px; color: #64748b; margin-bottom: 2px; }
    .kpi-val { font-size: 13px; font-weight: 800; color: #0f172a; }
    .kpi-val.accent { color: #8f2338; }
    h2 { font-size: 12.5px; color: #0f172a; margin: 12px 0 6px; padding-right: 8px; border-right: 3px solid #df7e93; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 9.5px; }
    thead { display: table-header-group; }
    tr { break-inside: avoid; page-break-inside: avoid; }
    th { background: #fdf1f4; color: #8f2338; font-weight: 800; text-align: right; padding: 6px; border: 1px solid #f5d0d8; }
    td { padding: 5px 6px; border: 1px solid #e2e8f0; vertical-align: top; }
    tbody tr:nth-child(even) { background: #fafafa; }
    .num { text-align: center; white-space: nowrap; }
    .bold { font-weight: 700; }
    .muted { font-size: 8.5px; color: #64748b; margin-top: 1px; }
    .empty-cell { text-align: center; padding: 20px; color: #64748b; }
    .status-pill { display: inline-block; margin-top: 2px; padding: 1px 6px; border-radius: 999px; background: #f1f5f9; border: 1px solid #cbd5e1; font-size: 8px; font-weight: 700; }
    .customer-card { border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; margin-bottom: 10px; break-inside: avoid; page-break-inside: avoid; }
    .customer-card-head { background: #f8fafc; border-bottom: 1px solid #e2e8f0; padding: 6px 10px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; }
    .cust-index { display: inline-block; background: #8f2338; color: #fff; font-weight: 800; font-size: 9px; padding: 1px 6px; border-radius: 6px; margin-left: 6px; }
    .cust-metrics { font-size: 10px; color: #334155; }
    .totals-box { border: 1px solid #f5d0d8; background: #fff8fa; border-radius: 8px; padding: 9px 12px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 8px; break-inside: avoid; }
    .footer-sign { margin-top: 16px; padding-top: 8px; border-top: 1px dashed #cbd5e1; display: flex; justify-content: space-between; font-size: 9.5px; color: #475569; break-inside: avoid; }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">
      ${safeLogoUrl ? `<img src="${escapeHtml(safeLogoUrl)}" alt="" />` : ''}
      <div>
        <h1>${escapeHtml(storeName)} — ${escapeHtml(layoutInfo.label)}</h1>
        <p>${escapeHtml(storeSubtitle)} | تقرير مخصص حسب تفضيلات الإدارة</p>
      </div>
    </div>
    <div class="meta">
      <div><strong>الفترة:</strong> ${escapeHtml(getPeriodDescription())}</div>
      <div><strong>تاريخ الإصدار:</strong> ${escapeHtml(printDate)}</div>
    </div>
  </div>

  <div class="filters-strip">
    <span><strong>الحالات:</strong> ${escapeHtml(getStatusesDescription())}</span>
    <span>• <strong>العملاء:</strong> ${escapeHtml(getCustomersDescription())}</span>
    <span>• <strong>الأقسام:</strong> ${escapeHtml(getCategoriesDescription())}</span>
    <span>• <strong>الأصناف:</strong> ${escapeHtml(getProductsDescription())}</span>
    ${selectedCities.length > 0 ? `<span>• <strong>المدن:</strong> ${escapeHtml(selectedCities.join('، '))}</span>` : ''}
    ${selectedPaymentMethods.length > 0 ? `<span>• <strong>الدفع:</strong> ${escapeHtml(selectedPaymentMethods.join('، '))}</span>` : ''}
    ${featureFilter !== 'all' ? `<span>• <strong>تمييز:</strong> ${escapeHtml(featureLabel)}</span>` : ''}
  </div>

  <div class="kpis">
    <div class="kpi"><div class="kpi-label">عدد الطلبات</div><div class="kpi-val">${reportData.totals.ordersCount} طلب</div></div>
    <div class="kpi"><div class="kpi-label">العملاء المشمولون</div><div class="kpi-val">${reportData.totals.uniqueCustomersCount} عميل</div></div>
    <div class="kpi"><div class="kpi-label">إجمالي القطع</div><div class="kpi-val">${reportData.totals.totalPieces} قطعة</div></div>
    <div class="kpi"><div class="kpi-label">صافي الإجمالي</div><div class="kpi-val accent">${reportData.totals.netTotal.toLocaleString('en-US')} ر.س</div></div>
  </div>

  ${
    includeCategorySummary
      ? `<h2>توزيع المبيعات حسب الأقسام / التصنيفات</h2>
         <table>
           <thead>
             <tr>
               <th class="num" style="width:28px">#</th>
               <th>القسم / التصنيف</th>
               <th class="num" style="width:75px">الأصناف</th>
               <th class="num" style="width:75px">الطلبات</th>
               <th class="num" style="width:85px">إجمالي القطع</th>
               <th class="num" style="width:95px">إجمالي المبلغ</th>
             </tr>
           </thead>
           <tbody>${categoryRowsHtml}</tbody>
         </table>`
      : ''
  }

  ${
    includeProductSummary
      ? `<h2>ملخص إجمالي الأصناف (عدد القطع الخارجة والمبلغ لكل صنف)</h2>
         <table>
           <thead>
             <tr>
               <th class="num" style="width:28px">#</th>
               <th>اسم الصنف</th>
               <th class="num" style="width:80px">سعر الوحدة</th>
               <th class="num" style="width:80px">العدد الإجمالي</th>
               <th class="num" style="width:105px">الطلبات / العملاء</th>
               <th class="num" style="width:90px">الإجمالي</th>
             </tr>
           </thead>
           <tbody>${productRowsHtml}</tbody>
         </table>`
      : ''
  }

  ${
    includeCustomerSummary
      ? `<h2>كشف حسب الأشخاص / العملاء (ماذا اشترى كل عميل وعدد القطع)</h2>
         ${customerCardsHtml}`
      : ''
  }

  ${
    includeDetailed
      ? `<h2>الكشف التفصيلي (كل قطعة مع المستلم والسعر والحالة)</h2>
         <table>
           <thead>
             <tr>
               <th class="num" style="width:28px">#</th>
               <th style="width:105px">الطلب والتاريخ</th>
               <th>الصنف والمواصفات</th>
               <th style="width:155px">العميل المستلم</th>
               <th class="num" style="width:45px">الكمية</th>
               <th class="num" style="width:70px">السعر</th>
               <th class="num" style="width:76px">الإجمالي</th>
             </tr>
           </thead>
           <tbody>${detailRowsHtml}</tbody>
         </table>`
      : ''
  }

  ${financialFooterHtml}

  <div class="footer-sign">
    <div>توقيع مسؤول المبيعات والمستودع: _______________________</div>
    <div>اعتماد الإدارة: _______________________</div>
  </div>
</body>
</html>`;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      iframe.remove();
      return;
    }

    doc.open();
    doc.write(html);
    doc.close();

    const triggerPrint = () => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } finally {
        setTimeout(() => {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        }, 1500);
      }
    };

    if (doc.readyState === 'complete') {
      setTimeout(triggerPrint, 200);
    } else {
      iframe.onload = () => setTimeout(triggerPrint, 200);
    }
  };

  const modalMarkup = (
    <div
      className="fixed inset-0 z-[9999] bg-slate-50 overflow-y-auto flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="مركز تقارير وتصدير PDF للأدمن"
    >
      {/* Full-Page Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-6 py-3 shadow-2xs shrink-0">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black transition-all cursor-pointer shrink-0"
            >
              <ArrowRight className="w-4 h-4" />
              <span>رجوع</span>
            </button>
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#DF7E93]/15 text-[#8F2338] flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">
                تخصيص وطباعة تقارير PDF المتقدمة
              </h3>
              <p className="text-[11px] text-slate-500 hidden sm:block truncate">
                اختر مستخدم واحد أو عدة مستخدمين أو الجميع، قسم أو عدة أقسام، صنف أو عدة أصناف، مع تمييزات دقيقة وإخراج PDF مرتب
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={resetFilters}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-3 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-all cursor-pointer"
              title="إعادة ضبط التفضيلات"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">إعادة ضبط</span>
            </button>
            <button
              type="button"
              onClick={handlePrintReport}
              className="bg-[#DF7E93] hover:bg-[#c9667d] text-white font-black px-3.5 sm:px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة / حفظ PDF</span>
            </button>
          </div>
        </div>
      </header>

      {/* Full-Page Body */}
      <div className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4">
          {/* Control Panel Box */}
          <div className="bg-slate-50/90 rounded-2xl border border-slate-200/80 p-4 space-y-4">
            {/* 1. Time Period Row */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#DF7E93]" />
                  <span>1. الفترة الزمنية:</span>
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {PERIOD_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPeriodType(opt.id)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                        periodType === opt.id
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {periodType === 'month' && (
                <div className="pt-1">
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="w-full sm:w-72 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-[#DF7E93]"
                  >
                    {reportData.availableMonths.map((m) => (
                      <option key={m.key} value={m.key}>
                        شهر {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {periodType === 'range' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 max-w-lg">
                  <label className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-600">
                    <span className="shrink-0">من يوم:</span>
                    <input
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      className="w-full bg-transparent text-slate-900 outline-none"
                    />
                  </label>
                  <label className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-600">
                    <span className="shrink-0">إلى يوم:</span>
                    <input
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                      className="w-full bg-transparent text-slate-900 outline-none"
                    />
                  </label>
                </div>
              )}
            </div>

            {/* 2. Interactive Multi-Select: Users | Categories | Products */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 pt-3 border-t border-slate-200/70">
              {/* 2A: Users / Customers Multi-Select */}
              <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#DF7E93]" />
                    <span>2. المستخدمون / العملاء</span>
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    {selectedCustomers.length === 0 ? 'الجميع' : `${selectedCustomers.length} محدد`}
                  </span>
                </div>

                {/* All vs Specific Toggle Buttons */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCustomers([]);
                      setUserPickerOpen(false);
                    }}
                    className={`py-2 px-2.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                      selectedCustomers.length === 0 && !userPickerOpen
                        ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    جميع المستخدمين ({reportData.availableCustomers.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setUserPickerOpen((v) => !v)}
                    className={`py-2 px-2.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                      selectedCustomers.length > 0 || userPickerOpen
                        ? 'bg-[#DF7E93] text-white border-[#DF7E93] shadow-2xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {selectedCustomers.length > 0
                      ? `محدّدون (${selectedCustomers.length})`
                      : 'تحديد مستخدم / أكثر'}
                  </button>
                </div>

                {/* User Type Distinction */}
                <div className="flex flex-wrap gap-1">
                  {USER_TYPE_OPTIONS.map((ut) => (
                    <button
                      key={ut.id}
                      type="button"
                      onClick={() => setUserTypeFilter(ut.id)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                        userTypeFilter === ut.id
                          ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                          : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {ut.label}
                    </button>
                  ))}
                </div>

                {/* Expandable Multi-select List */}
                {(userPickerOpen || selectedCustomers.length > 0) && (
                  <div className="space-y-1.5 pt-1 border-t border-slate-100">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={customerSearch}
                        onChange={(e) => setCustomerSearch(e.target.value)}
                        placeholder="بحث بالاسم أو الجوال..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-8 pl-2.5 py-1.5 text-[11px] font-bold outline-none focus:border-[#DF7E93]"
                      />
                    </div>
                    <div className="max-h-36 overflow-y-auto space-y-1 pr-0.5">
                      {filteredCustomersPicker.map((c) => {
                        const checked = selectedCustomers.includes(c.key);
                        return (
                          <button
                            key={c.key}
                            type="button"
                            onClick={() => setSelectedCustomers((prev) => toggleArrayItem(prev, c.key))}
                            className={`w-full text-right px-2.5 py-1.5 rounded-xl border text-[11px] flex items-center justify-between gap-2 transition-all cursor-pointer ${
                              checked
                                ? 'bg-[#FDF1F4] border-[#DF7E93] text-[#8F2338] font-bold'
                                : 'bg-white border-slate-100 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                                  checked ? 'bg-[#DF7E93] border-[#DF7E93] text-white' : 'border-slate-300 bg-white'
                                }`}
                              >
                                {checked && <Check className="w-3 h-3" />}
                              </span>
                              <span className="truncate">{c.name}</span>
                            </div>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {c.isRegistered ? 'مسجل' : 'ضيف'} • {c.ordersCount}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* 2B: Categories / Sections Multi-Select */}
              <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#DF7E93]" />
                    <span>3. الأقسام / التصنيفات</span>
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    {selectedCategories.length === 0 ? 'الجميع' : `${selectedCategories.length} قسم`}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategories([]);
                      setCategoryPickerOpen(false);
                    }}
                    className={`py-2 px-2.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                      selectedCategories.length === 0 && !categoryPickerOpen
                        ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    جميع الأقسام ({reportData.availableCategories.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setCategoryPickerOpen((v) => !v)}
                    className={`py-2 px-2.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                      selectedCategories.length > 0 || categoryPickerOpen
                        ? 'bg-[#DF7E93] text-white border-[#DF7E93] shadow-2xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {selectedCategories.length > 0
                      ? `محدّدة (${selectedCategories.length})`
                      : 'تحديد قسم / أكثر'}
                  </button>
                </div>

                {(categoryPickerOpen || selectedCategories.length > 0) && (
                  <div className="max-h-44 overflow-y-auto space-y-1 pt-1 border-t border-slate-100 pr-0.5">
                    {reportData.availableCategories.map((cat) => {
                      const checked = selectedCategories.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSelectedCategories((prev) => toggleArrayItem(prev, cat.id))}
                          className={`w-full text-right px-2.5 py-1.5 rounded-xl border text-[11px] flex items-center justify-between gap-2 transition-all cursor-pointer ${
                            checked
                              ? 'bg-[#FDF1F4] border-[#DF7E93] text-[#8F2338] font-bold'
                              : 'bg-white border-slate-100 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                                checked ? 'bg-[#DF7E93] border-[#DF7E93] text-white' : 'border-slate-300 bg-white'
                              }`}
                            >
                              {checked && <Check className="w-3 h-3" />}
                            </span>
                            <span className="truncate">{cat.name}</span>
                          </div>
                          <span className="text-[10px] text-slate-400 shrink-0">{cat.totalQty} قطعة</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 2C: Products / Items Multi-Select */}
              <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-[#DF7E93]" />
                    <span>4. الأصناف / المنتجات</span>
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    {selectedProducts.length === 0 ? 'الجميع' : `${selectedProducts.length} صنف`}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProducts([]);
                      setProductPickerOpen(false);
                    }}
                    className={`py-2 px-2.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                      selectedProducts.length === 0 && !productPickerOpen
                        ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    جميع الأصناف ({reportData.availableProducts.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setProductPickerOpen((v) => !v)}
                    className={`py-2 px-2.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                      selectedProducts.length > 0 || productPickerOpen
                        ? 'bg-[#DF7E93] text-white border-[#DF7E93] shadow-2xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {selectedProducts.length > 0
                      ? `محدّدة (${selectedProducts.length})`
                      : 'تحديد صنف / أكثر'}
                  </button>
                </div>

                {(productPickerOpen || selectedProducts.length > 0) && (
                  <div className="space-y-1.5 pt-1 border-t border-slate-100">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        placeholder="بحث باسم الصنف..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-8 pl-2.5 py-1.5 text-[11px] font-bold outline-none focus:border-[#DF7E93]"
                      />
                    </div>
                    <div className="max-h-36 overflow-y-auto space-y-1 pr-0.5">
                      {filteredProductsPicker.map((p) => {
                        const checked = selectedProducts.includes(p.name);
                        return (
                          <button
                            key={p.name}
                            type="button"
                            onClick={() => setSelectedProducts((prev) => toggleArrayItem(prev, p.name))}
                            className={`w-full text-right px-2.5 py-1.5 rounded-xl border text-[11px] flex items-center justify-between gap-2 transition-all cursor-pointer ${
                              checked
                                ? 'bg-[#FDF1F4] border-[#DF7E93] text-[#8F2338] font-bold'
                                : 'bg-white border-slate-100 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                                  checked ? 'bg-[#DF7E93] border-[#DF7E93] text-white' : 'border-slate-300 bg-white'
                                }`}
                              >
                                {checked && <Check className="w-3 h-3" />}
                              </span>
                              <span className="truncate">{p.name}</span>
                            </div>
                            <span className="text-[10px] text-slate-400 shrink-0">{p.totalQty} قطعة</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 3. Multi-Status Selector + Quick Presets */}
            <div className="space-y-2 pt-2 border-t border-slate-200/70">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-800">
                  5. تفضيلات حالات الطلب (اضغط لتفعيل أو استبعاد أي حالة):
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {STATUS_PRESETS.map((preset) => {
                    const isActive = setsEqual(selectedStatuses, preset.statuses);
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setSelectedStatuses(preset.statuses)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                          isActive
                            ? 'bg-[#DF7E93] text-white border-[#DF7E93]'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {ORDER_STATUS_OPTIONS.map((opt) => {
                  const isAllMode = selectedStatuses.length === 0;
                  const isChecked = isAllMode || selectedStatuses.includes(opt.value);
                  const count = reportData.statusCounts[opt.value] || 0;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        if (isAllMode) {
                          setSelectedStatuses([opt.value]);
                        } else {
                          setSelectedStatuses((prev) => toggleArrayItem(prev, opt.value));
                        }
                      }}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border flex items-center gap-1.5 transition-all cursor-pointer ${
                        isChecked
                          ? `${opt.badgeClass} shadow-2xs`
                          : 'bg-white text-slate-400 border-slate-200 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <span>{opt.value}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/80 text-slate-700 font-black">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Extra Granular Distinctions: City, Payment Method, Embroidery/Coupon/Shipping, Sort, Search */}
            <div className="space-y-3 pt-2 border-t border-slate-200/70">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#DF7E93]" />
                  <span>6. تمييزات إضافية (المدينة، طريقة الدفع، التطريز، الكوبون، الترتيب):</span>
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">تمييز نوع القطعة / الشحن / الكوبون:</label>
                  <select
                    value={featureFilter}
                    onChange={(e) => setFeatureFilter(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-[#DF7E93]"
                  >
                    {FEATURE_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">ترتيب النتائج في التقرير والطباعة:</label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-[#DF7E93]"
                  >
                    <option value="newest">الأحدث تاريخاً أولاً</option>
                    <option value="oldest">الأقدم تاريخاً أولاً</option>
                    <option value="amount_desc">الأعلى مبلغاً أولاً</option>
                    <option value="qty_desc">الأكثر عدد قطع أولاً</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">بحث سريع (رقم طلب / اسم تطريز / مدينة):</label>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={reportSearch}
                      onChange={(e) => setReportSearch(e.target.value)}
                      placeholder="مثال: ليان، ORD-920..."
                      className="w-full bg-white border border-slate-200 rounded-xl pr-9 pl-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-[#DF7E93]"
                    />
                  </div>
                </div>
              </div>

              {/* Cities & Payment Chips */}
              <div className="flex flex-wrap items-center gap-3 text-[11px]">
                {reportData.availableCities.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-bold text-slate-600 flex items-center gap-1 ml-1">
                      <MapPin className="w-3 h-3 text-slate-400" />المدن:
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedCities([])}
                      className={`px-2 py-1 rounded-lg font-bold border cursor-pointer ${
                        selectedCities.length === 0
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      كل المدن
                    </button>
                    {reportData.availableCities.map((city) => {
                      const active = selectedCities.includes(city.name);
                      return (
                        <button
                          key={city.name}
                          type="button"
                          onClick={() => setSelectedCities((prev) => toggleArrayItem(prev, city.name))}
                          className={`px-2 py-1 rounded-lg font-bold border cursor-pointer ${
                            active
                              ? 'bg-[#DF7E93] text-white border-[#DF7E93]'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {city.name} ({city.count})
                        </button>
                      );
                    })}
                  </div>
                )}

                {reportData.availablePaymentMethods.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-bold text-slate-600 flex items-center gap-1 ml-1">
                      <CreditCard className="w-3 h-3 text-slate-400" />الدفع:
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedPaymentMethods([])}
                      className={`px-2 py-1 rounded-lg font-bold border cursor-pointer ${
                        selectedPaymentMethods.length === 0
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      كل الطرق
                    </button>
                    {reportData.availablePaymentMethods.map((pm) => {
                      const active = selectedPaymentMethods.includes(pm.name);
                      return (
                        <button
                          key={pm.name}
                          type="button"
                          onClick={() => setSelectedPaymentMethods((prev) => toggleArrayItem(prev, pm.name))}
                          className={`px-2 py-1 rounded-lg font-bold border uppercase cursor-pointer ${
                            active
                              ? 'bg-[#DF7E93] text-white border-[#DF7E93]'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {pm.name} ({pm.count})
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* 5. Output Layout Mode & Print/PDF Preferences */}
            <div className="space-y-2.5 pt-2 border-t border-slate-200/70">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-[#DF7E93]" />
                  <span>7. طريقة إخراج التقرير وملف PDF:</span>
                </span>
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold text-slate-600">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showCustomerContact}
                      onChange={(e) => setShowCustomerContact(e.target.checked)}
                      className="accent-[#DF7E93]"
                    />
                    <span>إظهار الجوال والعنوان</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showItemSpecs}
                      onChange={(e) => setShowItemSpecs(e.target.checked)}
                      className="accent-[#DF7E93]"
                    />
                    <span>إظهار المقاس والتطريز</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showFinancialFooter}
                      onChange={(e) => setShowFinancialFooter(e.target.checked)}
                      className="accent-[#DF7E93]"
                    />
                    <span>الملخص المالي</span>
                  </label>
                  <select
                    value={orientation}
                    onChange={(e) => setOrientation(e.target.value)}
                    className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-800 outline-none"
                  >
                    <option value="portrait">A4 عمودي</option>
                    <option value="landscape">A4 أفقي</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                {REPORT_LAYOUTS.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setLayoutMode(mode.id)}
                    className={`text-right p-2.5 rounded-2xl border transition-all cursor-pointer ${
                      layoutMode === mode.id
                        ? 'bg-[#FDF1F4] border-[#DF7E93] text-[#8F2338] shadow-xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-xs font-black">{mode.label}</p>
                    <p className="text-[10px] opacity-80 mt-0.5">{mode.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Active Filters Summary Banner */}
          <div className="bg-pink-50/50 border border-pink-200/70 rounded-2xl px-4 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-700">
            <span><strong>الفترة:</strong> {getPeriodDescription()}</span>
            <span><strong>العملاء:</strong> {getCustomersDescription()}</span>
            <span><strong>الأقسام:</strong> {getCategoriesDescription()}</span>
            <span><strong>الأصناف:</strong> {getProductsDescription()}</span>
            <span><strong>الحالات:</strong> {getStatusesDescription()}</span>
          </div>

          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200/80 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] text-slate-500 font-bold">الطلبات المشمولة</p>
                <p className="text-base sm:text-lg font-black text-slate-900">{reportData.totals.ordersCount} طلب</p>
              </div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200/80 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] text-slate-500 font-bold">عدد العملاء</p>
                <p className="text-base sm:text-lg font-black text-slate-900">{reportData.totals.uniqueCustomersCount} عميل</p>
              </div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200/80 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] text-slate-500 font-bold">إجمالي القطع</p>
                <p className="text-base sm:text-lg font-black text-slate-900">{reportData.totals.totalPieces} قطعة</p>
              </div>
            </div>

            <div className="bg-pink-50/70 rounded-2xl p-3.5 border border-pink-200 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#DF7E93] text-white flex items-center justify-center shrink-0">
                <DollarSign className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] text-[#8F2338] font-bold">الصافي النهائي</p>
                <p className="text-base sm:text-lg font-black text-[#8F2338]">{reportData.totals.netTotal.toLocaleString('en-US')} ر.س</p>
              </div>
            </div>
          </div>

          {/* Live Preview Sections */}
          {(layoutMode === 'by_category' || layoutMode === 'combined') && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <h4 className="text-xs font-black text-slate-800">
                  توزيع المبيعات حسب الأقسام — {getPeriodDescription()}
                </h4>
                <span className="text-[11px] font-bold text-slate-500">{reportData.categorySummary.length} قسم</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50/80 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-3 w-10 text-center">#</th>
                      <th className="p-3">القسم / التصنيف</th>
                      <th className="p-3 text-center">عدد الأصناف</th>
                      <th className="p-3 text-center">عدد الطلبات</th>
                      <th className="p-3 text-center">إجمالي القطع</th>
                      <th className="p-3 text-center">إجمالي المبلغ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reportData.categorySummary.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-400">
                          لا توجد أقسام مطابقة للتفضيلات المحددة.
                        </td>
                      </tr>
                    ) : (
                      reportData.categorySummary.map((cat, idx) => (
                        <tr key={cat.categoryId} className="hover:bg-slate-50/70">
                          <td className="p-3 text-center font-mono text-slate-400">{idx + 1}</td>
                          <td className="p-3 font-bold text-slate-900">{cat.categoryName}</td>
                          <td className="p-3 text-center text-slate-600">{cat.productsCount} صنف</td>
                          <td className="p-3 text-center text-slate-600">{cat.ordersCount} طلب</td>
                          <td className="p-3 text-center font-black text-slate-900">{cat.totalQty} قطعة</td>
                          <td className="p-3 text-center font-black text-[#8F2338]">{cat.totalAmount} ر.س</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(layoutMode === 'by_product' || layoutMode === 'combined') && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <h4 className="text-xs font-black text-slate-800">
                  ملخص إجمالي الأصناف — {getPeriodDescription()}
                </h4>
                <span className="text-[11px] font-bold text-slate-500">{reportData.productSummary.length} صنف</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50/80 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-3 w-10 text-center">#</th>
                      <th className="p-3">اسم الصنف والقسم والمستلمون</th>
                      <th className="p-3 text-center">سعر الوحدة</th>
                      <th className="p-3 text-center">إجمالي الكمية الخارجة</th>
                      <th className="p-3 text-center">الطلبات / العملاء</th>
                      <th className="p-3 text-center">إجمالي المبلغ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reportData.productSummary.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-400">
                          لا توجد أصناف مطابقة للتفضيلات المحددة.
                        </td>
                      </tr>
                    ) : (
                      reportData.productSummary.map((item, idx) => (
                        <tr key={`${item.name}-${item.unitPrice}`} className="hover:bg-slate-50/70">
                          <td className="p-3 text-center font-mono text-slate-400">{idx + 1}</td>
                          <td className="p-3">
                            <p className="font-bold text-slate-900">{item.name}</p>
                            <p className="text-[10px] text-slate-500 mt-0.5">
                              {item.categoryName}
                              {showCustomerContact && ` • المستلمون: ${item.recipients.map((r) => `${r.customerName} (${r.qty})`).join('، ')}`}
                            </p>
                          </td>
                          <td className="p-3 text-center font-bold text-slate-700">{item.unitPrice} ر.س</td>
                          <td className="p-3 text-center font-black text-slate-900">{item.totalQty} قطعة</td>
                          <td className="p-3 text-center text-slate-600">{item.ordersCount} طلب / {item.customersCount} عميل</td>
                          <td className="p-3 text-center font-black text-[#8F2338]">{item.totalAmount} ر.س</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(layoutMode === 'by_customer' || layoutMode === 'combined') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h4 className="text-xs font-black text-slate-800">
                  كشف حسب الأشخاص / العملاء — {getPeriodDescription()}
                </h4>
                <span className="text-[11px] font-bold text-slate-500">{reportData.customerSummary.length} عميل</span>
              </div>
              {reportData.customerSummary.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400">
                  لا توجد بيانات عملاء مطابقة للتفضيلات المحددة.
                </div>
              ) : (
                reportData.customerSummary.map((cust, idx) => (
                  <div key={cust.customerKey} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                    <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="px-2 py-0.5 rounded-lg bg-[#8F2338] text-white font-black text-[10px]">
                          #{idx + 1}
                        </span>
                        <span className="font-black text-slate-900">{cust.customerName}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${cust.isRegistered ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                          {cust.isRegistered ? 'مسجل' : 'ضيف'}
                        </span>
                        {showCustomerContact && (
                          <>
                            <span className="font-mono text-slate-500 text-[11px]" dir="ltr">{cust.customerPhone}</span>
                            <span className="text-slate-400 text-[11px]">
                              {[cust.customerCity, cust.customerAddress].filter(Boolean).join(' - ')}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs font-bold">
                        <span className="text-slate-600">{cust.ordersCount} طلب</span>
                        <span className="bg-purple-50 text-purple-800 border border-purple-200 px-2.5 py-0.5 rounded-full">
                          {cust.totalPieces} قطعة
                        </span>
                        <span className="font-black text-[#8F2338]">{cust.totalPaid} ر.س</span>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-right text-xs">
                        <thead className="bg-slate-50/50 text-slate-500 font-bold border-b border-slate-100">
                          <tr>
                            <th className="p-2.5">الصنف والقسم والمواصفات</th>
                            <th className="p-2.5 text-center">الطلب والتاريخ</th>
                            <th className="p-2.5 text-center">الحالة</th>
                            <th className="p-2.5 text-center">الكمية</th>
                            <th className="p-2.5 text-center">السعر</th>
                            <th className="p-2.5 text-center">الإجمالي</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {cust.items.map((it, itemIdx) => {
                            const statusMeta = getOrderStatusMeta(it.orderStatus);
                            return (
                              <tr key={`${cust.customerKey}-${it.orderId}-${itemIdx}`}>
                                <td className="p-2.5">
                                  <p className="font-bold text-slate-900">{it.itemName}</p>
                                  <p className="text-[10px] text-slate-500 mt-0.5">
                                    {it.categoryName}
                                    {showItemSpecs && it.itemDetails ? ` • ${it.itemDetails}` : ''}
                                  </p>
                                </td>
                                <td className="p-2.5 text-center">
                                  <span className="font-mono font-bold text-slate-800 block">{it.orderId}</span>
                                  <span className="text-[10px] text-slate-400">{it.orderDate}</span>
                                </td>
                                <td className="p-2.5 text-center">
                                  <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusMeta.badgeClass}`}>
                                    {statusMeta.value}
                                  </span>
                                </td>
                                <td className="p-2.5 text-center font-black">{it.quantity}</td>
                                <td className="p-2.5 text-center font-bold text-slate-700">{it.unitPrice} ر.س</td>
                                <td className="p-2.5 text-center font-black text-[#8F2338]">{it.lineTotal} ر.س</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {(layoutMode === 'detailed' || layoutMode === 'combined') && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <h4 className="text-xs font-black text-slate-800">
                  الكشف التفصيلي للأصناف — {getPeriodDescription()}
                </h4>
                <span className="text-[11px] font-bold text-slate-500">{reportData.rows.length} بند</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50/80 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-3 w-10 text-center">#</th>
                      <th className="p-3">الطلب والتاريخ</th>
                      <th className="p-3">الصنف والقسم والتفاصيل</th>
                      <th className="p-3">العميل المستلم</th>
                      <th className="p-3 text-center">الكمية</th>
                      <th className="p-3 text-center">سعر القطعة</th>
                      <th className="p-3 text-center">الإجمالي</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reportData.rows.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-10 text-center text-slate-400">
                          لا توجد أصناف مطابقة للتفضيلات المحددة.
                        </td>
                      </tr>
                    ) : (
                      reportData.rows.map((row) => {
                        const statusMeta = getOrderStatusMeta(row.orderStatus);
                        return (
                          <tr key={`${row.orderId}-${row.rowNumber}`} className="hover:bg-slate-50/70">
                            <td className="p-3 text-center font-mono text-slate-400">{row.rowNumber}</td>
                            <td className="p-3">
                              <span className="font-mono font-bold text-slate-900 block">{row.orderId}</span>
                              <span className="text-[10px] text-slate-400 block">{row.orderDate}</span>
                              <span className={`inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusMeta.badgeClass}`}>
                                {statusMeta.value}
                              </span>
                            </td>
                            <td className="p-3">
                              <p className="font-bold text-slate-900">{row.itemName}</p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {row.categoryName}
                                {showItemSpecs && row.itemDetails ? ` • ${row.itemDetails}` : ''}
                              </p>
                            </td>
                            <td className="p-3">
                              <p className="font-bold text-slate-900">{row.customerName}</p>
                              {showCustomerContact && (
                                <>
                                  <p className="font-mono text-[11px] text-slate-500" dir="ltr">{row.customerPhone}</p>
                                  <p className="text-[10px] text-slate-400">
                                    {[row.customerCity, row.customerAddress].filter(Boolean).join(' - ')}
                                  </p>
                                </>
                              )}
                            </td>
                            <td className="p-3 text-center font-black text-slate-800">{row.quantity}</td>
                            <td className="p-3 text-center font-bold text-slate-700">{row.unitPrice} ر.س</td>
                            <td className="p-3 text-center font-black text-[#8F2338]">{row.lineTotal} ر.س</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Financial Breakdown Footer */}
          {showFinancialFooter && (
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-4 text-slate-600">
                <span>إجمالي الأصناف: <strong className="text-slate-900">{reportData.totals.grossSubtotal} ر.س</strong></span>
                {!reportData.isItemScoped && (
                  <>
                    <span>الخصومات والكوبونات: <strong className="text-rose-600">-{reportData.totals.totalDiscounts} ر.س</strong></span>
                    <span>رسوم الشحن: <strong className="text-slate-900">{reportData.totals.totalShipping} ر.س</strong></span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2 text-sm font-black text-[#8F2338]">
                <CheckCircle2 className="w-4 h-4" />
                <span>الصافي النهائي: {reportData.totals.netTotal} ر.س</span>
              </div>
            </div>
          )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalMarkup, document.body) : modalMarkup;
}
