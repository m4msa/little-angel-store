import { isValidPaymentMethodId, getPaymentMethodLabel } from './paymentMethods.js';

/**
 * Utility functions for cart, coupon, checkout validation, and order calculations.
 * Designed with defensive engineering and Clean Code principles.
 */

export const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%23fce7f3'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%23ec4899' font-size='12' font-family='sans-serif'%3Eصورة المنتج%3C/text%3E%3C/svg%3E";

/**
 * Converts Eastern Arabic numerals (٠-٩) to standard Western digits (0-9).
 * Ensures smooth typing for users on Arabic mobile keyboards.
 */
export function toEnglishDigits(str) {
  if (str === null || str === undefined) return '';
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(str).replace(/[٠-٩]/g, (d) => arabicDigits.indexOf(d).toString());
}

/**
 * Normalizes a Saudi mobile phone number to the standard 05XXXXXXXX format.
 * Accepts formats: +9665XXXXXXXX, 009665XXXXXXXX, 9665XXXXXXXX, 5XXXXXXXX, 05XXXXXXXX.
 */
export function normalizeSaudiPhone(rawPhone) {
  if (!rawPhone) return '';
  const cleaned = toEnglishDigits(rawPhone).replace(/[^\d+]/g, '');

  if (cleaned.startsWith('+966')) {
    return '0' + cleaned.slice(4);
  }
  if (cleaned.startsWith('00966')) {
    return '0' + cleaned.slice(5);
  }
  if (cleaned.startsWith('966')) {
    return '0' + cleaned.slice(3);
  }
  if (cleaned.startsWith('5') && cleaned.length === 9) {
    return '0' + cleaned;
  }
  return cleaned;
}

/**
 * Validates whether a given phone number is a valid Saudi mobile number (10 digits starting with 05).
 */
export function isValidSaudiPhone(phone) {
  const normalized = normalizeSaudiPhone(phone);
  return /^05\d{8}$/.test(normalized);
}

/**
 * Validates a customer's name: at least 3 characters, contains letters, not just punctuation/numbers.
 */
export function isValidName(name) {
  if (!name || typeof name !== 'string') return false;
  const trimmed = name.trim();
  if (trimmed.length < 3) return false;
  return /[\p{L}]/u.test(trimmed);
}

/**
 * Validates physical delivery address: at least 5 characters to ensure clear street/district info.
 */
export function isValidAddress(address) {
  if (!address || typeof address !== 'string') return false;
  return address.trim().length >= 5;
}

/**
 * Normalizes and builds the full list of configured store coupons.
 */
export function getConfiguredCoupons(storeSettings = {}) {
  const list = Array.isArray(storeSettings?.coupons)
    ? storeSettings.coupons.filter((c) => c && c.code).map((c) => {
        const pct = Math.min(100, Math.max(0, Number(c.discountPercent) || 0));
        const fixed = Math.max(0, Number(c.fixedAmount) || 0);
        const type = c.type || (c.freeShipping && pct > 0 ? 'percentage_and_free_shipping' : c.freeShipping && fixed > 0 ? 'fixed_and_free_shipping' : c.freeShipping ? 'free_shipping' : fixed > 0 ? 'fixed' : 'percentage');
        return {
          id: c.id || `CPN-${String(c.code).trim().toUpperCase()}`,
          code: String(c.code).trim().toUpperCase(),
          type,
          discountPercent: pct,
          fixedAmount: fixed,
          freeShipping: Boolean(
            c.freeShipping ||
            type === 'free_shipping' ||
            type === 'percentage_and_free_shipping' ||
            type === 'fixed_and_free_shipping'
          ),
          minOrder: Math.max(0, Number(c.minOrder) || 0),
          maxDiscount: Math.max(0, Number(c.maxDiscount) || 0),
          usageLimit: Math.max(0, parseInt(c.usageLimit, 10) || 0),
          usageCount: Math.max(0, parseInt(c.usageCount, 10) || 0),
          expiresAt: c.expiresAt ? String(c.expiresAt).slice(0, 10) : '',
          firstOrderOnly: Boolean(c.firstOrderOnly),
          description: c.description ? String(c.description) : '',
          isActive: c.isActive !== false
        };
      })
    : [];

  // Ensure legacy single couponCode/couponDiscountPercent still works if not overridden in coupons array
  const legacyCode = (storeSettings?.couponCode || '').trim().toUpperCase();
  if (legacyCode && !list.some((c) => c.code === legacyCode)) {
    list.push({
      id: `CPN-${legacyCode}`,
      code: legacyCode,
      type: 'percentage',
      discountPercent: Math.min(100, Math.max(1, Number(storeSettings?.couponDiscountPercent) || 10)),
      fixedAmount: 0,
      freeShipping: false,
      minOrder: 0,
      maxDiscount: 0,
      usageLimit: 0,
      usageCount: 0,
      expiresAt: '',
      firstOrderOnly: false,
      description: 'كود الخصم الافتراضي للمتجر',
      isActive: true
    });
  }

  return list;
}

