import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { 
  Package, ShoppingBag, Plus, Trash2, Edit3, Upload, Image as ImageIcon, 
  DollarSign, FolderPlus, Folder, Layers, Check, Truck, 
  X, LogOut, Store, Eye, EyeOff, Percent, Palette, Video, MessageCircle, Phone, Mail, MapPin, Sparkles,
  Tag, Search, CheckCircle2, AlertTriangle, AlertCircle, Star, Power, ThumbsUp,
  Users, UserCheck, Shield, ShieldCheck, Key, Lock, Unlock, Sliders, CheckSquare, Square, UserPlus, Ruler, Link2,
  ArrowRight, RotateCcw, ArrowUpDown, ArrowUp, ArrowDown, GripVertical, Printer, Archive, CreditCard
} from 'lucide-react';
import { 
  sanitizeString, 
  sanitizeUrl, 
  sanitizeNumber, 
  buildWhatsAppUrl, 
  safeOpenExternal 
} from '../utils/security';
import UserPermissionsModal from './UserPermissionsModal';
import UserEditModal from './UserEditModal';
import InteractiveColorBox from './InteractiveColorBox';
import OrdersMonthlyReportModal from './OrdersMonthlyReportModal';
import {
  ORDER_STATUS_OPTIONS,
  getOrderStatusMeta,
  isOrderArchived,
  isOrderPending,
  normalizeOrderStatus
} from '../utils/orderStatuses';
import { SECTION_TAGLINES } from './ProductSectionCarousel';
import {
  MAX_PAYMENT_FIELDS,
  MAX_PAYMENT_METHODS,
  PAYMENT_FIELD_TYPES,
  getAllPaymentMethods,
  resolvePaymentMethodsConfig,
  getPaymentMethodLabel,
  getDefaultFieldsForMethod
} from '../utils/paymentMethods';
import PaymentMethodLogo from './PaymentMethodLogo';
import {
  DEFAULT_THEME_COLORS,
  PRESET_COLOR_THEMES,
  THEME_COLOR_SECTIONS,
  THEME_COLOR_KEYS,
  resolveThemeColors,
  getContrastRatio
} from '../utils/themeColors';
import { getConfiguredCoupons, formatCouponBenefitLabel } from '../utils/orderCalculations';
import api from '../services/api';
import { 
  getEffectivePermissions, 
  canPerformProductAction, 
  hasCategoryPermission, 
  ROLE_PRESETS,
  canAccessProductsTab,
  canAccessCategoriesTab,
  canAccessOrdersTab,
  canAccessReviewsTab,
  canAccessUsersTab,
  canAccessSettingsTab
} from '../utils/permissionRules';

const PRESET_SIZES = [
  '0-3 أشهر', 
  '3-6 أشهر', 
  '6-12 شهر', 
  '1-2 سنة', 
  '2-3 سنوات', 
  'مقاس موحد / قياسي', 
  'Free Size'
];

const PRESET_COLORS = [
  'وردي هادئ', 
  'أزرق سماوي', 
  'أبيض قطني', 
  'بيج كريمي', 
  'رمادي ناعم', 
  'أخضر نعناعي', 
  'كحلي فاخر', 
  'بني كراميل'
];

