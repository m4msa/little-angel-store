import React, { memo } from 'react';
import { ShoppingBag, Check, Heart, Eye, Star } from 'lucide-react';
import { 
  calculateDiscountPercent, 
  hasProductOptions, 
  getTitleClampingStyle, 
  handleImageError, 
  FALLBACK_IMAGE 
} from '../utils/catalogUtils';

/**
 * ProductCard component displays a luxury portrait baby product card
 * with image/video preview, wishlist toggling, quick view opening,
 * and smart cart addition based on whether options (embroidery/sizes) exist.
 *
 * Memoized with React.memo to ensure high rendering performance in large lists.
 */
function ProductCard({ 
  product, 
  onAddToCart, 
  isInCart = false, 
  onOpenQuickView, 
  isFavorite = false, 
  onToggleFavorite 
}) {
  if (!product) return null;

  const discountPercent = calculateDiscountPercent(product.originalPrice, product.price);
  const requiresOptions = hasProductOptions(product);

  // Fractional Rating: defaults to 5 for new products or unrated items
  const rawRating = typeof product.rating === 'number' && !isNaN(product.rating) && product.rating > 0
    ? product.rating
    : 5;
  const ratingValue = Math.min(5, Math.max(1, Number(rawRating.toFixed(2))));

  const imagesList = Array.isArray(product.images) && product.images.length > 0 
    ? product.images 
    : [product.image].filter(Boolean);

  const isVideoPrimary = product.primaryMediaType === 'video' && Boolean(product.video);
  const primaryImg = imagesList[product.primaryImageIndex || 0] || imagesList[0] || product.image || FALLBACK_IMAGE;

  const handleCardClick = () => {
    if (onOpenQuickView) {
      onOpenQuickView(product);
    }
  };

  const handleFavoriteClick = (e) => {
    e.stopPropagation();
    if (onToggleFavorite) {
      onToggleFavorite(product.id);
    }
  };

  const handleAddToCartClick = (e) => {
    e.stopPropagation();
    if (requiresOptions) {
      if (onOpenQuickView) onOpenQuickView(product);
    } else if (onAddToCart) {
      onAddToCart(product);
    }
  };

  return (
    <div
      onClick={handleCardClick}
      onDragStart={(e) => e.preventDefault()}
      className="storefront-product-card group bg-white rounded-xl sm:rounded-2xl border border-slate-200/80 hover:border-pink-200 overflow-hidden shadow-[0_2px_8px_rgba(0,0,0,0.02)] hover:shadow-[0_12px_28px_rgba(223,126,147,0.12)] transition-all duration-300 flex flex-col justify-between h-full select-none cursor-pointer touch-manipulation"
    >
      
      {/* 1. Media Container: Aspect 3:4 portrait matching luxury store theme */}
      <div 
        className="relative aspect-[3/4] overflow-hidden bg-slate-50/50 select-none"
      >
        {/* Primary Media (Video or Lazy-loaded Image with error fallback) */}
        {isVideoPrimary && product.video ? (
          <div className="w-full h-full relative bg-slate-900 flex items-center justify-center pointer-events-none">
            <video
              src={product.video}
              autoPlay
              muted
              loop
              playsInline
              draggable={false}
              className="w-full h-full object-cover pointer-events-none"
            />
          </div>
        ) : (
          <img
            src={primaryImg}
            alt={product.name || 'منتج شركة تجهيز المواليد'}
            onError={handleImageError}
            draggable={false}
            className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105 select-none"
            loading="lazy"
          />
        )}

        {/* Favorite Heart Button */}
        <button
          type="button"
          onClick={handleFavoriteClick}
          className="absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 w-6 h-6 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-white/90 hover:bg-white text-slate-400 hover:text-rose-500 shadow-xs border border-slate-100 flex items-center justify-center transition-all hover:scale-105 active:scale-95 z-10 cursor-pointer touch-manipulation"
          title={isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
          aria-label={isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
        >
          <Heart className={`w-3 h-3 sm:w-4 sm:h-4 transition-colors ${isFavorite ? 'fill-rose-500 text-rose-500' : ''}`} />
        </button>
      </div>

      {/* 2. Content & Pricing Details */}
      <div className="p-1.5 sm:p-3 sm:pb-3.5 text-center flex-1 flex flex-col justify-between space-y-1.5 sm:space-y-2.5">
        
        {/* Title with adaptive font-size to prevent text clipping */}
        <div className="min-h-[2.2rem] sm:min-h-[3.25rem] flex items-center justify-center w-full px-0.5">
          <h3 
            className={`font-bold text-slate-800 hover:text-[#DF7E93] transition-colors text-center break-words w-full max-sm:!text-[10.5px] max-sm:!leading-tight ${getTitleClampingStyle(product.name)}`}
            title={product.name}
          >
            {product.name}
          </h3>
        </div>

        {/* Price & Offer Badges */}
        <div className="space-y-0.5">
          <div className="flex items-center justify-center gap-1 sm:gap-1.5 flex-wrap">
            <span className="pcard-price text-[11px] sm:text-base font-black text-slate-900">
              {product.price} <span className="text-[9px] sm:text-xs font-semibold text-slate-500">ر.س</span>
            </span>
            {product.originalPrice && (
              <span className="price-old text-[9px] sm:text-xs text-slate-400 line-through font-medium">
                {product.originalPrice} ر.س
              </span>
            )}
          </div>

          {discountPercent > 0 ? (
            <p className="badge-discount-inline inline-block px-1.5 sm:px-2.5 py-0.5 rounded-full text-[8.5px] sm:text-[10px] font-black text-white shadow-2xs">
              خصم {discountPercent}%
            </p>
          ) : (
            <p className="pcard-tag-note text-[9px] sm:text-[11px] text-slate-500 font-medium px-1.5 sm:px-2 py-0.5 rounded-full inline-block leading-tight">
              {product.hasCustomName ? 'تطريز الاسم مجاناً حسب الطلب' : requiresOptions ? 'متوفر بعدة خيارات' : 'شحن وتوصيل فوري'}
            </p>
          )}
        </div>

        {/* 2.5. Star Rating: Fractional Stars ("نجمة مكسرة"), Visual Only, No Numbers, Default 5 */}
        <div 
          className="flex items-center justify-center py-0 sm:py-0.5" 
          title={`تقييم المنتج: ${ratingValue} من 5 نجوم`}
        >
          <div className="flex items-center gap-0.5" dir="rtl">
            {[1, 2, 3, 4, 5].map((starIndex) => {
              const fillPercent = ratingValue >= starIndex
                ? 100
                : ratingValue > starIndex - 1
                  ? Math.round((ratingValue - (starIndex - 1)) * 100)
                  : 0;

              if (fillPercent >= 100) {
                return (
                  <Star 
                    key={starIndex} 
                    className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 fill-amber-400 text-amber-400 shrink-0" 
                  />
                );
              }
              if (fillPercent <= 0) {
                return (
                  <Star 
                    key={starIndex} 
                    className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 fill-slate-200 text-slate-200 shrink-0" 
                  />
                );
              }

              // Fractional Star ("نجمة مكسرة"): 100% identical Lucide Star size with RTL width clipping
              return (
                <div key={starIndex} className="relative w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 shrink-0 inline-block overflow-hidden">
                  {/* Empty background Lucide star */}
                  <Star className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 fill-slate-200 text-slate-200 absolute inset-0" />
                  {/* Filled golden Lucide star clipped from right in RTL */}
                  <div 
                    className="absolute inset-y-0 right-0 overflow-hidden pointer-events-none"
                    style={{ width: `${fillPercent}%` }}
                  >
                    <div className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 relative">
                      <Star className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 fill-amber-400 text-amber-400 absolute top-0 right-0" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Action Button: Luxury Rose (#DF7E93) */}
        {requiresOptions ? (
          <button
            type="button"
            onClick={handleAddToCartClick}
            className="w-full py-1.5 sm:py-2.5 px-1.5 sm:px-2.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-1 sm:gap-1.5 shadow-xs bg-[#DF7E93] hover:bg-[#D46B82] text-white shadow-pink-200/50 hover:shadow-md cursor-pointer touch-manipulation"
            title="تحديد الخيارات والمقاسات"
          >
            <ShoppingBag className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.2] shrink-0" />
            <span className="truncate">أضف إلى السلة</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleAddToCartClick}
            className={`w-full py-1.5 sm:py-2.5 px-1.5 sm:px-2.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-1 sm:gap-1.5 shadow-xs cursor-pointer touch-manipulation ${
              isInCart
                ? 'pcard-btn-added bg-pink-50 text-[#DF7E93] border border-[#DF7E93]/40 font-black'
                : 'pcard-btn bg-[#DF7E93] hover:bg-[#D46B82] text-white shadow-pink-200/50 hover:shadow-md'
            }`}
            title="إضافة مباشرة إلى السلة"
          >
            {isInCart ? (
              <>
                <Check className="w-3 h-3 sm:w-4 sm:h-4 text-[#DF7E93] stroke-[2.5] shrink-0" />
                <span className="truncate">تمت الإضافة</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.2] shrink-0" />
                <span className="truncate">أضف إلى السلة</span>
              </>
            )}
          </button>
        )}

      </div>

    </div>
  );
}

export default memo(ProductCard);