export function formatCouponBenefitLabel(coupon) {
  if (!coupon) return '';
  const pct = Math.min(100, Math.max(0, Number(coupon.discountPercent) || 0));
  const fixed = Math.max(0, Number(coupon.fixedAmount) || 0);
  const hasFreeShip = Boolean(
    coupon.freeShipping ||
    coupon.type === 'free_shipping' ||
    coupon.type === 'percentage_and_free_shipping' ||
    coupon.type === 'fixed_and_free_shipping'
  );

  if (coupon.type === 'free_shipping' || (hasFreeShip && pct === 0 && fixed === 0)) {
    return 'توصيل مجاني بالكامل';
  }
  if ((coupon.type === 'fixed' || coupon.type === 'fixed_and_free_shipping' || fixed > 0) && pct === 0) {
    return hasFreeShip ? `خصم ${fixed} ر.س + توصيل مجاني` : `خصم ${fixed} ر.س`;
  }
  if (pct > 0) {
    return hasFreeShip ? `خصم ${pct}% + توصيل مجاني` : `خصم ${pct}%`;
  }
  return 'كوبون ترويجي';
}

/**
 * Hardened order & cart calculations supporting percentage (up to 100%), fixed SAR,
 * free shipping coupons, max discount caps, and minimum order thresholds.
 */
export function calculateOrderSummary({
  cartItems = [],
  discount = 0,
  appliedCoupon = null,
  storeSettings = {}
}) {
  const safeItems = Array.isArray(cartItems) ? cartItems : [];

  const subtotal = safeItems.reduce((acc, item) => {
    const price = Math.max(0, Number(item?.price) || 0);
    const quantity = Math.max(1, parseInt(item?.quantity, 10) || 1);
    return acc + price * quantity;
  }, 0);

  const freeShippingThreshold =
    Number(storeSettings?.freeShippingThreshold) >= 0
      ? Number(storeSettings?.freeShippingThreshold)
      : 299;

  const standardShippingFee =
    Number(storeSettings?.standardShippingFee ?? storeSettings?.shippingFee) >= 0
      ? Number(storeSettings?.standardShippingFee ?? storeSettings?.shippingFee)
      : 25;

  // Resolve full coupon details if a coupon object or code string was supplied
  let resolvedCoupon = null;
  if (appliedCoupon && typeof appliedCoupon === 'object') {
    resolvedCoupon = appliedCoupon;
  } else if (typeof appliedCoupon === 'string' && appliedCoupon.trim()) {
    const cleanCode = appliedCoupon.trim().toUpperCase();
    resolvedCoupon = getConfiguredCoupons(storeSettings).find((c) => c.code === cleanCode) || null;
  }

  let validDiscountPercent = Math.min(100, Math.max(0, Number(discount) || 0));
  let discountAmount = 0;
  let freeShippingByCoupon = false;

  if (resolvedCoupon && subtotal > 0) {
    freeShippingByCoupon = Boolean(
      resolvedCoupon.freeShipping ||
      resolvedCoupon.type === 'free_shipping' ||
      resolvedCoupon.type === 'percentage_and_free_shipping' ||
      resolvedCoupon.type === 'fixed_and_free_shipping'
    );

    const isFixed =
      resolvedCoupon.type === 'fixed' ||
      resolvedCoupon.type === 'fixed_and_free_shipping';

    if (isFixed && Number(resolvedCoupon.fixedAmount) > 0) {
      validDiscountPercent = 0;
      discountAmount = Math.min(subtotal, Math.round(Number(resolvedCoupon.fixedAmount)));
    } else if (resolvedCoupon.type !== 'free_shipping') {
      const pct = Math.min(100, Math.max(0, Number(resolvedCoupon.discountPercent) || validDiscountPercent));
      validDiscountPercent = pct;
      if (pct > 0) {
        let rawDiscount = Math.round((subtotal * pct) / 100);
        if (Number(resolvedCoupon.maxDiscount) > 0) {
          rawDiscount = Math.min(rawDiscount, Number(resolvedCoupon.maxDiscount));
        }
        discountAmount = Math.min(subtotal, rawDiscount);
      }
    } else {
      validDiscountPercent = 0;
      discountAmount = 0;
    }
  } else if (appliedCoupon && validDiscountPercent > 0) {
    discountAmount = Math.min(subtotal, Math.round((subtotal * validDiscountPercent) / 100));
  }

  const autoShippingEnabled = storeSettings?.autoShippingEnabled !== false;

  const remainingForFreeShipping =
    autoShippingEnabled && freeShippingThreshold > 0
      ? Math.max(0, freeShippingThreshold - subtotal)
      : 0;
  const freeShippingProgress =
    !autoShippingEnabled
      ? 100
      : freeShippingThreshold > 0
        ? Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100))
        : 100;

  const shippingPendingApproval = !autoShippingEnabled && !freeShippingByCoupon && subtotal > 0;

  const shippingCost =
    subtotal === 0 || subtotal >= freeShippingThreshold || freeShippingByCoupon || shippingPendingApproval
      ? 0
      : standardShippingFee;

  const total = Math.max(0, subtotal - discountAmount + shippingCost);

  return {
    subtotal,
    discountAmount,
    discountPercent: validDiscountPercent,
    shippingCost,
    total,
    freeShippingThreshold,
    standardShippingFee,
    remainingForFreeShipping,
    freeShippingProgress,
    freeShippingByCoupon,
    autoShippingEnabled,
    shippingPendingApproval,
    couponBenefitLabel: resolvedCoupon
      ? formatCouponBenefitLabel(resolvedCoupon)
      : validDiscountPercent > 0
        ? `خصم ${validDiscountPercent}%`
        : '',
    isFreeShipping: (shippingCost === 0 && subtotal > 0 && !shippingPendingApproval) || freeShippingByCoupon
  };
}