const DEFAULT_IMAGE = '/media/posts/tt-000.jpg';
const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export default function AdminPanel({
  products = [],
  onAddProduct = () => {},
  onUpdateProduct = () => {},
  onDeleteProduct = () => {},
  categories = [],
  onAddCategory = () => {},
  onUpdateCategory = () => {},
  onDeleteCategory = () => {},
  onReorderCategories = () => {},
  orders = [],
  onUpdateOrderStatus = () => {},
  onArchiveOrder = () => {},
  onLogout = () => {},
  onReturnToStore = () => {},
  storeSettings = {},
  onUpdateSettings = () => {},
  users = [],
  onAddUser = () => {},
  onUpdateUser = () => {},
  onDeleteUser = () => {},
  onUpdateUserPermissions = () => {},
  currentUser = null,
  reviews = [],
  onToggleReviewVisibility = () => {},
  onDeleteReview = () => {},
  onAddReview = () => {},
  onAuthProvidersUpdated = () => {}
}) {
  // Navigation Tabs: 'products' | 'categories' | 'orders' | 'users' | 'reviews' | 'branding' | 'discounts' | 'contact'
  const [activeTab, setActiveTabState] = useState(() => {
    try {
      return sessionStorage.getItem('angel_admin_active_tab') || 'products';
    } catch {
      return 'products';
    }
  });
  const setActiveTab = (tab) => {
    setActiveTabState(tab);
    try {
      sessionStorage.setItem('angel_admin_active_tab', tab);
    } catch {}
  };
  
  // Feedback toast state with timer cleanup
  const [toastMessage, setToastMessage] = useState('');
  const toastTimerRef = useRef(null);

  const showToast = (msg) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => setToastMessage(''), 3000);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Reviews Filter & Search State
  const [reviewFilter, setReviewFilter] = useState('all'); // 'all' | 'pending' | 'approved' | 'hidden'
  const [reviewSearch, setReviewSearch] = useState('');

  // Safe defaults for settings
  const [settingsForm, setSettingsForm] = useState({
    storeName: storeSettings?.storeName || 'شركة تجهيز المواليد',
    storeSubtitle: storeSettings?.storeSubtitle || 'شركة تجهيز المواليد',
    storeDescription: storeSettings?.storeDescription || 'المتجر الفاخر لأطقم استقبال المواليد الملكية، التفصيل حسب الطلب وتطريز اسم المولود مجاناً مع أسرع توصيل لجميع المدن.',
    logoUrl: storeSettings?.logoUrl || '/logo.png',
    ...resolveThemeColors(storeSettings),
    announcementText: storeSettings?.announcementText || 'شحن مجاني للطلبات الأكثر من 299 ر.س | استخدمي كود FIRST10 لخصم 10%',
    couponCode: storeSettings?.couponCode || 'FIRST10',
    couponDiscountPercent: storeSettings?.couponDiscountPercent ?? 10,
    coupons: getConfiguredCoupons(storeSettings),
    freeShippingThreshold: storeSettings?.freeShippingThreshold ?? 299,
    standardShippingFee: storeSettings?.standardShippingFee ?? 25,
    autoShippingEnabled: storeSettings?.autoShippingEnabled !== undefined ? Boolean(storeSettings.autoShippingEnabled) : false,
    whatsappNumber: storeSettings?.whatsappNumber ?? '967775302137',
    displayPhoneNumber: storeSettings?.displayPhoneNumber ?? '',
    contactEmail: storeSettings?.contactEmail ?? '',
    storeLocation: storeSettings?.storeLocation ?? '',
    instagramUrl: storeSettings?.instagramUrl ?? '',
    tiktokUrl: storeSettings?.tiktokUrl ?? '',
    snapchatUrl: storeSettings?.snapchatUrl ?? '',
    twitterUrl: storeSettings?.twitterUrl ?? '',
    facebookUrl: storeSettings?.facebookUrl ?? '',
    youtubeUrl: storeSettings?.youtubeUrl ?? '',
    footerTrustBadgeText: storeSettings?.footerTrustBadgeText ?? '',
    showFooterImportantLinks: Boolean(storeSettings?.showFooterImportantLinks),
    showFooterPaymentMethods: Boolean(storeSettings?.showFooterPaymentMethods),
    taxNumber: storeSettings?.taxNumber ?? '',
    commercialRegister: storeSettings?.commercialRegister ?? '',
    testimonialsSubtitle: storeSettings?.testimonialsSubtitle ?? 'أكثر من 1500+ أم وعائلة يثقون بجودة وفخامة منتجات شركة تجهيز المواليد',
    paymentMethodsConfig: resolvePaymentMethodsConfig(storeSettings?.paymentMethodsConfig)
  });

  const [activePaymentConfigMethod, setActivePaymentConfigMethod] = useState('apple-pay');
  const [newPaymentMethodName, setNewPaymentMethodName] = useState('');
  const [newPaymentMethodLogo, setNewPaymentMethodLogo] = useState('');

  const [activeColorSection, setActiveColorSection] = useState('storefront_layout');
  const [activeColorSlot, setActiveColorSlot] = useState('headerBgColor');

  // Multi-Coupon Management State
  const emptyCouponDraft = {
    code: '',
    type: 'percentage',
    discountPercent: 10,
    fixedAmount: 0,
    freeShipping: false,
    minOrder: 0,
    maxDiscount: 0,
    usageLimit: 0,
    expiresAt: '',
    firstOrderOnly: false,
    description: '',
    isActive: true
  };
  const [couponDraft, setCouponDraft] = useState(emptyCouponDraft);
  const [editingCouponCode, setEditingCouponCode] = useState(null);

  useEffect(() => {
    if (storeSettings && Object.keys(storeSettings).length > 0) {
      setSettingsForm(prev => ({
        ...prev,
        ...storeSettings,
        ...resolveThemeColors(storeSettings),
        coupons: getConfiguredCoupons(storeSettings),
        paymentMethodsConfig: resolvePaymentMethodsConfig(storeSettings?.paymentMethodsConfig)
      }));
    }
  }, [storeSettings]);

  const persistCouponsList = (nextCoupons, toastText) => {
    const firstActive = nextCoupons.find((c) => c.isActive !== false) || nextCoupons[0];
    const nextSettings = {
      ...settingsForm,
      coupons: nextCoupons,
      couponCode: firstActive?.code || settingsForm.couponCode || 'FIRST10',
      couponDiscountPercent: firstActive?.discountPercent ?? settingsForm.couponDiscountPercent ?? 10
    };
    setSettingsForm(nextSettings);
    if (typeof onUpdateSettings === 'function') {
      onUpdateSettings(nextSettings);
      if (toastText) showToast(toastText);
    }
  };

  const handleSaveCoupon = () => {
    const cleanCode = sanitizeString(couponDraft.code, 30).toUpperCase().replace(/\s+/g, '');
    if (!cleanCode || cleanCode.length < 2) {
      showToast('يرجى إدخال اسم/كود كوبون صحيح (حرفين على الأقل)');
      return;
    }

    const type = couponDraft.type || 'percentage';
    const hasPct = type === 'percentage' || type === 'percentage_and_free_shipping';
    const hasFixed = type === 'fixed' || type === 'fixed_and_free_shipping';
    const hasFreeShip =
      type === 'free_shipping' ||
      type === 'percentage_and_free_shipping' ||
      type === 'fixed_and_free_shipping';

    const pct = hasPct ? sanitizeNumber(couponDraft.discountPercent, { min: 1, max: 100, fallback: 10 }) : 0;
    const fixed = hasFixed ? sanitizeNumber(couponDraft.fixedAmount, { min: 1, fallback: 20 }) : 0;

    const currentCoupons = Array.isArray(settingsForm.coupons) ? settingsForm.coupons : [];
    const existingSameCode = currentCoupons.find((c) => c.code === cleanCode);

    if (!editingCouponCode && existingSameCode) {
      showToast(`الكوبون "${cleanCode}" موجود بالفعل، يمكنك تعديله أو اختيار اسم آخر`);
      return;
    }

    const nextCouponObj = {
      id: existingSameCode?.id || `CPN-${Date.now()}`,
      code: cleanCode,
      type,
      discountPercent: pct,
      fixedAmount: fixed,
      freeShipping: hasFreeShip,
      minOrder: sanitizeNumber(couponDraft.minOrder, { min: 0, fallback: 0 }),
      maxDiscount: hasPct ? sanitizeNumber(couponDraft.maxDiscount, { min: 0, fallback: 0 }) : 0,
      usageLimit: sanitizeNumber(couponDraft.usageLimit, { min: 0, fallback: 0 }),
      usageCount: existingSameCode?.usageCount || 0,
      expiresAt: sanitizeString(couponDraft.expiresAt, 20),
      firstOrderOnly: Boolean(couponDraft.firstOrderOnly),
      description: sanitizeString(couponDraft.description, 150),
      isActive: couponDraft.isActive !== false
    };

    const nextCoupons = editingCouponCode
      ? currentCoupons.map((c) => (c.code === editingCouponCode ? nextCouponObj : c))
      : [nextCouponObj, ...currentCoupons];

    persistCouponsList(
      nextCoupons,
      editingCouponCode ? `تم تحديث الكوبون (${cleanCode}) بنجاح!` : `تمت إضافة الكوبون (${cleanCode}) بنجاح!`
    );
    setCouponDraft(emptyCouponDraft);
    setEditingCouponCode(null);
  };

  const handleToggleCouponActive = (code) => {
    const currentCoupons = Array.isArray(settingsForm.coupons) ? settingsForm.coupons : [];
    const nextCoupons = currentCoupons.map((c) =>
      c.code === code ? { ...c, isActive: c.isActive === false } : c
    );
    persistCouponsList(nextCoupons, `تم تحديث حالة الكوبون (${code})`);
  };

  const handleDeleteCoupon = (code) => {
    const currentCoupons = Array.isArray(settingsForm.coupons) ? settingsForm.coupons : [];
    const nextCoupons = currentCoupons.filter((c) => c.code !== code);
    if (editingCouponCode === code) {
      setEditingCouponCode(null);
      setCouponDraft(emptyCouponDraft);
    }
    persistCouponsList(nextCoupons, `تم حذف الكوبون (${code})`);
  };

  const handleEditCoupon = (coupon) => {
    setEditingCouponCode(coupon.code);
    setCouponDraft({
      code: coupon.code,
      type: coupon.type || 'percentage',
      discountPercent: coupon.discountPercent ?? 10,
      fixedAmount: coupon.fixedAmount ?? 0,
      freeShipping: Boolean(coupon.freeShipping),
      minOrder: coupon.minOrder ?? 0,
      maxDiscount: coupon.maxDiscount ?? 0,
      usageLimit: coupon.usageLimit ?? 0,
      expiresAt: coupon.expiresAt || '',
      firstOrderOnly: Boolean(coupon.firstOrderOnly),
      description: coupon.description || '',
      isActive: coupon.isActive !== false
    });
  };

  const handleResetAllColors = () => {
    const resetForm = { ...settingsForm, ...DEFAULT_THEME_COLORS };
    setSettingsForm(resetForm);
    if (typeof onUpdateSettings === 'function') {
      onUpdateSettings(resetForm);
      showToast('تمت إعادة ضبط كافة ألوان الموقع إلى الافتراضي بنجاح!');
    }
  };

  const updatePaymentMethodEntry = (methodId, updater) => {
    setSettingsForm((prev) => {
      const currentMap = resolvePaymentMethodsConfig(prev.paymentMethodsConfig);
      const currentMethod = currentMap[methodId] || { enabled: true, fields: [] };
      const updatedMethod = typeof updater === 'function' ? updater(currentMethod) : { ...currentMethod, ...updater };
      return {
        ...prev,
        paymentMethodsConfig: {
          ...currentMap,
          [methodId]: updatedMethod
        }
      };
    });
  };

  const handleAddPaymentField = (methodId, presetType = 'text') => {
    updatePaymentMethodEntry(methodId, (method) => {
      const existing = Array.isArray(method.fields) ? method.fields : [];
      if (existing.length >= MAX_PAYMENT_FIELDS) {
        showToast(`الحد الأقصى هو ${MAX_PAYMENT_FIELDS} حقلاً لكل وسيلة دفع.`);
        return method;
      }
      const nextField = {
        id: `pf-${methodId}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        label:
          presetType === 'readonly'
            ? 'رقم الحساب / الآيبان'
            : presetType === 'image'
              ? 'صورة إشعار التحويل'
              : 'الرقم المرجعي للعملية',
        type: presetType,
        value: '',
        placeholder: presetType === 'text' ? 'أدخل الرقم المرجعي هنا...' : '',
        required: presetType === 'text'
      };
      return { ...method, fields: [...existing, nextField] };
    });
  };

  const handleUpdatePaymentField = (methodId, fieldIdx, patch) => {
    updatePaymentMethodEntry(methodId, (method) => {
      const fields = Array.isArray(method.fields) ? [...method.fields] : [];
      if (!fields[fieldIdx]) return method;
      const merged = { ...fields[fieldIdx], ...patch };
      if (merged.type === 'readonly') merged.required = false;
      fields[fieldIdx] = merged;
      return { ...method, fields };
    });
  };

  const handleMovePaymentField = (methodId, fieldIdx, dir) => {
    updatePaymentMethodEntry(methodId, (method) => {
      const fields = Array.isArray(method.fields) ? [...method.fields] : [];
      const targetIdx = fieldIdx + dir;
      if (targetIdx < 0 || targetIdx >= fields.length) return method;
      const [moved] = fields.splice(fieldIdx, 1);
      fields.splice(targetIdx, 0, moved);
      return { ...method, fields };
    });
  };

  const handleDeletePaymentField = (methodId, fieldIdx) => {
    updatePaymentMethodEntry(methodId, (method) => {
      const fields = Array.isArray(method.fields) ? method.fields.filter((_, i) => i !== fieldIdx) : [];
      return { ...method, fields };
    });
  };

  const handleAddCustomPaymentMethod = () => {
    const cleanLabel = sanitizeString(newPaymentMethodName, 80);
    if (!cleanLabel) {
      showToast('يرجى إدخال اسم وسيلة الدفع الجديدة.');
      return;
    }
    const currentMap = resolvePaymentMethodsConfig(settingsForm.paymentMethodsConfig);
    if (Object.keys(currentMap).length >= MAX_PAYMENT_METHODS) {
      showToast(`الحد الأقصى هو ${MAX_PAYMENT_METHODS} وسيلة دفع.`);
      return;
    }
    const newId = `custom-${Date.now()}`;
    const nextMap = {
      ...currentMap,
      [newId]: {
        id: newId,
        label: cleanLabel,
        logoUrl: sanitizeUrl(newPaymentMethodLogo, ''),
        isCustom: true,
        enabled: true,
        fields: getDefaultFieldsForMethod(newId)
      }
    };
    setSettingsForm((prev) => ({ ...prev, paymentMethodsConfig: nextMap }));
    setActivePaymentConfigMethod(newId);
    setNewPaymentMethodName('');
    setNewPaymentMethodLogo('');
    showToast(`تمت إضافة وسيلة الدفع "${cleanLabel}" — اضغط حفظ إعدادات الدفع لاعتمادها.`);
  };

  const handleDeleteCustomPaymentMethod = (methodId) => {
    const currentMap = resolvePaymentMethodsConfig(settingsForm.paymentMethodsConfig);
    if (!currentMap[methodId]?.isCustom) return;
    const nextMap = { ...currentMap };
    delete nextMap[methodId];
    setSettingsForm((prev) => ({ ...prev, paymentMethodsConfig: nextMap }));
    setActivePaymentConfigMethod('cod');
    showToast('تم حذف وسيلة الدفع المخصصة — اضغط حفظ إعدادات الدفع لاعتماد التغيير.');
  };

  const handleSavePaymentMethodsConfig = () => {
    const resolved = resolvePaymentMethodsConfig(settingsForm.paymentMethodsConfig);
    const nextSettings = { ...settingsForm, paymentMethodsConfig: resolved };
    setSettingsForm(nextSettings);
    if (typeof onUpdateSettings === 'function') {
      onUpdateSettings(nextSettings);
      showToast('تم حفظ إعدادات وسائل الدفع وحقولها المخصصة بنجاح!');
    }
  };

  const handleSaveSettings = (e) => {
    if (e) e.preventDefault();
    if (typeof onUpdateSettings === 'function') {
      const normalizedColors = resolveThemeColors(settingsForm);
      const sanitizedSettings = {
        ...settingsForm,
        ...normalizedColors,
        primaryColor: normalizedColors.buttonBgColor,
        storeName: sanitizeString(settingsForm.storeName, 100),
        storeSubtitle: sanitizeString(settingsForm.storeSubtitle, 100),
        storeDescription: sanitizeString(settingsForm.storeDescription, 500),
        logoUrl: sanitizeUrl(settingsForm.logoUrl, '/logo.png'),
        announcementText: sanitizeString(settingsForm.announcementText, 200),
        couponCode: sanitizeString(settingsForm.couponCode, 30).toUpperCase(),
        couponDiscountPercent: sanitizeNumber(settingsForm.couponDiscountPercent, { min: 1, max: 90, fallback: 10 }),
        freeShippingThreshold: sanitizeNumber(settingsForm.freeShippingThreshold, { min: 0, fallback: 299 }),
        standardShippingFee: sanitizeNumber(settingsForm.standardShippingFee, { min: 0, fallback: 25 }),
        whatsappNumber: sanitizeString(settingsForm.whatsappNumber, 20).replace(/[^0-9]/g, ''),
        displayPhoneNumber: sanitizeString(settingsForm.displayPhoneNumber, 30),
        contactEmail: sanitizeString(settingsForm.contactEmail, 100),
        storeLocation: sanitizeString(settingsForm.storeLocation, 120),
        instagramUrl: sanitizeUrl(settingsForm.instagramUrl, ''),
        tiktokUrl: sanitizeUrl(settingsForm.tiktokUrl, ''),
        snapchatUrl: sanitizeUrl(settingsForm.snapchatUrl, ''),
        twitterUrl: sanitizeUrl(settingsForm.twitterUrl, ''),
        facebookUrl: sanitizeUrl(settingsForm.facebookUrl, ''),
        youtubeUrl: sanitizeUrl(settingsForm.youtubeUrl, ''),
        footerTrustBadgeText: sanitizeString(settingsForm.footerTrustBadgeText, 120),
        showFooterImportantLinks: Boolean(settingsForm.showFooterImportantLinks),
        showFooterPaymentMethods: Boolean(settingsForm.showFooterPaymentMethods),
        taxNumber: sanitizeString(settingsForm.taxNumber, 50),
        commercialRegister: sanitizeString(settingsForm.commercialRegister, 50),
        testimonialsSubtitle: sanitizeString(settingsForm.testimonialsSubtitle, 250),
        paymentMethodsConfig: resolvePaymentMethodsConfig(settingsForm.paymentMethodsConfig)
      };
      onUpdateSettings(sanitizedSettings);
      showToast('تم حفظ إعدادات وألوان الموقع بنجاح وتطبيقها فوراً!');
    }
  };

  // Safe collections
  const safeProducts = Array.isArray(products) ? products : [];
  const safeCategories = Array.isArray(categories) ? categories : [];
  const safeOrders = Array.isArray(orders) ? orders : [];
  const safeUsers = Array.isArray(users) ? users : [];
  const safeReviews = Array.isArray(reviews) ? reviews : [];

  const pendingReviewsCount = safeReviews.filter(r => r.status === 'pending').length;
  const approvedReviewsCount = safeReviews.filter(r => r.isVisible && r.status === 'approved').length;
  const hiddenReviewsCount = safeReviews.filter(r => !r.isVisible && r.status === 'hidden').length;

  // Filtered Reviews for Admin Panel Tab
  const filteredReviews = useMemo(() => {
    return safeReviews.filter(rev => {
      if (!rev) return false;

      // Status Filter
      if (reviewFilter === 'pending') {
        if (rev.status !== 'pending') return false;
      } else if (reviewFilter === 'approved') {
        if (!rev.isVisible || rev.status !== 'approved') return false;
      } else if (reviewFilter === 'hidden') {
        if (rev.isVisible || rev.status !== 'hidden') return false;
      }

      // Search Query
      if (reviewSearch.trim()) {
        const q = reviewSearch.trim().toLowerCase();
        const matchName = rev.customerName && rev.customerName.toLowerCase().includes(q);
        const matchEmail = rev.customerEmail && rev.customerEmail.toLowerCase().includes(q);
        const matchPhone = rev.customerPhone && String(rev.customerPhone).includes(q);
        const matchProduct = rev.productName && rev.productName.toLowerCase().includes(q);
        const matchComment = rev.comment && rev.comment.toLowerCase().includes(q);
        if (!matchName && !matchEmail && !matchPhone && !matchProduct && !matchComment) {
          return false;
        }
      }

      return true;
    });
  }, [safeReviews, reviewFilter, reviewSearch]);

  // Active Operator Permissions (for enforcement)
  const currentOperatorPerms = getEffectivePermissions(currentUser || { role: 'admin' });

  // Strict Tab-Level Access Control (Zero Visibility Policy for Unauthorized Features)
  const isAllowedProducts = canAccessProductsTab(currentUser);
  const isAllowedCategories = canAccessCategoriesTab(currentUser);
  const isAllowedOrders = canAccessOrdersTab(currentUser);
  const isAllowedReviews = canAccessReviewsTab(currentUser);
  const isAllowedUsers = canAccessUsersTab(currentUser);
  const isAllowedSettings = canAccessSettingsTab(currentUser);

  // Auth & Email OTP / Google OAuth Configuration State (loaded only if isAllowedSettings)
  const [authConfig, setAuthConfig] = useState({
    enableEmailOtp: true,
    smtpUser: '',
    smtpPass: '',
    hasSmtpPass: false,
    smtpHost: 'smtp.gmail.com',
    smtpPort: 465,
    googleClientId: '',
    emailOtpEnabled: false,
    googleEnabled: false
  });
  const [authTestEmail, setAuthTestEmail] = useState('');
  const [authSaving, setAuthSaving] = useState(false);
  const [authTesting, setAuthTesting] = useState(false);
  const [authStatusFeedback, setAuthStatusFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    if (!isAllowedSettings) return;
    api.getAdminAuthConfig()
      .then((cfg) => {
        if (cfg && typeof cfg === 'object') {
          setAuthConfig((prev) => ({
            ...prev,
            enableEmailOtp: cfg.enableEmailOtp !== undefined ? Boolean(cfg.enableEmailOtp) : true,
            smtpUser: cfg.smtpUser || '',
            smtpPass: '',
            hasSmtpPass: Boolean(cfg.hasSmtpPass),
            smtpHost: cfg.smtpHost || 'smtp.gmail.com',
            smtpPort: Number(cfg.smtpPort || 465),
            googleClientId: cfg.googleClientId || '',
            emailOtpEnabled: Boolean(cfg.emailOtpEnabled),
            googleEnabled: Boolean(cfg.googleEnabled)
          }));
          if (!authTestEmail && (cfg.smtpUser || currentUser?.email)) {
            setAuthTestEmail(currentUser?.email || cfg.smtpUser || '');
          }
        }
      })
      .catch(() => {});
  }, [isAllowedSettings]);

  const handleSaveAuthConfig = async (e) => {
    if (e) e.preventDefault();
    setAuthSaving(true);
    setAuthStatusFeedback({ type: '', text: '' });
    try {
      const saved = await api.updateAdminAuthConfig({
        enableEmailOtp: authConfig.enableEmailOtp,
        smtpHost: authConfig.smtpHost,
        smtpPort: authConfig.smtpPort,
        smtpUser: authConfig.smtpUser,
        ...(authConfig.smtpPass.trim() ? { smtpPass: authConfig.smtpPass.trim() } : {}),
        googleClientId: authConfig.googleClientId
      });
      setAuthConfig((prev) => ({
        ...prev,
        smtpPass: '',
        hasSmtpPass: Boolean(saved.hasSmtpPass),
        emailOtpEnabled: Boolean(saved.emailOtpEnabled),
        googleEnabled: Boolean(saved.googleEnabled),
        googleClientId: saved.googleClientId || ''
      }));
      onAuthProvidersUpdated(saved);
      setAuthStatusFeedback({
        type: 'success',
        text: saved.emailOtpEnabled || saved.googleEnabled
          ? 'تم حفظ وتفعيل إعدادات التحقق بنجاح وبدأت العمل فوراً في شاشة الحساب!'
          : 'تم حفظ الإعدادات. لتفعيل رمز التحقق بالبريد يلزم إدخال بريد Gmail وكلمة مرور التطبيقات.'
      });
      showToast('تم حفظ إعدادات التحقق والأمان بنجاح!');
    } catch (err) {
      setAuthStatusFeedback({
        type: 'error',
        text: err?.message || 'تعذر حفظ إعدادات التحقق'
      });
    } finally {
      setAuthSaving(false);
    }
  };

  const handleTestAuthEmail = async () => {
    setAuthTesting(true);
    setAuthStatusFeedback({ type: '', text: '' });
    try {
      const res = await api.testAdminAuthEmail(authTestEmail || authConfig.smtpUser);
      setAuthStatusFeedback({
        type: 'success',
        text: res?.message || 'تم إرسال رسالة الاختبار بنجاح!'
      });
    } catch (err) {
      setAuthStatusFeedback({
        type: 'error',
        text: err?.message || 'فشل إرسال رسالة الاختبار'
      });
    } finally {
      setAuthTesting(false);
    }
  };

  // Automatically fall back to first allowed tab if current activeTab is not permitted
  useEffect(() => {
    const isCurrentTabAllowed = 
      (activeTab === 'products' && isAllowedProducts) ||
      (activeTab === 'categories' && isAllowedCategories) ||
      (activeTab === 'orders' && isAllowedOrders) ||
      (activeTab === 'reviews' && isAllowedReviews) ||
      (activeTab === 'users' && isAllowedUsers) ||
      ((activeTab === 'branding' || activeTab === 'discounts' || activeTab === 'contact' || activeTab === 'auth_security') && isAllowedSettings);

    if (!isCurrentTabAllowed) {
      if (isAllowedProducts) setActiveTab('products');
      else if (isAllowedOrders) setActiveTab('orders');
      else if (isAllowedCategories) setActiveTab('categories');
      else if (isAllowedReviews) setActiveTab('reviews');
      else if (isAllowedUsers) setActiveTab('users');
      else if (isAllowedSettings) setActiveTab('branding');
    }
  }, [currentUser, activeTab, isAllowedProducts, isAllowedCategories, isAllowedOrders, isAllowedReviews, isAllowedUsers, isAllowedSettings]);

  // Users Filter & Modals State
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [selectedUserForPermissions, setSelectedUserForPermissions] = useState(null);
  const [isPermissionsModalOpen, setIsPermissionsModalOpen] = useState(false);
  const [editingUserForEdit, setEditingUserForEdit] = useState(null);
  const [isUserEditModalOpen, setIsUserEditModalOpen] = useState(false);

  const filteredUsers = safeUsers.filter(u => {
    if (!u) return false;
    const cleanSearch = (userSearch || '').trim().toLowerCase();
    const nameStr = u.name ? String(u.name).toLowerCase() : '';
    const emailStr = u.email ? String(u.email).toLowerCase() : '';
    const phoneRaw = u.phone ? String(u.phone) : '';
    const phoneDigits = phoneRaw.replace(/[^0-9]/g, '');
    const cityStr = u.city ? String(u.city).toLowerCase() : '';
    const searchDigits = cleanSearch.replace(/[^0-9]/g, '');

    const nameMatch = nameStr.includes(cleanSearch);
    const emailMatch = emailStr.includes(cleanSearch);
    const phoneMatch = (searchDigits && phoneDigits.includes(searchDigits)) || phoneRaw.includes(cleanSearch);
    const cityMatch = cityStr.includes(cleanSearch);

    const matchesSearch = !cleanSearch || nameMatch || emailMatch || phoneMatch || cityMatch;
    const matchesRole = userRoleFilter === 'all' || u.role === userRoleFilter;
    return matchesSearch && matchesRole;
  });

  // Product Filter & Search
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('all');
  const [productStockFilter, setProductStockFilter] = useState('all');
  const [productSort, setProductSort] = useState({ key: null, direction: 'asc' });

  // Long-press & handle drag-and-drop state for reordering categories (touch + mouse)
  const [draggingCatId, setDraggingCatId] = useState(null);
  const [dragOverCatId, setDragOverCatId] = useState(null);
  const draggingCatIdRef = useRef(null);
  const dragOverCatIdRef = useRef(null);
  const catLongPressTimerRef = useRef(null);
  const catPointerStartRef = useRef({ x: 0, y: 0 });
  const safeCategoriesRef = useRef(safeCategories);
  const onReorderCategoriesRef = useRef(onReorderCategories);
  safeCategoriesRef.current = safeCategories;
  onReorderCategoriesRef.current = onReorderCategories;
  const canReorderCats = Boolean(currentOperatorPerms.canEditCategory || currentOperatorPerms.canManageCategories);

  const cancelCatLongPress = () => {
    if (catLongPressTimerRef.current) {
      clearTimeout(catLongPressTimerRef.current);
      catLongPressTimerRef.current = null;
    }
  };

  const startCatDrag = (catId) => {
    cancelCatLongPress();
    if (navigator.vibrate) navigator.vibrate(25);
    draggingCatIdRef.current = catId;
    dragOverCatIdRef.current = catId;
    setDraggingCatId(catId);
    setDragOverCatId(catId);
  };

  const moveCategoryByStep = (catId, direction) => {
    if (!canReorderCats || !catId) return;
    const currentOrder = safeCategoriesRef.current.filter((c) => c && c.id !== 'all').map((c) => c.id);
    const fromIdx = currentOrder.indexOf(catId);
    const toIdx = fromIdx + direction;
    if (fromIdx === -1 || toIdx < 0 || toIdx >= currentOrder.length) return;
    const nextOrder = [...currentOrder];
    const [moved] = nextOrder.splice(fromIdx, 1);
    nextOrder.splice(toIdx, 0, moved);
    onReorderCategoriesRef.current(nextOrder);
  };

  useEffect(() => {
    if (!draggingCatId) return;

    const updateDragTargetAtPoint = (clientX, clientY) => {
      // Auto-scroll smoothly when dragging near viewport top/bottom
      if (clientY < 80) {
        window.scrollBy(0, -14);
      } else if (clientY > window.innerHeight - 80) {
        window.scrollBy(0, 14);
      }
      const el = document.elementFromPoint(clientX, clientY);
      const card = el?.closest?.('[data-cat-id]');
      const targetId = card?.getAttribute('data-cat-id');
      if (targetId && targetId !== dragOverCatIdRef.current) {
        dragOverCatIdRef.current = targetId;
        setDragOverCatId(targetId);
      }
    };

    const handlePointerMove = (e) => {
      if (e.cancelable) e.preventDefault();
      updateDragTargetAtPoint(e.clientX, e.clientY);
    };

    const handleTouchMove = (e) => {
      if (e.cancelable) e.preventDefault();
      const touch = e.touches && e.touches[0];
      if (touch) {
        updateDragTargetAtPoint(touch.clientX, touch.clientY);
      }
    };

    const finishDrag = () => {
      const fromId = draggingCatIdRef.current;
      const toId = dragOverCatIdRef.current;
      if (fromId && toId && fromId !== toId) {
        const currentOrder = safeCategoriesRef.current.filter((c) => c && c.id !== 'all').map((c) => c.id);
        const fromIdx = currentOrder.indexOf(fromId);
        const toIdx = currentOrder.indexOf(toId);
        if (fromIdx !== -1 && toIdx !== -1) {
          const nextOrder = [...currentOrder];
          const [moved] = nextOrder.splice(fromIdx, 1);
          nextOrder.splice(toIdx, 0, moved);
          onReorderCategoriesRef.current(nextOrder);
        }
      }
      draggingCatIdRef.current = null;
      dragOverCatIdRef.current = null;
      setDraggingCatId(null);
      setDragOverCatId(null);
    };

    const handlePointerCancel = (e) => {
      // On mobile touch, ignore spurious pointercancel and let touchend finish the drop
      if (e && e.pointerType === 'touch') return;
      finishDrag();
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: false });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('touchend', finishDrag);
    window.addEventListener('touchcancel', finishDrag);
    window.addEventListener('pointercancel', handlePointerCancel);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('touchend', finishDrag);
      window.removeEventListener('touchcancel', finishDrag);
      window.removeEventListener('pointercancel', handlePointerCancel);
    };
  }, [draggingCatId]);

  const handleProductSort = (key) => {
    setProductSort((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key, direction: 'asc' };
    });
  };

  const filteredProducts = safeProducts.filter(prod => {
    if (!prod) return false;
    const cleanSearch = productSearch.trim().toLowerCase();
    const nameMatch = prod.name && prod.name.toLowerCase().includes(cleanSearch);
    const tagMatch = prod.tags && prod.tags.some(t => typeof t === 'string' && t.toLowerCase().includes(cleanSearch));
    const matchesSearch = !cleanSearch || nameMatch || tagMatch;
    const matchesCategory = productCategoryFilter === 'all' || prod.category === productCategoryFilter;
    const matchesStock = productStockFilter === 'all' || 
      (productStockFilter === 'inStock' ? prod.inStock !== false : prod.inStock === false);
    return matchesSearch && matchesCategory && matchesStock;
  });

  const sortedFilteredProducts = useMemo(() => {
    if (!productSort.key) return filteredProducts;
    const dir = productSort.direction === 'asc' ? 1 : -1;
    const getCategoryLabel = (prod) =>
      safeCategories.find(c => c && c.id === prod.category)?.name || prod.category || '';

    return [...filteredProducts].sort((a, b) => {
      if (productSort.key === 'name') {
        return dir * String(a.name || '').localeCompare(String(b.name || ''), 'ar');
      }
      if (productSort.key === 'category') {
        return dir * String(getCategoryLabel(a)).localeCompare(String(getCategoryLabel(b)), 'ar');
      }
      if (productSort.key === 'price') {
        return dir * ((Number(a.price) || 0) - (Number(b.price) || 0));
      }
      if (productSort.key === 'inStock') {
        const rankA = a.inStock !== false ? 0 : 1;
        const rankB = b.inStock !== false ? 0 : 1;
        return dir * (rankA - rankB);
      }
      return 0;
    });
  }, [filteredProducts, productSort, safeCategories]);

  // Orders Filter, Search, Archiving & Monthly Report Modal
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [orderArchiveView, setOrderArchiveView] = useState('active'); // 'active' | 'archived' | 'all'
  const [isOrdersReportModalOpen, setIsOrdersReportModalOpen] = useState(false);

  const activeOrdersCount = safeOrders.filter(o => o && !isOrderArchived(o)).length;
  const archivedOrdersCount = safeOrders.filter(o => o && isOrderArchived(o)).length;

  const filteredOrders = safeOrders.filter(ord => {
    if (!ord) return false;
    const archived = isOrderArchived(ord);
    if (orderArchiveView === 'active' && archived) return false;
    if (orderArchiveView === 'archived' && !archived) return false;

    const cleanSearch = orderSearch.trim().toLowerCase();
    const idMatch = ord.id && ord.id.toLowerCase().includes(cleanSearch);
    const nameMatch = ord.customer?.name && ord.customer.name.toLowerCase().includes(cleanSearch);
    const phoneMatch = ord.customer?.phone && ord.customer.phone.includes(cleanSearch);
    const matchesSearch = !cleanSearch || idMatch || nameMatch || phoneMatch;
    const ordStatus = normalizeOrderStatus(ord.status);
    const matchesStatus = orderStatusFilter === 'all' || ordStatus === orderStatusFilter;
    return matchesSearch && matchesStatus;
  });

  // Product Modal State
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  // Fine-grained permission checks for product modal
  const canUploadImages = editingProduct
    ? (currentOperatorPerms.canEditProductImages !== false)
    : (currentOperatorPerms.canUploadProductImages !== false);

  const canUploadVideos = editingProduct
    ? (currentOperatorPerms.canEditProductVideos !== false)
    : (currentOperatorPerms.canUploadProductVideos !== false);

  const canEditBasicInfo = !editingProduct || (currentOperatorPerms.canEditProductBasic !== false);
  const canEditColors = !editingProduct || (currentOperatorPerms.canEditProductColors !== false);
  const canEditSizes = !editingProduct || (currentOperatorPerms.canEditProductSizes !== false);
  
  // Colors 3-tier selection state: 'name' | 'color' | 'image'
  const [colorMode, setColorMode] = useState('color');
  const [colorInput, setColorInput] = useState('');
  const [colorHex, setColorHex] = useState('#DF7E93');
  const [colorImageIndex, setColorImageIndex] = useState(null);
  const [colorLinkedImageIndex, setColorLinkedImageIndex] = useState(null);

  // Sizes 3-tier selection state: 'name' | 'color' | 'image'
  const [sizeMode, setSizeMode] = useState('name');
  const [sizeInput, setSizeInput] = useState('');
  const [sizeHex, setSizeHex] = useState('#6366F1');
  const [sizeImageIndex, setSizeImageIndex] = useState(null);
  const [sizeLinkedImageIndex, setSizeLinkedImageIndex] = useState(null);

  const [productFormError, setProductFormError] = useState('');
  const [productForm, setProductForm] = useState({
    name: '',
    category: '',
    price: '',
    originalPrice: '',
    hasDiscount: false,
    hasCustomName: true,
    availableSizes: ['0-3 أشهر', '3-6 أشهر', '6-12 شهر'],
    availableColors: ['وردي هادئ', 'أزرق سماوي', 'أبيض قطني', 'بيج كريمي'],
    images: [],
    video: '',
    primaryMediaType: 'image',
    primaryImageIndex: 0,
    description: '',
    tags: ['#شركة_تجهيز_المواليد', '#جديد'],
    inStock: true
  });

  const [tagInput, setTagInput] = useState('');
  const [urlImageInput, setUrlImageInput] = useState('');
  const fileInputRef = useRef(null);
  const videoFileInputRef = useRef(null);
  const videoSectionFileInputRef = useRef(null);
  const [isVideoUploading, setIsVideoUploading] = useState(false);

  // Category Modal State
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryName, setCategoryName] = useState('');
  const [categoryStoryName, setCategoryStoryName] = useState('');
  const [categoryImage, setCategoryImage] = useState('');
  const [categoryTagline, setCategoryTagline] = useState('');
  const [categorySubtitle, setCategorySubtitle] = useState('');
  const [categoryFormError, setCategoryFormError] = useState('');

  // Selected Order details Modal
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderShippingFeeInput, setOrderShippingFeeInput] = useState(25);

  useEffect(() => {
    if (selectedOrder) {
      setOrderShippingFeeInput(
        selectedOrder.shippingCost !== undefined && selectedOrder.shippingCost !== null
          ? Number(selectedOrder.shippingCost)
          : Number(settingsForm.standardShippingFee ?? 25)
      );
      const latest = safeOrders.find((o) => o && o.id === selectedOrder.id);
      if (latest && JSON.stringify(latest) !== JSON.stringify(selectedOrder)) {
        setSelectedOrder(latest);
      }
    }
  }, [selectedOrder, safeOrders, settingsForm.standardShippingFee]);

  // Modal Container Refs for Top-Start & Smart Scroll Restoration
  const productModalContainerRef = useRef(null);
  const categoryModalContainerRef = useRef(null);
  const savedScrollPosRef = useRef(0);

  useEffect(() => {
    if (isProductModalOpen && productModalContainerRef.current) {
      productModalContainerRef.current.scrollTop = 0;
    }
  }, [isProductModalOpen]);

  useEffect(() => {
    if (isCategoryModalOpen && categoryModalContainerRef.current) {
      categoryModalContainerRef.current.scrollTop = 0;
    }
  }, [isCategoryModalOpen]);

  const handleCloseProductModal = () => {
    setIsProductModalOpen(false);
    const returnPos = savedScrollPosRef.current;
    setTimeout(() => {
      window.scrollTo({ top: returnPos, behavior: 'smooth' });
    }, 60);
  };

  const handleCloseCategoryModal = () => {
    setIsCategoryModalOpen(false);
    const returnPos = savedScrollPosRef.current;
    setTimeout(() => {
      window.scrollTo({ top: returnPos, behavior: 'smooth' });
    }, 60);
  };

  // Safe Confirmation Modal (Replaces browser confirm)
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: null
  });

  const totalSales = Math.round(
    safeOrders
      .filter(o => o && normalizeOrderStatus(o.status) !== 'ملغي')
      .reduce((sum, order) => sum + (Number(order?.total) || 0), 0) * 100
  ) / 100;
  const pendingOrdersCount = safeOrders.filter(o => isOrderPending(o)).length;

  // Handlers for products
  const handleOpenAddProduct = () => {
    if (!currentOperatorPerms.canAddProduct) {
      showToast('عذراً: ليس لديك صلاحية لإضافة منتجات جديدة. تواصل مع المدير العام.');
      return;
    }
    savedScrollPosRef.current = window.scrollY || document.documentElement.scrollTop || 0;
    setEditingProduct(null);
    setProductFormError('');
    setProductForm({
      name: '',
      category: safeCategories.filter(c => c.id !== 'all')[0]?.id || 'baby-clothes',
      price: '125',
      originalPrice: '',
      hasDiscount: false,
      hasCustomName: true,
      availableSizes: ['0-3 أشهر', '3-6 أشهر', '6-12 شهر'],
      availableColors: ['وردي هادئ', 'أزرق سماوي', 'أبيض قطني', 'بيج كريمي'],
      images: [],
      video: '',
      primaryMediaType: 'image',
      primaryImageIndex: 0,
      description: '',
      tags: ['#شركة_تجهيز_المواليد', '#جديد'],
      inStock: true
    });
    setTagInput('');
    setColorMode('color');
    setColorInput('');
    setColorHex('#DF7E93');
    setColorImageIndex(null);
    setColorLinkedImageIndex(null);
    setSizeMode('name');
    setSizeInput('');
    setSizeHex('#6366F1');
    setSizeImageIndex(null);
    setSizeLinkedImageIndex(null);
    setUrlImageInput('');
    setIsProductModalOpen(true);
  };

  const handleOpenEditProduct = (prod) => {
    if (!prod) return;
    savedScrollPosRef.current = window.scrollY || document.documentElement.scrollTop || 0;
    setEditingProduct(prod);
    setProductFormError('');
    const existingImages = Array.isArray(prod.images) && prod.images.length > 0 
      ? prod.images.map(img => sanitizeUrl(img, DEFAULT_IMAGE)) 
      : [sanitizeUrl(prod.image, DEFAULT_IMAGE)].filter(Boolean);

    const existingTags = Array.isArray(prod.tags) && prod.tags.length > 0 
      ? prod.tags 
      : (prod.tag ? [prod.tag.startsWith('#') ? prod.tag : `#${prod.tag}`] : ['#شركة_تجهيز_المواليد']);
    const hasDisc = Boolean(prod.originalPrice && Number(prod.originalPrice) > Number(prod.price));

    setProductForm({
      name: prod.name || '',
      category: prod.category || 'baby-clothes',
      price: prod.price ?? '',
      originalPrice: prod.originalPrice ?? '',
      hasDiscount: hasDisc,
      hasCustomName: prod.hasCustomName !== false,
      availableSizes: Array.isArray(prod.availableSizes) && prod.availableSizes.length > 0 
        ? prod.availableSizes 
        : ['0-3 أشهر', '3-6 أشهر', '6-12 شهر'],
      availableColors: Array.isArray(prod.availableColors) && prod.availableColors.length > 0 
        ? prod.availableColors 
        : ['وردي هادئ', 'أزرق سماوي', 'أبيض قطني', 'بيج كريمي'],
      images: existingImages,
      video: sanitizeUrl(prod.video, ''),
      primaryMediaType: prod.primaryMediaType || 'image',
      primaryImageIndex: prod.primaryImageIndex ?? 0,
      description: prod.description || '',
      tags: existingTags,
      inStock: prod.inStock !== false
    });
    setTagInput('');
    setColorMode('color');
    setColorInput('');
    setColorHex('#DF7E93');
    setColorImageIndex(null);
    setColorLinkedImageIndex(null);
    setSizeMode('name');
    setSizeInput('');
    setSizeHex('#6366F1');
    setSizeImageIndex(null);
    setSizeLinkedImageIndex(null);
    setUrlImageInput('');
    setIsProductModalOpen(true);
  };

  const handleMultipleFilesUpload = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    files.forEach((file) => {
      if (!file.type.startsWith('image/')) {
        showToast('تنبيه: يمكن رفع ملفات الصور فقط!');
        return;
      }
      if (file.size > MAX_UPLOAD_SIZE_BYTES) {
        showToast('حجم الصورة كبير جداً! الحد الأقصى 5 ميجابايت لكل صورة.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result;
        if (typeof result === 'string' && result.startsWith('data:image/')) {
          setProductForm(prev => ({
            ...prev,
            images: [...prev.images, result]
          }));
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleAddImageUrl = (e) => {
    e.preventDefault();
    const safeUrl = sanitizeUrl(urlImageInput.trim(), '');
    if (!safeUrl) {
      showToast('يرجى إدخال رابط صورة صحيح وآمن (HTTP/HTTPS)!');
      return;
    }
    setProductForm(prev => ({
      ...prev,
      images: [...prev.images, safeUrl]
    }));
    setUrlImageInput('');
  };

  const handleRemoveImage = (indexToRemove) => {
    setProductForm(prev => ({
      ...prev,
      images: prev.images.filter((_, idx) => idx !== indexToRemove)
    }));
  };

  const MAX_VIDEO_UPLOAD_SIZE_BYTES = 40 * 1024 * 1024; // 40MB

  const handleVideoFileUpload = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      showToast('تنبيه: يرجى اختيار ملف فيديو صالح من المعرض (MP4, MOV, WebM)!');
      return;
    }

    if (file.size > MAX_VIDEO_UPLOAD_SIZE_BYTES) {
      showToast('حجم الفيديو كبير جداً! الحد الأقصى المسموح به 40 ميجابايت.');
      return;
    }

    setIsVideoUploading(true);
    showToast('جارٍ معالجة ورفع الفيديو من المعرض...');

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        setProductForm(prev => ({
          ...prev,
          video: result,
          primaryMediaType: 'video'
        }));
        showToast('تم رفع فيديو المنتج من المعرض بنجاح! 🎬');
      }
      setIsVideoUploading(false);
    };
    reader.onerror = () => {
      showToast('تعذر قراءة ملف الفيديو من الجهاز، يرجى المحاولة مجدداً.');
      setIsVideoUploading(false);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveVideo = () => {
    setProductForm(prev => ({
      ...prev,
      video: '',
      primaryMediaType: 'image'
    }));
    showToast('تم حذف فيديو المنتج.');
  };

  const handleAddTag = (e) => {
    e.preventDefault();
    let clean = sanitizeString(tagInput, 30);
    if (!clean) return;
    if (!clean.startsWith('#')) clean = `#${clean}`;
    if (!productForm.tags.includes(clean)) {
      setProductForm(prev => ({
        ...prev,
        tags: [...prev.tags, clean]
      }));
    }
    setTagInput('');
  };

  const handleRemoveTag = (tagToRemove) => {
    setProductForm(prev => ({
      ...prev,
      tags: prev.tags.filter(t => t !== tagToRemove)
    }));
  };

  const handleAddColor = (e, presetColor, presetHex) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!canEditColors) {
      showToast('ليس لديك صلاحية لتعديل ألوان هذا المنتج!');
      return;
    }
    const cleanName = sanitizeString(presetColor || colorInput, 40);
    if (!cleanName) {
      showToast('يرجى كتابة اسم اللون أولاً (مثال: أبيض، وردي ملكي).');
      return;
    }

    const currentColors = Array.isArray(productForm.availableColors) ? productForm.availableColors : [];
    if (currentColors.some(c => (typeof c === 'string' ? c : c.name) === cleanName)) {
      showToast(`اللون "${cleanName}" مضاف بالفعل!`);
      return;
    }

    const currentImages = Array.isArray(productForm.images) ? productForm.images : [];
    let finalImageUrl = null;
    let finalImageIndex = null;

    if (colorMode === 'image') {
      const idx = colorImageIndex !== null ? colorImageIndex : 0;
      if (currentImages[idx]) {
        finalImageIndex = idx;
        finalImageUrl = currentImages[idx];
      }
    } else if (colorLinkedImageIndex !== null && currentImages[colorLinkedImageIndex]) {
      finalImageIndex = colorLinkedImageIndex;
      finalImageUrl = currentImages[colorLinkedImageIndex];
    }

    const newColorObj = {
      id: `col-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: cleanName,
      type: colorMode, // 'name' | 'color' | 'image'
      hex: colorMode === 'color' ? (presetHex || colorHex || '#DF7E93') : null,
      imageUrl: finalImageUrl,
      imageIndex: finalImageIndex
    };

    setProductForm(prev => ({
      ...prev,
      availableColors: [...currentColors, newColorObj]
    }));

    setColorInput('');
    setColorImageIndex(null);
    setColorLinkedImageIndex(null);
    showToast(`تمت إضافة اللون "${cleanName}" بنجاح!`);
  };

  const handleRemoveColor = (colorToRemove) => {
    if (!canEditColors) {
      showToast('ليس لديك صلاحية لحذف ألوان هذا المنتج!');
      return;
    }
    const targetName = typeof colorToRemove === 'string' ? colorToRemove : colorToRemove.name;
    setProductForm(prev => ({
      ...prev,
      availableColors: (Array.isArray(prev.availableColors) ? prev.availableColors : []).filter(c => {
        const name = typeof c === 'string' ? c : c.name;
        return name !== targetName;
      })
    }));
  };

  const handleAddSize = (e, presetSize, presetHex) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!canEditSizes) {
      showToast('ليس لديك صلاحية لتعديل مقاسات هذا المنتج!');
      return;
    }
    const cleanName = sanitizeString(presetSize || sizeInput, 40);
    if (!cleanName) {
      showToast('يرجى كتابة اسم المقاس أولاً (مثال: 0-3 أشهر).');
      return;
    }

    const currentSizes = Array.isArray(productForm.availableSizes) ? productForm.availableSizes : [];
    if (currentSizes.some(s => (typeof s === 'string' ? s : s.name) === cleanName)) {
      showToast(`المقاس "${cleanName}" مضاف بالفعل!`);
      return;
    }

    const currentImages = Array.isArray(productForm.images) ? productForm.images : [];
    let finalImageUrl = null;
    let finalImageIndex = null;

    if (sizeMode === 'image') {
      const idx = sizeImageIndex !== null ? sizeImageIndex : 0;
      if (currentImages[idx]) {
        finalImageIndex = idx;
        finalImageUrl = currentImages[idx];
      }
    } else if (sizeLinkedImageIndex !== null && currentImages[sizeLinkedImageIndex]) {
      finalImageIndex = sizeLinkedImageIndex;
      finalImageUrl = currentImages[sizeLinkedImageIndex];
    }

    const newSizeObj = {
      id: `sz-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: cleanName,
      type: sizeMode, // 'name' | 'color' | 'image'
      hex: sizeMode === 'color' ? (presetHex || sizeHex || '#6366F1') : null,
      imageUrl: finalImageUrl,
      imageIndex: finalImageIndex
    };

    setProductForm(prev => ({
      ...prev,
      availableSizes: [...currentSizes, newSizeObj]
    }));

    setSizeInput('');
    setSizeImageIndex(null);
    setSizeLinkedImageIndex(null);
    showToast(`تمت إضافة المقاس "${cleanName}" بنجاح!`);
  };

  const handleRemoveSize = (sizeToRemove) => {
    if (!canEditSizes) {
      showToast('ليس لديك صلاحية لحذف مقاسات هذا المنتج!');
      return;
    }
    const targetName = typeof sizeToRemove === 'string' ? sizeToRemove : sizeToRemove.name;
    setProductForm(prev => ({
      ...prev,
      availableSizes: (Array.isArray(prev.availableSizes) ? prev.availableSizes : []).filter(s => {
        const name = typeof s === 'string' ? s : s.name;
        return name !== targetName;
      })
    }));
  };

  const handleProductSubmit = (e) => {
    e.preventDefault();
    setProductFormError('');

    const cleanName = sanitizeString(productForm.name, 120);
    const cleanPrice = sanitizeNumber(productForm.price, { min: 1, fallback: 0 });

    if (!cleanName) {
      setProductFormError('يرجى إدخال اسم المنتج.');
      return;
    }

    if (cleanPrice <= 0) {
      setProductFormError('يرجى إدخال سعر صحيح أكبر من الصفر.');
      return;
    }

    const finalImages = productForm.images.length > 0 ? productForm.images : [DEFAULT_IMAGE];
    const chosenPrimaryIndex = Math.min(productForm.primaryImageIndex || 0, Math.max(0, finalImages.length - 1));
    const primaryImg = finalImages[chosenPrimaryIndex] || finalImages[0];

    const cleanOriginalPrice = productForm.hasDiscount && productForm.originalPrice
      ? sanitizeNumber(productForm.originalPrice, { min: cleanPrice + 1, fallback: null })
      : null;

    const productPayload = {
      id: editingProduct ? editingProduct.id : Date.now(),
      name: cleanName,
      category: sanitizeString(productForm.category, 50) || 'baby-clothes',
      price: cleanPrice,
      originalPrice: cleanOriginalPrice,
      rating: editingProduct ? (editingProduct.rating || 5.0) : 5.0,
      reviewsCount: editingProduct ? (editingProduct.reviewsCount || 1) : 1,
      image: primaryImg,
      images: finalImages,
      video: sanitizeUrl(productForm.video, null),
      primaryMediaType: productForm.primaryMediaType || 'image',
      primaryImageIndex: chosenPrimaryIndex,
      description: sanitizeString(productForm.description, 800),
      tags: productForm.tags.map(t => sanitizeString(t, 30)),
      tag: productForm.tags[0] ? sanitizeString(productForm.tags[0].replace('#', ''), 20) : 'مميز',
      inStock: Boolean(productForm.inStock),
      hasCustomName: Boolean(productForm.hasCustomName),
      availableSizes: productForm.availableSizes,
      availableColors: productForm.availableColors
    };

    if (editingProduct) {
      if (typeof onUpdateProduct === 'function') onUpdateProduct(productPayload);
      showToast(`تم تعديل منتج "${productPayload.name}" بنجاح!`);
    } else {
      if (typeof onAddProduct === 'function') onAddProduct(productPayload);
      showToast(`تم إضافة منتج "${productPayload.name}" بنجاح!`);
    }

    handleCloseProductModal();
  };

  // Category Submit
  const handleCategorySubmit = (e) => {
    e.preventDefault();
    setCategoryFormError('');

    const cleanCatName = sanitizeString(categoryName, 80);
    const cleanStoryName = sanitizeString(categoryStoryName, 40) || cleanCatName;
    const cleanTagline = sanitizeString(categoryTagline, 140);
    const cleanSubtitle = sanitizeString(categorySubtitle, 200);
    const cleanCatImage = sanitizeUrl(categoryImage, '');

    if (!cleanCatName) {
      setCategoryFormError('يرجى إدخال اسم القسم.');
      return;
    }

    if (editingCategory) {
      if (typeof onUpdateCategory === 'function') {
        onUpdateCategory({
          ...editingCategory,
          name: cleanCatName,
          storyName: cleanStoryName,
          tagline: cleanTagline,
          image: cleanCatImage,
          subtitle: cleanSubtitle
        });
      }
      showToast(`تم تحديث قسم "${cleanCatName}" بنجاح!`);
    } else {
      const newId = 'cat-' + Date.now();
      if (typeof onAddCategory === 'function') {
        onAddCategory({
          id: newId,
          name: cleanCatName,
          storyName: cleanStoryName,
          tagline: cleanTagline,
          image: cleanCatImage,
          subtitle: cleanSubtitle
        });
      }
      showToast(`تم إنشاء قسم جديد "${cleanCatName}" بنجاح!`);
    }
    setCategoryName('');
    setCategoryStoryName('');
    setCategoryTagline('');
    setCategoryImage('');
    setCategorySubtitle('');
    handleCloseCategoryModal();
  };

  // WhatsApp launcher for orders with secure URI encoding
  const openOrderWhatsApp = (ord) => {
    if (!ord || !ord.customer?.phone) {
      showToast('رقم هاتف العميل غير متوفر في الطلب!');
      return;
    }
    const phone = ord.customer.phone;
    const itemsText = (Array.isArray(ord.items) ? ord.items : [])
      .map(it => `• ${it.name} (كمية: ${it.quantity}${it.customBabyName ? `، تطريز: "${it.customBabyName}"` : ''}${it.selectedSize ? `، مقاس: ${it.selectedSize}` : ''})`)
      .join('\n');

    const message = `مرحباً ${ord.customer?.name || 'عميلنا العزيز'}، معك متجر ${settingsForm.storeName}.\n\nبخصوص طلبك رقم (${ord.id}) بقيمة ${ord.total} ر.س:\n${itemsText}\n\nعنوان التوصيل: ${ord.customer?.city || ''} - ${ord.customer?.address || ''}\nحالة الطلب الحالية: ${ord.status || 'قيد التجهيز'}\n\nهل تود تأكيد شحن الطلب؟`;
    
    const waUrl = buildWhatsAppUrl(phone, message);
    safeOpenExternal(waUrl);
  };

  useEffect(() => {
    const anyFullPageOpen = isProductModalOpen || isCategoryModalOpen || Boolean(selectedOrder) || confirmDialog.isOpen;
    if (!anyFullPageOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isProductModalOpen, isCategoryModalOpen, selectedOrder, confirmDialog.isOpen]);

  return (
    <div className="admin-dashboard-shell max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-2.5 sm:py-6 space-y-3 sm:space-y-7 select-none">
      
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[10000] bg-slate-900 text-white text-xs font-bold px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 border border-slate-700 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. Header Bar: Profile & Action buttons */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 sm:gap-4">
        <div>
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-[10.5px] sm:text-xs font-extrabold text-slate-500">مركز القيادة والتحكم الشامل 100%</span>
            <span className="text-[10px] sm:text-[11px] font-mono bg-pink-50 text-brand-700 px-2 py-0.5 rounded-md font-bold border border-pink-100">
              {settingsForm.storeName}
            </span>
          </div>
          <h2 className="text-sm sm:text-2xl font-black text-slate-900 mt-0.5 sm:mt-1">
            لوحة إدارة المتجر - تحكم المبرمج الكامل
          </h2>
          <p className="text-[10.5px] sm:text-xs text-slate-500 mt-0.5 leading-snug">
            بضغطات بسيطة يمكنك تعديل الألوان، الأسماء، المنتجات، الأقسام، الشحن، والكوبونات بكل حرية وأمان.
          </p>
          {currentUser && (
            <div className="mt-1.5 sm:mt-2.5 flex items-center gap-1.5 sm:gap-2 flex-wrap text-[10.5px] sm:text-xs">
              <span className="font-bold text-slate-400">المستخدم الحالي:</span>
              <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                {currentUser.name}
              </span>
              <span className={`text-[10px] sm:text-[11px] font-black px-2 py-0.5 rounded-full border ${
                currentUser.role === 'admin' 
                  ? 'bg-purple-50 text-purple-700 border-purple-200' 
                  : 'bg-sky-50 text-sky-700 border-sky-200'
              }`}>
                {ROLE_PRESETS[currentUser.role]?.label || currentUser.role}
              </span>
              {currentUser.email && (
                <span className="font-mono text-slate-400 text-[10px] sm:text-[11px] dir-ltr">
                  ({currentUser.email})
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5 shrink-0">
          {isAllowedOrders && (
            <button
              type="button"
              onClick={() => setIsOrdersReportModalOpen(true)}
              className="flex items-center gap-1.5 sm:gap-2 bg-[#DF7E93] hover:bg-[#c9667d] text-white px-2.5 py-1.5 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl text-[11px] sm:text-xs font-black transition-all shadow-xs active:scale-95 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>تقارير وطباعة PDF</span>
            </button>
          )}

          <button
            type="button"
            onClick={onReturnToStore}
            className="flex items-center gap-1.5 sm:gap-2 bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 px-2.5 py-1.5 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl text-[11px] sm:text-xs font-bold transition-all shadow-xs active:scale-95"
          >
            <Store className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-brand-600" />
            <span>معاينة المتجر المباشر</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-1.5 sm:gap-2 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 px-2.5 py-1.5 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl text-[11px] sm:text-xs font-bold transition-all active:scale-95"
            title="تسجيل خروج"
          >
            <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {/* 2. Quick Overview Stats Cards (Strictly Permitted Cards Only) */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 sm:gap-4">
        {isAllowedOrders && (
          <div className="sm:flex-1 sm:min-w-[180px] bg-white p-2.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs text-slate-400 font-bold truncate">إجمالي المبيعات</p>
              <h3 className="text-sm sm:text-2xl font-black text-slate-900 mt-0.5 sm:mt-1 truncate">{totalSales} ر.س</h3>
            </div>
            <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <DollarSign className="w-4 h-4 sm:w-6 sm:h-6" />
            </div>
          </div>
        )}

        {isAllowedOrders && (
          <div className="sm:flex-1 sm:min-w-[180px] bg-white p-2.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs text-slate-400 font-bold truncate">الطلبات المسجلة</p>
              <h3 className="text-sm sm:text-2xl font-black text-slate-900 mt-0.5 sm:mt-1 truncate">{safeOrders.length} طلب</h3>
            </div>
            <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4 sm:w-6 sm:h-6" />
            </div>
          </div>
        )}

        {isAllowedProducts && (
          <div className="sm:flex-1 sm:min-w-[180px] bg-white p-2.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs text-slate-400 font-bold truncate">المنتجات المعروضة</p>
              <h3 className="text-sm sm:text-2xl font-black text-slate-900 mt-0.5 sm:mt-1 truncate">{safeProducts.length} منتج</h3>
            </div>
            <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
              <Package className="w-4 h-4 sm:w-6 sm:h-6" />
            </div>
          </div>
        )}

        {isAllowedCategories && (
          <div className="sm:flex-1 sm:min-w-[180px] bg-white p-2.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs text-slate-400 font-bold truncate">الأقسام النشطة</p>
              <h3 className="text-sm sm:text-2xl font-black text-slate-900 mt-0.5 sm:mt-1 truncate">{safeCategories.filter(c => c && c.id !== 'all').length} قسم</h3>
            </div>
            <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4 sm:w-6 sm:h-6" />
            </div>
          </div>
        )}

        {isAllowedReviews && (
          <div className="sm:flex-1 sm:min-w-[180px] bg-white p-2.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs text-slate-400 font-bold truncate">التقييمات والتعليقات</p>
              <h3 className="text-sm sm:text-2xl font-black text-slate-900 mt-0.5 sm:mt-1 truncate">{safeReviews.length} تقييم</h3>
            </div>
            <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Star className="w-4 h-4 sm:w-6 sm:h-6 fill-amber-400" />
            </div>
          </div>
        )}
      </div>

      {/* 3. Main Navigation Tab Bar (Strict Zero-Visibility: Only Authorized Tabs) */}
      <div className="admin-tab-bar bg-white p-1.5 sm:p-2 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs overflow-x-auto scrollbar-none">
        <div className="flex items-center gap-1.5 min-w-max">
          {isAllowedProducts && (
            <button
              type="button"
              onClick={() => setActiveTab('products')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'products'
                  ? 'bg-[#DF7E93] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Package className="w-4 h-4" />
              <span>المنتجات والمخزون ({safeProducts.length})</span>
            </button>
          )}

          {isAllowedCategories && (
            <button
              type="button"
              onClick={() => setActiveTab('categories')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'categories'
                  ? 'bg-[#DF7E93] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <FolderPlus className="w-4 h-4" />
              <span>الأقسام والبنرات ({safeCategories.filter(c => c && c.id !== 'all').length})</span>
            </button>
          )}

          {isAllowedOrders && (
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'orders'
                  ? 'bg-[#DF7E93] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>الطلبات والمبيعات ({safeOrders.length})</span>
              {pendingOrdersCount > 0 && (
                <span className="bg-rose-500 text-white text-[10px] px-1.5 py-0.2 rounded-full font-black">
                  {pendingOrdersCount} جديد
                </span>
              )}
            </button>
          )}

          {isAllowedUsers && (
            <button
              type="button"
              onClick={() => setActiveTab('users')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'users'
                  ? 'bg-[#DF7E93] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>المستخدمين والصلاحيات ({safeUsers.length})</span>
              <span className="bg-purple-100 text-purple-700 text-[10px] px-1.5 py-0.2 rounded-full font-bold">
                RBAC
              </span>
            </button>
          )}

          {isAllowedReviews && (
            <button
              type="button"
              onClick={() => setActiveTab('reviews')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'reviews'
                  ? 'bg-[#DF7E93] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Star className={`w-4 h-4 ${activeTab === 'reviews' ? 'text-amber-200 fill-amber-300' : 'text-amber-500 fill-amber-400'}`} />
              <span>التقييمات والتعليقات ({safeReviews.length})</span>
              {pendingReviewsCount > 0 && (
                <span className="bg-amber-500 text-white text-[10px] px-1.5 py-0.2 rounded-full font-black animate-pulse">
                  {pendingReviewsCount} بانتظار الاعتماد
                </span>
              )}
            </button>
          )}

          {isAllowedSettings && (
            <button
              type="button"
              onClick={() => setActiveTab('branding')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'branding'
                  ? 'bg-[#DF7E93] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Palette className="w-4 h-4" />
              <span>الهوية والألوان والشعار</span>
            </button>
          )}

          {isAllowedSettings && (
            <button
              type="button"
              onClick={() => setActiveTab('discounts')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'discounts'
                  ? 'bg-[#DF7E93] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Tag className="w-4 h-4" />
              <span>الشحن والدفع والكوبونات</span>
            </button>
          )}

          {isAllowedSettings && (
            <button
              type="button"
              onClick={() => setActiveTab('contact')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'contact'
                  ? 'bg-[#DF7E93] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Phone className="w-4 h-4" />
              <span>التواصل وخدمة العملاء</span>
            </button>
          )}

          {isAllowedSettings && (
            <button
              type="button"
              onClick={() => setActiveTab('auth_security')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'auth_security'
                  ? 'bg-[#DF7E93] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>التحقق بالبريد و Google</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                authConfig.emailOtpEnabled || authConfig.googleEnabled
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-amber-100 text-amber-800'
              }`}>
                {authConfig.emailOtpEnabled || authConfig.googleEnabled ? 'مفعّل' : 'إعداد'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* TAB 1: 📦 PRODUCTS MANAGEMENT (إدارة المنتجات الكاملة) */}
      {/* ======================================================== */}
      {isAllowedProducts && activeTab === 'products' && (
        <div className="space-y-5 animate-fadeIn">
          {/* Header & Add Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs">
            <div>
              <h3 className="text-lg font-black text-slate-900">كتالوج المنتجات والأسعار والوسوم</h3>
              <p className="text-xs text-slate-500">إضافة منتج جديد، تعديل الصور والأسعار والألوان، وضبط حالة التوفر.</p>
            </div>
            {currentOperatorPerms.canAddProduct && (
              <button
                type="button"
                onClick={handleOpenAddProduct}
                className="bg-[#DF7E93] hover:bg-[#D46B82] text-white font-bold px-5 py-2.5 rounded-2xl text-xs flex items-center justify-center gap-2 shadow-md shadow-pink-200/50 transition-all hover:scale-105 active:scale-95 shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة منتج جديد</span>
              </button>
            )}
          </div>

          {/* Search & Filtering Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <input
                type="text"
                placeholder="ابحث بالاسم أو الهاشتاغ..."
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-2xl pr-10 pl-4 py-2.5 text-xs font-bold outline-none focus:border-brand-500 shadow-2xs"
              />
              <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>

            <div>
              <select
                value={productCategoryFilter}
                onChange={(e) => setProductCategoryFilter(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-2xl px-3 py-2.5 text-xs font-bold outline-none focus:border-brand-500 shadow-2xs text-slate-700"
              >
                <option value="all">جميع الأقسام ({safeProducts.length})</option>
                {safeCategories.filter(c => c && c.id !== 'all').map(cat => (
                  <option key={cat.id} value={cat.id}>قسم: {cat.name}</option>
                ))}
              </select>
            </div>

            <div>
              <select
                value={productStockFilter}
                onChange={(e) => setProductStockFilter(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-2xl px-3 py-2.5 text-xs font-bold outline-none focus:border-brand-500 shadow-2xs text-slate-700"
              >
                <option value="all">حالة المخزون (الكل)</option>
                <option value="inStock">متوفر فقط</option>
                <option value="outOfStock">غير متوفر / نفد</option>
              </select>
            </div>
          </div>

          {/* Products Table */}
          <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100">
                  <tr>
                    <th className="p-4">الصورة</th>
                    <th className="p-4">
                      <button
                        type="button"
                        onClick={() => handleProductSort('name')}
                        className={`inline-flex items-center gap-1.5 hover:text-[#DF7E93] transition-colors ${productSort.key === 'name' ? 'text-[#DF7E93] font-black' : ''}`}
                      >
                        <span>اسم المنتج</span>
                        {productSort.key === 'name' ? (
                          productSort.direction === 'asc' ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowUpDown className="w-3.5 h-3.5 opacity-50" />
                        )}
                      </button>
                    </th>
                    <th className="p-4">
                      <button
                        type="button"
                        onClick={() => handleProductSort('category')}
                        className={`inline-flex items-center gap-1.5 hover:text-[#DF7E93] transition-colors ${productSort.key === 'category' ? 'text-[#DF7E93] font-black' : ''}`}
                      >
                        <span>القسم</span>
                        {productSort.key === 'category' ? (
                          productSort.direction === 'asc' ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowUpDown className="w-3.5 h-3.5 opacity-50" />
                        )}
                      </button>
                    </th>
                    <th className="p-4">
                      <button
                        type="button"
                        onClick={() => handleProductSort('price')}
                        className={`inline-flex items-center gap-1.5 hover:text-[#DF7E93] transition-colors ${productSort.key === 'price' ? 'text-[#DF7E93] font-black' : ''}`}
                      >
                        <span>السعر</span>
                        {productSort.key === 'price' ? (
                          productSort.direction === 'asc' ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowUpDown className="w-3.5 h-3.5 opacity-50" />
                        )}
                      </button>
                    </th>
                    <th className="p-4">الخيارات</th>
                    <th className="p-4">
                      <button
                        type="button"
                        onClick={() => handleProductSort('inStock')}
                        className={`inline-flex items-center gap-1.5 hover:text-[#DF7E93] transition-colors ${productSort.key === 'inStock' ? 'text-[#DF7E93] font-black' : ''}`}
                      >
                        <span>المخزون</span>
                        {productSort.key === 'inStock' ? (
                          productSort.direction === 'asc' ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowUpDown className="w-3.5 h-3.5 opacity-50" />
                        )}
                      </button>
                    </th>
                    <th className="p-4 text-center">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedFilteredProducts.map((prod) => (
                    <tr key={prod.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-4">
                        <div className="relative inline-block">
                          <img
                            src={sanitizeUrl(prod.image || (prod.images && prod.images[0]), DEFAULT_IMAGE)}
                            alt={prod.name || 'منتج'}
                            className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shadow-xs"
                          />
                          {Array.isArray(prod.images) && prod.images.length > 1 && (
                            <span className="absolute -bottom-1 -left-1 bg-slate-900 text-white text-[9px] font-bold px-1.5 py-0.2 rounded-full border border-white">
                              +{prod.images.length - 1}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-4">
                        <p className="font-bold text-slate-900 text-sm max-w-xs">{prod.name}</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {Array.isArray(prod.tags) && prod.tags.slice(0, 3).map((t, idx) => (
                            <span key={idx} className="bg-pink-50 text-[#DF7E93] font-bold px-1.5 py-0.2 rounded text-[10px]">
                              {t}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="p-4 font-bold text-brand-600">
                        {safeCategories.find(c => c && c.id === prod.category)?.name || prod.category}
                      </td>
                      <td className="p-4">
                        <span className="font-black text-slate-900 text-sm">{prod.price} ر.س</span>
                        {prod.originalPrice && (
                          <span className="block text-[11px] text-slate-400 line-through">
                            {prod.originalPrice} ر.س
                          </span>
                        )}
                      </td>
                      <td className="p-4">
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                          prod.hasCustomName ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {prod.hasCustomName ? 'تطريز اسم' : 'بدون تطريز'}
                        </span>
                      </td>
                      <td className="p-4">
                        {currentOperatorPerms.canToggleStock ? (
                          <button
                            type="button"
                            onClick={() => {
                              const nextInStock = prod.inStock === false;
                              const updated = { ...prod, inStock: nextInStock };
                              if (typeof onUpdateProduct === 'function') onUpdateProduct(updated);
                            }}
                            className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              prod.inStock !== false 
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100' 
                                : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                            }`}
                          >
                            {prod.inStock !== false ? 'متوفر ✓' : 'غير متوفر ✕'}
                          </button>
                        ) : (
                          <span className={`inline-block px-3 py-1 rounded-xl text-xs font-bold ${
                            prod.inStock !== false 
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}>
                            {prod.inStock !== false ? 'متوفر ✓' : 'غير متوفر ✕'}
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {(currentOperatorPerms.canEditProduct ||
                            currentOperatorPerms.canEditProductBasic ||
                            currentOperatorPerms.canEditPrice ||
                            currentOperatorPerms.canEditProductImages ||
                            currentOperatorPerms.canEditProductVideos) && (
                            <button
                              type="button"
                              onClick={() => handleOpenEditProduct(prod)}
                              className="p-2 text-slate-600 hover:text-brand-600 rounded-xl hover:bg-pink-50 transition-colors cursor-pointer"
                              title="تعديل المنتج"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          )}
                          {currentOperatorPerms.canDeleteProduct && (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDialog({
                                  isOpen: true,
                                  title: 'تأكيد حذف المنتج',
                                  message: `هل أنت متأكد من رغبتك في حذف منتج "${prod.name}" نهائياً من المتجر؟`,
                                  onConfirm: () => {
                                    if (typeof onDeleteProduct === 'function') onDeleteProduct(prod.id);
                                    showToast(`تم حذف منتج "${prod.name}" بنجاح`);
                                  }
                                });
                              }}
                              className="p-2 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition-colors cursor-pointer"
                              title="حذف المنتج"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                          {!currentOperatorPerms.canEditProduct &&
                           !currentOperatorPerms.canEditProductBasic &&
                           !currentOperatorPerms.canEditPrice &&
                           !currentOperatorPerms.canEditProductImages &&
                           !currentOperatorPerms.canEditProductVideos &&
                           !currentOperatorPerms.canDeleteProduct && (
                            <span className="text-xs text-slate-400">-</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: 🗂️ CATEGORIES & BANNERS (الأقسام والبنرات) */}
      {/* ======================================================== */}
      {isAllowedCategories && activeTab === 'categories' && (
        <div className="space-y-5 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs">
            <div>
              <h3 className="text-lg font-black text-slate-900">أقسام وتصنيفات المتجر وبنراتها</h3>
              <p className="text-xs text-slate-500">إضافة وحذف الأقسام، تحديد صور البنرات العريضة، وضبط نصوص الستوري والوصف.</p>
              {canReorderCats && (
                <p className="text-[11px] font-bold text-[#DF7E93] mt-1 flex items-center gap-1.5">
                  <GripVertical className="w-3.5 h-3.5 shrink-0" />
                  <span>اضغط ضغطة مطولة على أي قسم واسحبه لإعادة ترتيبه في الواجهة الرئيسية للمتجر</span>
                </p>
              )}
            </div>
            {(currentOperatorPerms.canAddCategory || currentOperatorPerms.canManageCategories) && (
              <button
                type="button"
                onClick={() => {
                  savedScrollPosRef.current = window.scrollY || document.documentElement.scrollTop || 0;
                  setEditingCategory(null);
                  setCategoryName('');
                  setCategoryStoryName('');
                  setCategoryImage('');
                  setCategoryTagline('');
                  setCategorySubtitle('');
                  setCategoryFormError('');
                  setIsCategoryModalOpen(true);
                }}
                className="bg-[#DF7E93] hover:bg-[#D46B82] text-white font-bold px-5 py-2.5 rounded-2xl text-xs flex items-center justify-center gap-2 shadow-md shadow-pink-200/50 transition-all hover:scale-105 active:scale-95 shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة صنف جديد</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4">
            {safeCategories.filter(c => c && c.id !== 'all').map((cat, catIdx, visibleCats) => {
              const productCount = safeProducts.filter(p => p && p.category === cat.id).length;
              const isDragging = draggingCatId === cat.id;
              const isDragTarget = draggingCatId && draggingCatId !== cat.id && dragOverCatId === cat.id;
              return (
                <div
                  key={cat.id}
                  data-cat-id={cat.id}
                  draggable={false}
                  onDragStart={(e) => e.preventDefault()}
                  onPointerDown={(e) => {
                    if (!canReorderCats || e.button > 0 || e.target.closest('button')) return;
                    if (e.target.closest('[data-cat-drag-handle]')) {
                      if (e.cancelable) e.preventDefault();
                      startCatDrag(cat.id);
                      return;
                    }
                    catPointerStartRef.current = { x: e.clientX, y: e.clientY };
                    cancelCatLongPress();
                    catLongPressTimerRef.current = setTimeout(() => {
                      startCatDrag(cat.id);
                    }, 300);
                  }}
                  onPointerMove={(e) => {
                    if (draggingCatIdRef.current || !catLongPressTimerRef.current) return;
                    const dx = Math.abs(e.clientX - catPointerStartRef.current.x);
                    const dy = Math.abs(e.clientY - catPointerStartRef.current.y);
                    if (dx > 14 || dy > 14) cancelCatLongPress();
                  }}
                  onPointerUp={cancelCatLongPress}
                  onPointerCancel={cancelCatLongPress}
                  onContextMenu={(e) => { if (canReorderCats) e.preventDefault(); }}
                  style={{
                    WebkitTouchCallout: 'none',
                    WebkitUserSelect: 'none',
                    userSelect: 'none',
                    touchAction: draggingCatId ? 'none' : 'pan-y'
                  }}
                  className={`bg-white rounded-3xl border overflow-hidden transition-all flex flex-col justify-between select-none ${
                    canReorderCats ? 'cursor-grab active:cursor-grabbing' : ''
                  } ${
                    isDragging
                      ? 'border-2 border-[#DF7E93] shadow-xl scale-[1.03] opacity-90 ring-4 ring-pink-200/60 z-20'
                      : isDragTarget
                        ? 'border-2 border-dashed border-[#DF7E93] bg-pink-50/40 scale-[0.98] shadow-md'
                        : 'border-slate-200/80 shadow-xs hover:shadow-md'
                  }`}
                >
                  {/* Category Banner Preview */}
                  <div className="relative h-20 sm:h-32 bg-slate-100 overflow-hidden">
                    {cat.image ? (
                      <img src={sanitizeUrl(cat.image, DEFAULT_IMAGE)} alt={cat.name} draggable={false} className="w-full h-full object-cover pointer-events-none" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <Folder className="w-8 h-8 text-brand-300" />
                      </div>
                    )}
                    <span className="absolute top-2.5 left-2.5 bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-lg">
                      {productCount} منتجات
                    </span>
                    <span
                      data-cat-drag-handle={canReorderCats ? 'true' : undefined}
                      style={canReorderCats ? { touchAction: 'none' } : undefined}
                      title={canReorderCats ? 'اسحب فوراً لإعادة ترتيب القسم' : undefined}
                      className={`absolute top-2.5 right-2.5 bg-white/95 backdrop-blur-xs text-slate-800 text-[10px] font-black px-2.5 py-1 rounded-lg border border-slate-200 flex items-center gap-1 shadow-xs ${
                        canReorderCats ? 'cursor-grab active:cursor-grabbing hover:border-[#DF7E93]' : ''
                      }`}
                    >
                      {canReorderCats && <GripVertical className="w-3.5 h-3.5 text-[#DF7E93]" />}
                      <span>#{catIdx + 1}</span>
                    </span>
                  </div>

                  {/* Category Info */}
                  <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-base">{cat.name}</h4>
                      {cat.subtitle && (
                        <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{cat.subtitle}</p>
                      )}
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-[10px] font-bold text-[#DF7E93] bg-pink-50 px-2 py-0.5 rounded-md border border-pink-100">
                          نص الستوري: {cat.storyName || cat.name}
                        </span>
                      </div>
                    </div>

                    {((currentOperatorPerms.canEditCategory || currentOperatorPerms.canManageCategories) || (currentOperatorPerms.canDeleteCategory || currentOperatorPerms.canManageCategories)) && (
                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 mt-2">
                        {canReorderCats ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={catIdx === 0}
                              onClick={() => moveCategoryByStep(cat.id, -1)}
                              title="تقديم القسم للأمام"
                              className="p-1.5 rounded-lg border border-slate-200/80 bg-slate-50 hover:bg-pink-50 hover:text-[#DF7E93] text-slate-600 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={catIdx === visibleCats.length - 1}
                              onClick={() => moveCategoryByStep(cat.id, 1)}
                              title="تأخير القسم للخلف"
                              className="p-1.5 rounded-lg border border-slate-200/80 bg-slate-50 hover:bg-pink-50 hover:text-[#DF7E93] text-slate-600 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : <div />}

                        <div className="flex items-center gap-2">
                        {(currentOperatorPerms.canEditCategory || currentOperatorPerms.canManageCategories) && (
                          <button
                            type="button"
                            onClick={() => {
                              savedScrollPosRef.current = window.scrollY || document.documentElement.scrollTop || 0;
                              setEditingCategory(cat);
                              setCategoryName(cat.name || '');
                              setCategoryStoryName(cat.storyName || cat.name || '');
                              setCategoryImage(cat.image || '');
                              setCategoryTagline(cat.tagline || SECTION_TAGLINES[cat.id]?.tagline || '');
                              setCategorySubtitle(cat.subtitle || '');
                              setCategoryFormError('');
                              setIsCategoryModalOpen(true);
                            }}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-pink-50 text-slate-700 hover:text-brand-600 text-xs font-bold transition-all border border-slate-200/70 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>تعديل</span>
                          </button>
                        )}

                        {(currentOperatorPerms.canDeleteCategory || currentOperatorPerms.canManageCategories) && (
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDialog({
                                isOpen: true,
                                title: 'تأكيد حذف القسم',
                                message: `هل أنت متأكد من حذف قسم "${cat.name}"؟ سيتم حذف التصنيف من القائمة.`,
                                onConfirm: () => {
                                  if (typeof onDeleteCategory === 'function') onDeleteCategory(cat.id);
                                  showToast(`تم حذف قسم "${cat.name}"`);
                                }
                              });
                            }}
                            className="p-2 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition-colors cursor-pointer"
                            title="حذف القسم"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: 🛍️ ORDERS & SALES (الطلبات والمبيعات والأرشفة والتقارير) */}
      {/* ======================================================== */}
      {isAllowedOrders && activeTab === 'orders' && (
        <div className="space-y-5 animate-fadeIn">
          {/* Header, Archive View Switcher, Report Button & Filter */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-black text-slate-900">سجل الطلبات الواردة والأرشيف</h3>
                <p className="text-xs text-slate-500">
                  تحفظ جميع الطلبات بشكل دائم ولا تُحذف أبداً — يمكنك تحديث الحالة لحظياً للمستخدم، ترحيل الطلبات المكتملة إلى الأرشيف، أو طباعة تقرير الأصناف الشهري.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOrdersReportModalOpen(true)}
                className="flex items-center justify-center gap-2 bg-[#DF7E93] hover:bg-[#c9667d] text-white px-4 py-2.5 rounded-2xl text-xs font-black shadow-sm transition-all cursor-pointer shrink-0 active:scale-95"
              >
                <Printer className="w-4 h-4" />
                <span>تخصيص وطباعة تقارير PDF</span>
              </button>
            </div>

            {/* Active / Archived / All Sub-Tabs */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {[
                { id: 'active', label: `الطلبات النشطة (${activeOrdersCount})` },
                { id: 'archived', label: `الأرشيف والمنتهية (${archivedOrdersCount})` },
                { id: 'all', label: `كافة الطلبات (${safeOrders.length})` }
              ].map((viewOpt) => (
                <button
                  key={viewOpt.id}
                  type="button"
                  onClick={() => setOrderArchiveView(viewOpt.id)}
                  className={`px-3.5 py-2 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                    orderArchiveView === viewOpt.id
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {viewOpt.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div className="relative">
                <input
                  type="text"
                  placeholder="ابحث برقم الطلب، اسم العميل، أو رقم هاتفه..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl pr-10 pl-4 py-2.5 text-xs font-bold outline-none focus:border-brand-500"
                />
                <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              </div>

              <div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2.5 text-xs font-bold outline-none focus:border-brand-500 text-slate-700"
                >
                  <option value="all">كافة حالات الطلب ({safeOrders.length})</option>
                  {ORDER_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white rounded-3xl p-16 text-center border border-slate-200/80 text-slate-400 text-xs space-y-2">
              <ShoppingBag className="w-12 h-12 mx-auto text-slate-300" />
              <p className="font-bold text-slate-700 text-base">
                {orderArchiveView === 'archived' ? 'لا توجد طلبات مؤرشفة بعد' : 'لا توجد طلبات مطابقة للبحث'}
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100">
                    <tr>
                      <th className="p-4">رقم الطلب</th>
                      <th className="p-4">العميل</th>
                      <th className="p-4">المدينة والعنوان</th>
                      <th className="p-4">المبلغ والدفع</th>
                      <th className="p-4">الحالة (متزامنة مع العميل)</th>
                      <th className="p-4 text-center">ترحيل للأرشيف</th>
                      <th className="p-4 text-center">مراسلة واتساب</th>
                      <th className="p-4 text-center">التفاصيل</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOrders.map((ord) => {
                      const statusMeta = getOrderStatusMeta(ord.status);
                      const archived = isOrderArchived(ord);
                      return (
                        <tr key={ord.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="p-4 font-mono font-bold text-brand-600">
                            {ord.id}
                            <span className="block text-[10px] text-slate-400 font-normal">{ord.date}</span>
                          </td>
                          <td className="p-4">
                            <p className="font-bold text-slate-900 text-sm">{ord.customer?.name}</p>
                            <p className="font-mono text-slate-500 text-[11px]" dir="ltr">{ord.customer?.phone}</p>
                          </td>
                          <td className="p-4 text-slate-600 max-w-xs">
                            <p className="font-bold text-slate-800">{ord.customer?.city}</p>
                            <p className="text-[11px] text-slate-500 truncate">{ord.customer?.address}</p>
                          </td>
                          <td className="p-4">
                            <span className="font-black text-slate-900 text-sm">{ord.total} ر.س</span>
                            <span className="block text-[10px] font-bold text-slate-500">
                              {getPaymentMethodLabel(ord.customer?.paymentMethod, settingsForm.paymentMethodsConfig)}
                            </span>
                            {ord.customer?.paymentReference && (
                              <span className="block text-[10px] font-mono font-bold text-brand-600 truncate max-w-[140px]" title={ord.customer.paymentReference}>
                                مرجع: {ord.customer.paymentReference}
                              </span>
                            )}
                            {ord.customer?.paymentReceiptImage && (
                              <span className="inline-flex items-center gap-1 mt-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-md">
                                <ImageIcon className="w-2.5 h-2.5" />
                                <span>مرفق إشعار</span>
                              </span>
                            )}
                            {ord.shippingPendingApproval && !ord.shippingApprovedByAdmin ? (
                              <span className="inline-block mt-1 text-[10px] font-black bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full">
                                بانتظار تحديد التوصيل
                              </span>
                            ) : (
                              <span className="inline-block mt-1 text-[10px] font-bold text-emerald-700">
                                التوصيل: {ord.shippingCost === 0 ? 'مجاني' : `${ord.shippingCost ?? 0} ر.س`}
                              </span>
                            )}
                          </td>
                          <td className="p-4">
                            <select
                              value={statusMeta.value}
                              onChange={(e) => {
                                if (typeof onUpdateOrderStatus === 'function') {
                                  onUpdateOrderStatus(ord.id, e.target.value);
                                }
                              }}
                              className={`rounded-xl p-1.5 text-xs font-bold outline-none border cursor-pointer ${statusMeta.selectClass}`}
                            >
                              {ORDER_STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                              ))}
                            </select>
                          </td>
                          <td className="p-4 text-center">
                            {archived ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-bold">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>مؤرشف • منتهي</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  if (typeof onArchiveOrder === 'function') {
                                    onArchiveOrder(ord.id);
                                  } else if (typeof onUpdateOrderStatus === 'function') {
                                    onUpdateOrderStatus(ord.id, 'منتهية', { archive: true });
                                  }
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-[11px] font-bold transition-all cursor-pointer active:scale-95"
                                title="إنهاء الطلب وترحيله إلى الأرشيف بدون حذف"
                              >
                                <Archive className="w-3.5 h-3.5" />
                                <span>إنهاء وأرشفة</span>
                              </button>
                            )}
                          </td>
                          <td className="p-4 text-center">
                            <button
                              type="button"
                              onClick={() => openOrderWhatsApp(ord)}
                              className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-3 py-1.5 rounded-xl font-bold flex items-center justify-center gap-1.5 mx-auto transition-all shadow-2xs hover:scale-105 active:scale-95"
                              title="إرسال رسالة واتساب للعميل"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>واتساب</span>
                            </button>
                          </td>
                          <td className="p-4 text-center">
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(ord)}
                              className="p-2 text-slate-500 hover:text-brand-600 rounded-xl hover:bg-pink-50 transition-colors cursor-pointer"
                              title="عرض أصناف وتطريزات الطلب"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 4: 🎨 BRANDING & THEME COLORS (الهوية والألوان والشعار) */}
      {/* ======================================================== */}
      {isAllowedSettings && activeTab === 'branding' && (
        <form onSubmit={handleSaveSettings} className="space-y-6 animate-fadeIn">
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
            <div>
              <h3 className="text-lg font-black text-slate-900">هوية المتجر والألوان والشعار الرسمي</h3>
              <p className="text-xs text-slate-500">تحكم كامل بالاسم، اللوجو، ودرجات الألوان الملكية بضغطة زر واحدة.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
              <div>
                <label className="block font-bold text-slate-700 text-xs mb-1.5">اسم المتجر بالعربية *</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={settingsForm.storeName}
                  onChange={(e) => setSettingsForm({ ...settingsForm, storeName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs font-bold outline-none focus:border-brand-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 text-xs mb-1.5">اسم المتجر بالإنجليزية *</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={settingsForm.storeSubtitle}
                  onChange={(e) => setSettingsForm({ ...settingsForm, storeSubtitle: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs font-bold outline-none focus:border-brand-500 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 text-xs mb-1.5">وصف المتجر ونبذة من نحن (تظهر في الفوتر) *</label>
              <textarea
                rows={3}
                required
                maxLength={500}
                value={settingsForm.storeDescription}
                onChange={(e) => setSettingsForm({ ...settingsForm, storeDescription: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs font-medium outline-none focus:border-brand-500 focus:bg-white leading-relaxed"
              />
            </div>

            {/* Logo Settings & Upload */}
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
              <label className="block font-bold text-slate-800 text-xs">شعار المتجر الرسمي (Logo)</label>
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="w-24 h-24 rounded-2xl bg-white border border-slate-200 shadow-2xs flex items-center justify-center p-2 shrink-0">
                  <img src={sanitizeUrl(settingsForm.logoUrl, '/logo.png')} alt="Logo Preview" className="max-w-full max-h-full object-contain" />
                </div>
                <div className="flex-1 w-full space-y-2">
                  <input
                    type="text"
                    placeholder="رابط صورة الشعار..."
                    value={settingsForm.logoUrl}
                    onChange={(e) => setSettingsForm({ ...settingsForm, logoUrl: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-bold outline-none focus:border-brand-500"
                  />
                  <div className="flex items-center gap-2">
                    <label className="cursor-pointer bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-2xs inline-flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5" />
                      <span>رفع صورة الشعار من الجهاز</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                            if (file.size > MAX_UPLOAD_SIZE_BYTES) {
                              showToast('حجم الشعار كبير! يرجى اختيار ملف أقل من 5 ميجابايت.');
                              return;
                            }
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              if (typeof reader.result === 'string') {
                                setSettingsForm(prev => ({ ...prev, logoUrl: reader.result }));
                              }
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* 100% Full Custom Color Control Studio (Storefront + Auth + Admin Panel) */}
            {(() => {
              const currentSection =
                THEME_COLOR_SECTIONS.find((sec) => sec.id === activeColorSection) || THEME_COLOR_SECTIONS[0];
              const activeControl =
                THEME_COLOR_SECTIONS.flatMap((s) => s.controls).find((c) => c.key === activeColorSlot) ||
                currentSection.controls[0];
              const activeHex = settingsForm[activeControl.key] || DEFAULT_THEME_COLORS[activeControl.key] || '#DF7E93';

              // Detect potential low-contrast readability warnings before saving
              const adminContrast = getContrastRatio(settingsForm.adminTextColor, settingsForm.adminCardBgColor);
              const storeContrast = getContrastRatio(settingsForm.textPrimaryColor, settingsForm.cardBgColor);
              const authContrast = getContrastRatio(settingsForm.authTextColor, settingsForm.authCardBgColor);
              const cardContrast = getContrastRatio(settingsForm.productCardTitleColor, settingsForm.productCardBgColor);
              const innerContrast = getContrastRatio(settingsForm.productInnerTitleColor, settingsForm.productInnerBgColor);
              const revContrast = getContrastRatio(settingsForm.reviewTextColor, settingsForm.reviewCardBgColor);
              const hasLowContrast = adminContrast < 2.2 || storeContrast < 2.2 || authContrast < 2.2 || cardContrast < 2.2 || innerContrast < 2.2 || revContrast < 2.2;

              return (
                <div className="bg-slate-50 p-4 sm:p-5 rounded-3xl border border-slate-200 space-y-5">
                  {/* Top Header & Reset Button */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="font-black text-slate-900 text-sm flex items-center gap-2">
                        <Palette className="w-4 h-4 text-brand-600" />
                        <span>استوديو التحكم الحر بجميع ألوان الموقع 100%</span>
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        اختر المنطقة ثم اضغط على أي زر عنصر لتعديل لونه بحرية تامة عبر مربع الألوان البيكسلي.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleResetAllColors}
                      data-theme-exempt="true"
                      className="theme-exempt inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white border border-rose-700 shadow-xs transition-all active:scale-95 shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>إعادة ضبط الألوان للافتراضي</span>
                    </button>
                  </div>

                  {/* 50 Full-Site Quick Preset Themes */}
                  <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-slate-900">
                        ثيمات ألوان كاملة جاهزة للموقع ({PRESET_COLOR_THEMES.length} ثيماً بضغطة زر):
                      </span>
                      <span className="text-[10px] text-slate-500 font-bold hidden sm:inline">
                        تطبق تناسقاً كاملاً مع شارات الخصم ويمكنك تعديل أي عنصر بعدها
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 max-h-72 overflow-y-auto pr-0.5">
                      {PRESET_COLOR_THEMES.map((preset) => {
                        const isSelected =
                          (settingsForm.headerBgColor || '').toUpperCase() === preset.primary.toUpperCase() &&
                          (settingsForm.storeBgColor || '').toUpperCase() === preset.colors.storeBgColor.toUpperCase();
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              const nextSettings = {
                                ...settingsForm,
                                ...preset.colors
                              };
                              setSettingsForm(nextSettings);
                              showToast(`تم اختيار ثيم "${preset.name}" — اضغط حفظ للتطبيق على الموقع`);
                            }}
                            className={`p-2.5 rounded-2xl border text-right transition-all flex items-center gap-2 cursor-pointer ${
                              isSelected
                                ? 'border-slate-900 bg-slate-50 ring-2 ring-slate-900/15 shadow-xs'
                                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                            }`}
                          >
                            <span
                              data-theme-exempt="true"
                              className="theme-exempt w-6 h-6 rounded-xl shadow-2xs shrink-0 border border-black/10"
                              style={{
                                background: `linear-gradient(135deg, ${preset.primary}, ${preset.secondary})`
                              }}
                            />
                            <span className="text-[11px] font-bold text-slate-800 truncate">
                              {preset.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 10 Separated Independent Color Sections */}
                  <div className="space-y-2">
                    <span className="text-[11px] font-black text-slate-600 block px-1">
                      اختر القسم المراد تخصيصه (كل قسم منفصل تماماً ومستقل عن الآخر):
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 bg-white p-2 rounded-2xl border border-slate-200">
                      {THEME_COLOR_SECTIONS.map((sec) => {
                        const isActiveSec = sec.id === activeColorSection;
                        return (
                          <button
                            key={sec.id}
                            type="button"
                            onClick={() => {
                              setActiveColorSection(sec.id);
                              if (sec.controls[0]) {
                                setActiveColorSlot(sec.controls[0].key);
                              }
                            }}
                            className={`px-2.5 py-2 rounded-xl text-[11px] font-black transition-all flex items-center justify-between gap-1.5 cursor-pointer text-right ${
                              isActiveSec
                                ? 'bg-[#DF7E93] text-white shadow-sm'
                                : 'text-slate-700 hover:bg-slate-50 border border-slate-100'
                            }`}
                          >
                            <span className="truncate">{sec.shortTitle || sec.title}</span>
                            <span
                              data-theme-exempt="true"
                              className={`theme-exempt text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold shrink-0 ${
                                isActiveSec ? 'bg-black/25 text-white' : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {sec.controls.length}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Active Section Title + Explanation */}
                  <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h5 className="text-xs sm:text-sm font-black text-slate-900">
                        {currentSection.title}
                      </h5>
                      <span className="text-[10px] font-bold text-slate-500 shrink-0">
                        {currentSection.controls.length} عنصر تحكم مستقل
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      {currentSection.subtitle}
                    </p>
                  </div>

                  {/* Element Selector Buttons Grid (Each button carries clear explanation underneath) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {currentSection.controls.map((ctrl) => {
                      const val = settingsForm[ctrl.key] || DEFAULT_THEME_COLORS[ctrl.key];
                      const isSelected = activeControl.key === ctrl.key;
                      return (
                        <button
                          key={ctrl.key}
                          type="button"
                          onClick={() => setActiveColorSlot(ctrl.key)}
                          className={`p-3 rounded-2xl border text-right transition-all flex flex-col justify-between gap-2 cursor-pointer ${
                            isSelected
                              ? 'bg-white border-[#DF7E93] ring-2 ring-[#DF7E93]/30 shadow-sm'
                              : 'bg-white border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2 w-full">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                data-theme-exempt="true"
                                className="theme-exempt w-7 h-7 rounded-xl border border-slate-300 shadow-2xs shrink-0"
                                style={{ backgroundColor: val }}
                              />
                              <span className="text-xs font-black text-slate-800 leading-snug">
                                {ctrl.label}
                              </span>
                            </div>
                            <span
                              data-theme-exempt="true"
                              className="theme-exempt font-mono text-[10px] font-black bg-slate-100 text-slate-800 px-2 py-0.5 rounded-lg border border-slate-200 shrink-0"
                              dir="ltr"
                            >
                              {val}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500 leading-relaxed font-medium text-right w-full border-t border-slate-100 pt-1.5">
                            {ctrl.hint}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Low Contrast Safety Notice */}
                  {hasLowContrast && (
                    <div data-theme-exempt="true" className="theme-exempt bg-amber-50 border border-amber-300 rounded-2xl p-3 flex items-center gap-2.5 text-amber-900 text-xs font-bold">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>
                        تنبيه التباين: لون النص قريب جداً من لون الخلفية في أحد الأقسام، يفضّل اختيار تباين أوضح لتسهيل القراءة.
                      </span>
                    </div>
                  )}

                  {/* Active Slot Live Pixel Picker (InteractiveColorBox ONLY) + Live Mini Preview */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start pt-1">
                    {/* Pixel Spectrum Picker */}
                    <div className="lg:col-span-7 space-y-2.5">
                      <div className="bg-white rounded-2xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            data-theme-exempt="true"
                            className="theme-exempt w-6 h-6 rounded-lg border border-slate-300 shadow-2xs shrink-0"
                            style={{ backgroundColor: activeHex }}
                          />
                          <div>
                            <span className="text-xs font-black text-slate-900 block">
                              جاري تعديل: {activeControl.label}
                            </span>
                            <span className="text-[10px] text-slate-500 block">
                              {activeControl.hint}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <label className="text-[11px] font-bold text-slate-500">كود HEX:</label>
                          <input
                            type="text"
                            maxLength={7}
                            dir="ltr"
                            value={activeHex}
                            onChange={(e) => {
                              const raw = e.target.value.toUpperCase();
                              if (/^#[0-9A-F]{0,6}$/.test(raw)) {
                                setSettingsForm((prev) => ({
                                  ...prev,
                                  [activeControl.key]: raw,
                                  ...(activeControl.key === 'buttonBgColor' ? { primaryColor: raw } : {})
                                }));
                              }
                            }}
                            onBlur={(e) => {
                              const v = e.target.value;
                              if (!/^#[0-9A-Fa-f]{6}$/.test(v)) {
                                setSettingsForm((prev) => ({
                                  ...prev,
                                  [activeControl.key]: DEFAULT_THEME_COLORS[activeControl.key]
                                }));
                              }
                            }}
                            className="w-24 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-mono font-black text-center outline-none"
                          />
                        </div>
                      </div>

                      <InteractiveColorBox
                        key={activeControl.key}
                        colorHex={/^#[0-9A-Fa-f]{6}$/.test(activeHex) ? activeHex : DEFAULT_THEME_COLORS[activeControl.key]}
                        onChangeHex={(hex) =>
                          setSettingsForm((prev) => ({
                            ...prev,
                            [activeControl.key]: hex,
                            ...(activeControl.key === 'buttonBgColor' ? { primaryColor: hex } : {})
                          }))
                        }
                      />
                    </div>

                    {/* Live Visual Preview per Selected Section */}
                    <div
                      data-theme-exempt="true"
                      className="theme-exempt lg:col-span-5 bg-white rounded-2xl border-2 border-slate-200 p-3.5 space-y-3 shadow-xs"
                    >
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                        <span className="text-xs font-black text-slate-900">
                          معاينة حيّة ({currentSection.shortTitle || currentSection.title})
                        </span>
                        <span className="text-[10px] font-bold text-slate-500">
                          تتحدث لحظياً مع المربع
                        </span>
                      </div>

                      {activeColorSection === 'storefront_layout' && (
                        <div className="rounded-2xl overflow-hidden border" style={{ backgroundColor: settingsForm.storeBgColor, borderColor: settingsForm.borderColor }}>
                          <div className="px-3 py-2 flex items-center justify-between text-[11px] font-black" style={{ background: `linear-gradient(to right, ${settingsForm.headerBgColor}, ${settingsForm.secondaryColor}, ${settingsForm.headerBgColor})`, color: settingsForm.headerTextColor }}>
                            <span>☰ القائمة</span>
                            <span>{settingsForm.storeName || 'شركة تجهيز المواليد'}</span>
                            <span>🛒 2</span>
                          </div>
                          <div className="px-2 py-1 text-[10px] font-bold text-center" style={{ backgroundColor: settingsForm.announcementBgColor, color: settingsForm.announcementTextColor }}>
                            ✨ {settingsForm.announcementText?.slice(0, 36) || 'شحن مجاني للطلبات'}
                          </div>
                          <div className="px-3 py-1.5 text-[10px] font-bold flex items-center gap-3 border-b" style={{ backgroundColor: settingsForm.subHeaderBgColor, color: settingsForm.subHeaderTextColor, borderColor: settingsForm.borderColor }}>
                            <span>الرئيسية</span><span>الأقسام</span><span>المفضلة</span>
                          </div>
                          <div className="p-3">
                            <div className="rounded-xl p-3 border space-y-2" style={{ backgroundColor: settingsForm.cardBgColor, borderColor: settingsForm.borderColor }}>
                              <div className="text-xs font-black" style={{ color: settingsForm.textPrimaryColor }}>عنوان رئيسي للمحتوى العام</div>
                              <div className="text-[10px]" style={{ color: settingsForm.textSecondaryColor }}>نص فرعي وتوضيحي للمتجر</div>
                              <div className="rounded-lg px-2.5 py-1.5 text-[10px]" style={{ backgroundColor: settingsForm.surfaceAltBgColor, color: settingsForm.textSecondaryColor }}>حقل بحث أو مربع فرعي</div>
                              <div className="flex items-center justify-between pt-1">
                                <span className="text-[11px] font-black" style={{ color: settingsForm.accentColor }}>#تمييز ورابط</span>
                                <span className="px-3 py-1 rounded-lg text-[10px] font-black" style={{ backgroundColor: settingsForm.buttonBgColor, color: settingsForm.buttonTextColor }}>زر عام</span>
                              </div>
                            </div>
                          </div>
                          <div className="px-3 py-1.5 text-[10px] font-bold text-center border-t" style={{ backgroundColor: settingsForm.footerBgColor, color: settingsForm.footerTextColor, borderColor: settingsForm.borderColor }}>الشريط السفلي للمتجر (Footer)</div>
                          <div className="px-3 py-1.5 text-[10px] font-black flex justify-around" style={{ backgroundColor: settingsForm.mobileNavBgColor, color: settingsForm.mobileNavTextColor }}>
                            <span>الرئيسية</span><span>الأقسام</span><span>السلة</span><span>حسابي</span>
                          </div>
                        </div>
                      )}

                      {activeColorSection === 'hero_categories' && (
                        <div className="rounded-2xl p-3 space-y-3 border" style={{ backgroundColor: settingsForm.heroSectionBgColor, borderColor: settingsForm.categoryCardBorderColor }}>
                          <div className="rounded-2xl p-3.5 bg-slate-900 text-white space-y-2">
                            <span className="inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full" style={{ backgroundColor: settingsForm.heroBadgeBgColor, color: settingsForm.heroBadgeTextColor }}>تشكيلة المواليد</span>
                            <div className="text-xs font-black text-white">أرقى أطقم الاستقبال الملكية</div>
                            <div className="flex items-center justify-between pt-1">
                              <span className="text-[10px] font-bold px-3 py-1 rounded-xl" style={{ backgroundColor: settingsForm.heroBtnBgColor, color: settingsForm.heroBtnTextColor }}>تسوقي الآن ←</span>
                              <div className="flex gap-1">
                                <span className="w-5 h-1.5 rounded-full" style={{ backgroundColor: settingsForm.heroDotActiveColor }} />
                                <span className="w-1.5 h-1.5 rounded-full bg-white/60" />
                              </div>
                            </div>
                          </div>
                          <div className="text-center space-y-1">
                            <div className="text-xs font-black" style={{ color: settingsForm.categoryTitleColor }}>الأقسام الرئيسية</div>
                            <div className="w-10 h-1 mx-auto rounded-full" style={{ backgroundColor: settingsForm.categoryUnderlineColor }} />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {['أطقم استقبال', 'مهادات'].map((cat) => (
                              <div key={cat} className="rounded-xl p-2 bg-white border-2 text-center space-y-1" style={{ borderColor: settingsForm.categoryCardBorderColor }}>
                                <div className="h-8 rounded-lg bg-slate-100" />
                                <span className="text-[10px] font-bold block" style={{ color: settingsForm.categoryTitleColor }}>{cat}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {activeColorSection === 'stories' && (
                        <div className="space-y-3">
                          <div className="flex items-center justify-center gap-4 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                            {['أطقم ملكية', 'مهادات'].map((lbl) => (
                              <div key={lbl} className="flex flex-col items-center gap-1">
                                <div className="w-12 h-12 rounded-full p-0.5" style={{ background: `linear-gradient(135deg, ${settingsForm.storyRingColor}, ${settingsForm.storyRingSecondaryColor})` }}>
                                  <div className="w-full h-full rounded-full bg-slate-200 border-2 border-white" />
                                </div>
                                <span className="text-[10px] font-bold" style={{ color: settingsForm.storyLabelColor }}>{lbl}</span>
                              </div>
                            ))}
                          </div>
                          <div className="rounded-2xl p-3.5 text-white space-y-3 border border-slate-700" style={{ backgroundColor: settingsForm.storyModalBgColor }}>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-black text-white">شركة تجهيز المواليد</span>
                              <span className="text-[9px] font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: settingsForm.storyBadgeBgColor, color: settingsForm.storyBadgeTextColor }}>Story</span>
                            </div>
                            <div className="text-center space-y-1 py-2">
                              <div className="text-xs font-black text-white">بكج روز بيبي الفاخر</div>
                              <div className="text-xs font-black" style={{ color: settingsForm.storyPriceTextColor }}>249 ر.س</div>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <span className="py-1.5 rounded-xl text-[10px] font-black text-center" style={{ backgroundColor: settingsForm.storyCartBtnBgColor, color: settingsForm.storyCartBtnTextColor }}>أضيفي للسلة</span>
                              <span className="py-1.5 rounded-xl text-[10px] font-black text-center" style={{ backgroundColor: settingsForm.storyShopBtnBgColor, color: settingsForm.storyShopBtnTextColor }}>تسوقي القسم</span>
                            </div>
                          </div>
                        </div>
                      )}

                      {activeColorSection === 'product_cards' && (
                        <div className="rounded-2xl p-3 border space-y-2.5 max-w-[230px] mx-auto" style={{ backgroundColor: settingsForm.productCardBgColor, borderColor: settingsForm.productCardBorderColor }}>
                          <div className="h-20 rounded-xl bg-slate-100 relative flex items-center justify-center">
                            <span className="text-[10px] text-slate-500 font-bold">صورة المنتج</span>
                            <span className="absolute top-2 right-2 text-xs font-black" style={{ color: settingsForm.productCardFavColor }}>♥</span>
                          </div>
                          <div className="text-xs font-black text-center truncate" style={{ color: settingsForm.productCardTitleColor }}>طقم استقبال ملكي 7 قطع</div>
                          <div className="flex items-center justify-center gap-0.5 text-xs">
                            <span style={{ color: settingsForm.productCardStarColor }}>★★★★</span>
                            <span style={{ color: settingsForm.productCardStarEmptyColor }}>★</span>
                          </div>
                          <div className="text-center">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: settingsForm.productCardTagBgColor, color: settingsForm.productCardTagTextColor }}>تطريز الاسم مجاناً</span>
                          </div>
                          <div className="text-center text-sm font-black" style={{ color: settingsForm.productCardPriceColor }}>249 ر.س</div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <span className="py-1.5 rounded-xl text-[10px] font-black text-center" style={{ backgroundColor: settingsForm.productCardBtnBgColor, color: settingsForm.productCardBtnTextColor }}>أضف للسلة</span>
                            <span className="py-1.5 rounded-xl text-[10px] font-black text-center" style={{ backgroundColor: settingsForm.productCardAddedBgColor, color: settingsForm.productCardBtnTextColor }}>تمت الإضافة</span>
                          </div>
                        </div>
                      )}

                      {activeColorSection === 'product_inner' && (
                        <div className="rounded-2xl p-3 border space-y-2.5" style={{ backgroundColor: settingsForm.productInnerBgColor, borderColor: settingsForm.productInnerBorderColor }}>
                          <div className="text-xs font-black" style={{ color: settingsForm.productInnerTitleColor }}>طقم استقبال روز بيبي (من الداخل)</div>
                          <div className="text-[10px]" style={{ color: settingsForm.productInnerDescColor }}>وصف المنتج ومواصفات القطن 100%</div>
                          <div className="flex items-center gap-1 text-xs" style={{ color: settingsForm.productInnerStarColor }}>★★★★★</div>
                          <div className="p-2 rounded-xl border flex items-center justify-between" style={{ backgroundColor: settingsForm.productInnerPriceBoxBgColor, borderColor: settingsForm.productInnerBorderColor }}>
                            <span className="text-sm font-black" style={{ color: settingsForm.productInnerPriceColor }}>249 ر.س</span>
                            <span className="text-[9px] font-bold px-2 py-0.5 rounded-lg border" style={{ backgroundColor: settingsForm.productInnerTaxBgColor, color: settingsForm.productInnerTaxTextColor }}>شامل الضريبة</span>
                          </div>
                          <div className="p-2 rounded-xl border flex items-center justify-between" style={{ backgroundColor: settingsForm.embroideryBoxBgColor, borderColor: settingsForm.embroideryBoxBorderColor }}>
                            <span className="text-[10px] font-bold" style={{ color: settingsForm.embroideryAccentColor }}>تطريز اسم المولود مجاناً</span>
                            <span className="px-2 py-0.5 rounded-md text-[9px] font-bold text-white" style={{ backgroundColor: settingsForm.embroideryAccentColor }}>عربي</span>
                          </div>
                          <div className="flex gap-1.5">
                            <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold" style={{ backgroundColor: settingsForm.productInnerOptionSelectedBgColor, color: settingsForm.productInnerOptionSelectedTextColor }}>مقاس مختار</span>
                            <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold flex-1 text-center" style={{ backgroundColor: settingsForm.productInnerAddCartBgColor, color: settingsForm.productInnerAddCartTextColor }}>إضافة للسلة</span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <span className="py-1.5 rounded-xl text-[10px] font-bold text-center" style={{ backgroundColor: settingsForm.instantBuyBtnBgColor, color: settingsForm.instantBuyBtnTextColor }}>شراء فوري الآن</span>
                            <span className="py-1.5 rounded-xl text-[10px] font-bold text-center border" style={{ backgroundColor: settingsForm.whatsappBtnBgColor, color: settingsForm.whatsappBtnTextColor, borderColor: settingsForm.whatsappBtnBorderColor }}>واتساب سريع</span>
                          </div>
                          <div className="p-2 rounded-xl text-center text-[10px] font-bold" style={{ backgroundColor: settingsForm.productInnerTrustBgColor, color: settingsForm.productInnerTrustTextColor }}>
                            شحن سريع • قطن أصلي 100% • استرجاع ميسر
                          </div>
                        </div>
                      )}

                      {activeColorSection === 'discounts_coupons' && (
                        <div className="space-y-2.5 p-2.5 rounded-2xl bg-slate-50 border border-slate-200">
                          <div className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-slate-200">
                            <span className="text-xs font-bold line-through" style={{ color: settingsForm.oldPriceTextColor }}>320 ر.س</span>
                            <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full" style={{ backgroundColor: settingsForm.discountBadgeBgColor, color: settingsForm.discountBadgeTextColor }}>وفر 22%</span>
                          </div>
                          <div className="p-2.5 rounded-xl space-y-1.5" style={{ backgroundColor: settingsForm.freeShippingBoxBgColor }}>
                            <div className="text-[10px] font-bold" style={{ color: settingsForm.freeShippingBarFillColor }}>التقدم نحو الشحن المجاني (75%)</div>
                            <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: settingsForm.freeShippingBarBgColor }}>
                              <div className="w-3/4 h-full rounded-full" style={{ backgroundColor: settingsForm.freeShippingBarFillColor }} />
                            </div>
                          </div>
                          <div className="flex gap-1.5">
                            <div className="flex-1 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-[10px] font-mono font-bold text-slate-600">FIRST10</div>
                            <span className="px-3 py-1.5 rounded-xl text-[10px] font-black" style={{ backgroundColor: settingsForm.couponBtnBgColor, color: settingsForm.couponBtnTextColor }}>تطبيق</span>
                          </div>
                          <div className="p-2 rounded-xl text-[10px] font-bold text-center" style={{ backgroundColor: settingsForm.couponAppliedBgColor, color: settingsForm.couponAppliedTextColor }}>
                            ✓ تم تفعيل الكوبون خصم 10%
                          </div>
                        </div>
                      )}

                      {activeColorSection === 'reviews_section' && (
                        <div className="space-y-2.5">
                          <div className="text-center">
                            <span className="inline-block px-4 py-1.5 rounded-full text-[10px] font-black" style={{ backgroundColor: settingsForm.reviewsAddBtnBgColor, color: settingsForm.reviewsAddBtnTextColor }}>أضف تقييمك وتجربتك ⭐</span>
                          </div>
                          <div className="rounded-2xl p-3 border space-y-2" style={{ backgroundColor: settingsForm.reviewCardBgColor, borderColor: settingsForm.reviewCardBorderColor }}>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-black" style={{ backgroundColor: settingsForm.reviewAvatarBgColor, color: settingsForm.reviewAvatarTextColor }}>ن</span>
                                <div>
                                  <div className="text-xs font-black" style={{ color: settingsForm.reviewAuthorColor }}>نورة الشمري</div>
                                  <div className="text-[9px]" style={{ color: settingsForm.reviewDateColor }}>الرياض • منذ يومين</div>
                                </div>
                              </div>
                              <span className="text-xs" style={{ color: settingsForm.reviewStarColor }}>★★★★★</span>
                            </div>
                            <p className="text-[10px] leading-relaxed" style={{ color: settingsForm.reviewTextColor }}>"الخامة جداً ناعمة والتطريز بالاسم فخم والتوصيل سريع جداً."</p>
                            <div className="pt-1.5 border-t flex justify-between text-[10px] font-bold" style={{ borderColor: settingsForm.reviewCardBorderColor }}>
                              <span style={{ color: settingsForm.reviewProductLinkColor }}>عرض المنتج المرتبط ←</span>
                              <span style={{ color: settingsForm.reviewProductLinkColor }}>قراءة المزيد...</span>
                            </div>
                          </div>
                          <div className="rounded-xl p-2 border border-slate-200 text-[10px] text-center" style={{ backgroundColor: settingsForm.reviewModalBgColor, color: settingsForm.reviewModalTextColor }}>
                            معاينة خلفية ونص نافذة قراءة/كتابة التعليق
                          </div>
                        </div>
                      )}

                      {activeColorSection === 'cart_drawer_checkout' && (
                        <div className="grid grid-cols-12 gap-2">
                          <div className="col-span-5 rounded-xl border border-slate-200 overflow-hidden flex flex-col justify-between" style={{ backgroundColor: settingsForm.sidebarBgColor, color: settingsForm.sidebarTextColor }}>
                            <div className="p-2 text-[10px] font-bold space-y-1">
                              <div className="opacity-60 text-[9px]">القائمة الجانبية</div>
                              <div>• الرئيسية</div>
                              <div>• أطقم المواليد</div>
                            </div>
                            <div className="p-2 text-[9px] font-bold border-t border-slate-200" style={{ backgroundColor: settingsForm.sidebarFooterBgColor }}>تذييل الجانبية</div>
                          </div>
                          <div className="col-span-7 rounded-xl border border-slate-200 p-2.5 space-y-2" style={{ backgroundColor: settingsForm.cartBgColor, color: settingsForm.cartTextColor }}>
                            <div className="text-xs font-black">ملخص السلة والدفع</div>
                            <div className="flex justify-between text-[11px] font-black">
                              <span>الإجمالي:</span>
                              <span style={{ color: settingsForm.cartAccentColor }}>249 ر.س</span>
                            </div>
                            <div className="py-1.5 rounded-lg text-[10px] font-black text-center" style={{ backgroundColor: settingsForm.checkoutBtnBgColor, color: settingsForm.checkoutBtnTextColor }}>تأكيد الطلب والدفع</div>
                            <div className="py-1.5 rounded-lg text-[10px] font-black text-center" style={{ backgroundColor: settingsForm.checkoutWhatsappBgColor, color: settingsForm.checkoutWhatsappTextColor }}>إرسال الفاتورة واتساب</div>
                          </div>
                        </div>
                      )}

                      {activeColorSection === 'auth' && (
                        <div className="rounded-2xl p-4 border" style={{ backgroundColor: settingsForm.authPageBgColor, borderColor: settingsForm.borderColor }}>
                          <div className="rounded-2xl p-4 space-y-2.5 shadow-sm border" style={{ backgroundColor: settingsForm.authCardBgColor, borderColor: settingsForm.borderColor }}>
                            <div className="text-sm font-black text-center" style={{ color: settingsForm.authTextColor }}>تسجيل الدخول</div>
                            <div className="text-[10px] text-center" style={{ color: settingsForm.authSubTextColor }}>أدخلي بريدك أو رقم الجوال للمتابعة</div>
                            <div className="rounded-xl px-3 py-2 text-[11px] font-bold border" style={{ backgroundColor: settingsForm.authInputBgColor, color: settingsForm.authTextColor, borderColor: settingsForm.borderColor }}>sarah@gmail.com</div>
                            <div className="rounded-xl py-2.5 text-center text-xs font-black" style={{ backgroundColor: settingsForm.authButtonBgColor, color: settingsForm.authButtonTextColor }}>دخول آمن</div>
                            <div className="text-[10px] font-bold text-center" style={{ color: settingsForm.authLinkColor }}>نسيت كلمة المرور / تسجيل عميل</div>
                          </div>
                        </div>
                      )}

                      {activeColorSection === 'admin' && (
                        <div className="rounded-2xl p-3 space-y-2.5 border" style={{ backgroundColor: settingsForm.adminBgColor, borderColor: settingsForm.adminBorderColor }}>
                          <div className="rounded-xl p-2 text-white text-[10px] font-black" style={{ backgroundColor: settingsForm.adminModalHeaderBgColor }}>ترويسة نوافذ الإدارة المنبثقة</div>
                          <div className="rounded-xl p-2.5 border flex items-center justify-between" style={{ backgroundColor: settingsForm.adminCardBgColor, borderColor: settingsForm.adminBorderColor }}>
                            <div>
                              <div className="text-xs font-black" style={{ color: settingsForm.adminTextColor }}>لوحة إدارة المتجر</div>
                              <div className="text-[10px]" style={{ color: settingsForm.adminSubTextColor }}>تحكم شامل بالألوان</div>
                            </div>
                            <span className="px-2.5 py-1 rounded-lg text-[10px] font-black" style={{ backgroundColor: settingsForm.adminAccentColor, color: settingsForm.adminAccentTextColor }}>تبويب نشط</span>
                          </div>
                          <div className="rounded-xl p-2.5 border space-y-2" style={{ backgroundColor: settingsForm.adminCardBgColor, borderColor: settingsForm.adminBorderColor }}>
                            <div className="rounded-lg px-2.5 py-1.5 text-[10px] border" style={{ backgroundColor: settingsForm.adminInputBgColor, color: settingsForm.adminTextColor, borderColor: settingsForm.adminBorderColor }}>حقل البحث أو التعديل...</div>
                            <div className="flex gap-1.5 justify-end">
                              <span className="px-2 py-1 rounded-lg text-[9px] font-black text-white" style={{ backgroundColor: settingsForm.adminSecondaryBtnBgColor }}>إجراء مساعد</span>
                              <span className="px-2 py-1 rounded-lg text-[9px] font-black text-white" style={{ backgroundColor: settingsForm.adminSuccessBtnBgColor }}>اعتماد وتفعيل</span>
                              <span className="px-2.5 py-1 rounded-lg text-[9px] font-black" style={{ backgroundColor: settingsForm.adminAccentColor, color: settingsForm.adminAccentTextColor }}>حفظ</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            <div>
              <label className="block font-bold text-slate-700 text-xs mb-1.5">شريط الإعلانات أعلى المتجر (Announcement Bar)</label>
              <input
                type="text"
                maxLength={200}
                value={settingsForm.announcementText}
                onChange={(e) => setSettingsForm({ ...settingsForm, announcementText: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs font-bold outline-none focus:border-brand-500 focus:bg-white"
              />
            </div>

            {/* Footer, Contact & Social Media Customization */}
            <div className="bg-pink-50/40 border border-pink-200/80 rounded-3xl p-5 space-y-5">
              <div>
                <h4 className="text-sm font-black text-slate-900">تخصيص تذييل الصفحة وبيانات التواصل والشبكات الاجتماعية</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  أي حقل تقوم بتعبئته سيظهر تلقائياً في أسفل المتجر، وأي حقل تتركه فارغاً سيختفي تماماً.
                </p>
              </div>

              {/* Contact Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 text-[11px] mb-1">رقم الهاتف المعروض</label>
                  <input
                    type="text"
                    maxLength={30}
                    dir="ltr"
                    placeholder="+966 50 000 0000"
                    value={settingsForm.displayPhoneNumber || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, displayPhoneNumber: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-bold outline-none focus:border-brand-500 text-left"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 text-[11px] mb-1">رقم الواتساب (دولي بدون +)</label>
                  <input
                    type="text"
                    maxLength={20}
                    dir="ltr"
                    placeholder="966500000000"
                    value={settingsForm.whatsappNumber || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value.replace(/[^0-9]/g, '') })}
                    className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-mono font-bold outline-none focus:border-brand-500 text-left"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 text-[11px] mb-1">البريد الإلكتروني</label>
                  <input
                    type="email"
                    maxLength={100}
                    dir="ltr"
                    placeholder="info@example.com"
                    value={settingsForm.contactEmail || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, contactEmail: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-bold outline-none focus:border-brand-500 text-left"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 text-[11px] mb-1">الموقع / المدينة</label>
                  <input
                    type="text"
                    maxLength={120}
                    placeholder="مثال: الرياض - المملكة العربية السعودية"
                    value={settingsForm.storeLocation || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, storeLocation: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-bold outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              {/* Social Links */}
              <div className="space-y-2">
                <p className="text-xs font-black text-slate-800">روابط التواصل الاجتماعي (تظهر أيقونتها عند تعبئة الرابط فقط):</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block font-bold text-slate-700 text-[11px] mb-1">رابط إنستغرام (Instagram)</label>
                    <input
                      type="url"
                      maxLength={200}
                      dir="ltr"
                      placeholder="https://instagram.com/..."
                      value={settingsForm.instagramUrl || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, instagramUrl: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-bold outline-none focus:border-brand-500 text-left"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 text-[11px] mb-1">رابط تيك توك (TikTok)</label>
                    <input
                      type="url"
                      maxLength={200}
                      dir="ltr"
                      placeholder="https://tiktok.com/@..."
                      value={settingsForm.tiktokUrl || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, tiktokUrl: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-bold outline-none focus:border-brand-500 text-left"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 text-[11px] mb-1">رابط سناب شات (Snapchat)</label>
                    <input
                      type="url"
                      maxLength={200}
                      dir="ltr"
                      placeholder="https://snapchat.com/add/..."
                      value={settingsForm.snapchatUrl || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, snapchatUrl: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-bold outline-none focus:border-brand-500 text-left"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 text-[11px] mb-1">رابط تويتر / إكس (Twitter / X)</label>
                    <input
                      type="url"
                      maxLength={200}
                      dir="ltr"
                      placeholder="https://x.com/..."
                      value={settingsForm.twitterUrl || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, twitterUrl: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-bold outline-none focus:border-brand-500 text-left"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 text-[11px] mb-1">رابط فيسبوك (Facebook)</label>
                    <input
                      type="url"
                      maxLength={200}
                      dir="ltr"
                      placeholder="https://facebook.com/..."
                      value={settingsForm.facebookUrl || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, facebookUrl: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-bold outline-none focus:border-brand-500 text-left"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 text-[11px] mb-1">رابط يوتيوب (YouTube)</label>
                    <input
                      type="url"
                      maxLength={200}
                      dir="ltr"
                      placeholder="https://youtube.com/@..."
                      value={settingsForm.youtubeUrl || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, youtubeUrl: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-bold outline-none focus:border-brand-500 text-left"
                    />
                  </div>
                </div>
              </div>

              {/* Trust Badge, Legal & Footer Sections */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-1">
                <div>
                  <label className="block font-bold text-slate-700 text-[11px] mb-1">عبارة التوثيق (اختياري)</label>
                  <input
                    type="text"
                    maxLength={120}
                    placeholder="اتركه فارغاً لإخفائه"
                    value={settingsForm.footerTrustBadgeText || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, footerTrustBadgeText: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-bold outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 text-[11px] mb-1">الرقم الضريبي (اختياري)</label>
                  <input
                    type="text"
                    maxLength={50}
                    dir="ltr"
                    placeholder="اتركه فارغاً لإخفائه"
                    value={settingsForm.taxNumber || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, taxNumber: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-mono font-bold outline-none focus:border-brand-500 text-left"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 text-[11px] mb-1">السجل التجاري (اختياري)</label>
                  <input
                    type="text"
                    maxLength={50}
                    dir="ltr"
                    placeholder="اتركه فارغاً لإخفائه"
                    value={settingsForm.commercialRegister || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, commercialRegister: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-mono font-bold outline-none focus:border-brand-500 text-left"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 text-[11px] mb-1">عبارة قسم التعليقات (مثل: أكثر من 1500+ ...)</label>
                  <input
                    type="text"
                    maxLength={250}
                    placeholder="اتركه فارغاً لإخفائه"
                    value={settingsForm.testimonialsSubtitle ?? ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, testimonialsSubtitle: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-bold outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer bg-white px-3.5 py-2 rounded-xl border border-slate-200">
                  <input
                    type="checkbox"
                    checked={Boolean(settingsForm.showFooterImportantLinks)}
                    onChange={(e) => setSettingsForm({ ...settingsForm, showFooterImportantLinks: e.target.checked })}
                    className="rounded accent-[#DF7E93]"
                  />
                  <span>إظهار قسم "روابط مهمة" في التذييل</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer bg-white px-3.5 py-2 rounded-xl border border-slate-200">
                  <input
                    type="checkbox"
                    checked={Boolean(settingsForm.showFooterPaymentMethods)}
                    onChange={(e) => setSettingsForm({ ...settingsForm, showFooterPaymentMethods: e.target.checked })}
                    className="rounded accent-[#DF7E93]"
                  />
                  <span>إظهار شعارات طرق الدفع في التذييل</span>
                </label>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                type="submit"
                className="bg-[#DF7E93] hover:bg-[#D46B82] text-white font-bold px-7 py-3 rounded-2xl text-xs flex items-center gap-2 shadow-md shadow-pink-200/50 transition-all hover:scale-105 active:scale-95"
              >
                <Check className="w-4 h-4" />
                <span>حفظ تعديلات الهوية والألوان</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ======================================================== */}
      {/* TAB 5: 🏷️ DISCOUNTS & SHIPPING (الشحن والكوبونات المتعددة والعروض) */}
      {/* ======================================================== */}
      {isAllowedSettings && activeTab === 'discounts' && (
        <div className="space-y-6 animate-fadeIn">
          {/* 1. Multi-Coupon Creator & Editor */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <Tag className="w-5 h-5 text-brand-600" />
                  <span>إدارة الكوبونات والعروض الترويجية المتعددة</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  أضف عدداً غير محدود من الكوبونات بالاسم والمفعول والشروط التي تناسب حملاتك (خصم حتى 100%، مبلغ ثابت، توصيل مجاني، حد أدنى، تاريخ انتهاء).
                </p>
              </div>
              {editingCouponCode && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCouponCode(null);
                    setCouponDraft(emptyCouponDraft);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold self-start sm:self-auto"
                >
                  إلغاء التعديل وإضافة جديد
                </button>
              )}
            </div>

            {/* Coupon Form */}
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Custom Coupon Code */}
                <div className="space-y-2">
                  <label className="block font-bold text-slate-800 text-xs">
                    اسم / كود الكوبون (يختاره الأدمن) *
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={30}
                      dir="ltr"
                      placeholder="مثال: VIP100 أو FREESHIP"
                      value={couponDraft.code}
                      onChange={(e) => setCouponDraft({ ...couponDraft, code: e.target.value.toUpperCase().replace(/\s+/g, '') })}
                      className="flex-1 bg-white border border-slate-200 rounded-xl p-2.5 text-sm font-black font-mono tracking-wider text-slate-900 outline-none focus:border-brand-500 uppercase"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const randomCode = `ANGEL${Math.floor(100 + Math.random() * 900)}`;
                        setCouponDraft({ ...couponDraft, code: randomCode });
                      }}
                      className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-bold shrink-0"
                    >
                      توليد عشوائي
                    </button>
                  </div>
                </div>

                {/* Coupon Type / Action */}
                <div className="space-y-2">
                  <label className="block font-bold text-slate-800 text-xs">
                    نوع ومفعول الكوبون *
                  </label>
                  <select
                    value={couponDraft.type}
                    onChange={(e) => setCouponDraft({ ...couponDraft, type: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-900 outline-none focus:border-brand-500"
                  >
                    <option value="percentage">خصم نسبة مئوية (1% إلى 100%)</option>
                    <option value="fixed">خصم مبلغ مالي ثابت (ر.س)</option>
                    <option value="free_shipping">توصيل / شحن مجاني بالكامل</option>
                    <option value="percentage_and_free_shipping">خصم نسبة مئوية (%) + توصيل مجاني</option>
                    <option value="fixed_and_free_shipping">خصم مبلغ ثابت (ر.س) + توصيل مجاني</option>
                  </select>
                </div>
              </div>

              {/* Dynamic Value Row based on Coupon Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {(couponDraft.type === 'percentage' || couponDraft.type === 'percentage_and_free_shipping') && (
                  <div className="space-y-2 sm:col-span-2">
                    <label className="block font-bold text-slate-800 text-xs">
                      نسبة الخصم المئوية (1% إلى 100%)
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative w-28">
                        <input
                          type="number"
                          min="1"
                          max="100"
                          value={couponDraft.discountPercent}
                          onChange={(e) => setCouponDraft({ ...couponDraft, discountPercent: Math.min(100, Math.max(1, Number(e.target.value) || 1)) })}
                          className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-sm font-black text-slate-900 outline-none focus:border-brand-500 text-center"
                        />
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">%</span>
                      </div>
                      {[10, 20, 30, 50, 100].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setCouponDraft({ ...couponDraft, discountPercent: pct })}
                          className={`px-3 py-2 rounded-xl text-xs font-black border transition-all ${
                            Number(couponDraft.discountPercent) === pct
                              ? 'bg-[#DF7E93] text-white border-[#DF7E93]'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {pct === 100 ? '100% مجاني' : `${pct}%`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {(couponDraft.type === 'fixed' || couponDraft.type === 'fixed_and_free_shipping') && (
                  <div className="space-y-2">
                    <label className="block font-bold text-slate-800 text-xs">
                      مبلغ الخصم الثابت (ر.س)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="1"
                        value={couponDraft.fixedAmount}
                        onChange={(e) => setCouponDraft({ ...couponDraft, fixedAmount: Math.max(0, Number(e.target.value) || 0) })}
                        className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-sm font-black text-slate-900 outline-none focus:border-brand-500"
                      />
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">ر.س</span>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <label className="block font-bold text-slate-800 text-xs">
                    الحد الأدنى للطلب (0 = بدون حد)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={couponDraft.minOrder}
                    onChange={(e) => setCouponDraft({ ...couponDraft, minOrder: Math.max(0, Number(e.target.value) || 0) })}
                    className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-black text-slate-900 outline-none focus:border-brand-500"
                  />
                </div>

                {(couponDraft.type === 'percentage' || couponDraft.type === 'percentage_and_free_shipping') && (
                  <div className="space-y-2">
                    <label className="block font-bold text-slate-800 text-xs">
                      سقف الخصم الأقصى بالريال (0 = مفتوح)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={couponDraft.maxDiscount}
                      onChange={(e) => setCouponDraft({ ...couponDraft, maxDiscount: Math.max(0, Number(e.target.value) || 0) })}
                      className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-black text-slate-900 outline-none focus:border-brand-500"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <label className="block font-bold text-slate-800 text-xs">
                    الحد الأقصى لعدد الاستخدامات (0 = غير محدود)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={couponDraft.usageLimit}
                    onChange={(e) => setCouponDraft({ ...couponDraft, usageLimit: Math.max(0, Number(e.target.value) || 0) })}
                    className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-black text-slate-900 outline-none focus:border-brand-500"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block font-bold text-slate-800 text-xs">
                    تاريخ انتهاء الصلاحية (اختياري)
                  </label>
                  <input
                    type="date"
                    dir="ltr"
                    value={couponDraft.expiresAt}
                    onChange={(e) => setCouponDraft({ ...couponDraft, expiresAt: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-900 outline-none focus:border-brand-500"
                  />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <label className="block font-bold text-slate-800 text-xs">
                    وصف أو ملاحظة العرض (اختياري)
                  </label>
                  <input
                    type="text"
                    maxLength={150}
                    placeholder="مثال: عرض نهاية الأسبوع أو كوبون التوصيل المجاني"
                    value={couponDraft.description}
                    onChange={(e) => setCouponDraft({ ...couponDraft, description: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-900 outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              {/* Extra Toggles + Submit Button */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={couponDraft.isActive !== false}
                      onChange={(e) => setCouponDraft({ ...couponDraft, isActive: e.target.checked })}
                      className="w-4 h-4 accent-[#DF7E93]"
                    />
                    <span>تفعيل الكوبون فوراً</span>
                  </label>

                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(couponDraft.firstOrderOnly)}
                      onChange={(e) => setCouponDraft({ ...couponDraft, firstOrderOnly: e.target.checked })}
                      className="w-4 h-4 accent-[#DF7E93]"
                    />
                    <span>متاح للطلب الأول للعميل فقط</span>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handleSaveCoupon}
                  className="bg-[#DF7E93] hover:bg-[#D46B82] text-white font-black px-6 py-2.5 rounded-xl text-xs flex items-center gap-2 shadow-sm transition-all active:scale-95"
                >
                  {editingCouponCode ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  <span>{editingCouponCode ? 'حفظ تعديلات الكوبون' : 'إضافة الكوبون للمتجر'}</span>
                </button>
              </div>
            </div>

            {/* Active / Configured Coupons List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-black text-slate-900 text-sm">
                  الكوبونات المضافة حالياً ({Array.isArray(settingsForm.coupons) ? settingsForm.coupons.length : 0})
                </h4>
              </div>

              {!Array.isArray(settingsForm.coupons) || settingsForm.coupons.length === 0 ? (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-center text-xs font-bold text-slate-500">
                  لا توجد كوبونات مضافة حالياً. أضف أول كوبون من النموذج أعلاه!
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {settingsForm.coupons.map((cpn) => {
                    const isExpired = Boolean(cpn.expiresAt && new Date(`${cpn.expiresAt}T23:59:59`).getTime() < Date.now());
                    return (
                      <div
                        key={cpn.code}
                        className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-sm font-black bg-white border border-slate-300 text-slate-900 px-3 py-1 rounded-xl" dir="ltr">
                                {cpn.code}
                              </span>
                              <span className="text-xs font-black bg-pink-100 text-[#DF7E93] px-2.5 py-1 rounded-lg">
                                {formatCouponBenefitLabel(cpn)}
                              </span>
                            </div>

                            <span
                              className={`text-[10px] font-black px-2.5 py-1 rounded-full ${
                                isExpired
                                  ? 'bg-rose-100 text-rose-700'
                                  : cpn.isActive !== false
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {isExpired ? 'منتهي' : cpn.isActive !== false ? 'فعّال ✓' : 'متوقف'}
                            </span>
                          </div>

                          {cpn.description && (
                            <p className="text-[11px] text-slate-600 font-medium">{cpn.description}</p>
                          )}

                          <div className="flex flex-wrap gap-1.5 text-[10px] font-bold text-slate-600">
                            {cpn.minOrder > 0 && (
                              <span className="bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                                حد أدنى: {cpn.minOrder} ر.س
                              </span>
                            )}
                            {cpn.maxDiscount > 0 && (
                              <span className="bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                                سقف الخصم: {cpn.maxDiscount} ر.س
                              </span>
                            )}
                            {cpn.usageLimit > 0 ? (
                              <span className="bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                                الاستخدام: {cpn.usageCount || 0} / {cpn.usageLimit}
                              </span>
                            ) : (
                              <span className="bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                                استخدم {cpn.usageCount || 0} مرة (غير محدود)
                              </span>
                            )}
                            {cpn.expiresAt && (
                              <span className="bg-white border border-slate-200 px-2 py-0.5 rounded-md" dir="ltr">
                                ينتهي: {cpn.expiresAt}
                              </span>
                            )}
                            {cpn.firstOrderOnly && (
                              <span className="bg-amber-50 border border-amber-200 text-amber-800 px-2 py-0.5 rounded-md">
                                للطلب الأول فقط
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                          <button
                            type="button"
                            onClick={() => handleToggleCouponActive(cpn.code)}
                            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all ${
                              cpn.isActive !== false
                                ? 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                                : 'bg-emerald-600 text-white hover:bg-emerald-700'
                            }`}
                          >
                            {cpn.isActive !== false ? 'إيقاف' : 'تفعيل'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEditCoupon(cpn)}
                            className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold"
                          >
                            تعديل
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCoupon(cpn.code)}
                            className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 text-[11px] font-bold"
                          >
                            حذف
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 2. General Store Shipping Rules */}
          <form onSubmit={handleSaveSettings} className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-slate-900">إعدادات الشحن العام للمتجر</h3>
                <p className="text-xs text-slate-500">تفعيل أو إطفاء الشحن الافتراضي المسبق (25 ر.س)، أو إخفاؤه حتى موافقة الأدمن وتحديده بعد الطلب.</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  const nextEnabled = !settingsForm.autoShippingEnabled;
                  const updated = { ...settingsForm, autoShippingEnabled: nextEnabled };
                  setSettingsForm(updated);
                  if (typeof onUpdateSettings === 'function') {
                    onUpdateSettings(updated);
                    showToast(
                      nextEnabled
                        ? 'تم تشغيل الشحن التلقائي المسبق للعملاء'
                        : 'تم إطفاء الشحن المسبق — لن يظهر مبلغ التوصيل للعميل حتى توافق الإدارة على الطلب وتحدده'
                    );
                  }
                }}
                className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-2 border transition-all cursor-pointer shrink-0 ${
                  settingsForm.autoShippingEnabled
                    ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                    : 'bg-amber-50 text-amber-900 border-amber-300 shadow-xs'
                }`}
              >
                <Power className="w-4 h-4" />
                <span>
                  {settingsForm.autoShippingEnabled
                    ? 'الشحن التلقائي (مُفعّل ✓) — اضغط للإطفاء'
                    : 'الشحن التلقائي (مُطفأ ✕) — يُحدد بعد موافقة الأدمن'}
                </span>
              </button>
            </div>

            {!settingsForm.autoShippingEnabled && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs font-bold text-amber-900">
                الوضع النشط حالياً: <strong>إخفاء مبلغ التوصيل المسبق</strong>. لن يرى العميل رسوم التوصيل (25 ر.س) في السلة أو الفاتورة المبدئية، وعند وصول الطلب يمكنك الموافقة عليه وإدخال مبلغ التوصيل الفعلي ليصل للعميل فوراً.
              </div>
            )}

            <div className={`grid grid-cols-1 sm:grid-cols-2 gap-5 ${!settingsForm.autoShippingEnabled ? 'opacity-60' : ''}`}>
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
                <label className="block font-bold text-slate-800 text-xs flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-emerald-600" />
                  <span>الحد الأدنى للشحن المجاني (ر.س)</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    required
                    value={settingsForm.freeShippingThreshold}
                    onChange={(e) => setSettingsForm({ ...settingsForm, freeShippingThreshold: Number(e.target.value) })}
                    className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm font-black text-slate-800 outline-none focus:border-brand-500"
                  />
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">ر.س</span>
                </div>
              </div>

              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
                <label className="block font-bold text-slate-800 text-xs flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-slate-600" />
                  <span>تكلفة الشحن العادي (ر.س)</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    required
                    value={settingsForm.standardShippingFee}
                    onChange={(e) => setSettingsForm({ ...settingsForm, standardShippingFee: Number(e.target.value) })}
                    className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm font-black text-slate-800 outline-none focus:border-brand-500"
                  />
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">ر.س</span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="submit"
                className="bg-[#DF7E93] hover:bg-[#D46B82] text-white font-bold px-7 py-3 rounded-2xl text-xs flex items-center gap-2 shadow-md shadow-pink-200/50 transition-all hover:scale-105 active:scale-95"
              >
                <Check className="w-4 h-4" />
                <span>حفظ إعدادات الشحن</span>
              </button>
            </div>
          </form>

          {/* Payment Methods & Custom Fields Configuration */}
          {(() => {
            const paymentCfgMap = resolvePaymentMethodsConfig(settingsForm.paymentMethodsConfig);
            const allMethodsList = getAllPaymentMethods(paymentCfgMap);
            const selectedMethodMeta = allMethodsList.find((m) => m.id === activePaymentConfigMethod) || allMethodsList[0];
            const selectedMethodCfg = paymentCfgMap[selectedMethodMeta.id] || { enabled: true, fields: [] };
            const methodFields = Array.isArray(selectedMethodCfg.fields) ? selectedMethodCfg.fields : [];

            return (
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                      <CreditCard className="w-5 h-5 text-[#DF7E93]" />
                      <span>إعدادات وسائل الدفع السعودية والمخصصة</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      فعّل أي وسيلة دفع في المملكة أو أضف وسيلة دفع جديدة بالكامل، وحدّد حتى {MAX_PAYMENT_FIELDS} حقلاً لكل وسيلة (للقراءة فقط، للكتابة، أو لإرفاق صورة).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSavePaymentMethodsConfig}
                    className="bg-[#DF7E93] hover:bg-[#D46B82] text-white font-bold px-6 py-2.5 rounded-2xl text-xs flex items-center justify-center gap-2 shadow-md shadow-pink-200/50 transition-all hover:scale-105 active:scale-95 shrink-0 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>حفظ إعدادات الدفع</span>
                  </button>
                </div>

                {/* Add Any New Custom Payment Method Bar */}
                <div className="bg-pink-50/50 border border-pink-200/70 rounded-2xl p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <input
                    type="text"
                    maxLength={80}
                    value={newPaymentMethodName}
                    onChange={(e) => setNewPaymentMethodName(e.target.value)}
                    placeholder="أضف وسيلة دفع جديدة (مثال: مصرف الراجحي، البنك الأهلي، PayPal...)"
                    className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-brand-500"
                  />
                  <label className="cursor-pointer bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 px-3 py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 shrink-0">
                    <Upload className="w-3.5 h-3.5 text-[#DF7E93]" />
                    <span>{newPaymentMethodLogo ? 'تم اختيار الشعار ✓' : 'شعار (اختياري)'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > MAX_UPLOAD_SIZE_BYTES) {
                          showToast('حجم الشعار كبير جداً (الحد الأقصى 5 ميجابايت)');
                          return;
                        }
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          if (typeof reader.result === 'string') setNewPaymentMethodLogo(reader.result);
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleAddCustomPaymentMethod}
                    className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة وسيلة دفع</span>
                  </button>
                </div>

                {/* Payment Method Selector Pills with Official SVG Logos */}
                <div className="flex flex-wrap gap-2">
                  {allMethodsList.map((m) => {
                    const isActive = selectedMethodMeta.id === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setActivePaymentConfigMethod(m.id)}
                        className={`px-3 py-2 rounded-2xl border text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                          isActive
                            ? 'bg-pink-50 text-slate-900 border-[#DF7E93] ring-2 ring-pink-200/70 shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        } ${m.enabled === false ? 'opacity-65' : ''}`}
                      >
                        <PaymentMethodLogo methodId={m.id} logoUrl={m.logoUrl} size="sm" />
                        <span>{m.label}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full font-black bg-slate-100 text-slate-600">
                          {m.fields?.length || 0}
                        </span>
                        {m.enabled === false && (
                          <span className="text-[9px] bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded-full">موقفة</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Selected Payment Method Editor */}
                <div className="bg-slate-50/80 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                    <div className="flex items-center gap-2.5">
                      <PaymentMethodLogo methodId={selectedMethodMeta.id} logoUrl={selectedMethodMeta.logoUrl} />
                      <div>
                        <h4 className="text-sm font-black text-slate-900">تخصيص وسيلة: {selectedMethodMeta.label}</h4>
                        <p className="text-[11px] text-slate-500">
                          عدد الحقول المضافة: <strong className="text-slate-800">{methodFields.length}</strong> / {MAX_PAYMENT_FIELDS}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="cursor-pointer bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 px-3 py-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5 text-[#DF7E93]" />
                        <span>تغيير الشعار</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            if (file.size > MAX_UPLOAD_SIZE_BYTES) {
                              showToast('حجم الشعار كبير جداً (الحد الأقصى 5 ميجابايت)');
                              return;
                            }
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              if (typeof reader.result === 'string') {
                                updatePaymentMethodEntry(selectedMethodMeta.id, { logoUrl: reader.result });
                              }
                            };
                            reader.readAsDataURL(file);
                          }}
                        />
                      </label>
                      {selectedMethodCfg.logoUrl && (
                        <button
                          type="button"
                          onClick={() => updatePaymentMethodEntry(selectedMethodMeta.id, { logoUrl: '' })}
                          className="px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-[11px] font-bold text-slate-600 hover:text-rose-600 cursor-pointer"
                        >
                          الشعار الافتراضي
                        </button>
                      )}
                      <label className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3.5 py-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedMethodCfg.enabled !== false}
                          onChange={(e) => updatePaymentMethodEntry(selectedMethodMeta.id, { enabled: e.target.checked })}
                          className="accent-[#DF7E93] w-4 h-4"
                        />
                        <span className="text-xs font-bold text-slate-800">
                          {selectedMethodCfg.enabled !== false ? 'مفعّلة للعملاء' : 'موقفة حالياً'}
                        </span>
                      </label>
                      {selectedMethodMeta.isCustom && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomPaymentMethod(selectedMethodMeta.id)}
                          className="p-2 rounded-xl bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="حذف هذه الوسيلة المخصصة"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Quick Add Field Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={methodFields.length >= MAX_PAYMENT_FIELDS}
                      onClick={() => handleAddPaymentField(selectedMethodMeta.id, 'readonly')}
                      className="px-3 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5 text-slate-500" />
                      <span>+ حقل للقراءة فقط (رقم حساب)</span>
                    </button>
                    <button
                      type="button"
                      disabled={methodFields.length >= MAX_PAYMENT_FIELDS}
                      onClick={() => handleAddPaymentField(selectedMethodMeta.id, 'text')}
                      className="px-3 py-2 rounded-xl bg-white hover:bg-pink-50 border border-pink-200 text-[#DF7E93] text-[11px] font-bold flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ حقل كتابة (الرقم المرجعي)</span>
                    </button>
                    <button
                      type="button"
                      disabled={methodFields.length >= MAX_PAYMENT_FIELDS}
                      onClick={() => handleAddPaymentField(selectedMethodMeta.id, 'image')}
                      className="px-3 py-2 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>+ حقل صورة (إشعار التحويل)</span>
                    </button>
                  </div>

                  {/* Fields List */}
                  {methodFields.length === 0 ? (
                    <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-6 text-center text-xs text-slate-500 font-bold">
                      لا توجد حقول إضافية لهذه الوسيلة حالياً — عند اختيارها لن تظهر أي خانات إضافية أسفلها.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {methodFields.map((field, fIdx) => (
                        <div key={field.id} className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-3 shadow-2xs">
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                            <span className="text-[11px] font-black text-slate-700">
                              الخانة #{fIdx + 1}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={fIdx === 0}
                                onClick={() => handleMovePaymentField(selectedMethodMeta.id, fIdx, -1)}
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                                title="تحريك للأعلى"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={fIdx === methodFields.length - 1}
                                onClick={() => handleMovePaymentField(selectedMethodMeta.id, fIdx, 1)}
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                                title="تحريك للأسفل"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeletePaymentField(selectedMethodMeta.id, fIdx)}
                                className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                                title="حذف الخانة"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div>
                              <label className="block font-bold text-slate-700 mb-1">عنوان الخانة</label>
                              <input
                                type="text"
                                maxLength={120}
                                value={field.label || ''}
                                onChange={(e) => handleUpdatePaymentField(selectedMethodMeta.id, fIdx, { label: e.target.value })}
                                placeholder="مثال: رقم الحساب / الرقم المرجعي / صورة الإشعار"
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold outline-none focus:border-brand-500"
                              />
                            </div>

                            <div>
                              <label className="block font-bold text-slate-700 mb-1">نوع الخانة</label>
                              <select
                                value={field.type || 'text'}
                                onChange={(e) => handleUpdatePaymentField(selectedMethodMeta.id, fIdx, { type: e.target.value })}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold outline-none focus:border-brand-500"
                              >
                                {PAYMENT_FIELD_TYPES.map((t) => (
                                  <option key={t.value} value={t.value}>{t.label}</option>
                                ))}
                              </select>
                            </div>

                            {field.type === 'readonly' && (
                              <div className="sm:col-span-2">
                                <label className="block font-bold text-slate-700 mb-1">
                                  القيمة الثابتة المعروضة للعميل (للقراءة فقط — لا يستطيع العميل تعديلها)
                                </label>
                                <input
                                  type="text"
                                  maxLength={300}
                                  value={field.value || ''}
                                  onChange={(e) => handleUpdatePaymentField(selectedMethodMeta.id, fIdx, { value: e.target.value })}
                                  placeholder="مثال: SA00 0000 0000 0000 0000 0000 — مصرف الراجحي"
                                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-mono font-bold outline-none focus:border-brand-500"
                                />
                              </div>
                            )}

                            {field.type === 'text' && (
                              <>
                                <div>
                                  <label className="block font-bold text-slate-700 mb-1">النص التوضيحي داخل الخانة</label>
                                  <input
                                    type="text"
                                    maxLength={140}
                                    value={field.placeholder || ''}
                                    onChange={(e) => handleUpdatePaymentField(selectedMethodMeta.id, fIdx, { placeholder: e.target.value })}
                                    placeholder="مثال: أدخل الرقم المرجعي بعد التحويل..."
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs outline-none focus:border-brand-500"
                                  />
                                </div>
                                <div className="flex items-end">
                                  <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 w-full cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(field.required)}
                                      onChange={(e) => handleUpdatePaymentField(selectedMethodMeta.id, fIdx, { required: e.target.checked })}
                                      className="accent-[#DF7E93] w-4 h-4"
                                    />
                                    <span className="text-xs font-bold text-slate-700">حقل إلزامي قبل تأكيد الطلب</span>
                                  </label>
                                </div>
                              </>
                            )}

                            {field.type === 'image' && (
                              <div className="sm:col-span-2">
                                <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 cursor-pointer w-fit">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(field.required)}
                                    onChange={(e) => handleUpdatePaymentField(selectedMethodMeta.id, fIdx, { required: e.target.checked })}
                                    className="accent-[#DF7E93] w-4 h-4"
                                  />
                                  <span className="text-xs font-bold text-slate-700">إرفاق الصورة إلزامي قبل تأكيد الطلب</span>
                                </label>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 6: 📞 CONTACT & SOCIAL LINKS (التواصل وخدمة العملاء) */}
      {/* ======================================================== */}
      {isAllowedSettings && activeTab === 'contact' && (
        <form onSubmit={handleSaveSettings} className="space-y-6 animate-fadeIn">
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
            <div>
              <h3 className="text-lg font-black text-slate-900">بيانات التواصل الرسمية وخدمة العملاء</h3>
              <p className="text-xs text-slate-500">رقم الواتساب المباشر لزر الطلبات والاستفسارات، وحسابات التواصل الاجتماعي.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
              <div>
                <label className="block font-bold text-slate-700 text-xs mb-1.5 flex items-center gap-1.5">
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                  <span>رقم الواتساب الرسمي (لاستقبال الاستفسارات والطلبات) *</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={20}
                  placeholder="مثال: 967775302137"
                  value={settingsForm.whatsappNumber}
                  onChange={(e) => setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value.replace(/[^0-9]/g, '') })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs font-mono font-bold outline-none focus:border-brand-500 focus:bg-white text-left"
                  dir="ltr"
                />
                <p className="text-[10px] text-slate-400 mt-1">يُكتب بصيغة دولية بدون أصفار أو رمز + (مثال: 967775302137 أو 966500000000)</p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 text-xs mb-1.5 flex items-center gap-1.5">
                  <Phone className="w-4 h-4 text-slate-700" />
                  <span>رقم الهاتف المعروض في الفوتر *</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={30}
                  value={settingsForm.displayPhoneNumber}
                  onChange={(e) => setSettingsForm({ ...settingsForm, displayPhoneNumber: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs font-bold outline-none focus:border-brand-500 focus:bg-white text-left"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div>
                <label className="block font-bold text-slate-700 text-xs mb-1.5">رابط إنستغرام (Instagram)</label>
                <input
                  type="url"
                  maxLength={200}
                  value={settingsForm.instagramUrl}
                  onChange={(e) => setSettingsForm({ ...settingsForm, instagramUrl: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs font-bold outline-none focus:border-brand-500 focus:bg-white text-left"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 text-xs mb-1.5">رابط تيك توك (TikTok)</label>
                <input
                  type="url"
                  maxLength={200}
                  value={settingsForm.tiktokUrl}
                  onChange={(e) => setSettingsForm({ ...settingsForm, tiktokUrl: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs font-bold outline-none focus:border-brand-500 focus:bg-white text-left"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 text-xs mb-1.5">رابط سناب شات (Snapchat)</label>
                <input
                  type="url"
                  maxLength={200}
                  value={settingsForm.snapchatUrl}
                  onChange={(e) => setSettingsForm({ ...settingsForm, snapchatUrl: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs font-bold outline-none focus:border-brand-500 focus:bg-white text-left"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                type="submit"
                className="bg-[#DF7E93] hover:bg-[#D46B82] text-white font-bold px-7 py-3 rounded-2xl text-xs flex items-center gap-2 shadow-md shadow-pink-200/50 transition-all hover:scale-105 active:scale-95"
              >
                <Check className="w-4 h-4" />
                <span>حفظ بيانات التواصل</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ======================================================== */}
      {/* TAB 6.5: 🔐 EMAIL OTP & GOOGLE SIGN-IN CONFIG             */}
      {/* ======================================================== */}
      {isAllowedSettings && activeTab === 'auth_security' && (
        <form onSubmit={handleSaveAuthConfig} className="space-y-6 animate-fadeIn">
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#DF7E93]" />
                  <span>التحقق من ملكية البريد (Gmail OTP) ودخول Google</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  عند تفعيل هذه الإعدادات، يُجبر الزوار الجدد على تأكيد بريدهم برمز رقمي حقيقي ويظهر زر التسجيل عبر Google تلقائياً.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`text-[11px] font-bold px-3 py-1.5 rounded-full border ${
                  authConfig.emailOtpEnabled
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-50 text-slate-600 border-slate-200'
                }`}>
                  رمز البريد: {authConfig.emailOtpEnabled ? 'مفعّل ✅' : 'غير مفعّل'}
                </span>
                <span className={`text-[11px] font-bold px-3 py-1.5 rounded-full border ${
                  authConfig.googleEnabled
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-50 text-slate-600 border-slate-200'
                }`}>
                  Google: {authConfig.googleEnabled ? 'مفعّل ✅' : 'غير مفعّل'}
                </span>
              </div>
            </div>

            {authStatusFeedback.text && (
              <div className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
                authStatusFeedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}>
                {authStatusFeedback.type === 'success'
                  ? <CheckCircle2 className="w-4 h-4 shrink-0" />
                  : <AlertCircle className="w-4 h-4 shrink-0" />}
                <span>{authStatusFeedback.text}</span>
              </div>
            )}

            {/* Toggle Enable Email OTP */}
            <div className="bg-pink-50/60 border border-pink-200/70 rounded-2xl p-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs sm:text-sm font-black text-slate-900">
                  فرض رمز التحقق الرقمي (6 أرقام) على البريد الإلكتروني عند التسجيل
                </p>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  يعمل مع بريد Gmail و iCloud و Outlook و Yahoo بمجرد إدخال بريد Gmail للمتجر وكلمة مرور التطبيقات أدناه.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthConfig(prev => ({ ...prev, enableEmailOtp: !prev.enableEmailOtp }))}
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all shrink-0 ${
                  authConfig.enableEmailOtp
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {authConfig.enableEmailOtp ? 'مفعّل' : 'معطّل'}
              </button>
            </div>

            {/* Gmail SMTP Settings */}
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <h4 className="text-sm font-black text-slate-800 flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#DF7E93]" />
                <span>1. إعدادات الإرسال عبر Gmail (SMTP)</span>
              </h4>

              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 text-[11px] text-slate-600 space-y-1 leading-relaxed">
                <p className="font-bold text-slate-800">كيف تحصل على كلمة مرور التطبيقات (App Password) مجاناً من Google؟</p>
                <p>1. افتح حساب Google ← الأمان (Security) ← فعّل «التحقق بخطوتين» (2-Step Verification).</p>
                <p>2. ادخل إلى «كلمات مرور التطبيقات» (App passwords) ← أنشئ كلمة جديدة باسم «شركة تجهيز المواليد» ← انسخ الكود المكون من 16 حرفاً والصقه أدناه.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 text-xs mb-1.5">
                    بريد Gmail المُرسِل لرموز التحقق
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    placeholder="store@gmail.com"
                    value={authConfig.smtpUser}
                    onChange={(e) => setAuthConfig({ ...authConfig, smtpUser: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs font-mono font-bold outline-none focus:border-brand-500 focus:bg-white text-left"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 text-xs mb-1.5">
                    كلمة مرور التطبيقات (16 حرفاً) {authConfig.hasSmtpPass && <span className="text-emerald-600">(محفوظة ومشفرة ✓)</span>}
                  </label>
                  <input
                    type="password"
                    dir="ltr"
                    placeholder={authConfig.hasSmtpPass ? '•••••••••••• (اتركه فارغاً للإبقاء على الحالية)' : 'xxxx xxxx xxxx xxxx'}
                    value={authConfig.smtpPass}
                    onChange={(e) => setAuthConfig({ ...authConfig, smtpPass: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs font-mono font-bold outline-none focus:border-brand-500 focus:bg-white text-left"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="col-span-2 sm:col-span-2">
                  <label className="block font-bold text-slate-700 text-xs mb-1.5">خادم SMTP</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={authConfig.smtpHost}
                    onChange={(e) => setAuthConfig({ ...authConfig, smtpHost: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-2.5 text-xs font-mono outline-none text-left"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 text-xs mb-1.5">المنفذ (Port)</label>
                  <input
                    type="number"
                    dir="ltr"
                    value={authConfig.smtpPort}
                    onChange={(e) => setAuthConfig({ ...authConfig, smtpPort: Number(e.target.value) || 465 })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-2.5 text-xs font-mono outline-none text-left"
                  />
                </div>
              </div>
            </div>

            {/* Google Sign-In Client ID */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <h4 className="text-sm font-black text-slate-800 flex items-center gap-2">
                <Key className="w-4 h-4 text-sky-600" />
                <span>2. تسجيل الدخول السريع عبر Google (اختياري)</span>
              </h4>
              <div>
                <label className="block font-bold text-slate-700 text-xs mb-1.5">
                  معرّف عميل Google OAuth 2.0 Web Client ID
                </label>
                <input
                  type="text"
                  dir="ltr"
                  placeholder="xxxxxxxxxxxx-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx.apps.googleusercontent.com"
                  value={authConfig.googleClientId}
                  onChange={(e) => setAuthConfig({ ...authConfig, googleClientId: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs font-mono font-bold outline-none focus:border-brand-500 focus:bg-white text-left"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  يمكن الحصول عليه مجاناً من Google Cloud Console. أما زر «التسجيل عبر Apple/iCloud» الرسمي فيتطلب حساب Apple Developer مدفوع ($99/سنة) ونطاقاً دائماً، بينما يعمل كود التحقق أعلاه مع إيميلات @icloud.com مجاناً.
                </p>
              </div>
            </div>

            {/* Save & Test Actions */}
            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-1 max-w-md">
                <input
                  type="email"
                  dir="ltr"
                  placeholder="بريدك لاختبار الإرسال"
                  value={authTestEmail}
                  onChange={(e) => setAuthTestEmail(e.target.value)}
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-mono outline-none text-left"
                />
                <button
                  type="button"
                  onClick={handleTestAuthEmail}
                  disabled={authTesting}
                  className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-2.5 rounded-xl text-xs transition-all disabled:opacity-50 shrink-0"
                >
                  {authTesting ? 'جاري الإرسال...' : 'اختبار الإرسال'}
                </button>
              </div>

              <button
                type="submit"
                disabled={authSaving}
                className="bg-[#DF7E93] hover:bg-[#D46B82] text-white font-bold px-7 py-3 rounded-2xl text-xs flex items-center justify-center gap-2 shadow-md shadow-pink-200/50 transition-all active:scale-95 disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>{authSaving ? 'جاري الحفظ...' : 'حفظ وتفعيل التحقق'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ======================================================== */}
      {/* TAB 7: 👥 USERS & FINE-GRAINED RBAC (إدارة المستخدمين والصلاحيات) */}
      {/* ======================================================== */}
      {isAllowedUsers && activeTab === 'users' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Header & Add User Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-500 animate-pulse"></span>
                <span className="text-xs font-black text-purple-700">نظام الصلاحيات المتقدم (RBAC)</span>
              </div>
              <h3 className="text-lg sm:text-xl font-black text-slate-900 mt-1">
                إدارة المستخدمين وفريق العمل والصلاحيات الدقيقة
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                يمكنك هنا رؤية جميع المستخدمين المسجلين، منح صلاحيات الأقسام، التحكم في حذف وإضافة وتعديل المنتجات، تعديل الأسعار، توفر المخزون، وتطريز اسم المولود.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingUserForEdit(null);
                setIsUserEditModalOpen(true);
              }}
              className="bg-[#DF7E93] hover:bg-[#D46B82] text-white font-bold px-5 py-3 rounded-2xl text-xs flex items-center justify-center gap-2 shadow-md shadow-pink-200/50 transition-all hover:scale-105 active:scale-95 shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              <span>إضافة مستخدم / موظف جديد</span>
            </button>
          </div>

          {/* Quick Metrics Bar for Users */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-400">إجمالي الحسابات</p>
                <h4 className="text-lg font-black text-slate-900 mt-0.5">{safeUsers.length} مستخدم</h4>
              </div>
              <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-400">المدراء والمشرفين</p>
                <h4 className="text-lg font-black text-slate-900 mt-0.5">
                  {safeUsers.filter(u => u && (u.role === 'admin' || u.role === 'supervisor')).length} مشرف
                </h4>
              </div>
              <div className="w-9 h-9 rounded-xl bg-pink-50 text-[#DF7E93] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-400">مسؤولو المنتجات والأقسام</p>
                <h4 className="text-lg font-black text-slate-900 mt-0.5">
                  {safeUsers.filter(u => u && (u.role === 'editor' || u.role === 'order_specialist')).length} موظف
                </h4>
              </div>
              <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                <Package className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-400">العملاء المسجلين</p>
                <h4 className="text-lg font-black text-slate-900 mt-0.5">
                  {safeUsers.filter(u => u && u.role === 'customer').length} عميل
                </h4>
              </div>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Search & Filter */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 relative">
              <input
                type="text"
                placeholder="ابحث بالاسم، البريد الإلكتروني، رقم الجوال أو المدينة..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-2xl pr-10 pl-4 py-2.5 text-xs font-bold outline-none focus:border-brand-500 shadow-2xs"
              />
              <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>

            <div>
              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-2xl px-3 py-2.5 text-xs font-bold outline-none focus:border-brand-500 shadow-2xs text-slate-700"
              >
                <option value="all">جميع الأدوار ({safeUsers.length})</option>
                <option value="admin">المدير العام فقط (Admin)</option>
                <option value="supervisor">المشرفون (Supervisor)</option>
                <option value="editor">مديرو المنتجات والمخزون</option>
                <option value="order_specialist">مسؤولو الطلبات والشحن</option>
                <option value="customer">العملاء العاديون</option>
              </select>
            </div>
          </div>

          {/* Users List Cards */}
          <div className="space-y-4">
            {filteredUsers.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 space-y-2">
                <Users className="w-10 h-10 text-slate-300 mx-auto" />
                <h4 className="text-sm font-bold text-slate-700">لم يتم العثور على أي مستخدمين مطابقين للبحث</h4>
                <p className="text-xs text-slate-400">جرب البحث بكلمات أخرى أو اختر دوراً مختلفاً</p>
              </div>
            ) : (
              filteredUsers.map((user) => {
                const perms = (user && getEffectivePermissions(user)) || EMPTY_PERMISSIONS;
                const roleData = (user && ROLE_PRESETS[user.role]) || ROLE_PRESETS.customer;
                const isAdmin = user && user.role === 'admin';
                const isSuper = user && user.role === 'supervisor';
                const isCust = user && user.role === 'customer';

                return (
                  <div 
                    key={user.id}
                    className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs hover:shadow-md transition-all space-y-4"
                  >
                    {/* User Header Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-base shrink-0 shadow-xs ${
                          isAdmin 
                            ? 'bg-purple-100 text-purple-700 border border-purple-200' 
                            : isSuper 
                              ? 'bg-pink-100 text-[#DF7E93] border border-pink-200' 
                              : isCust 
                                ? 'bg-slate-100 text-slate-700 border border-slate-200' 
                                : 'bg-sky-100 text-sky-700 border border-sky-200'
                        }`}>
                          {user && user.name ? String(user.name).charAt(0) : 'م'}
                        </div>

                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="text-sm font-black text-slate-900">{user?.name || 'مستخدم بدون اسم'}</h4>
                            <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                              isAdmin
                                ? 'bg-purple-50 text-purple-700 border-purple-200'
                                : isSuper
                                  ? 'bg-pink-50 text-brand-700 border-pink-200'
                                  : isCust
                                    ? 'bg-slate-50 text-slate-600 border-slate-200'
                                    : 'bg-sky-50 text-sky-700 border-sky-200'
                            }`}>
                              {roleData?.label || 'عميل'}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400 bg-slate-50 px-1.5 py-0.2 rounded border border-slate-100">
                              {user.id}
                            </span>
                          </div>

                          <div className="flex items-center gap-3 text-xs text-slate-500 mt-1 flex-wrap">
                            <span className="flex items-center gap-1 font-mono">
                              <Phone className="w-3 h-3 text-slate-400" />
                              <span dir="ltr">{user?.phone ? String(user.phone) : 'بدون جوال'}</span>
                            </span>
                            {user.email && (
                              <span className="flex items-center gap-1 font-mono">
                                <Mail className="w-3 h-3 text-slate-400" />
                                <span>{String(user.email)}</span>
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-400" />
                              <span>{user?.city ? String(user.city) : 'الرياض'}</span>
                            </span>
                            {user.createdAt && (
                              <span className="text-[11px] text-slate-400">
                                مسجل في: {String(user.createdAt)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedUserForPermissions(user);
                            setIsPermissionsModalOpen(true);
                          }}
                          className="flex items-center gap-1.5 bg-[#DF7E93] hover:bg-[#d46b82] text-white px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-xs active:scale-95"
                          title="تعديل وتعيين الصلاحيات الدقيقة"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>تعديل الصلاحيات 🛡️</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingUserForEdit(user);
                            setIsUserEditModalOpen(true);
                          }}
                          className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
                          title="تعديل بيانات الحساب"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        {!isAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDialog({
                                isOpen: true,
                                title: `تأكيد حذف حساب (${user?.name || ''})`,
                                message: `هل أنت متأكد من حذف حساب المستخدم نهائياً؟ لن يتمكن من تسجيل الدخول بعد الآن.`,
                                onConfirm: () => onDeleteUser(user.id)
                              });
                            }}
                            className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors"
                            title="حذف الحساب"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Permissions Badges Row */}
                    <div className="bg-slate-50/80 p-3 sm:p-4 rounded-2xl border border-slate-200/60 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-700 flex-wrap gap-2">
                        <div className="flex items-center gap-1.5">
                          <Sliders className="w-3.5 h-3.5 text-[#DF7E93]" />
                          <span>الصلاحيات الممنوحة حالياً لهذا الحساب:</span>
                        </div>
                        
                        {/* Categories Mode Badge */}
                        <div className="text-[11px]">
                          {perms.categoriesMode === 'all' ? (
                            <span className="bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-lg font-bold">
                              أقسام المتجر: جميع الأقسام مصرح بها (كامل الكتالوج)
                            </span>
                          ) : perms.categoriesMode === 'custom' ? (
                            <span className="bg-pink-100 text-brand-800 px-2.5 py-0.5 rounded-lg font-bold">
                              أقسام المتجر: ({Array.isArray(perms.allowedCategories) ? perms.allowedCategories.length : 0} قسم مخصص)
                            </span>
                          ) : (
                            <span className="bg-slate-200 text-slate-700 px-2.5 py-0.5 rounded-lg font-bold">
                              أقسام المتجر: لا توجد صلاحيات إدارة (عميل)
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Display Allowed Categories if custom */}
                      {perms.categoriesMode === 'custom' && Array.isArray(perms.allowedCategories) && perms.allowedCategories.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {perms.allowedCategories.map(catId => {
                            const catObj = safeCategories.find(c => c && c.id === catId);
                            return (
                              <span key={catId} className="bg-white border border-pink-200 text-slate-800 text-[10px] font-bold px-2 py-0.5 rounded-md shadow-2xs">
                                📁 {catObj?.name || catId}
                              </span>
                            );
                          })}
                        </div>
                      )}

                      {/* Product & General Action Permissions Badges */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${
                          perms.canAddProduct 
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                            : 'bg-slate-100 text-slate-400 border-slate-200 line-through opacity-60'
                        }`}>
                          <Plus className="w-2.5 h-2.5" /> إضافة منتجات
                        </span>

                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${
                          perms.canEditProduct 
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                            : 'bg-slate-100 text-slate-400 border-slate-200 line-through opacity-60'
                        }`}>
                          <Edit3 className="w-2.5 h-2.5" /> تعديل منتجات
                        </span>

                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${
                          perms.canDeleteProduct 
                            ? 'bg-rose-50 text-rose-700 border-rose-200' 
                            : 'bg-slate-100 text-slate-400 border-slate-200 line-through opacity-60'
                        }`}>
                          <Trash2 className="w-2.5 h-2.5" /> حذف منتجات
                        </span>

                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${
                          perms.canEditPrice 
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                            : 'bg-slate-100 text-slate-400 border-slate-200 line-through opacity-60'
                        }`}>
                          <DollarSign className="w-2.5 h-2.5" /> تعديل الأسعار
                        </span>

                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${
                          perms.canToggleStock 
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                            : 'bg-slate-100 text-slate-400 border-slate-200 line-through opacity-60'
                        }`}>
                          <Package className="w-2.5 h-2.5" /> توفر الصنف بالمخزون
                        </span>

                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${
                          perms.canToggleCustomName 
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                            : 'bg-slate-100 text-slate-400 border-slate-200 line-through opacity-60'
                        }`}>
                          <Sparkles className="w-2.5 h-2.5" /> تطريز وتعديل اسم المولود
                        </span>

                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${
                          perms.canManageOrders 
                            ? 'bg-blue-50 text-blue-700 border-blue-200' 
                            : 'bg-slate-100 text-slate-400 border-slate-200 line-through opacity-60'
                        }`}>
                          <ShoppingBag className="w-2.5 h-2.5" /> إدارة ومتابعة الطلبات
                        </span>
                      </div>

                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 8: ⭐ REVIEWS & RATINGS MODERATION (واجهة التعليقات والتحكم بظهورها) */}
      {/* ======================================================== */}
      {isAllowedReviews && activeTab === 'reviews' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Header & Quick Intro */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs">
            <div>
              <div className="flex items-center gap-2">
                <div className="p-2.5 bg-amber-50 rounded-2xl text-amber-500 border border-amber-200/70">
                  <Star className="w-5 h-5 fill-amber-400" />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-slate-900">
                    إدارة تقييمات وتعليقات العملاء
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    تحكم فوري بظهور التعليقات في المتجر، مع مراجعة اسم العميل وإيميله (Gmail) وعدد النجوم.
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Metrics Badges */}
            <div className="flex items-center gap-2 text-xs flex-wrap">
              <span className="bg-amber-50 text-amber-900 border border-amber-200/90 px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5">
                <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                <span>إجمالي: {safeReviews.length} تقييم</span>
              </span>
              {pendingReviewsCount > 0 && (
                <span className="bg-rose-50 text-rose-700 border border-rose-200 px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 animate-pulse">
                  <AlertCircle className="w-4 h-4 text-rose-500" />
                  <span>{pendingReviewsCount} بانتظار الموافقة</span>
                </span>
              )}
            </div>
          </div>

          {/* Quick Metrics Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-400">إجمالي التعليقات</span>
              <p className="text-xl font-black text-slate-900 mt-1">{safeReviews.length}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
              <span className="text-[11px] font-bold text-amber-600">متوسط التقييم العام</span>
              <p className="text-xl font-black text-amber-600 mt-1 flex items-center gap-1">
                <Star className="w-4 h-4 fill-amber-400 text-amber-500 inline" />
                <span>
                  {safeReviews.length > 0 
                    ? (safeReviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / safeReviews.length).toFixed(1) 
                    : '5.0'} / 5
                </span>
              </p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
              <span className="text-[11px] font-bold text-emerald-600">المعروضة بالمتجر (مفعّلة)</span>
              <p className="text-xl font-black text-emerald-600 mt-1">{approvedReviewsCount}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
              <span className="text-[11px] font-bold text-rose-500">بانتظار الاعتماد (مخفية)</span>
              <p className="text-xl font-black text-rose-600 mt-1">{pendingReviewsCount}</p>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
            {/* Filter Buttons */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
              <button
                type="button"
                onClick={() => setReviewFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  reviewFilter === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                الكل ({safeReviews.length})
              </button>
              <button
                type="button"
                onClick={() => setReviewFilter('pending')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1 ${
                  reviewFilter === 'pending'
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                }`}
              >
                ⏳ بانتظار الاعتماد ({pendingReviewsCount})
              </button>
              <button
                type="button"
                onClick={() => setReviewFilter('approved')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1 ${
                  reviewFilter === 'approved'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                }`}
              >
                🟢 المعروضة بالمتجر ({approvedReviewsCount})
              </button>
              <button
                type="button"
                onClick={() => setReviewFilter('hidden')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1 ${
                  reviewFilter === 'hidden'
                    ? 'bg-slate-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                ⚪ المخفية ({hiddenReviewsCount})
              </button>
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="بحث باسم العميل، الإيميل، المنتج..."
                value={reviewSearch}
                onChange={(e) => setReviewSearch(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-9 pl-3 py-2 text-xs font-bold outline-none focus:border-[#DF7E93] focus:bg-white transition-all"
              />
              {reviewSearch && (
                <button
                  type="button"
                  onClick={() => setReviewSearch('')}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Reviews List */}
          <div className="space-y-4">
            {filteredReviews.length === 0 ? (
              <div className="bg-white p-12 text-center rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
                <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center text-amber-400 mx-auto">
                  <Star className="w-8 h-8" />
                </div>
                <h4 className="text-base font-black text-slate-800">لا توجد تعليقات مطابقة</h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  لم يتم العثور على أي تعليق يطابق الفلتر أو كلمة البحث الحالية.
                </p>
              </div>
            ) : (
              filteredReviews.map((rev) => {
                const isCurrentlyVisible = Boolean(rev.isVisible && rev.status === 'approved');
                const isPendingReview = rev.status === 'pending';
                const isHiddenReview = rev.status === 'hidden' || (!rev.isVisible && rev.status !== 'pending');

                return (
                  <div
                    key={rev.id}
                    className={`bg-white rounded-3xl p-5 sm:p-6 border transition-all duration-200 shadow-xs hover:shadow-md ${
                      isPendingReview
                        ? 'border-amber-300 ring-2 ring-amber-100 bg-amber-50/20'
                        : isCurrentlyVisible
                        ? 'border-emerald-200/90'
                        : 'border-slate-200 opacity-80'
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                      
                      {/* Left: Review details, customer info, rating, comment */}
                      <div className="space-y-3 flex-1 min-w-0">
                        
                        {/* Top Meta Line: Status badge, Date, and Product Badge */}
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          {isPendingReview ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black bg-amber-100 text-amber-800 border border-amber-300">
                              <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                              <span>⏳ بانتظار موافقة الإدارة (مخفي حالياً)</span>
                            </span>
                          ) : isCurrentlyVisible ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                              <span className="w-2 h-2 rounded-full bg-emerald-500" />
                              <span>🟢 مفعّل ومعروض لجميع زوار المتجر</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black bg-slate-100 text-slate-700 border border-slate-300">
                              <span className="w-2 h-2 rounded-full bg-slate-400" />
                              <span>⚪ معطّل (مخفي عن زوار المتجر)</span>
                            </span>
                          )}

                          <span className="text-slate-400 text-[11px] font-bold">
                            {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'تاريخ غير محدد'}
                          </span>

                          {rev.productName && (
                            <span className="bg-pink-50 text-[#DF7E93] border border-pink-200 px-2.5 py-0.5 rounded-lg text-[11px] font-bold truncate max-w-xs">
                              المنتج: {rev.productName}
                            </span>
                          )}
                        </div>

                        {/* Customer Info Card: Name, Gmail, Phone */}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 bg-slate-50/70 p-3 rounded-2xl border border-slate-100 text-xs">
                          <div className="flex items-center gap-1.5 font-black text-slate-900">
                            <span className="w-6 h-6 rounded-full bg-pink-100 text-[#DF7E93] flex items-center justify-center text-[11px]">
                              {rev.customerName ? rev.customerName.charAt(0) : 'ع'}
                            </span>
                            <span>{rev.customerName || 'عميل المتجر'}</span>
                          </div>

                          {rev.customerEmail && (
                            <div className="flex items-center gap-1 text-slate-600 font-semibold dir-ltr">
                              <Mail className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                              <span className="text-[11px] text-slate-700 select-all font-mono">{rev.customerEmail}</span>
                            </div>
                          )}

                          {rev.customerPhone && (
                            <div className="flex items-center gap-1 text-slate-600 font-semibold dir-ltr">
                              <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span className="text-[11px] text-slate-700 font-mono">{rev.customerPhone}</span>
                            </div>
                          )}
                        </div>

                        {/* Star Rating Display */}
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1 text-amber-400">
                            {[1, 2, 3, 4, 5].map((starIndex) => (
                              <Star
                                key={starIndex}
                                className={`w-5 h-5 ${
                                  starIndex <= (Number(rev.rating) || 5)
                                    ? 'fill-amber-400 text-amber-500'
                                    : 'text-slate-200 fill-slate-100'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-xs font-black text-amber-600">
                            ({rev.rating || 5} من 5 نجوم)
                          </span>
                        </div>

                        {/* Review Comment Quote */}
                        <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100 text-xs sm:text-sm text-slate-800 leading-relaxed font-medium">
                          "{rev.comment}"
                        </div>

                      </div>

                      {/* Right: TWO DIRECT ACTION CIRCLES (إظهار / إخفاء بنقرة واحدة) & Delete */}
                      <div className="flex flex-col items-center lg:items-end justify-center gap-3 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 lg:border-r border-slate-100 lg:pr-6">
                        
                        <div className="flex flex-col items-center lg:items-end gap-2">
                          <span className="text-[10px] font-black text-slate-500">
                            التحكم بالظهور (نقرة واحدة):
                          </span>

                          <div className="flex items-center gap-2">
                            {/* Circle 1: 🟢 إظهار واعتماد بالمتجر */}
                            <button
                              type="button"
                              onClick={() => {
                                onToggleReviewVisibility(rev.id, true);
                                showToast(`تم تفعيل ونشر تعليق (${rev.customerName}) في المتجر بنجاح!`);
                              }}
                              className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-black transition-all cursor-pointer ${
                                isCurrentlyVisible
                                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-200 ring-2 ring-emerald-300'
                                  : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-300 hover:shadow-xs'
                              }`}
                              title="اعتماد وإظهار التعليق في المتجر فوراً"
                            >
                              <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                                isCurrentlyVisible ? 'bg-white text-emerald-700' : 'bg-emerald-600 text-white'
                              }`}>
                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                              </div>
                              <span>إظهار بالمتجر</span>
                            </button>

                            {/* Circle 2: ⚪ إخفاء ونقل للمخفية مباشرة دون نشره */}
                            <button
                              type="button"
                              onClick={() => {
                                onToggleReviewVisibility(rev.id, false);
                                showToast(`تم نقل تعليق (${rev.customerName}) إلى المخفية مباشرة!`);
                              }}
                              className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-black transition-all cursor-pointer ${
                                !isCurrentlyVisible && rev.status === 'hidden'
                                  ? 'bg-slate-700 text-white shadow-md shadow-slate-200 ring-2 ring-slate-400'
                                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300 hover:shadow-xs'
                              }`}
                              title="نقل التعليق فوراً إلى قائمة المخفية دون عرضه بالمتجر"
                            >
                              <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                                !isCurrentlyVisible && rev.status === 'hidden' ? 'bg-white text-slate-800' : 'bg-slate-600 text-white'
                              }`}>
                                <EyeOff className="w-3.5 h-3.5 stroke-[2.5]" />
                              </div>
                              <span>إخفاء (للمخفية)</span>
                            </button>
                          </div>

                          <span className="text-[10px] font-semibold text-slate-400">
                            {isCurrentlyVisible 
                              ? '🟢 معروض للزبائن في المتجر' 
                              : rev.status === 'hidden'
                              ? '⚪ منقول للمخفية وغير معروض'
                              : '⏳ بانتظار الاعتماد'}
                          </span>
                        </div>

                        {/* Permanent Delete Button */}
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`هل أنت متأكد من حذف تعليق "${rev.customerName}" نهائياً؟`)) {
                              onDeleteReview(rev.id);
                              showToast(`تم حذف تعليق "${rev.customerName}" بنجاح.`);
                            }
                          }}
                          className="flex items-center gap-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border border-transparent hover:border-rose-200"
                          title="حذف التعليق نهائياً"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>حذف</span>
                        </button>

                      </div>

                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* PAGE 1: ADD / EDIT PRODUCT FULL VIEW */}
      {/* ======================================================== */}
      {isProductModalOpen && createPortal(
        <div 
          ref={productModalContainerRef}
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[9990] bg-slate-50 overflow-y-auto flex flex-col"
        >
          {/* Full-Page Sticky Header */}
          <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-6 py-3.5 shadow-2xs shrink-0">
            <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={handleCloseProductModal}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black transition-all cursor-pointer shrink-0"
                  title="العودة"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>رجوع</span>
                </button>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">
                    {editingProduct ? `تعديل المنتج: ${editingProduct.name}` : 'صفحة إضافة منتج جديد'}
                  </h3>
                  <p className="text-[11px] text-slate-400 truncate">أدخل تفاصيل المنتج وارفع عدة صور وحدد الخصائص والخيارات.</p>
                </div>
              </div>
            </div>
          </header>

          <div className="flex-1 w-full max-w-4xl mx-auto px-3 sm:px-6 py-5 sm:py-8">
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-8 space-y-6">

            {productFormError && (
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3 flex items-center gap-2 text-rose-700 text-xs font-bold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{productFormError}</span>
              </div>
            )}

            <form onSubmit={handleProductSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">اسم المنتج *</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  disabled={!canEditBasicInfo}
                  placeholder="مثال: طقم بيجاما مواليد قطن عضوي ناعم"
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className={`w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:border-brand-500 focus:bg-white text-xs font-bold ${
                    !canEditBasicInfo ? 'bg-slate-100 cursor-not-allowed opacity-75' : ''
                  }`}
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">القسم / التصنيف *</label>
                <select
                  disabled={!canEditBasicInfo}
                  value={productForm.category}
                  onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                  className={`w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 outline-none focus:border-brand-500 focus:bg-white text-xs font-bold ${
                    !canEditBasicInfo ? 'bg-slate-100 cursor-not-allowed opacity-75' : ''
                  }`}
                >
                  {safeCategories
                    .filter(c => c && c.id !== 'all')
                    .filter(c => currentOperatorPerms.categoriesMode === 'all' || (Array.isArray(currentOperatorPerms.allowedCategories) && currentOperatorPerms.allowedCategories.includes(c.id)))
                    .map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                </select>
                {currentOperatorPerms.categoriesMode === 'custom' && (
                  <p className="text-[10px] text-pink-600 font-bold mt-1">
                    ملاحظة: تظهر فقط الأقسام المصرح لك بإدارتها ({Array.isArray(currentOperatorPerms.allowedCategories) ? currentOperatorPerms.allowedCategories.length : 0} قسم).
                  </p>
                )}
              </div>

              {/* Prices & Discount Controls */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="font-black text-slate-800 flex items-center gap-1.5 text-xs">
                    <DollarSign className="w-4 h-4 text-brand-600" />
                    <span>تحديد السعر والخصم</span>
                  </label>

                  {currentOperatorPerms.canEditPrice ? (
                    <button
                      type="button"
                      onClick={() => setProductForm(prev => {
                        const nextDiscount = !prev.hasDiscount;
                        return {
                          ...prev,
                          hasDiscount: nextDiscount,
                          originalPrice: nextDiscount && !prev.originalPrice
                            ? Math.round(Number(prev.price || 100) * 1.3)
                            : prev.originalPrice
                        };
                      })}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-xs ${
                        productForm.hasDiscount
                          ? 'bg-rose-500 text-white'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <Percent className="w-3.5 h-3.5" />
                      <span>{productForm.hasDiscount ? 'إطفاء الخصم (سعر واحد)' : 'تشغيل الخصم (سعرين)'}</span>
                    </button>
                  ) : (
                    <span className="text-[10px] text-slate-400 font-bold bg-slate-200 px-2 py-0.5 rounded-md">
                      تعديل السعر مقفل للصلاحيات
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">
                      {productForm.hasDiscount ? 'سعر البيع النهائي بعد الخصم (ر.س) *' : 'سعر المنتج (ر.س) *'}
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      disabled={!currentOperatorPerms.canEditPrice}
                      placeholder="مثال: 125"
                      value={productForm.price}
                      onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                      className={`w-full bg-white border border-slate-200 rounded-xl p-2.5 outline-none focus:border-brand-500 text-xs font-bold ${
                        !currentOperatorPerms.canEditPrice ? 'bg-slate-100 cursor-not-allowed opacity-75' : ''
                      }`}
                    />
                    {!currentOperatorPerms.canEditPrice && (
                      <span className="text-[10px] text-rose-500 font-bold block mt-1">ليس لديك صلاحية لتعديل السعر</span>
                    )}
                  </div>

                  {productForm.hasDiscount && (
                    <div className="animate-fadeIn">
                      <label className="block font-bold text-rose-600 mb-1">السعر الأصلي المشطوب قبل الخصم (ر.س)</label>
                      <input
                        type="number"
                        min="1"
                        disabled={!currentOperatorPerms.canEditPrice}
                        placeholder="مثال: 180"
                        value={productForm.originalPrice}
                        onChange={(e) => setProductForm({ ...productForm, originalPrice: e.target.value })}
                        className={`w-full bg-white border border-rose-200 rounded-xl p-2.5 outline-none focus:border-rose-400 text-xs font-bold text-rose-700 ${
                          !currentOperatorPerms.canEditPrice ? 'bg-slate-100 cursor-not-allowed opacity-75' : ''
                        }`}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Multi-Image Gallery & Uploader */}
              <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="flex justify-between items-center">
                  <label className="font-bold text-slate-700 flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-brand-600" />
                    <span>معرض صور المنتج ({productForm.images.length})</span>
                  </label>
                  <span className="text-[10px] text-slate-400">
                    {canUploadImages ? 'يمكنك رفع عدة صور أو إضافتها بروابط' : 'عرض الصور الحالي (للقراءة فقط)'}
                  </span>
                </div>

                {canUploadImages ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="url"
                      placeholder="ضع رابط صورة (URL) واضغط إضافة..."
                      value={urlImageInput}
                      onChange={(e) => setUrlImageInput(e.target.value)}
                      className="flex-1 min-w-[150px] bg-white border border-slate-200 rounded-xl p-2 text-xs outline-none focus:border-brand-500 font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleAddImageUrl}
                      className="bg-slate-800 hover:bg-slate-900 text-white font-bold px-3 py-2 rounded-xl text-xs shrink-0 cursor-pointer"
                    >
                      إضافة رابط
                    </button>
                    <label className="cursor-pointer bg-[#DF7E93] hover:bg-[#D46B82] text-white font-bold px-3 py-2 rounded-xl text-xs shrink-0 flex items-center gap-1 shadow-xs transition-all active:scale-95">
                      <Upload className="w-3.5 h-3.5" />
                      <span>📷 صور من المعرض</span>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={handleMultipleFilesUpload}
                      />
                    </label>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 font-bold bg-white p-2.5 rounded-xl border border-slate-200">
                    غير مصرح لهذا الحساب برفع أو تعديل صور المنتج.
                  </p>
                )}

                {productForm.images.length > 0 && (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-2">
                    {productForm.images.map((img, idx) => (
                      <div key={idx} className="relative group aspect-square rounded-xl overflow-hidden border border-slate-200 bg-white">
                        <img src={sanitizeUrl(img, DEFAULT_IMAGE)} alt={`Thumb ${idx}`} className="w-full h-full object-cover" />
                        {canUploadImages && (
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            className="absolute top-1 right-1 bg-rose-600 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                        {idx === 0 && (
                          <span className="absolute bottom-0 inset-x-0 bg-emerald-600 text-white text-[9px] text-center font-bold py-0.5">
                            الرئيسية
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Dedicated Product Video Section: Phone Gallery & URL */}
              {(canUploadVideos || Boolean(productForm.video)) && (
                <div className="space-y-3 bg-purple-50/60 p-4 rounded-2xl border border-purple-200/90">
                  <div className="flex items-center justify-between">
                    <label className="block font-black text-slate-800 flex items-center gap-1.5 text-xs">
                      <Video className="w-4 h-4 text-purple-600" />
                      <span>فيديو المنتج التفاعلي (من معرض الهاتف أو رابط خارجي)</span>
                    </label>
                    {productForm.video && (
                      <span className="bg-purple-100 text-purple-800 border border-purple-300 text-[10px] font-black px-2 py-0.5 rounded-md">
                        فيديو جاهز للعرض ✓
                      </span>
                    )}
                  </div>

                  {/* If video exists: Show preview player and controls */}
                  {productForm.video ? (
                    <div className="space-y-3 bg-white p-3.5 rounded-xl border border-purple-200 shadow-2xs">
                      <div className="relative rounded-xl overflow-hidden bg-slate-950 aspect-video max-h-56 flex items-center justify-center">
                        <video
                          src={productForm.video}
                          controls
                          playsInline
                          className="w-full h-full object-contain"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 text-xs">
                        {/* Toggle Primary View: Video vs Image */}
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-bold text-slate-600">الواجهة الرئيسية:</span>
                          <button
                            type="button"
                            onClick={() => setProductForm(prev => ({ ...prev, primaryMediaType: 'video' }))}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                              productForm.primaryMediaType === 'video'
                                ? 'bg-purple-600 text-white shadow-xs'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            🎬 الفيديو أولاً
                          </button>
                          <button
                            type="button"
                            onClick={() => setProductForm(prev => ({ ...prev, primaryMediaType: 'image' }))}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                              productForm.primaryMediaType === 'image'
                                ? 'bg-purple-600 text-white shadow-xs'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            🖼️ الصورة أولاً
                          </button>
                        </div>

                        {/* Remove video button */}
                        {canUploadVideos && (
                          <button
                            type="button"
                            onClick={handleRemoveVideo}
                            className="flex items-center gap-1 text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
                            title="حذف الفيديو"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>حذف الفيديو</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ) : canUploadVideos ? (
                    /* No video selected yet: big action button to pick from device gallery */
                    <div className="space-y-3">
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <label className="cursor-pointer flex-1 bg-purple-600 hover:bg-purple-700 text-white font-bold p-3 rounded-xl text-xs flex items-center justify-center gap-2 shadow-xs transition-all active:scale-[0.99]">
                          <Video className="w-4 h-4" />
                          <span>{isVideoUploading ? 'جارٍ قراءة ورفع الفيديو...' : '📁 اختيار ورفع فيديو من المعرض / الهاتف'}</span>
                          <input
                            ref={videoSectionFileInputRef}
                            type="file"
                            accept="video/*,video/mp4,video/quicktime,video/webm"
                            className="hidden"
                            disabled={isVideoUploading}
                            onChange={handleVideoFileUpload}
                          />
                        </label>
                      </div>

                      <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                          <div className="w-full border-t border-purple-200/60" />
                        </div>
                        <div className="relative flex justify-center text-[10px] uppercase">
                          <span className="bg-purple-50/60 px-2 text-slate-400 font-bold">أو إدخال رابط فيديو خارجي</span>
                        </div>
                      </div>

                      <input
                        type="url"
                        placeholder="https://.../video.mp4"
                        value={productForm.video}
                        onChange={(e) => setProductForm({ ...productForm, video: e.target.value })}
                        className="w-full bg-white border border-slate-200 rounded-xl p-2.5 outline-none focus:border-purple-500 text-xs font-mono"
                      />
                    </div>
                  ) : null}
                </div>
              )}

              {/* Tags Section */}
              <div className="space-y-2 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <label className="block font-bold text-slate-700 flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-brand-600" />
                  <span>الوسوم والهاشتاغات للمنتج</span>
                </label>
                {canEditBasicInfo && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={30}
                      placeholder="أضف هاشتاغ جديد (مثال: #جديد)..."
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      className="flex-1 bg-white border border-slate-200 rounded-xl p-2 text-xs outline-none focus:border-brand-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddTag}
                      className="bg-slate-800 hover:bg-slate-900 text-white font-bold px-3 py-2 rounded-xl text-xs shrink-0 cursor-pointer"
                    >
                      إضافة وسم
                    </button>
                  </div>
                )}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {productForm.tags.map((tg, idx) => (
                    <span key={idx} className="bg-pink-100 text-[#DF7E93] text-xs font-bold px-2.5 py-1 rounded-xl flex items-center gap-1">
                      <span>{tg}</span>
                      {canEditBasicInfo && (
                        <button type="button" onClick={() => handleRemoveTag(tg)} className="hover:text-rose-700 cursor-pointer">
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              </div>

              {/* Product Available Colors Section (Three-Tier Selection + Optional Image Linking) */}
              <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                    <Palette className="w-4 h-4 text-[#DF7E93]" />
                    <span>ألوان المنتج المتاحة (3 خيارات للإضافة والربط)</span>
                    <span className="text-[10px] text-slate-400 font-normal">
                      ({(productForm.availableColors || []).length} ألوان مضافة)
                    </span>
                  </label>
                  {!canEditColors && (
                    <span className="text-[10px] text-rose-500 font-bold bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-lg">
                      🔒 ليس لديك صلاحية تعديل الألوان
                    </span>
                  )}
                </div>

                {canEditColors && (
                  <div className="space-y-3 bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
                    {/* Mode Tabs */}
                    <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setColorMode('name')}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer text-center ${
                          colorMode === 'name' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        1. الاسم فقط
                      </button>
                      <button
                        type="button"
                        onClick={() => setColorMode('color')}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer text-center flex items-center justify-center gap-1 ${
                          colorMode === 'color' ? 'bg-[#DF7E93] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Palette className="w-3.5 h-3.5" />
                        <span>2. الاسم مع اللون</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setColorMode('image')}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer text-center flex items-center justify-center gap-1 ${
                          colorMode === 'image' ? 'bg-purple-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>3. الاسم مع صورة</span>
                      </button>
                    </div>

                    {/* Mode 1: Name Only */}
                    {colorMode === 'name' && (
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            maxLength={40}
                            placeholder="اكتب اسم اللون (مثال: أبيض ناصع، أخضر ملكي)..."
                            value={colorInput}
                            onChange={(e) => setColorInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddColor();
                              }
                            }}
                            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs outline-none focus:border-slate-900 focus:bg-white"
                          />
                        </div>

                        {/* Optional Gallery Image Link */}
                        <div className="space-y-1 pt-1">
                          <div className="flex items-center justify-between text-[11px] text-slate-500 font-bold">
                            <span className="flex items-center gap-1">
                              <Link2 className="w-3.5 h-3.5 text-slate-400" />
                              <span>ربط بصورة من المعرض (اختياري - تقلب الصورة تلقائياً عند النقر):</span>
                            </span>
                            {colorLinkedImageIndex !== null && (
                              <button
                                type="button"
                                onClick={() => setColorLinkedImageIndex(null)}
                                className="text-[10px] text-rose-500 hover:underline cursor-pointer"
                              >
                                إلغاء الربط
                              </button>
                            )}
                          </div>
                          {(productForm.images || []).length === 0 ? (
                            <p className="text-[10px] text-slate-400 italic">ارفع صوراً للمنتج بالأعلى لتتمكن من ربطها هنا.</p>
                          ) : (
                            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                              {productForm.images.map((imgUrl, imgIdx) => (
                                <button
                                  key={imgIdx}
                                  type="button"
                                  onClick={() => setColorLinkedImageIndex(colorLinkedImageIndex === imgIdx ? null : imgIdx)}
                                  className={`relative w-12 h-12 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                                    colorLinkedImageIndex === imgIdx
                                      ? 'border-[#DF7E93] ring-2 ring-pink-200 scale-105'
                                      : 'border-slate-200 hover:border-slate-300 opacity-70 hover:opacity-100'
                                  }`}
                                >
                                  <img src={imgUrl} alt={`صورة ${imgIdx + 1}`} className="w-full h-full object-cover" />
                                  {colorLinkedImageIndex === imgIdx && (
                                    <span className="absolute inset-0 bg-[#DF7E93]/30 flex items-center justify-center">
                                      <Check className="w-4 h-4 text-white drop-shadow-sm font-bold" />
                                    </span>
                                  )}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Mode 2: Name + Color Swatch (Single 2D Interactive Spectrum Box) */}
                    {colorMode === 'color' && (
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-slate-700 block">
                            اسم اللون المختار:
                          </label>
                          <input
                            type="text"
                            maxLength={40}
                            placeholder="اكتب اسم اللون أو اختر من المربع بالأسفل..."
                            value={colorInput}
                            onChange={(e) => setColorInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddColor();
                              }
                            }}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs outline-none focus:border-[#DF7E93] focus:bg-white font-bold text-slate-900"
                          />
                        </div>

                        {/* Single 2D Interactive Color Spectrum Box with Hover & Click Selection */}
                        <InteractiveColorBox
                          colorHex={colorHex}
                          onChangeHex={(newHex) => setColorHex(newHex)}
                          onSuggestName={(suggestedName) => {
                            if (!colorInput || PRESET_COLORS.includes(colorInput) || colorInput === 'لون مخصص') {
                              setColorInput(suggestedName);
                            }
                          }}
                          label="مربع الألوان الشامل (مرر المؤشر واضغط لاختيار اللون فوراً)"
                        />

                        {/* Optional Gallery Image Link */}
                        <div className="space-y-1 pt-1 border-t border-slate-100">
                          <div className="flex items-center justify-between text-[11px] text-slate-500 font-bold">
                            <span className="flex items-center gap-1">
                              <Link2 className="w-3.5 h-3.5 text-slate-400" />
                              <span>ربط بصورة من المعرض (اختياري - تقلب الصورة تلقائياً عند النقر):</span>
                            </span>
                            {colorLinkedImageIndex !== null && (
                              <button
                                type="button"
                                onClick={() => setColorLinkedImageIndex(null)}
                                className="text-[10px] text-rose-500 hover:underline cursor-pointer"
                              >
                                إلغاء الربط
                              </button>
                            )}
                          </div>
                          {(productForm.images || []).length === 0 ? (
                            <p className="text-[10px] text-slate-400 italic">ارفع صوراً للمنتج بالأعلى لتتمكن من ربطها هنا.</p>
                          ) : (
                            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                              {productForm.images.map((imgUrl, imgIdx) => (
                                <button
                                  key={imgIdx}
                                  type="button"
                                  onClick={() => setColorLinkedImageIndex(colorLinkedImageIndex === imgIdx ? null : imgIdx)}
                                  className={`relative w-12 h-12 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                                    colorLinkedImageIndex === imgIdx
                                      ? 'border-[#DF7E93] ring-2 ring-pink-200 scale-105'
                                      : 'border-slate-200 hover:border-slate-300 opacity-70 hover:opacity-100'
                                  }`}
                                >
                                  <img src={imgUrl} alt={`صورة ${imgIdx + 1}`} className="w-full h-full object-cover" />
                                  {colorLinkedImageIndex === imgIdx && (
                                    <span className="absolute inset-0 bg-[#DF7E93]/30 flex items-center justify-center">
                                      <Check className="w-4 h-4 text-white drop-shadow-sm font-bold" />
                                    </span>
                                  )}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Mode 3: Name + Image Thumbnail */}
                    {colorMode === 'image' && (
                      <div className="space-y-2.5">
                        <input
                          type="text"
                          maxLength={40}
                          placeholder="اسم اللون (مثال: وردي، أزرق، كحلي)..."
                          value={colorInput}
                          onChange={(e) => setColorInput(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs outline-none focus:border-purple-600 focus:bg-white"
                        />

                        <div className="space-y-1">
                          <span className="text-[11px] font-bold text-slate-700 block">
                            اختر الصورة المطابقة لهذا اللون من معرض صور المنتج:
                          </span>
                          {(productForm.images || []).length === 0 ? (
                            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-800">
                              ⚠️ يرجى رفع صور للمنتج أولاً من قسم (صور وفيديو المنتج) بالأعلى لتحديد صورة مصغرة لهذا اللون.
                            </div>
                          ) : (
                            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                              {productForm.images.map((imgUrl, imgIdx) => (
                                <button
                                  key={imgIdx}
                                  type="button"
                                  onClick={() => setColorImageIndex(imgIdx)}
                                  className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                                    (colorImageIndex === imgIdx || (colorImageIndex === null && imgIdx === 0))
                                      ? 'border-purple-600 ring-2 ring-purple-200 scale-105 shadow-xs'
                                      : 'border-slate-200 opacity-70 hover:opacity-100 hover:border-slate-400'
                                  }`}
                                >
                                  <img src={imgUrl} alt={`صورة ${imgIdx + 1}`} className="w-full h-full object-cover" />
                                  {(colorImageIndex === imgIdx || (colorImageIndex === null && imgIdx === 0)) && (
                                    <span className="absolute top-1 right-1 w-4 h-4 bg-purple-600 text-white rounded-full flex items-center justify-center">
                                      <Check className="w-3 h-3 font-bold" />
                                    </span>
                                  )}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Add Color Action Button */}
                    <button
                      type="button"
                      onClick={handleAddColor}
                      className="w-full bg-[#DF7E93] hover:bg-[#d46d84] text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer flex items-center justify-center gap-1.5 shadow-xs transition-all"
                    >
                      <Plus className="w-4 h-4" />
                      <span>إضافة هذا اللون للخيارات المتاحة</span>
                    </button>
                  </div>
                )}

                {/* Active Selected Colors */}
                <div className="pt-1">
                  <span className="text-[11px] font-bold text-slate-500 block mb-1.5">الألوان المعتمدة الحالية للمنتج:</span>
                  {(productForm.availableColors || []).length === 0 ? (
                    <p className="text-[11px] text-slate-400 italic bg-white p-2.5 rounded-xl border border-dashed border-slate-200 text-center">
                      لم يتم تحديد ألوان لهذا المنتج بعد
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {productForm.availableColors.map((c, idx) => {
                        const name = typeof c === 'string' ? c : c.name;
                        const type = typeof c === 'object' ? (c.type || (c.imageUrl ? 'image' : (c.hex ? 'color' : 'name'))) : 'color';
                        const hex = typeof c === 'object' ? c.hex : null;
                        const img = typeof c === 'object' ? c.imageUrl : null;

                        return (
                          <span
                            key={idx}
                            className="bg-white border border-slate-200 text-slate-800 text-xs font-bold px-2.5 py-1.5 rounded-xl flex items-center gap-2 shadow-2xs"
                          >
                            {type === 'image' && img ? (
                              <img src={img} alt={name} className="w-5 h-5 rounded-md object-cover border border-slate-200" />
                            ) : type === 'color' ? (
                              <span
                                className="w-3 h-3 rounded-full border border-black/10 inline-block shadow-2xs shrink-0"
                                style={{ backgroundColor: hex || '#DF7E93' }}
                              />
                            ) : (
                              <span className="text-[10px] text-slate-400 font-mono font-bold">#</span>
                            )}
                            
                            <span>{name}</span>

                            {img && type !== 'image' && (
                              <span title="مرتبط بصورة من المعرض">
                                <Link2 className="w-3 h-3 text-[#DF7E93]" />
                              </span>
                            )}

                            {canEditColors && (
                              <button
                                type="button"
                                onClick={() => handleRemoveColor(c)}
                                className="text-slate-400 hover:text-rose-600 cursor-pointer p-0.5 rounded transition-colors"
                                title="حذف هذا اللون"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Product Available Sizes Section (Three-Tier Selection + Optional Image Linking) */}
              <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                    <Ruler className="w-4 h-4 text-indigo-600" />
                    <span>مقاسات المنتج المتاحة (3 خيارات للإضافة والربط)</span>
                    <span className="text-[10px] text-slate-400 font-normal">
                      ({(productForm.availableSizes || []).length} مقاسات مضافة)
                    </span>
                  </label>
                  {!canEditSizes && (
                    <span className="text-[10px] text-rose-500 font-bold bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-lg">
                      🔒 ليس لديك صلاحية تعديل المقاسات
                    </span>
                  )}
                </div>

                {canEditSizes && (
                  <div className="space-y-3 bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
                    {/* Mode Tabs */}
                    <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setSizeMode('name')}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer text-center ${
                          sizeMode === 'name' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        1. الاسم فقط
                      </button>
                      <button
                        type="button"
                        onClick={() => setSizeMode('color')}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer text-center flex items-center justify-center gap-1 ${
                          sizeMode === 'color' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Palette className="w-3.5 h-3.5" />
                        <span>2. الاسم مع اللون</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSizeMode('image')}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer text-center flex items-center justify-center gap-1 ${
                          sizeMode === 'image' ? 'bg-purple-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>3. الاسم مع صورة</span>
                      </button>
                    </div>

                    {/* Mode 1: Name Only */}
                    {sizeMode === 'name' && (
                      <div className="space-y-2">
                        <input
                          type="text"
                          maxLength={40}
                          placeholder="المقاس (مثال: 0-3 أشهر، حديث الولادة، مقاس موحد)..."
                          value={sizeInput}
                          onChange={(e) => setSizeInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddSize();
                            }
                          }}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs outline-none focus:border-indigo-600 focus:bg-white"
                        />

                        {/* Preset Quick Sizes */}
                        <div className="space-y-1">
                          <span className="text-[10px] text-slate-400 font-bold block">مقاسات مقترحة سريعة:</span>
                          <div className="flex flex-wrap gap-1.5">
                            {PRESET_SIZES.map((ps, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setSizeInput(ps)}
                                className="text-[11px] px-2.5 py-1 rounded-xl font-bold bg-slate-50 hover:bg-indigo-50 text-slate-700 border border-slate-200 hover:border-indigo-300 transition-all flex items-center gap-1 cursor-pointer"
                              >
                                <span>{ps}</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Optional Gallery Image Link */}
                        <div className="space-y-1 pt-1 border-t border-slate-100">
                          <div className="flex items-center justify-between text-[11px] text-slate-500 font-bold">
                            <span className="flex items-center gap-1">
                              <Link2 className="w-3.5 h-3.5 text-slate-400" />
                              <span>ربط بصورة من المعرض (اختياري - تقلب الصورة تلقائياً عند النقر):</span>
                            </span>
                            {sizeLinkedImageIndex !== null && (
                              <button
                                type="button"
                                onClick={() => setSizeLinkedImageIndex(null)}
                                className="text-[10px] text-rose-500 hover:underline cursor-pointer"
                              >
                                إلغاء الربط
                              </button>
                            )}
                          </div>
                          {(productForm.images || []).length === 0 ? (
                            <p className="text-[10px] text-slate-400 italic">ارفع صوراً للمنتج بالأعلى لتتمكن من ربطها هنا.</p>
                          ) : (
                            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                              {productForm.images.map((imgUrl, imgIdx) => (
                                <button
                                  key={imgIdx}
                                  type="button"
                                  onClick={() => setSizeLinkedImageIndex(sizeLinkedImageIndex === imgIdx ? null : imgIdx)}
                                  className={`relative w-12 h-12 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                                    sizeLinkedImageIndex === imgIdx
                                      ? 'border-indigo-600 ring-2 ring-indigo-200 scale-105'
                                      : 'border-slate-200 hover:border-slate-300 opacity-70 hover:opacity-100'
                                  }`}
                                >
                                  <img src={imgUrl} alt={`صورة ${imgIdx + 1}`} className="w-full h-full object-cover" />
                                  {sizeLinkedImageIndex === imgIdx && (
                                    <span className="absolute inset-0 bg-indigo-600/30 flex items-center justify-center">
                                      <Check className="w-4 h-4 text-white drop-shadow-sm font-bold" />
                                    </span>
                                  )}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Mode 2: Name + Accent Color */}
                    {sizeMode === 'color' && (
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-slate-700 block">
                            اسم المقاس:
                          </label>
                          <input
                            type="text"
                            maxLength={40}
                            placeholder="اسم المقاس (مثال: مقاس خاص، تفصيل ملكي)..."
                            value={sizeInput}
                            onChange={(e) => setSizeInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddSize();
                              }
                            }}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs outline-none focus:border-indigo-600 focus:bg-white font-bold text-slate-900"
                          />
                        </div>

                        {/* Interactive Color Box for Size Accent */}
                        <InteractiveColorBox
                          colorHex={sizeHex}
                          onChangeHex={(newHex) => setSizeHex(newHex)}
                          label="مربع الألوان لاختيار لون تمييز المقاس"
                        />

                        {/* Optional Gallery Image Link */}
                        <div className="space-y-1 pt-1 border-t border-slate-100">
                          <div className="flex items-center justify-between text-[11px] text-slate-500 font-bold">
                            <span className="flex items-center gap-1">
                              <Link2 className="w-3.5 h-3.5 text-slate-400" />
                              <span>ربط بصورة من المعرض (اختياري - تقلب الصورة تلقائياً عند النقر):</span>
                            </span>
                            {sizeLinkedImageIndex !== null && (
                              <button
                                type="button"
                                onClick={() => setSizeLinkedImageIndex(null)}
                                className="text-[10px] text-rose-500 hover:underline cursor-pointer"
                              >
                                إلغاء الربط
                              </button>
                            )}
                          </div>
                          {(productForm.images || []).length === 0 ? (
                            <p className="text-[10px] text-slate-400 italic">ارفع صوراً للمنتج بالأعلى لتتمكن من ربطها هنا.</p>
                          ) : (
                            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                              {productForm.images.map((imgUrl, imgIdx) => (
                                <button
                                  key={imgIdx}
                                  type="button"
                                  onClick={() => setSizeLinkedImageIndex(sizeLinkedImageIndex === imgIdx ? null : imgIdx)}
                                  className={`relative w-12 h-12 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                                    sizeLinkedImageIndex === imgIdx
                                      ? 'border-indigo-600 ring-2 ring-indigo-200 scale-105'
                                      : 'border-slate-200 hover:border-slate-300 opacity-70 hover:opacity-100'
                                  }`}
                                >
                                  <img src={imgUrl} alt={`صورة ${imgIdx + 1}`} className="w-full h-full object-cover" />
                                  {sizeLinkedImageIndex === imgIdx && (
                                    <span className="absolute inset-0 bg-indigo-600/30 flex items-center justify-center">
                                      <Check className="w-4 h-4 text-white drop-shadow-sm font-bold" />
                                    </span>
                                  )}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Mode 3: Name + Image Thumbnail */}
                    {sizeMode === 'image' && (
                      <div className="space-y-2.5">
                        <input
                          type="text"
                          maxLength={40}
                          placeholder="المقاس (مثال: طقم استقبال كامل، جدول المقاسات)..."
                          value={sizeInput}
                          onChange={(e) => setSizeInput(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs outline-none focus:border-purple-600 focus:bg-white"
                        />

                        <div className="space-y-1">
                          <span className="text-[11px] font-bold text-slate-700 block">
                            اختر الصورة المطابقة لهذا المقاس من معرض صور المنتج:
                          </span>
                          {(productForm.images || []).length === 0 ? (
                            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-800">
                              ⚠️ يرجى رفع صور للمنتج أولاً من قسم (صور وفيديو المنتج) بالأعلى لتحديد صورة مصغرة لهذا المقاس.
                            </div>
                          ) : (
                            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                              {productForm.images.map((imgUrl, imgIdx) => (
                                <button
                                  key={imgIdx}
                                  type="button"
                                  onClick={() => setSizeImageIndex(imgIdx)}
                                  className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                                    (sizeImageIndex === imgIdx || (sizeImageIndex === null && imgIdx === 0))
                                      ? 'border-purple-600 ring-2 ring-purple-200 scale-105 shadow-xs'
                                      : 'border-slate-200 opacity-70 hover:opacity-100 hover:border-slate-400'
                                  }`}
                                >
                                  <img src={imgUrl} alt={`صورة ${imgIdx + 1}`} className="w-full h-full object-cover" />
                                  {(sizeImageIndex === imgIdx || (sizeImageIndex === null && imgIdx === 0)) && (
                                    <span className="absolute top-1 right-1 w-4 h-4 bg-purple-600 text-white rounded-full flex items-center justify-center">
                                      <Check className="w-3 h-3 font-bold" />
                                    </span>
                                  )}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Add Size Action Button */}
                    <button
                      type="button"
                      onClick={handleAddSize}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer flex items-center justify-center gap-1.5 shadow-xs transition-all"
                    >
                      <Plus className="w-4 h-4" />
                      <span>إضافة هذا المقاس للخيارات المتاحة</span>
                    </button>
                  </div>
                )}

                {/* Active Selected Sizes */}
                <div className="pt-1">
                  <span className="text-[11px] font-bold text-slate-500 block mb-1.5">المقاسات المعتمدة الحالية للمنتج:</span>
                  {(productForm.availableSizes || []).length === 0 ? (
                    <p className="text-[11px] text-slate-400 italic bg-white p-2.5 rounded-xl border border-dashed border-slate-200 text-center">
                      لم يتم تحديد مقاسات لهذا المنتج بعد
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {productForm.availableSizes.map((s, idx) => {
                        const name = typeof s === 'string' ? s : s.name;
                        const type = typeof s === 'object' ? (s.type || (s.imageUrl ? 'image' : (s.hex ? 'color' : 'name'))) : 'name';
                        const hex = typeof s === 'object' ? s.hex : null;
                        const img = typeof s === 'object' ? s.imageUrl : null;

                        return (
                          <span
                            key={idx}
                            className="bg-white border border-indigo-200 text-slate-800 text-xs font-bold px-2.5 py-1.5 rounded-xl flex items-center gap-2 shadow-2xs"
                          >
                            {type === 'image' && img ? (
                              <img src={img} alt={name} className="w-5 h-5 rounded-md object-cover border border-slate-200" />
                            ) : type === 'color' ? (
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-black/10 inline-block shrink-0"
                                style={{ backgroundColor: hex || '#6366F1' }}
                              />
                            ) : (
                              <span className="text-indigo-600 font-extrabold text-[10px]">#</span>
                            )}

                            <span>{name}</span>

                            {img && type !== 'image' && (
                              <span title="مرتبط بصورة من المعرض">
                                <Link2 className="w-3 h-3 text-indigo-600" />
                              </span>
                            )}

                            {canEditSizes && (
                              <button
                                type="button"
                                onClick={() => handleRemoveSize(s)}
                                className="text-slate-400 hover:text-rose-600 cursor-pointer p-0.5 rounded transition-colors"
                                title="حذف هذا المقاس"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Custom Embroidery & Stock */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <label className={`flex items-start gap-2.5 p-3 rounded-xl border select-none ${
                  !currentOperatorPerms.canToggleCustomName 
                    ? 'bg-slate-100 opacity-60 cursor-not-allowed border-slate-200' 
                    : 'bg-slate-50 border-slate-200 cursor-pointer hover:bg-slate-100/70'
                }`}>
                  <input
                    type="checkbox"
                    disabled={!currentOperatorPerms.canToggleCustomName}
                    checked={productForm.hasCustomName}
                    onChange={(e) => setProductForm({ ...productForm, hasCustomName: e.target.checked })}
                    className="w-4 h-4 accent-brand-600 rounded mt-0.5"
                  />
                  <div>
                    <span className="font-bold text-slate-800 text-xs block">تطريز وتعديل اسم المولود متاح</span>
                    {!currentOperatorPerms.canToggleCustomName ? (
                      <span className="text-[10px] text-rose-500 font-bold block mt-0.5">ليس لديك صلاحية لتعديل خيار التطريز</span>
                    ) : (
                      <span className="text-[10px] text-slate-500 block mt-0.5">يتيح للعميل كتابة اسم المولود واختيار لون الخيط</span>
                    )}
                  </div>
                </label>

                <label className={`flex items-start gap-2.5 p-3 rounded-xl border select-none ${
                  !currentOperatorPerms.canToggleStock 
                    ? 'bg-slate-100 opacity-60 cursor-not-allowed border-slate-200' 
                    : 'bg-slate-50 border-slate-200 cursor-pointer hover:bg-slate-100/70'
                }`}>
                  <input
                    type="checkbox"
                    disabled={!currentOperatorPerms.canToggleStock}
                    checked={productForm.inStock}
                    onChange={(e) => setProductForm({ ...productForm, inStock: e.target.checked })}
                    className="w-4 h-4 accent-emerald-600 rounded mt-0.5"
                  />
                  <div>
                    <span className="font-bold text-slate-800 text-xs block">
                      {productForm.inStock ? 'المنتج متوفر بالمخزون حالياً ✓' : 'المنتج غير متوفر (نفدت الكمية) ✕'}
                    </span>
                    {!currentOperatorPerms.canToggleStock ? (
                      <span className="text-[10px] text-rose-500 font-bold block mt-0.5">ليس لديك صلاحية لتعديل توفر المخزون</span>
                    ) : (
                      <span className="text-[10px] text-slate-500 block mt-0.5">التحكم في ظهور زر الشراء أو شارة نفدت الكمية</span>
                    )}
                  </div>
                </label>
              </div>

              {/* Description */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">وصف المنتج ومميزاته</label>
                <textarea
                  rows={3}
                  maxLength={800}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:border-brand-500 text-xs font-medium"
                />
              </div>

              {/* Submit Button */}
              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCloseProductModal}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  رجوع
                </button>
                <button
                  type="submit"
                  className="bg-[#DF7E93] hover:bg-[#D46B82] text-white font-bold px-6 py-2.5 rounded-xl shadow-md transition-all active:scale-95"
                >
                  {editingProduct ? 'حفظ التعديلات' : 'إضافة المنتج'}
                </button>
              </div>

            </form>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ======================================================== */}
      {/* PAGE 2: ADD / EDIT CATEGORY FULL VIEW */}
      {/* ======================================================== */}
      {isCategoryModalOpen && createPortal(
        <div 
          ref={categoryModalContainerRef}
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[9990] bg-slate-50 overflow-y-auto flex flex-col"
        >
          {/* Full-Page Sticky Header */}
          <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-6 py-3.5 shadow-2xs shrink-0">
            <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={handleCloseCategoryModal}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black transition-all cursor-pointer shrink-0"
                  title="العودة"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>رجوع</span>
                </button>
                <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">
                  {editingCategory ? `تعديل قسم: ${editingCategory.name}` : 'صفحة إضافة قسم جديد'}
                </h3>
              </div>
            </div>
          </header>

          <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-5 sm:py-8">
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-8 space-y-5">

            {categoryFormError && (
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3 flex items-center gap-2 text-rose-700 text-xs font-bold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{categoryFormError}</span>
              </div>
            )}

            <form onSubmit={handleCategorySubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">اسم القسم المعروض *</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  placeholder="مثال: أطقم الاستقبال الملكية"
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:border-brand-500 text-xs font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">اسم الستوري المختصر (للدائرة أعلى الموقع) *</label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  placeholder="مثال: استقبال"
                  value={categoryStoryName}
                  onChange={(e) => setCategoryStoryName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:border-brand-500 text-xs font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">العبارة المميزة أعلى عنوان القسم (شارة ✨)</label>
                <input
                  type="text"
                  maxLength={140}
                  placeholder="مثال: كل غرزة تحكي قصة حب باسم صغيرك"
                  value={categoryTagline}
                  onChange={(e) => setCategoryTagline(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:border-brand-500 text-xs font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">وصف القسم (يظهر أسفل عنوان القسم)</label>
                <input
                  type="text"
                  maxLength={200}
                  placeholder="مثال: أطقم استقبال للمستشفى والزيارات من أقمشة تركية فاخرة"
                  value={categorySubtitle}
                  onChange={(e) => setCategorySubtitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:border-brand-500 text-xs font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">صورة بنر القسم (رابط URL أو رفع)</label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    placeholder="https://.../banner.jpg"
                    value={categoryImage}
                    onChange={(e) => setCategoryImage(e.target.value)}
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-mono outline-none focus:border-brand-500"
                  />
                  <label className="cursor-pointer bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-xl text-xs font-bold shrink-0 flex items-center gap-1">
                    <Upload className="w-3.5 h-3.5" />
                    <span>رفع</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          if (file.size > MAX_UPLOAD_SIZE_BYTES) {
                            showToast('حجم بنر القسم كبير جداً! الحد الأقصى 5 ميجابايت.');
                            return;
                          }
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            if (typeof reader.result === 'string') {
                              setCategoryImage(reader.result);
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCloseCategoryModal}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold cursor-pointer"
                >
                  رجوع
                </button>
                <button
                  type="submit"
                  className="bg-[#DF7E93] hover:bg-[#D46B82] text-white font-bold px-6 py-2.5 rounded-xl shadow-md transition-all active:scale-95"
                >
                  {editingCategory ? 'حفظ التعديلات' : 'إضافة القسم'}
                </button>
              </div>
            </form>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ======================================================== */}
      {/* PAGE 3: ORDER DETAILS FULL VIEW */}
      {/* ======================================================== */}
      {selectedOrder && createPortal(
        <div 
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[9990] bg-slate-50 overflow-y-auto flex flex-col"
        >
          {/* Full-Page Sticky Header */}
          <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-6 py-3.5 shadow-2xs shrink-0">
            <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black transition-all cursor-pointer shrink-0"
                  title="العودة"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>رجوع</span>
                </button>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">تفاصيل الطلب: {selectedOrder.id}</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">تاريخ الطلب: {selectedOrder.date || 'اليوم'}</p>
                </div>
              </div>
            </div>
          </header>

          <div className="flex-1 w-full max-w-4xl mx-auto px-3 sm:px-6 py-5 sm:py-8">
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-8 space-y-5">

            {/* Customer Details Box */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-1.5 text-xs">
              <p><strong className="text-slate-900">العميل:</strong> {selectedOrder.customer?.name || 'غير معروف'}</p>
              <p><strong className="text-slate-900">الهاتف:</strong> <span dir="ltr">{selectedOrder.customer?.phone || 'غير مسجل'}</span></p>
              <p><strong className="text-slate-900">العنوان:</strong> {selectedOrder.customer?.city || ''} - {selectedOrder.customer?.address || ''}</p>
              <p><strong className="text-slate-900">طريقة الدفع:</strong> {getPaymentMethodLabel(selectedOrder.customer?.paymentMethod, settingsForm.paymentMethodsConfig)}</p>
              {selectedOrder.customer?.paymentReference && (
                <p>
                  <strong className="text-slate-900">الرقم المرجعي:</strong>{' '}
                  <span className="font-mono font-bold text-brand-700">{selectedOrder.customer.paymentReference}</span>
                </p>
              )}
              {Array.isArray(selectedOrder.customer?.paymentDetails) && selectedOrder.customer.paymentDetails.length > 0 && (
                <div className="pt-2 mt-2 border-t border-slate-200 space-y-2">
                  <p className="font-black text-slate-800 text-[11px]">تفاصيل ومرفقات الدفع المرسلة:</p>
                  {selectedOrder.customer.paymentDetails.map((detail, dIdx) => (
                    <div key={detail.id || dIdx} className="bg-white border border-slate-200 rounded-xl p-2.5">
                      <span className="text-[11px] font-bold text-slate-600 block mb-1">{detail.label}:</span>
                      {detail.type === 'image' ? (
                        <a href={sanitizeUrl(detail.value, '')} target="_blank" rel="noopener noreferrer" className="inline-block">
                          <img
                            src={sanitizeUrl(detail.value, DEFAULT_IMAGE)}
                            alt={detail.label}
                            className="max-h-48 rounded-xl border border-slate-200 object-contain hover:opacity-90 transition-opacity"
                          />
                        </a>
                      ) : (
                        <span className="font-mono font-bold text-slate-900 text-xs break-all">{detail.value}</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {(!selectedOrder.customer?.paymentDetails || selectedOrder.customer.paymentDetails.length === 0) && selectedOrder.customer?.paymentReceiptImage && (
                <div className="pt-2 mt-2 border-t border-slate-200">
                  <span className="font-bold text-slate-800 block mb-1">صورة إشعار التحويل:</span>
                  <a href={sanitizeUrl(selectedOrder.customer.paymentReceiptImage, '')} target="_blank" rel="noopener noreferrer" className="inline-block">
                    <img
                      src={sanitizeUrl(selectedOrder.customer.paymentReceiptImage, DEFAULT_IMAGE)}
                      alt="إشعار التحويل"
                      className="max-h-48 rounded-xl border border-slate-200 object-contain"
                    />
                  </a>
                </div>
              )}
            </div>

            {/* Order Items List */}
            <div className="space-y-3">
              <h4 className="font-bold text-slate-800 text-xs">الأصناف والتطريز المطلوب ({selectedOrder.items?.length || 0}):</h4>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {(Array.isArray(selectedOrder.items) ? selectedOrder.items : []).map((item, idx) => {
                  const sizeVal = item.selectedSize || item.size;
                  const colorVal = item.selectedColor || item.color;
                  const embroideryVal = item.customBabyName || item.embroideryName;
                  return (
                    <div key={idx} className="p-3 bg-white rounded-2xl border border-slate-200 flex items-center gap-3">
                      <img 
                        src={sanitizeUrl(item.image, DEFAULT_IMAGE)} 
                        alt={item.name || 'منتج'} 
                        className="w-12 h-12 rounded-xl object-cover shrink-0" 
                      />
                      <div className="flex-1 text-xs">
                        <p className="font-bold text-slate-900">{item.name}</p>
                        <div className="flex flex-wrap gap-1 mt-1 text-[11px] text-slate-600">
                          {sizeVal && <span className="bg-slate-100 px-1.5 py-0.2 rounded font-bold">المقاس: {sizeVal}</span>}
                          {colorVal && <span className="bg-slate-100 px-1.5 py-0.2 rounded font-bold">اللون: {colorVal}</span>}
                          {embroideryVal && (
                            <span className="bg-amber-50 text-amber-900 border border-amber-200 px-1.5 py-0.2 rounded font-black">
                              تطريز اسم: "{embroideryVal}"
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-left shrink-0">
                        <span className="font-bold text-slate-900 text-xs">{item.price} ر.س</span>
                        <span className="block text-[10px] text-slate-400">الكمية: {item.quantity || 1}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Price breakdown */}
            <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>المجموع الفرعي:</span>
                <span>{selectedOrder.subtotal || selectedOrder.total || 0} ر.س</span>
              </div>
              {selectedOrder.discountAmount > 0 && (
                <div className="flex justify-between text-rose-600">
                  <span>الخصم:</span>
                  <span>-{selectedOrder.discountAmount} ر.س</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>رسوم التوصيل:</span>
                <span className="font-bold">
                  {selectedOrder.shippingPendingApproval && !selectedOrder.shippingApprovedByAdmin
                    ? 'بانتظار موافقة وتحديد الأدمن'
                    : selectedOrder.shippingCost === 0
                      ? 'مجاني'
                      : `${selectedOrder.shippingCost ?? 0} ر.س`}
                </span>
              </div>
              <div className="flex justify-between font-black text-slate-900 text-sm pt-1 border-t border-slate-100">
                <span>الإجمالي النهائي:</span>
                <span>{selectedOrder.total || 0} ر.س</span>
              </div>
            </div>

            {/* Admin Order Approval & Custom Delivery Fee */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5">
              <label className="block text-xs font-black text-slate-900">
                الموافقة على الطلب وتحديد مبلغ التوصيل للعميل (ر.س):
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min="0"
                  value={orderShippingFeeInput}
                  onChange={(e) => setOrderShippingFeeInput(Math.max(0, Number(e.target.value) || 0))}
                  className="w-28 bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-black text-slate-900 text-center outline-none"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const cleanFee = Math.max(0, Math.round(Number(orderShippingFeeInput) || 0));
                    const currentMeta = getOrderStatusMeta(selectedOrder.status);
                    const targetStatus = currentMeta.isPending ? 'جاري المعالجة' : currentMeta.value;
                    if (typeof onUpdateOrderStatus === 'function') {
                      await onUpdateOrderStatus(selectedOrder.id, targetStatus, {
                        shippingCost: cleanFee,
                        approveShipping: true
                      });
                    }
                    const sub = Math.max(0, Number(selectedOrder.subtotal ?? selectedOrder.total) || 0);
                    const disc = Math.max(0, Number(selectedOrder.discountAmount) || 0);
                    setSelectedOrder((prev) =>
                      prev
                        ? {
                            ...prev,
                            status: targetStatus,
                            shippingCost: cleanFee,
                            shippingApprovedByAdmin: true,
                            shippingPendingApproval: false,
                            total: Math.max(0, sub - disc + cleanFee)
                          }
                        : prev
                    );
                  }}
                  className="flex-1 bg-[#DF7E93] hover:bg-[#D46B82] text-white font-black px-4 py-2 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>موافقة وتأكيد مبلغ التوصيل</span>
                </button>
              </div>

              {/* Status Sync & Archive Action inside Order Details */}
              <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-2">
                <select
                  value={getOrderStatusMeta(selectedOrder.status).value}
                  onChange={async (e) => {
                    const nextStatus = e.target.value;
                    if (typeof onUpdateOrderStatus === 'function') {
                      await onUpdateOrderStatus(selectedOrder.id, nextStatus);
                    }
                  }}
                  className={`flex-1 min-w-[150px] rounded-xl px-3 py-2 text-xs font-bold outline-none border cursor-pointer ${getOrderStatusMeta(selectedOrder.status).selectClass}`}
                >
                  {ORDER_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                {!isOrderArchived(selectedOrder) && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (typeof onArchiveOrder === 'function') {
                        await onArchiveOrder(selectedOrder.id);
                      } else if (typeof onUpdateOrderStatus === 'function') {
                        await onUpdateOrderStatus(selectedOrder.id, 'منتهية', { archive: true });
                      }
                    }}
                    className="bg-teal-600 hover:bg-teal-700 text-white font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Archive className="w-4 h-4" />
                    <span>إنهاء وأرشفة</span>
                  </button>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="pt-2 flex justify-between gap-2">
              <button
                type="button"
                onClick={() => openOrderWhatsApp(selectedOrder)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 shadow-sm"
              >
                <MessageCircle className="w-4 h-4" />
                <span>مراسلة العميل بالواتساب</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-5 py-2.5 rounded-xl text-xs cursor-pointer flex items-center gap-1.5"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>رجوع</span>
              </button>
            </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ======================================================== */}
      {/* PAGE 4: IN-APP CONFIRMATION FULL VIEW */}
      {/* ======================================================== */}
      {confirmDialog.isOpen && createPortal(
        <div 
          role="alertdialog"
          aria-modal="true"
          className="fixed inset-0 z-[9999] bg-slate-50 overflow-y-auto flex flex-col"
        >
          <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-6 py-3.5 shadow-2xs shrink-0">
            <div className="max-w-xl mx-auto flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null })}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black transition-all cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>رجوع</span>
              </button>
              <h3 className="text-sm sm:text-base font-black text-slate-900">{confirmDialog.title}</h3>
            </div>
          </header>

          <div className="flex-1 w-full max-w-xl mx-auto px-4 py-10">
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xs border border-slate-200/80 space-y-5 text-center">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-black text-slate-900">{confirmDialog.title}</h3>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">{confirmDialog.message}</p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null })}
                  className="flex-1 py-3 px-4 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  رجوع وإلغاء
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (typeof confirmDialog.onConfirm === 'function') {
                      confirmDialog.onConfirm();
                    }
                    setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null });
                  }}
                  className="flex-1 py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition-colors cursor-pointer"
                >
                  تأكيد الحذف
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ======================================================== */}
      {/* MODAL 5: USER PERMISSIONS MODAL (RBAC) */}
      {/* ======================================================== */}
      <UserPermissionsModal
        isOpen={isPermissionsModalOpen}
        user={selectedUserForPermissions}
        categories={safeCategories}
        onClose={() => {
          setIsPermissionsModalOpen(false);
          setSelectedUserForPermissions(null);
        }}
        onSave={(userId, newPerms, newRole) => {
          onUpdateUserPermissions(userId, newPerms, newRole);
          showToast('تم حفظ وتحديث صلاحيات المستخدم بنجاح وتطبيقها فوراً!');
        }}
      />

      {/* ======================================================== */}
      {/* MODAL 6: ADD / EDIT USER MODAL */}
      {/* ======================================================== */}
      <UserEditModal
        isOpen={isUserEditModalOpen}
        user={editingUserForEdit}
        onClose={() => {
          setIsUserEditModalOpen(false);
          setEditingUserForEdit(null);
        }}
        onSave={(userData) => {
          if (editingUserForEdit && editingUserForEdit.id) {
            onUpdateUser(editingUserForEdit.id, userData);
            showToast(`تم تحديث بيانات المستخدم (${userData.name}) بنجاح!`);
          } else {
            onAddUser(userData);
            showToast(`تمت إضافة المستخدم الجديد (${userData.name}) بنجاح!`);
          }
        }}
      />

      {/* ======================================================== */}
      {/* MODAL 7: MONTHLY OUTGOING ITEMS PRINTABLE REPORT */}
      {/* ======================================================== */}
      <OrdersMonthlyReportModal
        isOpen={isOrdersReportModalOpen}
        onClose={() => setIsOrdersReportModalOpen(false)}
        orders={safeOrders}
        products={safeProducts}
        categories={safeCategories}
        users={safeUsers}
        storeSettings={settingsForm}
      />

    </div>
  );
}
