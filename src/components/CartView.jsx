import React, { useState } from 'react';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  Tag,
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import {
  calculateOrderSummary,
  validateCoupon,
  FALLBACK_IMAGE,
  getColorBadgeBg
} from '../utils/orderCalculations';

export default function CartView({
  cartItems = [],
  onUpdateQuantity,
  onRemoveItem,
  onProceedCheckout,
  onOpenProductDetails,
  discount = 0,
  appliedCoupon = null,
  onApplyCoupon,
  onRemoveCoupon,
  onReturnHome,
  storeSettings = {}
}) {
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');

  const safeCart = Array.isArray(cartItems) ? cartItems : [];

  const {
    subtotal,
    discountAmount,
    discountPercent,
    shippingCost,
    total,
    remainingForFreeShipping,
    freeShippingProgress,
    shippingPendingApproval,
    couponBenefitLabel,
    isFreeShipping
  } = calculateOrderSummary({
    cartItems: safeCart,
    discount,
    appliedCoupon,
    storeSettings
  });

  const handleCouponSubmit = (e) => {
    e.preventDefault();
    setCouponError('');

    const validation = validateCoupon(couponInput, storeSettings, {
      subtotal,
      cartItems: safeCart
    });
    if (validation.isValid) {
      if (typeof onApplyCoupon === 'function') {
        onApplyCoupon(validation.code, validation.discount || 0);
      }
      setCouponError('');
      setCouponInput('');
    } else {
      setCouponError(validation.error);
    }
  };

  const handleQuantityDecrease = (item) => {
    if (!item) return;
    if (item.quantity > 1) {
      if (typeof onUpdateQuantity === 'function') {
        onUpdateQuantity(item.id, item.quantity - 1);
      }
    } else if (typeof onRemoveItem === 'function') {
      onRemoveItem(item.id);
    }
  };

  const handleQuantityIncrease = (item) => {
    if (!item) return;
    if (typeof onUpdateQuantity === 'function') {
      onUpdateQuantity(item.id, (parseInt(item.quantity, 10) || 1) + 1);
    }
  };

  const handleRemove = (itemId) => {
    if (typeof onRemoveItem === 'function') {
      onRemoveItem(itemId);
    }
  };

  const handleItemClick = (item) => {
    if (typeof onOpenProductDetails === 'function') {
      onOpenProductDetails(item);
    }
  };

  return (
    <div className="storefront-cart max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6">
      {safeCart.length === 0 ? (
        /* Empty State */
        <div className="bg-white rounded-3xl p-8 sm:p-14 border border-slate-200/80 shadow-xs text-center space-y-4 max-w-lg mx-auto">
          <div className="w-20 h-20 bg-pink-50 rounded-full flex items-center justify-center mx-auto text-[#DF7E93]">
            <ShoppingBag className="w-10 h-10" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-lg font-black text-slate-800">سلتك فارغة حالياً</h3>
            <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
              تصفحي تشكيلة شركة تجهيز المواليد الملكية وأضيفي ما يعجبك لتجهيز استقبال فاخر لصغيرك
            </p>
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={onReturnHome}
              className="bg-gradient-to-r from-[#DF7E93] to-pink-500 hover:from-[#d56b82] hover:to-pink-600 text-white font-bold px-8 py-3 rounded-2xl text-xs sm:text-sm shadow-md transition-all active:scale-95 inline-flex items-center gap-2"
            >
              <span>ابدأي التسوق الآن</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        /* Full Cart Grid */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Products Column */}
          <div className="lg:col-span-2 space-y-4">
            {/* Free Shipping Progress */}
            {!shippingPendingApproval ? (
            <div className="shipping-progress-box bg-white p-4 rounded-2xl border border-pink-100 shadow-xs space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-700 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#DF7E93]" />
                  {isFreeShipping ? (
                    <span className="text-emerald-600 font-black">تهانينا! حصلتِ على شحن مجاني لكافة طلبك</span>
                  ) : (
                    <span>
                      أضيفي بقيمة{' '}
                      <strong className="text-[#DF7E93]">{remainingForFreeShipping} ر.س</strong>{' '}
                      للحصول على شحن مجاني
                    </span>
                  )}
                </span>
                <span className="text-[#DF7E93] font-black">{freeShippingProgress}%</span>
              </div>
              <div className="shipping-progress-bar w-full bg-pink-100/70 h-2 rounded-full overflow-hidden">
                <div
                  className="shipping-progress-fill bg-gradient-to-r from-[#DF7E93] to-pink-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${freeShippingProgress}%` }}
                />
              </div>
            </div>
            ) : (
            <div className="shipping-progress-box bg-white p-4 rounded-2xl border border-pink-100 shadow-xs text-xs font-bold text-slate-700 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#DF7E93] shrink-0" />
              <span>يتم تحديد رسوم التوصيل وإبلاغك بها فور موافقة الإدارة على طلبك.</span>
            </div>
            )}

            {/* Cart Items List */}
            <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-xs divide-y divide-pink-100/80">
              {safeCart.map((item, idx) => {
                const itemQuantity = Math.max(1, parseInt(item?.quantity, 10) || 1);
                const itemPrice = Math.max(0, Number(item?.price) || 0);
                const itemTotal = itemPrice * itemQuantity;

                return (
                  <div
                    key={`${item.id}-${item.selectedSize || ''}-${item.selectedColor || ''}-${idx}`}
                    className="py-4 first:pt-0 last:pb-0 flex items-center gap-3 sm:gap-4"
                  >
                    {/* Item Image */}
                    <div
                      onClick={() => handleItemClick(item)}
                      className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border border-slate-100 bg-slate-50 shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
                    >
                      <img
                        src={item.image || FALLBACK_IMAGE}
                        alt={item.name || 'منتج'}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_IMAGE;
                        }}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    {/* Item Details */}
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <h4
                        onClick={() => handleItemClick(item)}
                        className="font-black text-slate-800 text-xs sm:text-sm truncate cursor-pointer hover:text-[#DF7E93] transition-colors"
                      >
                        {item.name}
                      </h4>

                      {/* Selected Attributes */}
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        {item.selectedSize && (
                          <span className="bg-pink-50 text-[#DF7E93] px-2 py-0.5 rounded-md font-bold">
                            {item.selectedSize}
                          </span>
                        )}
                        {item.selectedColor && (
                          <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-medium flex items-center gap-1">
                            <span
                              className={`w-2 h-2 rounded-full ${getColorBadgeBg(item.selectedColor)} inline-block`}
                            />
                            <span>{item.selectedColor}</span>
                          </span>
                        )}
                        {item.customBabyName && (
                          <span className="bg-amber-50 text-amber-800 border border-amber-200/60 px-2 py-0.5 rounded-md font-bold">
                            التطريز: "{item.customBabyName}"
                          </span>
                        )}
                      </div>

                      {item.customNotes && (
                        <p className="text-[10px] text-slate-500 bg-slate-50 p-1.5 rounded-lg border border-slate-200/60 line-clamp-1">
                          ملاحظة: "{item.customNotes}"
                        </p>
                      )}

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-sm font-black text-[#DF7E93]">
                          {itemTotal} ر.س
                          {itemQuantity > 1 && (
                            <span className="text-[10px] font-normal text-slate-400 mr-1.5">
                              ({itemPrice} ر.س × {itemQuantity})
                            </span>
                          )}
                        </span>

                        {/* Quantity Controls */}
                        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-2 py-1">
                          <button
                            type="button"
                            onClick={() => handleQuantityDecrease(item)}
                            className="text-slate-500 hover:text-slate-900 p-0.5 transition-colors disabled:opacity-30"
                            aria-label="تقليل الكمية"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-black text-slate-800 min-w-[20px] text-center">
                            {itemQuantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleQuantityIncrease(item)}
                            className="text-slate-500 hover:text-slate-900 p-0.5 transition-colors"
                            aria-label="زيادة الكمية"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Delete Item Button */}
                    <button
                      type="button"
                      onClick={() => handleRemove(item.id)}
                      className="p-2 text-slate-300 hover:text-rose-500 transition-colors"
                      title="حذف من السلة"
                      aria-label="حذف من السلة"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Order Summary Column */}
          <div className="space-y-4">
            {/* Coupon Box */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <Tag className="w-4 h-4 text-[#DF7E93]" />
                <span>كوبون الخصم</span>
              </div>

              {appliedCoupon ? (
                <div className="coupon-applied-box flex items-center justify-between text-xs text-emerald-700 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200 font-bold">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>تم تفعيل الكوبون ({appliedCoupon}) — {couponBenefitLabel || `خصم ${discountPercent}%`}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof onRemoveCoupon === 'function') onRemoveCoupon();
                    }}
                    className="text-rose-500 hover:underline text-[11px] font-bold"
                  >
                    إلغاء
                  </button>
                </div>
              ) : (
                <form onSubmit={handleCouponSubmit} className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="ادخلي كود الخصم (مثال: FIRST10)"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value);
                        if (couponError) setCouponError('');
                      }}
                      className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-[#DF7E93] focus:bg-white uppercase"
                    />
                    <button
                      type="submit"
                      className="coupon-apply-btn bg-[#DF7E93] hover:bg-[#d56b82] text-white text-xs font-bold px-4 py-2 rounded-xl transition-all active:scale-95"
                    >
                      تطبيق
                    </button>
                  </div>
                  {couponError && (
                    <p className="text-[11px] text-rose-500 font-medium flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{couponError}</span>
                    </p>
                  )}
                </form>
              )}
            </div>

            {/* Total Summary Card */}
            <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
              <h3 className="font-black text-slate-900 text-sm border-b border-pink-100 pb-3">
                ملخص الطلب
              </h3>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between text-slate-600 font-medium">
                  <span>مجموع المنتجات ({safeCart.length} أصناف)</span>
                  <span className="font-bold text-slate-900">{subtotal} ر.س</span>
                </div>

                {appliedCoupon && discountAmount > 0 && (
                  <div className="coupon-discount-line flex justify-between text-emerald-600 font-bold">
                    <span>الخصم المطبق ({couponBenefitLabel || `${discountPercent}%`})</span>
                    <span>-{discountAmount} ر.س</span>
                  </div>
                )}

                <div className="flex justify-between text-slate-600 font-medium">
                  <span>الشحن والتوصيل</span>
                  <span className="font-bold text-slate-900">
                    {shippingPendingApproval ? (
                      <span className="text-amber-700 font-bold">يُحدد بعد موافقة الإدارة</span>
                    ) : shippingCost === 0 ? (
                      <span className="text-emerald-600 font-black">مجاني</span>
                    ) : (
                      `${shippingCost} ر.س`
                    )}
                  </span>
                </div>

                <div className="border-t border-pink-100 pt-3 flex justify-between items-center text-sm font-black text-slate-900">
                  <span>المجموع النهائي</span>
                  <span className="text-lg text-[#DF7E93]">{total} ر.س</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onProceedCheckout}
                className="checkout-cta-btn w-full bg-gradient-to-r from-[#DF7E93] via-[#E88E9F] to-[#DF7E93] hover:opacity-95 text-white font-black py-3.5 rounded-2xl text-xs sm:text-sm shadow-md transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                <span>إتمام الطلب والدفع</span>
                <ArrowLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400 font-medium pt-1">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>دفع آمن 100% وتوصيل سريع معتمد</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