/**
 * Validates a coupon code against all configured coupons, expiry, usage limits,
 * minimum order amount, and first-order restrictions.
 */
export function validateCoupon(code, storeSettings = {}, context = {}) {
  if (!code || typeof code !== 'string') {
    return { isValid: false, error: 'يرجى إدخال كود الخصم أولاً' };
  }
  const cleanCode = code.trim().toUpperCase();
  if (!cleanCode) {
    return { isValid: false, error: 'يرجى إدخال كود الخصم أولاً' };
  }

  const coupons = getConfiguredCoupons(storeSettings);
  const found = coupons.find((c) => c.code === cleanCode);

  if (!found) {
    return { isValid: false, error: 'كود الخصم غير صالح أو غير مسجل في المتجر' };
  }

  if (found.isActive === false) {
    return { isValid: false, error: 'تم إيقاف هذا الكوبون حالياً من قبل الإدارة' };
  }

  if (found.expiresAt) {
    const expiryDate = new Date(`${found.expiresAt}T23:59:59`);
    if (!Number.isNaN(expiryDate.getTime()) && expiryDate.getTime() < Date.now()) {
      return { isValid: false, error: 'انتهت صلاحية هذا الكوبون' };
    }
  }

  if (found.usageLimit > 0 && found.usageCount >= found.usageLimit) {
    return { isValid: false, error: 'تم استنفاد الحد الأقصى لاستخدام هذا الكوبون' };
  }

  if (found.firstOrderOnly && Number(context?.existingOrdersCount || 0) > 0) {
    return { isValid: false, error: 'هذا الكوبون مخصص للطلب الأول للعميل فقط' };
  }

  let effectiveSubtotal = context?.subtotal;
  if ((effectiveSubtotal === undefined || effectiveSubtotal === null) && Array.isArray(context?.cartItems)) {
    effectiveSubtotal = context.cartItems.reduce((acc, item) => {
      const price = Math.max(0, Number(item?.price) || 0);
      const quantity = Math.max(1, parseInt(item?.quantity, 10) || 1);
      return acc + price * quantity;
    }, 0);
  }

  if (typeof effectiveSubtotal === 'number' && found.minOrder > 0 && effectiveSubtotal < found.minOrder) {
    return {
      isValid: false,
      error: `الحد الأدنى لتفعيل هذا الكوبون هو ${found.minOrder} ر.س`
    };
  }

  return {
    isValid: true,
    code: found.code,
    discount: found.discountPercent,
    fixedAmount: found.fixedAmount,
    freeShipping: found.freeShipping,
    type: found.type,
    coupon: found,
    benefitLabel: formatCouponBenefitLabel(found)
  };
}

/**
 * Validates all fields of the checkout form.
 */
export function validateCheckoutForm(formData, cartItems = []) {
  const errors = {};

  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    errors.cart = 'سلة المشتريات فارغة، يرجى إضافة منتجات أولاً';
  }

  if (!formData?.name || !isValidName(formData.name)) {
    errors.name = 'يرجى إدخال الاسم الكامل (3 أحرف على الأقل)';
  }

  if (!formData?.phone || !isValidSaudiPhone(formData.phone)) {
    errors.phone = 'يرجى إدخال رقم جوال سعودي صحيح يبدأ بـ 05 (10 أرقام)';
  }

  if (!formData?.city || !String(formData.city).trim()) {
    errors.city = 'يرجى اختيار مدينة التوصيل';
  }

  if (!formData?.address || !isValidAddress(formData.address)) {
    errors.address = 'يرجى إدخال العنوان واسم الحي بوضوح (5 أحرف على الأقل)';
  }

  if (!formData?.paymentMethod || !isValidPaymentMethodId(formData.paymentMethod)) {
    errors.paymentMethod = 'يرجى اختيار طريقة دفع معتمدة';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Constructs a safe, URL-encoded WhatsApp message link for order tracking and confirmation.
 */
export function generateWhatsAppOrderUrl({ order, storeSettings = {} }) {
  if (!order) return '';
  const storeName = storeSettings?.storeName || 'شركة تجهيز المواليد';
  const rawWhatsapp = storeSettings?.whatsappNumber || '967775302137';
  const whatsappNumber = rawWhatsapp.replace(/[^\d]/g, '');

  const items = Array.isArray(order.items) ? order.items : [];
  const itemsSummary = items
    .map((it) => {
      const size = it.selectedSize || 'قياسي';
      const color = it.selectedColor || 'وردي';
      const embroidery = it.customBabyName ? `، تطريز اسم: ${it.customBabyName}` : '';
      const notes = it.customNotes ? ` (ملاحظة: ${it.customNotes})` : '';
      return `- ${it.name} (مقاس: ${size}، لون: ${color}${embroidery}${notes}) × ${it.quantity}`;
    })
    .join('\n');

  const customer = order.customer || {};
  const message = [
    `مرحباً متجر ${storeName}`,
    `أرغب بتأكيد طلبي رقم: *${order.id}*`,
    '',
    '*المنتجات المشتراة:*',
    itemsSummary,
    '',
    '*بيانات العميل والتوصيل:*',
    `الاسم: ${customer.name || ''}`,
    `الجوال: ${customer.phone || ''}`,
    `العنوان: ${customer.city || ''} - ${customer.address || ''}`,
    `طريقة الدفع: ${getPaymentMethodLabel(customer.paymentMethod)}`,
    ...(customer.paymentReference ? [`الرقم المرجعي: ${customer.paymentReference}`] : []),
    ...(Array.isArray(customer.paymentDetails)
      ? customer.paymentDetails
          .filter((d) => d && d.type === 'text' && d.value && d.value !== customer.paymentReference)
          .map((d) => `${d.label}: ${d.value}`)
      : []),
    order.shippingPendingApproval && !order.shippingApprovedByAdmin
      ? 'رسوم التوصيل: يُحدد بعد موافقة الإدارة'
      : `رسوم التوصيل: ${order.shippingCost === 0 ? 'مجاني' : `${order.shippingCost} ر.س`}`,
    `المبلغ الإجمالي: *${order.total} ر.س*`,
    '',
    'شكراً لكم!'
  ].join('\n');

  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}

/**
 * Helper to get a color circle background class for a given color name.
 */
export function getColorBadgeBg(colorName) {
  if (!colorName) return 'bg-pink-300';
  if (colorName.includes('سماوي') || colorName.includes('أزرق')) return 'bg-sky-400';
  if (colorName.includes('أبيض')) return 'bg-slate-200';
  if (colorName.includes('بيج') || colorName.includes('كريمي')) return 'bg-amber-200';
  if (colorName.includes('ذهبي')) return 'bg-amber-400';
  return 'bg-pink-400';
}
