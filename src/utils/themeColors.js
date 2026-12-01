// Centralized, 100% separated customizable color palette registry
// Organized into 10 independent sections covering every element across Storefront, Reviews,
// External Product Cards, Inner Product Page, Discounts, Stories, Cart/Checkout, Auth, and Admin Panel.

export const DEFAULT_THEME_COLORS = {
  // -------------------------------------------------------------------------
  // 1. الواجهة الرئيسية والأشرطة والخطوط العامة (Storefront Chrome & Base)
  // -------------------------------------------------------------------------
  headerBgColor: '#DF7E93',
  secondaryColor: '#E88E9F',
  headerTextColor: '#FFFFFF',
  announcementBgColor: '#C9667D',
  announcementTextColor: '#FFFFFF',
  subHeaderBgColor: '#FFFFFF',
  subHeaderTextColor: '#334155',
  storeBgColor: '#FDF1F4',
  cardBgColor: '#FFFFFF',
  surfaceAltBgColor: '#F8FAFC',
  borderColor: '#FCE7F3',
  textPrimaryColor: '#0F172A',
  textSecondaryColor: '#64748B',
  accentColor: '#DF7E93',
  buttonBgColor: '#DF7E93',
  buttonTextColor: '#FFFFFF',
  primaryColor: '#DF7E93', // legacy mirror kept synced with buttonBgColor
  mobileNavBgColor: '#DF7E93',
  mobileNavTextColor: '#FFFFFF',
  footerBgColor: '#FCECEF',
  footerTextColor: '#334155',

  // -------------------------------------------------------------------------
  // 2. البانر الرئيسي والأقسام المصورة (Hero Banner & Visual Categories)
  // -------------------------------------------------------------------------
  heroSectionBgColor: '#FDF1F4',
  heroBadgeBgColor: '#A32E45',
  heroBadgeTextColor: '#FFFFFF',
  heroBtnBgColor: '#A32E45',
  heroBtnTextColor: '#FFFFFF',
  heroDotActiveColor: '#A32E45',
  categoryTitleColor: '#0F172A',
  categoryUnderlineColor: '#DF7E93',
  categoryCardBorderColor: '#E2E8F0',

  // -------------------------------------------------------------------------
  // 3. الستوريات والقصص التفاعلية (Stories Strip & Modal)
  // -------------------------------------------------------------------------
  storyRingColor: '#DF7E93',
  storyRingSecondaryColor: '#FDA4AF',
  storyLabelColor: '#334155',
  storyModalBgColor: '#000000',
  storyBadgeBgColor: '#DF7E93',
  storyBadgeTextColor: '#FFFFFF',
  storyPriceTextColor: '#FCD34D',
  storyCartBtnBgColor: '#FFFFFF',
  storyCartBtnTextColor: '#0F172A',
  storyShopBtnBgColor: '#DF7E93',
  storyShopBtnTextColor: '#FFFFFF',

  // -------------------------------------------------------------------------
  // 4. بطاقات المنتجات من الخارج (External Product Cards)
  // -------------------------------------------------------------------------
  productCardBgColor: '#FFFFFF',
  productCardBorderColor: '#E2E8F0',
  productCardTitleColor: '#1E293B',
  productCardPriceColor: '#DF7E93',
  productCardStarColor: '#FBBF24',
  productCardStarEmptyColor: '#E2E8F0',
  productCardFavColor: '#F43F5E',
  productCardTagBgColor: '#FDF2F8',
  productCardTagTextColor: '#64748B',
  productCardBtnBgColor: '#DF7E93',
  productCardBtnTextColor: '#FFFFFF',
  productCardAddedBgColor: '#059669',

  // -------------------------------------------------------------------------
  // 5. صفحة المنتج من الداخل (Inner Product Page, Embroidery, Buy & WhatsApp)
  // -------------------------------------------------------------------------
  productInnerBgColor: '#FFFFFF',
  productInnerBorderColor: '#FCE7F3',
  productInnerTitleColor: '#0F172A',
  productInnerDescColor: '#475569',
  productInnerPriceBoxBgColor: '#FFF5F7',
  productInnerPriceColor: '#DF7E93',
  productInnerTaxBgColor: '#FFFFFF',
  productInnerTaxTextColor: '#047857',
  productInnerStarColor: '#FBBF24',
  embroideryBoxBgColor: '#FDF2F8',
  embroideryBoxBorderColor: '#FBCFE8',
  embroideryAccentColor: '#DF7E93',
  productInnerOptionSelectedBgColor: '#0F172A',
  productInnerOptionSelectedTextColor: '#FFFFFF',
  productInnerAddCartBgColor: '#DF7E93',
  productInnerAddCartTextColor: '#FFFFFF',
  productInnerAddedBgColor: '#059669',
  instantBuyBtnBgColor: '#0B7D52',
  instantBuyBtnTextColor: '#FFFFFF',
  whatsappBtnBgColor: '#ECFDF5',
  whatsappBtnTextColor: '#065F46',
  whatsappBtnBorderColor: '#A7F3D0',
  productInnerTrustBgColor: '#F8FAFC',
  productInnerTrustTextColor: '#334155',

  // -------------------------------------------------------------------------
  // 6. الخصومات والكوبونات والشحن المجاني (Discounts, Coupons & Free Shipping)
  // -------------------------------------------------------------------------
  discountBadgeBgColor: '#F43F5E',
  discountBadgeTextColor: '#FFFFFF',
  oldPriceTextColor: '#94A3B8',
  freeShippingBoxBgColor: '#FDF2F8',
  freeShippingBarBgColor: '#FCE7F3',
  freeShippingBarFillColor: '#DF7E93',
  couponBtnBgColor: '#DF7E93',
  couponBtnTextColor: '#FFFFFF',
  couponAppliedBgColor: '#ECFDF5',
  couponAppliedTextColor: '#047857',

  // -------------------------------------------------------------------------
  // 7. بطائق التعليقات وتقييمات العملاء (Reviews & Comment Cards)
  // -------------------------------------------------------------------------
  reviewsAddBtnBgColor: '#DF7E93',
  reviewsAddBtnTextColor: '#FFFFFF',
  reviewCardBgColor: '#FFFFFF',
  reviewCardBorderColor: '#E2E8F0',
  reviewAvatarBgColor: '#FDF2F8',
  reviewAvatarTextColor: '#DF7E93',
  reviewStarColor: '#FBBF24',
  reviewAuthorColor: '#0F172A',
  reviewTextColor: '#334155',
  reviewDateColor: '#64748B',
  reviewProductLinkColor: '#8F2338',
  reviewModalBgColor: '#FFFFFF',
  reviewModalTextColor: '#1E293B',

  // -------------------------------------------------------------------------
  // 8. القائمة الجانبية، سلة المشتريات، وإتمام الطلب (Sidebar, Cart & Checkout)
  // -------------------------------------------------------------------------
  sidebarBgColor: '#FFFFFF',
  sidebarTextColor: '#1E293B',
  sidebarFooterBgColor: '#F8FAFC',
  cartBgColor: '#FFFFFF',
  cartTextColor: '#0F172A',
  cartAccentColor: '#DF7E93',
  checkoutBtnBgColor: '#DF7E93',
  checkoutBtnTextColor: '#FFFFFF',
  checkoutWhatsappBgColor: '#059669',
  checkoutWhatsappTextColor: '#FFFFFF',

  // -------------------------------------------------------------------------
  // 9. لوحة تسجيل الدخول والحساب (Login, Register & Admin Auth)
  // -------------------------------------------------------------------------
  authPageBgColor: '#FDF1F4',
  authCardBgColor: '#FFFFFF',
  authInputBgColor: '#F8FAFC',
  authTextColor: '#0F172A',
  authSubTextColor: '#64748B',
  authButtonBgColor: '#DF7E93',
  authButtonTextColor: '#FFFFFF',
  authLinkColor: '#DF7E93',

  // -------------------------------------------------------------------------
  // 10. لوحة التحكم بالكامل (Admin Panel, Tables & Modals)
  // -------------------------------------------------------------------------
  adminBgColor: '#F8FAFC',
  adminCardBgColor: '#FFFFFF',
  adminInputBgColor: '#F8FAFC',
  adminBorderColor: '#E2E8F0',
  adminTextColor: '#0F172A',
  adminSubTextColor: '#64748B',
  adminAccentColor: '#DF7E93',
  adminAccentTextColor: '#FFFFFF',
  adminModalHeaderBgColor: '#0F172A',
  adminSuccessBtnBgColor: '#059669',
  adminSecondaryBtnBgColor: '#4F46E5'
};

export const THEME_COLOR_KEYS = Object.keys(DEFAULT_THEME_COLORS);

function buildPresetColors({
  primary,
  secondary,
  announcement,
  bg,
  footer,
  border,
  softSurface,
  darkLink,
  badge,
  instantBuy = '#0B7D52',
  star = '#FBBF24'
}) {
  return {
    ...DEFAULT_THEME_COLORS,
    headerBgColor: primary,
    secondaryColor: secondary,
    announcementBgColor: announcement,
    storeBgColor: bg,
    borderColor: border,
    accentColor: primary,
    buttonBgColor: primary,
    primaryColor: primary,
    mobileNavBgColor: primary,
    footerBgColor: footer,
    heroSectionBgColor: bg,
    heroBadgeBgColor: darkLink || announcement,
    heroBtnBgColor: darkLink || announcement,
    heroDotActiveColor: primary,
    categoryUnderlineColor: primary,
    categoryCardBorderColor: border,
    storyRingColor: primary,
    storyRingSecondaryColor: secondary,
    storyBadgeBgColor: primary,
    storyShopBtnBgColor: primary,
    productCardPriceColor: primary,
    productCardStarColor: star,
    productCardFavColor: primary,
    productCardTagBgColor: softSurface,
    productCardBtnBgColor: primary,
    productInnerBorderColor: border,
    productInnerPriceBoxBgColor: softSurface,
    productInnerPriceColor: primary,
    productInnerStarColor: star,
    embroideryBoxBgColor: softSurface,
    embroideryBoxBorderColor: border,
    embroideryAccentColor: primary,
    productInnerAddCartBgColor: primary,
    instantBuyBtnBgColor: instantBuy,
    discountBadgeBgColor: badge || primary,
    discountBadgeTextColor: '#FFFFFF',
    freeShippingBoxBgColor: softSurface,
    freeShippingBarBgColor: border,
    freeShippingBarFillColor: primary,
    couponBtnBgColor: primary,
    reviewsAddBtnBgColor: primary,
    reviewAvatarBgColor: softSurface,
    reviewAvatarTextColor: primary,
    reviewStarColor: star,
    reviewProductLinkColor: darkLink || announcement,
    cartAccentColor: primary,
    checkoutBtnBgColor: primary,
    authPageBgColor: bg,
    authButtonBgColor: primary,
    authLinkColor: primary,
    adminAccentColor: primary
  };
}

const PRESET_SPECS = [
  { id: 'royal-pink', name: 'وردي ملكي (الافتراضي)', primary: '#DF7E93', secondary: '#E88E9F', announcement: '#C9667D', bg: '#FDF1F4', footer: '#FCECEF', border: '#FCE7F3', softSurface: '#FFF5F7', darkLink: '#8F2338', badge: '#DF7E93' },
  { id: 'blood-red', name: 'أحمر دموي ملكي', primary: '#991B1B', secondary: '#DC2626', announcement: '#7F1D1D', bg: '#FEF2F2', footer: '#FEE2E2', border: '#FECACA', softSurface: '#FFF1F2', darkLink: '#7F1D1D', badge: '#B91C1C' },
  { id: 'royal-gold', name: 'ذهبي ملكي أنيق', primary: '#B45309', secondary: '#D97706', announcement: '#92400E', bg: '#FFFBEB', footer: '#FEF3C7', border: '#FDE68A', softSurface: '#FEF9C3', darkLink: '#78350F', badge: '#D97706' },
  { id: 'emerald-green', name: 'أخضر زمردي راقي', primary: '#059669', secondary: '#10B981', announcement: '#065F46', bg: '#ECFDF5', footer: '#D1FAE5', border: '#A7F3D0', softSurface: '#F0FDF4', darkLink: '#064E3B', badge: '#059669' },
  { id: 'lavender-purple', name: 'أرجواني لافندر فاخر', primary: '#9333EA', secondary: '#A855F7', announcement: '#6B21A8', bg: '#FAF5FF', footer: '#F3E8FF', border: '#E9D5FF', softSurface: '#F5F3FF', darkLink: '#581C87', badge: '#9333EA' },
  { id: 'warm-beige', name: 'بيج رملي دافئ', primary: '#9C7454', secondary: '#C29B78', announcement: '#7D5A3E', bg: '#FAF6F0', footer: '#F2E9DC', border: '#E6D7C3', softSurface: '#FBF8F3', darkLink: '#6B4C35', badge: '#8B6244' },
  { id: 'soft-sky', name: 'أزرق سماوي ناعم', primary: '#0284C7', secondary: '#38BDF8', announcement: '#0369A1', bg: '#F0F9FF', footer: '#E0F2FE', border: '#BAE6FD', softSurface: '#F0F9FF', darkLink: '#075985', badge: '#0284C7' },
  { id: 'royal-navy', name: 'كحلي كلاسيكي فخم', primary: '#1E3A8A', secondary: '#3B82F6', announcement: '#172554', bg: '#EFF6FF', footer: '#DBEAFE', border: '#BFDBFE', softSurface: '#EFF6FF', darkLink: '#1E3A8A', badge: '#1D4ED8' },
  { id: 'ruby-rose', name: 'وردي ياقوتي داكن', primary: '#BE185D', secondary: '#E11D48', announcement: '#9D174D', bg: '#FFF1F2', footer: '#FFE4E6', border: '#FECDD3', softSurface: '#FFF1F2', darkLink: '#881337', badge: '#E11D48' },
  { id: 'modern-charcoal', name: 'فحمي عصري راقي', primary: '#334155', secondary: '#64748B', announcement: '#1E293B', bg: '#F8FAFC', footer: '#E2E8F0', border: '#CBD5E1', softSurface: '#F1F5F9', darkLink: '#0F172A', badge: '#475569' },
  { id: 'crimson-velvet', name: 'قرمزي مخملي', primary: '#B91C1C', secondary: '#EF4444', announcement: '#991B1B', bg: '#FEF2F2', footer: '#FEE2E2', border: '#FECACA', softSurface: '#FEF2F2', darkLink: '#7F1D1D', badge: '#DC2626' },
  { id: 'burgundy-wine', name: 'عنابي ملكي فاخر', primary: '#881337', secondary: '#BE123C', announcement: '#4C0519', bg: '#FFF1F2', footer: '#FFE4E6', border: '#FECDD3', softSurface: '#FFF1F2', darkLink: '#881337', badge: '#9F1239' },
  { id: 'coral-blush', name: 'مرجاني مشرق', primary: '#E15B64', secondary: '#F4848B', announcement: '#C2414B', bg: '#FFF5F5', footer: '#FFE3E5', border: '#FECDD3', softSurface: '#FFF5F5', darkLink: '#9F1239', badge: '#E15B64' },
  { id: 'sunset-peach', name: 'خوخي غروبي ناعم', primary: '#EA580C', secondary: '#FB923C', announcement: '#C2410C', bg: '#FFF7ED', footer: '#FFEDD5', border: '#FED7AA', softSurface: '#FFF7ED', darkLink: '#9A3412', badge: '#EA580C' },
  { id: 'terracotta-clay', name: 'تيراكوتا دافئ', primary: '#C2410C', secondary: '#EA580C', announcement: '#9A3412', bg: '#FFF7ED', footer: '#FFEDD5', border: '#FDBA74', softSurface: '#FFF7ED', darkLink: '#7C2D12', badge: '#C2410C' },
  { id: 'honey-amber', name: 'عسلي كهرماني', primary: '#D97706', secondary: '#F59E0B', announcement: '#B45309', bg: '#FFFBEB', footer: '#FEF3C7', border: '#FDE68A', softSurface: '#FFFBEB', darkLink: '#92400E', badge: '#D97706' },
  { id: 'champagne-gold', name: 'شامبين ذهبي هادئ', primary: '#A16207', secondary: '#CA8A04', announcement: '#854D0E', bg: '#FEFCE8', footer: '#FEF9C3', border: '#FEF08A', softSurface: '#FEFCE8', darkLink: '#713F12', badge: '#CA8A04' },
  { id: 'bronze-luxury', name: 'برونزي فخم', primary: '#92400E', secondary: '#B45309', announcement: '#78350F', bg: '#FAF5EE', footer: '#F3E5D0', border: '#E5CFAF', softSurface: '#FAF5EE', darkLink: '#78350F', badge: '#B45309' },
  { id: 'cream-ivory', name: 'كريمي عاجي ناعم', primary: '#A8896C', secondary: '#C6AA8E', announcement: '#8C6D52', bg: '#FCFBF7', footer: '#F4EFE6', border: '#E8DFD1', softSurface: '#FCFBF7', darkLink: '#6E533B', badge: '#A8896C' },
  { id: 'caramel-latte', name: 'كراميل لاتيه', primary: '#8D5B4C', secondary: '#B07D6D', announcement: '#6F4538', bg: '#FAF4F2', footer: '#F2E5E1', border: '#E2CBC4', softSurface: '#FAF4F2', darkLink: '#5A362B', badge: '#8D5B4C' },
  { id: 'mocha-espresso', name: 'موكا إسبرسو', primary: '#5C4033', secondary: '#7D5A4A', announcement: '#3E2723', bg: '#F7F3F0', footer: '#EAE0D9', border: '#D7C6BA', softSurface: '#F7F3F0', darkLink: '#3E2723', badge: '#6D4C41' },
  { id: 'forest-pine', name: 'أخضر غابات عميق', primary: '#166534', secondary: '#22C55E', announcement: '#14532D', bg: '#F0FDF4', footer: '#DCFCE7', border: '#BBF7D0', softSurface: '#F0FDF4', darkLink: '#14532D', badge: '#16A34A' },
  { id: 'mint-fresh', name: 'أخضر نعناعي منعش', primary: '#0D9488', secondary: '#2DD4BF', announcement: '#115E59', bg: '#F0FDFA', footer: '#CCFBF1', border: '#99F6E4', softSurface: '#F0FDFA', darkLink: '#134E4A', badge: '#0D9488' },
  { id: 'sage-leaf', name: 'أخضر مريمية هادئ', primary: '#4D7C5D', secondary: '#74A584', announcement: '#3A5F47', bg: '#F3F8F4', footer: '#E2EFE5', border: '#C7DFCD', softSurface: '#F3F8F4', darkLink: '#2E4C39', badge: '#4D7C5D' },
  { id: 'olive-grove', name: 'زيتوني طبيعي', primary: '#4D7C0F', secondary: '#84CC16', announcement: '#3F6212', bg: '#F7FEE7', footer: '#ECFCCB', border: '#D9F99D', softSurface: '#F7FEE7', darkLink: '#365314', badge: '#65A30D' },
  { id: 'pistachio-soft', name: 'فستقي باستيل ناعم', primary: '#5A8F69', secondary: '#82B991', announcement: '#436E4F', bg: '#F4FAF5', footer: '#E3F3E7', border: '#C8E6CF', softSurface: '#F4FAF5', darkLink: '#33573E', badge: '#5A8F69' },
  { id: 'jade-royal', name: 'يشمي زمردي', primary: '#047857', secondary: '#34D399', announcement: '#065F46', bg: '#ECFDF5', footer: '#D1FAE5', border: '#A7F3D0', softSurface: '#ECFDF5', darkLink: '#064E3B', badge: '#059669' },
  { id: 'teal-ocean', name: 'تيل محيطي', primary: '#0F766E', secondary: '#14B8A6', announcement: '#134E4A', bg: '#F0FDFA', footer: '#CCFBF1', border: '#99F6E4', softSurface: '#F0FDFA', darkLink: '#115E59', badge: '#0F766E' },
  { id: 'turquoise-bright', name: 'فيروزي مشرق', primary: '#0891B2', secondary: '#22D3EE', announcement: '#0E7490', bg: '#ECFEFF', footer: '#CFFAFE', border: '#A5F3FC', softSurface: '#ECFEFF', darkLink: '#155E75', badge: '#0891B2' },
  { id: 'aqua-breeze', name: 'أكوا نسيمي ناعم', primary: '#06B6D4', secondary: '#67E8F9', announcement: '#0891B2', bg: '#ECFEFF', footer: '#CFFAFE', border: '#A5F3FC', softSurface: '#ECFEFF', darkLink: '#0E7490', badge: '#06B6D4' },
  { id: 'baby-blue', name: 'أزرق بيبي هادئ', primary: '#3B82F6', secondary: '#93C5FD', announcement: '#2563EB', bg: '#EFF6FF', footer: '#DBEAFE', border: '#BFDBFE', softSurface: '#EFF6FF', darkLink: '#1D4ED8', badge: '#3B82F6' },
  { id: 'cerulean-blue', name: 'أزرق سماوي صافي', primary: '#0369A1', secondary: '#0EA5E9', announcement: '#075985', bg: '#F0F9FF', footer: '#E0F2FE', border: '#BAE6FD', softSurface: '#F0F9FF', darkLink: '#0C4A6E', badge: '#0284C7' },
  { id: 'cobalt-classic', name: 'كوبالت أزرق كلاسيكي', primary: '#1D4ED8', secondary: '#60A5FA', announcement: '#1E40AF', bg: '#EFF6FF', footer: '#DBEAFE', border: '#BFDBFE', softSurface: '#EFF6FF', darkLink: '#1E3A8A', badge: '#2563EB' },
  { id: 'sapphire-deep', name: 'ياقوتي أزرق عميق', primary: '#1E40AF', secondary: '#3B82F6', announcement: '#1E3A8A', bg: '#EFF6FF', footer: '#DBEAFE', border: '#BFDBFE', softSurface: '#EFF6FF', darkLink: '#172554', badge: '#1D4ED8' },
  { id: 'midnight-indigo', name: 'نيلي ليلي فخم', primary: '#312E81', secondary: '#6366F1', announcement: '#1E1B4B', bg: '#EEF2FF', footer: '#E0E7FF', border: '#C7D2FE', softSurface: '#EEF2FF', darkLink: '#312E81', badge: '#4338CA' },
  { id: 'indigo-vibrant', name: 'نيلي حيوي أنيق', primary: '#4F46E5', secondary: '#818CF8', announcement: '#3730A3', bg: '#EEF2FF', footer: '#E0E7FF', border: '#C7D2FE', softSurface: '#EEF2FF', darkLink: '#312E81', badge: '#4F46E5' },
  { id: 'periwinkle-soft', name: 'زهرة القمر البنفسجية', primary: '#6366F1', secondary: '#A5B4FC', announcement: '#4F46E5', bg: '#EEF2FF', footer: '#E0E7FF', border: '#C7D2FE', softSurface: '#EEF2FF', darkLink: '#3730A3', badge: '#6366F1' },
  { id: 'royal-violet', name: 'بنفسجي ملكي ساطع', primary: '#7C3AED', secondary: '#A78BFA', announcement: '#5B21B6', bg: '#F5F3FF', footer: '#EDE9FE', border: '#DDD6FE', softSurface: '#F5F3FF', darkLink: '#4C1D95', badge: '#7C3AED' },
  { id: 'amethyst-gem', name: 'جمشت بنفسجي ناعم', primary: '#8B5CF6', secondary: '#C4B5FD', announcement: '#6D28D9', bg: '#F5F3FF', footer: '#EDE9FE', border: '#DDD6FE', softSurface: '#F5F3FF', darkLink: '#5B21B6', badge: '#8B5CF6' },
  { id: 'plum-velvet', name: 'برقوقي مخملي داكن', primary: '#6B21A8', secondary: '#9333EA', announcement: '#581C87', bg: '#FAF5FF', footer: '#F3E8FF', border: '#E9D5FF', softSurface: '#FAF5FF', darkLink: '#3B0764', badge: '#7E22CE' },
  { id: 'lilac-dream', name: 'ليلك حالم ناعم', primary: '#A855F7', secondary: '#D8B4FE', announcement: '#7E22CE', bg: '#FAF5FF', footer: '#F3E8FF', border: '#E9D5FF', softSurface: '#FAF5FF', darkLink: '#6B21A8', badge: '#9333EA' },
  { id: 'orchid-bloom', name: 'أوركيد وردي أرجواني', primary: '#C026D3', secondary: '#E879F9', announcement: '#86198F', bg: '#FDF4FF', footer: '#FAE8FF', border: '#F5D0FE', softSurface: '#FDF4FF', darkLink: '#701A75', badge: '#C026D3' },
  { id: 'magenta-glam', name: 'ماجنتا فاخر', primary: '#A21CAF', secondary: '#D946EF', announcement: '#701A75', bg: '#FDF4FF', footer: '#FAE8FF', border: '#F5D0FE', softSurface: '#FDF4FF', darkLink: '#4A044E', badge: '#A21CAF' },
  { id: 'fuchsia-pop', name: 'فوشيا عصري جريء', primary: '#DB2777', secondary: '#F472B6', announcement: '#9D174D', bg: '#FDF2F8', footer: '#FCE7F3', border: '#FBCFE8', softSurface: '#FDF2F8', darkLink: '#831843', badge: '#DB2777' },
  { id: 'blush-petal', name: 'بتلات الورد الباهت', primary: '#EC4899', secondary: '#F9A8D4', announcement: '#BE185D', bg: '#FDF2F8', footer: '#FCE7F3', border: '#FBCFE8', softSurface: '#FDF2F8', darkLink: '#9D174D', badge: '#EC4899' },
  { id: 'dusty-rose', name: 'وردي ترابي أنيق', primary: '#B56576', secondary: '#D48C9B', announcement: '#8C4655', bg: '#FAF2F4', footer: '#F3E3E6', border: '#E5C9CF', softSurface: '#FAF2F4', darkLink: '#6D3340', badge: '#B56576' },
  { id: 'mauve-silk', name: 'موف حريري ناعم', primary: '#9D5C63', secondary: '#C1858C', announcement: '#7A4248', bg: '#F9F2F3', footer: '#F1E2E4', border: '#E1C8CB', softSurface: '#F9F2F3', darkLink: '#5E2F34', badge: '#9D5C63' },
  { id: 'pearl-silver', name: 'فضي لؤلؤي نقي', primary: '#64748B', secondary: '#94A3B8', announcement: '#475569', bg: '#F8FAFC', footer: '#F1F5F9', border: '#CBD5E1', softSurface: '#F8FAFC', darkLink: '#334155', badge: '#64748B' },
  { id: 'graphite-steel', name: 'رمادي فولاذي احترافي', primary: '#475569', secondary: '#64748B', announcement: '#334155', bg: '#F1F5F9', footer: '#E2E8F0', border: '#CBD5E1', softSurface: '#F8FAFC', darkLink: '#1E293B', badge: '#475569' },
  { id: 'obsidian-night', name: 'أسود أوبسيديان فخم', primary: '#0F172A', secondary: '#334155', announcement: '#020617', bg: '#F8FAFC', footer: '#E2E8F0', border: '#CBD5E1', softSurface: '#F1F5F9', darkLink: '#0F172A', badge: '#1E293B' }
];

export const PRESET_COLOR_THEMES = PRESET_SPECS.map((spec) => ({
  id: spec.id,
  name: spec.name,
  primary: spec.primary,
  secondary: spec.secondary,
  colors:
    spec.id === 'royal-pink'
      ? { ...DEFAULT_THEME_COLORS }
      : buildPresetColors(spec)
}));

export const THEME_COLOR_SECTIONS = [
  {
    id: 'storefront_layout',
    shortTitle: 'الواجهة والأشرطة',
    title: 'قسم الواجهة والأشرطة والخطوط العامة',
    subtitle: 'يتحكم بالأشرطة العلوية والسفلية، خلفية المتجر العامة، الخطوط الأساسية، والفوتر فقط دون المساس بالكروت الخاصة.',
    controls: [
      { key: 'headerBgColor', label: 'خلفية الشريط العلوي', hint: 'يظهر كخلفية أساسية للشريط العلوي الثابت أعلى جميع صفحات المتجر' },
      { key: 'secondaryColor', label: 'التدرج الثانوي للأشرطة', hint: 'الدرجة الثانية الممزوجة في التدرج اللوني للشريط العلوي وشريط الجوال' },
      { key: 'headerTextColor', label: 'أيقونات ونصوص الشريط العلوي', hint: 'يظهر على اسم المتجر، أزرار القائمة، البحث، المفضلة، والسلة أعلى الهيدر' },
      { key: 'announcementBgColor', label: 'خلفية شريط الإعلانات', hint: 'يظهر أسفل الشريط العلوي كخلفية لشريط عروض الشحن والكود الترحيبي' },
      { key: 'announcementTextColor', label: 'خط شريط الإعلانات', hint: 'يظهر على نص وأيقونة شريط الإعلانات الترحيبي' },
      { key: 'subHeaderBgColor', label: 'خلفية شريط الأقسام السريع', hint: 'يظهر كخلفية لشريط الروابط والتنقل السريع أسفل الهيدر' },
      { key: 'subHeaderTextColor', label: 'نصوص شريط الأقسام السريع', hint: 'يظهر على روابط التصنيفات السريعة داخل الشريط الفرعي' },
      { key: 'storeBgColor', label: 'خلفية المتجر العامة', hint: 'يظهر كخلفية رئيسية للمساحات الفارغة في كامل صفحات المتجر' },
      { key: 'cardBgColor', label: 'خلفية الحاويات والنوافذ العامة', hint: 'يظهر على لوحات المحتوى العامة، نتائج البحث، وصفحات المساعدة' },
      { key: 'surfaceAltBgColor', label: 'خلفية المربعات الثانوية والحقول', hint: 'يظهر داخل حقول الإدخال والخلفيات المساعدة في الواجهة العامة' },
      { key: 'borderColor', label: 'حدود وفواصل الواجهة العامة', hint: 'يظهر كإطار حول الحاويات والأقسام وخطوط الفصل العامة' },
      { key: 'textPrimaryColor', label: 'الخطوط والعناوين الرئيسية', hint: 'يظهر على عناوين الأقسام الرئيسية والنصوص الأساسية في الواجهة' },
      { key: 'textSecondaryColor', label: 'الخطوط الفرعية والأوصاف', hint: 'يظهر على النصوص التوضيحية الثانوية والأوصاف المساعدة' },
      { key: 'accentColor', label: 'لون التمييز العام والروابط', hint: 'يظهر على خطوط التسطير، الأيقونات التمييزية، وعناصر التركيز العامة' },
      { key: 'buttonBgColor', label: 'خلفية الأزرار العامة', hint: 'يظهر على الأزرار العامة في الصفحات مثل أزرار التصفح والعودة' },
      { key: 'buttonTextColor', label: 'نص الأزرار العامة', hint: 'يظهر على النصوص والأيقونات داخل الأزرار العامة' },
      { key: 'mobileNavBgColor', label: 'خلفية شريط التنقل السفلي للجوال', hint: 'يظهر في الشريط السفلي المثبت على شاشات الجوال' },
      { key: 'mobileNavTextColor', label: 'أيقونات شريط الجوال السفلي', hint: 'يظهر على أيقونات وأسماء التبويبات في الشريط السفلي للجوال' },
      { key: 'footerBgColor', label: 'خلفية التذييل السفلي (Footer)', hint: 'يظهر كخلفية للقسم السفلي الختامي في أسفل الموقع' },
      { key: 'footerTextColor', label: 'نصوص التذييل السفلي (Footer)', hint: 'يظهر على الروابط، وصف المتجر، وحقوق المتجر في الأسفل' }
    ]
  },
  {
    id: 'hero_categories',
    shortTitle: 'البانر والأقسام',
    title: 'قسم البانر الترحيبي والأقسام المصورة',
    subtitle: 'قسم مستقل للتحكم بألوان البنر المتحرك أعلى الصفحة وبطاقات التصنيفات الرئيسية.',
    controls: [
      { key: 'heroSectionBgColor', label: 'خلفية منطقة البانر الرئيسية', hint: 'يظهر خلف صندوق شرائح العرض الرئيسية أعلى الصفحة الرئيسية' },
      { key: 'heroBadgeBgColor', label: 'خلفية شارة العنوان بالبانر', hint: 'يظهر داخل الشارة العلوية فوق عنوان الشريحة بالبانر الرئيسي' },
      { key: 'heroBadgeTextColor', label: 'نص شارة العنوان بالبانر', hint: 'يظهر على نص الشارة العلوية داخل البانر الرئيسي' },
      { key: 'heroBtnBgColor', label: 'خلفية زر "تسوقي الآن" بالبانر', hint: 'يظهر على زر الدعوة للعمل أسفل عنوان كل شريحة بالبانر' },
      { key: 'heroBtnTextColor', label: 'نص زر "تسوقي الآن" بالبانر', hint: 'يظهر على النص والسهم داخل زر البانر الرئيسي' },
      { key: 'heroDotActiveColor', label: 'لون نقطة الشريحة النشطة', hint: 'يظهر على المؤشر المحدد أسفل شرائح البانر المتحرك' },
      { key: 'categoryTitleColor', label: 'عنوان ونصوص الأقسام المصورة', hint: 'يظهر على عنوان "الأقسام الرئيسية" وأسماء بطاقات الأقسام أسفل الصور' },
      { key: 'categoryUnderlineColor', label: 'الخط الزخرفي تحت عنوان الأقسام', hint: 'يظهر كخط مميز أسفل عبارة "الأقسام الرئيسية"' },
      { key: 'categoryCardBorderColor', label: 'إطارات بطاقات الأقسام المصورة', hint: 'يظهر كحدود حول صور الأقسام الأربعة في الصفحة الرئيسية' }
    ]
  },
  {
    id: 'stories',
    shortTitle: 'الستوريات',
    title: 'قسم الستوريات والقصص التفاعلية (Stories)',
    subtitle: 'قسم مستقل تماماً للتحكم بحلقات الستوري أعلى المتجر، ونافذة عرض الفيديو والأزرار بداخلها.',
    controls: [
      { key: 'storyRingColor', label: 'لون حلقة الستوري الأولى', hint: 'يظهر كإطار دائري خارجي ملون حول صور الستوري في الشريط العلوي' },
      { key: 'storyRingSecondaryColor', label: 'التدرج الثاني لحلقة الستوري', hint: 'الدرجة الثانوية المتدرجة مع إطار دوائر الستوري' },
      { key: 'storyLabelColor', label: 'لون أسماء الستوريات', hint: 'يظهر على العناوين النصية أسفل كل دائرة ستوري' },
      { key: 'storyModalBgColor', label: 'خلفية نافذة عرض الستوري', hint: 'يظهر كخلفية إطارية لمشغل الفيديو داخل نافذة الستوري المنبثقة' },
      { key: 'storyBadgeBgColor', label: 'خلفية شارة Story بالنافذة', hint: 'يظهر على علامة Story المميزة بجوار اسم المتجر أعلى القصة' },
      { key: 'storyBadgeTextColor', label: 'نص شارة Story بالنافذة', hint: 'يظهر على نص علامة Story داخل نافذة القصة' },
      { key: 'storyPriceTextColor', label: 'لون السعر داخل الستوري', hint: 'يظهر على سعر المنتج المعروض أسفل فيديو الستوري' },
      { key: 'storyCartBtnBgColor', label: 'خلفية زر "أضيفي للسلة" بالستوري', hint: 'يظهر على زر الإضافة السريعة للسلة أسفل شاشة الستوري' },
      { key: 'storyCartBtnTextColor', label: 'نص زر "أضيفي للسلة" بالستوري', hint: 'يظهر على الخط والأيقونة داخل زر السلة بشاشة الستوري' },
      { key: 'storyShopBtnBgColor', label: 'خلفية زر "تسوقي القسم" بالستوري', hint: 'يظهر على زر الانتقال للقسم أسفل شاشة الستوري' },
      { key: 'storyShopBtnTextColor', label: 'نص زر "تسوقي القسم" بالستوري', hint: 'يظهر على الكتابة والسهم داخل زر تسوق القسم بالستوري' }
    ]
  },
  {
    id: 'product_cards',
    shortTitle: 'المنتجات (من الخارج)',
    title: 'قسم بطاقات المنتجات (من الخارج فقط)',
    subtitle: 'مخصص 100% لبطاقات المنتجات المعروضة في الصفحة الرئيسية والأقسام والمفضلة — منفصل تماماً عن صفحة المنتج الداخلية.',
    controls: [
      { key: 'productCardBgColor', label: 'خلفية بطاقة المنتج الخارجية', hint: 'يظهر كخلفية لكل بطاقة منتج في الصفوف الرئيسية والأقسام' },
      { key: 'productCardBorderColor', label: 'إطار وحدود بطاقة المنتج', hint: 'يظهر كخط محيط خارجي حول كل بطاقة منتج' },
      { key: 'productCardTitleColor', label: 'لون اسم المنتج في البطاقة', hint: 'يظهر على عنوان واسم المنتج أسفل الصورة في الكرت الخارجي' },
      { key: 'productCardPriceColor', label: 'لون السعر في البطاقة الخارجية', hint: 'يظهر على السعر الحالي بالريال داخل بطاقة المنتج الخارجية' },
      { key: 'productCardStarColor', label: 'لون النجوم في بطاقة المنتج', hint: 'يظهر على نجوم التقييم الذهبية/المملوءة أسفل عنوان المنتج بالخارج' },
      { key: 'productCardStarEmptyColor', label: 'لون النجوم الفارغة بالبطاقة', hint: 'يظهر على الجزء غير المكتمل من نجوم التقييم في الكرت الخارجي' },
      { key: 'productCardFavColor', label: 'لون أيقونة القلب (المفضلة)', hint: 'يظهر على زر وأيقونة القلب أعلى صورة المنتج في الكرت الخارجي' },
      { key: 'productCardTagBgColor', label: 'خلفية شريط التطريز/التوصيل بالبطاقة', hint: 'يظهر كخلفية لملاحظة "تطريز الاسم مجاناً" أو "توصيل فوري" بالكرت' },
      { key: 'productCardTagTextColor', label: 'نص شريط التطريز/التوصيل بالبطاقة', hint: 'يظهر على كتابة الميزة أسفل نجوم التقييم بالكرت الخارجي' },
      { key: 'productCardBtnBgColor', label: 'خلفية زر "أضف للسلة" بالبطاقة', hint: 'يظهر على زر الإضافة للسلة الرئيسي في بطاقة المنتج من الخارج' },
      { key: 'productCardBtnTextColor', label: 'نص زر "أضف للسلة" بالبطاقة', hint: 'يظهر على عبارة "أضف للسلة" والأيقونة داخل زر الكرت الخارجي' },
      { key: 'productCardAddedBgColor', label: 'خلفية زر "تمت الإضافة" بالبطاقة', hint: 'يظهر فور الضغط على الإضافة للسلة كحالة نجاح خضراء/مخصصة' }
    ]
  },
  {
    id: 'product_inner',
    shortTitle: 'المنتج (من الداخل)',
    title: 'قسم صفحة المنتج من الداخل وتفاصيل الشراء',
    subtitle: 'قسم مستقل بالكامل لصفحة المنتج الداخلية: صندوق السعر، النجوم، التطريز، المقاسات، زر الشراء الفوري وزر الواتساب.',
    controls: [
      { key: 'productInnerBgColor', label: 'خلفية بطاقة المنتج الداخلية', hint: 'يظهر كخلفية للحاوية الرئيسية للمنتج وبطاقات المواصفات والشحن بالداخل' },
      { key: 'productInnerBorderColor', label: 'حدود صفحة المنتج الداخلية', hint: 'يظهر كخطوط فاصلة وحدود حول الصور المصغرة والمقاسات بالداخل' },
      { key: 'productInnerTitleColor', label: 'عنوان المنتج من الداخل', hint: 'يظهر على اسم المنتج الرئيسي الكبير داخل صفحة التفاصيل' },
      { key: 'productInnerDescColor', label: 'وصف ومواصفات المنتج الداخلية', hint: 'يظهر على نص وصف المنتج وتعليمات الخامة والغسيل والتوصيل' },
      { key: 'productInnerPriceBoxBgColor', label: 'خلفية صندوق السعر بالداخل', hint: 'يظهر خلف السعر ونسبة التوفير وشارة الضريبة داخل صفحة المنتج' },
      { key: 'productInnerPriceColor', label: 'لون السعر الرئيسي بالداخل', hint: 'يظهر على الرقم الكبير لسعر المنتج داخل صندوق التسعير' },
      { key: 'productInnerTaxBgColor', label: 'خلفية شارة ضريبة القيمة المضافة', hint: 'يظهر خلف عبارة "شامل ضريبة القيمة المضافة" داخل صفحة المنتج' },
      { key: 'productInnerTaxTextColor', label: 'نص شارة ضريبة القيمة المضافة', hint: 'يظهر على نص "شامل ضريبة القيمة المضافة" داخل الصندوق' },
      { key: 'productInnerStarColor', label: 'لون نجوم التقييم داخل صفحة المنتج', hint: 'يظهر على نجوم ملخص التقييم وشاشة اختيار النجوم داخل صفحة المنتج' },
      { key: 'embroideryBoxBgColor', label: 'خلفية صندوق تطريز اسم المولود', hint: 'يظهر كخلفية لقسم كتابة اسم المولود واختيار لون الخيط وإرفاق الباترون' },
      { key: 'embroideryBoxBorderColor', label: 'حدود صندوق تطريز اسم المولود', hint: 'يظهر كإطار حول قسم التطريز وحقول الاسم والملاحظات بداخله' },
      { key: 'embroideryAccentColor', label: 'لون تمييز وأزرار التطريز', hint: 'يظهر على أزرار لغة الاسم، أزرار ألوان الخيوط المختارة، وأيقونة الباترون' },
      { key: 'productInnerOptionSelectedBgColor', label: 'خلفية المقاس/اللون المختار', hint: 'يظهر عند تحديد العميل لمقاس أو لون معين داخل صفحة المنتج' },
      { key: 'productInnerOptionSelectedTextColor', label: 'نص المقاس/اللون المختار', hint: 'يظهر على نص المقاس أو اللون المحدد حالياً بالداخل' },
      { key: 'productInnerAddCartBgColor', label: 'خلفية زر "إضافة للسلة" الداخلي', hint: 'يظهر على الزر الرئيسي لإضافة المنتج للسلة من داخل صفحة المنتج' },
      { key: 'productInnerAddCartTextColor', label: 'نص زر "إضافة للسلة" الداخلي', hint: 'يظهر على النص والأيقونة والسعر داخل زر الإضافة للسلة بالداخل' },
      { key: 'productInnerAddedBgColor', label: 'لون زر "تمت الإضافة بنجاح" بالداخل', hint: 'يظهر عند تأكيد الإضافة للسلة داخل صفحة تفاصيل المنتج' },
      { key: 'instantBuyBtnBgColor', label: 'خلفية زر "شراء فوري الآن"', hint: 'يظهر على زر الشراء السريع الفوري أسفل زر السلة داخل صفحة المنتج' },
      { key: 'instantBuyBtnTextColor', label: 'نص زر "شراء فوري الآن"', hint: 'يظهر على عبارة "شراء فوري الآن" وأيقونة البطاقة بالداخل' },
      { key: 'whatsappBtnBgColor', label: 'خلفية زر "استفسار واتساب سريع"', hint: 'يظهر على زر التواصل والاستفسار الفوري بالواتساب داخل صفحة المنتج' },
      { key: 'whatsappBtnTextColor', label: 'نص وأيقونة زر الواتساب الداخلي', hint: 'يظهر على عبارة "استفسار واتساب سريع" وأيقونة الواتساب بصفحة المنتج' },
      { key: 'whatsappBtnBorderColor', label: 'إطار زر الواتساب الداخلي', hint: 'يظهر كحدود محيطة بزر الواتساب داخل صفحة تفاصيل المنتج' },
      { key: 'productInnerTrustBgColor', label: 'خلفية شارات الثقة (شحن/قطن/استرجاع)', hint: 'يظهر خلف المربعات الثلاثة المميزة أسفل أزرار الشراء بالداخل' },
      { key: 'productInnerTrustTextColor', label: 'نصوص وأيقونات شارات الثقة', hint: 'يظهر على عناوين وأيقونات شارات الضمان والشحن السريع بالداخل' }
    ]
  },
  {
    id: 'discounts_coupons',
    shortTitle: 'الخصومات والكوبونات',
    title: 'قسم الخصومات والكوبونات والشحن المجاني',
    subtitle: 'قسم مستقل مخصص لجميع شارات نسب الخصم، الأسعار المشطوبة، شريط تقدم الشحن المجاني، وأزرار كوبونات الخصم.',
    controls: [
      { key: 'discountBadgeBgColor', label: 'خلفية شارة الخصم (خصم / وفر %)', hint: 'يظهر على شارة نسبة الخصم الحمراء على البطاقات وداخل صفحة المنتج' },
      { key: 'discountBadgeTextColor', label: 'نص شارة الخصم (خصم / وفر %)', hint: 'يظهر على كتابة نسبة الخصم مثل "خصم 22%" أو "وفر 22%"' },
      { key: 'oldPriceTextColor', label: 'لون السعر القديم المشطوب', hint: 'يظهر على السعر الأصلي قبل التخفيض (المشطوب) في الكروت وصفحة المنتج' },
      { key: 'freeShippingBoxBgColor', label: 'خلفية صندوق شريط الشحن المجاني', hint: 'يظهر خلف شريط التقدم لحساب الشحن المجاني في السلة والدرج الجانبي' },
      { key: 'freeShippingBarBgColor', label: 'لون مسار شريط الشحن المجاني', hint: 'يظهر كخلفية فارغة لمسار نسبة التقدم نحو الشحن المجاني' },
      { key: 'freeShippingBarFillColor', label: 'لون تعبئة تقدم الشحن المجاني', hint: 'يظهر على الشريط الممتلئ والنسبة المئوية للشحن المجاني' },
      { key: 'couponBtnBgColor', label: 'خلفية زر تطبيق كود الخصم', hint: 'يظهر على زر "تطبيق" بجانب حقل إدخال كود الخصم في السلة والدفع' },
      { key: 'couponBtnTextColor', label: 'نص زر تطبيق كود الخصم', hint: 'يظهر على كلمة "تطبيق" داخل زر تفعيل كوبون الخصم' },
      { key: 'couponAppliedBgColor', label: 'خلفية إشعار نجاح الكوبون', hint: 'يظهر كخلفية لشريط تأكيد تفعيل كود الخصم ونسبته المئوية' },
      { key: 'couponAppliedTextColor', label: 'نص إشعار نجاح الكوبون', hint: 'يظهر على رسالة التفعيل وسطر قيمة الخصم المخصوم بالسلة والفاتورة' }
    ]
  },
  {
    id: 'reviews_section',
    shortTitle: 'بطائق التعليقات',
    title: 'قسم بطائق التعليقات وتقييمات العملاء',
    subtitle: 'قسم منفصل 100% للتحكم ببطاقات آراء العملاء، ألوان النجوم بداخلها، الدائرة، الروابط، ونافذة قراءة/كتابة التعليق.',
    controls: [
      { key: 'reviewsAddBtnBgColor', label: 'خلفية زر "أضف تقييمك وتجربتك"', hint: 'يظهر على الزر أعلى قسم تجارب عملائنا لإضافة تقييم جديد' },
      { key: 'reviewsAddBtnTextColor', label: 'نص زر "أضف تقييمك وتجربتك"', hint: 'يظهر على كتابة وأيقونة زر إضافة تقييم جديد للمتجر' },
      { key: 'reviewCardBgColor', label: 'خلفية بطاقة التعليق', hint: 'يظهر كخلفية لكل بطاقة رأي عميل في المتجر وداخل صفحات المنتجات' },
      { key: 'reviewCardBorderColor', label: 'حدود وإطار بطاقة التعليق', hint: 'يظهر كإطار محيط وخط فاصل داخلي في بطاقات التعليقات' },
      { key: 'reviewAvatarBgColor', label: 'خلفية أيقونة/حرف المعلّق', hint: 'يظهر كخلفية الدائرة الصغيرة بجوار اسم العميل في بطاقة التعليق' },
      { key: 'reviewAvatarTextColor', label: 'لون أيقونة/حرف المعلّق', hint: 'يظهر على الأيقونة أو الحرف الأول للعميل داخل دائرة التعليق' },
      { key: 'reviewStarColor', label: 'لون النجوم في بطائق التعليقات', hint: 'يظهر حصرياً على نجوم التقييم الخمس داخل بطاقات التعليقات ونافذتها' },
      { key: 'reviewAuthorColor', label: 'لون اسم العميل في التعليق', hint: 'يظهر على اسم العميل أو العميلة كاتب التعليق أعلى البطاقة' },
      { key: 'reviewTextColor', label: 'لون نص التعليق المكتوب', hint: 'يظهر على محتوى وتفاصيل رأي العميل وتجربته داخل البطاقة' },
      { key: 'reviewDateColor', label: 'لون المدينة وتاريخ التعليق', hint: 'يظهر أسفل اسم العميل لعرض المدينة وتاريخ كتابة التقييم' },
      { key: 'reviewProductLinkColor', label: 'لون رابط اسم المنتج و"قراءة المزيد"', hint: 'يظهر على رابط المنتج المرتبط بالتعليق أسفل البطاقة وزر التوسيع' },
      { key: 'reviewModalBgColor', label: 'خلفية نافذة قراءة/إضافة التعليق', hint: 'يظهر كخلفية للنافذة المنبثقة عند فتح قراءة التعليق كاملاً أو كتابة تقييم' },
      { key: 'reviewModalTextColor', label: 'نصوص نافذة قراءة/إضافة التعليق', hint: 'يظهر على نصوص المراجعة الكاملة والعناوين داخل نافذة التعليق' }
    ]
  },
  {
    id: 'cart_drawer_checkout',
    shortTitle: 'السلة والجانبية والدفع',
    title: 'قسم القائمة الجانبية، سلة المشتريات، وإتمام الطلب',
    subtitle: 'يتحكم بألوان القائمة الجانبية، درج السلة، صفحة السلة، ونافذة إتمام الطلب والواتساب للفواتير.',
    controls: [
      { key: 'sidebarBgColor', label: 'خلفية القائمة الجانبية', hint: 'يظهر كخلفية للقائمة الجانبية المنزلقة من اليمين عند فتح قائمة المتجر' },
      { key: 'sidebarTextColor', label: 'نصوص وروابط القائمة الجانبية', hint: 'يظهر على أسماء الأقسام والروابط داخل القائمة الجانبية' },
      { key: 'sidebarFooterBgColor', label: 'خلفية تذييل وأزرار القائمة الجانبية', hint: 'يظهر كخلفية لمربع التواصل السفلية وشريط العناوين بالجانبية' },
      { key: 'cartBgColor', label: 'خلفية سلة التسوق وملخص الطلب', hint: 'يظهر في الدرج المنزلق للسلة وبطاقات ملخص السلة والفاتورة' },
      { key: 'cartTextColor', label: 'نصوص سلة التسوق والملخص', hint: 'يظهر على أسماء المنتجات والكميات والمبالغ داخل السلة والدفع' },
      { key: 'cartAccentColor', label: 'لون التمييز في السلة والدفع', hint: 'يظهر على المجموع النهائي وأيقونات السلة وخيارات الدفع المحددة' },
      { key: 'checkoutBtnBgColor', label: 'خلفية أزرار "إتمام وتأكيد الطلب"', hint: 'يظهر على زر إتمام الطلب والدفع بالسلة وزر تأكيد الطلب بالنموذج' },
      { key: 'checkoutBtnTextColor', label: 'نص أزرار "إتمام وتأكيد الطلب"', hint: 'يظهر على الكتابة والأيقونة داخل أزرار الدفع والتأكيد' },
      { key: 'checkoutWhatsappBgColor', label: 'خلفية زر "إرسال الفاتورة عبر واتساب"', hint: 'يظهر بعد إتمام الطلب على زر إرسال الفاتورة للواتساب في النافذة' },
      { key: 'checkoutWhatsappTextColor', label: 'نص زر "إرسال الفاتورة عبر واتساب"', hint: 'يظهر على النص والأيقونة داخل زر واتساب الفاتورة النهائي' }
    ]
  },
  {
    id: 'auth',
    shortTitle: 'لوحة تسجيل الدخول',
    title: 'قسم لوحة تسجيل الدخول وإنشاء الحساب',
    subtitle: 'قسم مستقل بالكامل لصفحة دخول العملاء، صفحة التسجيل، وصفحة دخول الإدارة (بوابة الإدارة المحمية).',
    controls: [
      { key: 'authPageBgColor', label: 'خلفية صفحة تسجيل الدخول', hint: 'يظهر كخلفية كاملة محيطة بنموذج الدخول للعملاء والإدارة' },
      { key: 'authCardBgColor', label: 'خلفية بطاقة تسجيل الدخول', hint: 'يظهر كخلفية لصندوق التسجيل وتسجيل الدخول المركزي' },
      { key: 'authInputBgColor', label: 'خلفية حقول الإدخال بالتسجيل', hint: 'يظهر داخل حقول الجوال، البريد، كلمة المرور، والعنوان' },
      { key: 'authTextColor', label: 'العناوين والخطوط الرئيسية بالدخول', hint: 'يظهر على عنوان الترحيب وتسميات الحقول والأزرار النشطة للتبويب' },
      { key: 'authSubTextColor', label: 'النصوص الفرعية والتلميحات بالدخول', hint: 'يظهر على العبارات الإرشادية ورابط العودة للمتجر' },
      { key: 'authButtonBgColor', label: 'خلفية أزرار الدخول والإنشاء', hint: 'يظهر على أزرار "تسجيل الدخول"، "إنشاء الحساب"، و"إرسال رمز التحقق"' },
      { key: 'authButtonTextColor', label: 'نص أزرار الدخول والإنشاء', hint: 'يظهر على النص والأيقونة داخل أزرار الدخول الرئيسية' },
      { key: 'authLinkColor', label: 'لون الروابط والتمييز بالتسجيل', hint: 'يظهر على رابط التبديل، علامات النصوص المميزة، وأيقونة الحساب' }
    ]
  },
  {
    id: 'admin',
    shortTitle: 'لوحة التحكم',
    title: 'قسم لوحة التحكم الكامل (Admin Panel)',
    subtitle: 'تحكم مستقل 100% في كافة خلفيات، بطاقات، جداول، تبويبات، نوافذ، وأزرار لوحة الإدارة دون أي تداخل مع واجهة المتجر.',
    controls: [
      { key: 'adminBgColor', label: 'الخلفية العامة للوحة التحكم', hint: 'يظهر كخلفية شاملة لجميع شاشات وتبويبات لوحة التحكم' },
      { key: 'adminCardBgColor', label: 'خلفية البطاقات والجداول والتبويبات', hint: 'يظهر كخلفية لهيدر الأدمن، الإحصائيات، الجداول، وحاويات الإعدادات' },
      { key: 'adminInputBgColor', label: 'خلفية الحقول ومربعات البحث بالأدمن', hint: 'يظهر داخل مربعات البحث ونماذج تعديل المنتجات والطلبات والمستخدمين' },
      { key: 'adminBorderColor', label: 'حدود وفواصل لوحة التحكم', hint: 'يظهر كإطار للبطاقات وصفوف الجداول وحقول النماذج بالإدارة' },
      { key: 'adminTextColor', label: 'العناوين والخطوط الرئيسية بالأدمن', hint: 'يظهر على عناوين التبويبات، أسماء المنتجات، وأرقام المبيعات' },
      { key: 'adminSubTextColor', label: 'الخطوط الفرعية والشروحات بالأدمن', hint: 'يظهر على النصوص التوضيحية الصغيرة أسفل العناوين بالإدارة' },
      { key: 'adminAccentColor', label: 'اللون المميز والتبويبات والأزرار الرئيسية', hint: 'يظهر على التبويب المختار حالياً وأزرار الحفظ والإضافة بلوحة الإدارة' },
      { key: 'adminAccentTextColor', label: 'نص الأزرار والتبويب النشط بالأدمن', hint: 'يظهر على النص والأيقونة فوق اللون المميز بالإدارة' },
      { key: 'adminModalHeaderBgColor', label: 'خلفية ترويسة النوافذ المنبثقة بالأدمن', hint: 'يظهر في الشريط العلوي لنوافذ تعديل المستخدم وصلاحياته بالإدارة' },
      { key: 'adminSuccessBtnBgColor', label: 'لون أزرار الاعتماد والتفعيل الخضراء', hint: 'يظهر على مفاتيح التشغيل/الاعتماد وأزرار حالات النجاح بالتحكم' },
      { key: 'adminSecondaryBtnBgColor', label: 'لون أزرار الإجراءات المساعدة بالأدمن', hint: 'يظهر على أزرار أوضاع الصور/المقاسات المخصصة وأزرار التحقق' }
    ]
  }
];

export function normalizeHexColor(value, fallback = '#DF7E93') {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9A-Fa-f]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

export function resolveThemeColors(settings = {}) {
  const s = settings || {};
  const legacyPrimary = normalizeHexColor(s.primaryColor, DEFAULT_THEME_COLORS.primaryColor);
  const resolved = {};

  for (const key of THEME_COLOR_KEYS) {
    if (s[key] !== undefined && s[key] !== null && String(s[key]).trim() !== '') {
      resolved[key] = normalizeHexColor(String(s[key]), DEFAULT_THEME_COLORS[key]);
    } else if (
      [
        'headerBgColor',
        'buttonBgColor',
        'accentColor',
        'mobileNavBgColor',
        'authButtonBgColor',
        'adminAccentColor'
      ].includes(key) &&
      s.primaryColor
    ) {
      resolved[key] = legacyPrimary;
    } else {
      resolved[key] = DEFAULT_THEME_COLORS[key];
    }
  }

  if (!s.primaryColor && s.buttonBgColor) {
    resolved.primaryColor = resolved.buttonBgColor;
  }

  return resolved;
}

export function getRelativeLuminance(hex) {
  const safe = normalizeHexColor(hex, '#FFFFFF');
  const r = parseInt(safe.slice(1, 3), 16) / 255;
  const g = parseInt(safe.slice(3, 5), 16) / 255;
  const b = parseInt(safe.slice(5, 7), 16) / 255;
  const toLinear = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastRatio(hex1, hex2) {
  const l1 = getRelativeLuminance(hex1);
  const l2 = getRelativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function applyThemeCssVars(settings = {}, activeScope = 'storefront') {
  if (typeof document === 'undefined') return;
  const c = resolveThemeColors(settings);
  const root = document.documentElement;

  const ensureContrast = (bgHex, fgHex, minRatio = 4.5) => {
    if (getContrastRatio(bgHex, fgHex) >= minRatio) return fgHex;
    return getContrastRatio(bgHex, '#0F172A') >= getContrastRatio(bgHex, '#FFFFFF')
      ? '#0F172A'
      : '#FFFFFF';
  };
  const safeFooterSigText = ensureContrast(c.footerBgColor, c.footerTextColor, 4.5);
  const safeFooterSigAccent = ensureContrast(c.footerBgColor, c.buttonBgColor, 3.5);

  const varMap = {
    // 1. Storefront Chrome & Base
    '--store-header-bg': c.headerBgColor,
    '--store-secondary': c.secondaryColor,
    '--store-header-text': c.headerTextColor,
    '--store-announcement-bg': c.announcementBgColor,
    '--store-announcement-text': c.announcementTextColor,
    '--store-subheader-bg': c.subHeaderBgColor,
    '--store-subheader-text': c.subHeaderTextColor,
    '--store-bg': c.storeBgColor,
    '--store-card-bg': c.cardBgColor,
    '--store-alt-bg': c.surfaceAltBgColor,
    '--store-border': c.borderColor,
    '--store-text-primary': c.textPrimaryColor,
    '--store-text-secondary': c.textSecondaryColor,
    '--store-accent': c.accentColor,
    '--store-button-bg': c.buttonBgColor,
    '--store-button-text': c.buttonTextColor,
    '--brand-primary': c.buttonBgColor,
    '--brand-secondary': c.secondaryColor,
    '--store-mobilenav-bg': c.mobileNavBgColor,
    '--store-mobilenav-text': c.mobileNavTextColor,
    '--store-footer-bg': c.footerBgColor,
    '--store-footer-text': c.footerTextColor,
    '--store-footer-signature-text': safeFooterSigText,
    '--store-footer-signature-accent': safeFooterSigAccent,

    // 2. Hero & Visual Categories
    '--hero-section-bg': c.heroSectionBgColor,
    '--hero-badge-bg': c.heroBadgeBgColor,
    '--hero-badge-text': c.heroBadgeTextColor,
    '--hero-btn-bg': c.heroBtnBgColor,
    '--hero-btn-text': c.heroBtnTextColor,
    '--hero-dot-active': c.heroDotActiveColor,
    '--cat-title': c.categoryTitleColor,
    '--cat-underline': c.categoryUnderlineColor,
    '--cat-card-border': c.categoryCardBorderColor,

    // 3. Stories
    '--story-ring': c.storyRingColor,
    '--story-ring-2': c.storyRingSecondaryColor,
    '--story-label': c.storyLabelColor,
    '--story-modal-bg': c.storyModalBgColor,
    '--story-badge-bg': c.storyBadgeBgColor,
    '--story-badge-text': c.storyBadgeTextColor,
    '--story-price': c.storyPriceTextColor,
    '--story-cart-btn-bg': c.storyCartBtnBgColor,
    '--story-cart-btn-text': c.storyCartBtnTextColor,
    '--story-shop-btn-bg': c.storyShopBtnBgColor,
    '--story-shop-btn-text': c.storyShopBtnTextColor,

    // 4. External Product Cards
    '--pcard-bg': c.productCardBgColor,
    '--pcard-border': c.productCardBorderColor,
    '--pcard-title': c.productCardTitleColor,
    '--pcard-price': c.productCardPriceColor,
    '--pcard-star': c.productCardStarColor,
    '--pcard-star-empty': c.productCardStarEmptyColor,
    '--pcard-fav': c.productCardFavColor,
    '--pcard-tag-bg': c.productCardTagBgColor,
    '--pcard-tag-text': c.productCardTagTextColor,
    '--pcard-btn-bg': c.productCardBtnBgColor,
    '--pcard-btn-text': c.productCardBtnTextColor,
    '--pcard-added-bg': c.productCardAddedBgColor,

    // 5. Inner Product Page
    '--pinner-bg': c.productInnerBgColor,
    '--pinner-border': c.productInnerBorderColor,
    '--pinner-title': c.productInnerTitleColor,
    '--pinner-desc': c.productInnerDescColor,
    '--pinner-price-box-bg': c.productInnerPriceBoxBgColor,
    '--pinner-price': c.productInnerPriceColor,
    '--pinner-tax-bg': c.productInnerTaxBgColor,
    '--pinner-tax-text': c.productInnerTaxTextColor,
    '--pinner-star': c.productInnerStarColor,
    '--embroidery-bg': c.embroideryBoxBgColor,
    '--embroidery-border': c.embroideryBoxBorderColor,
    '--embroidery-accent': c.embroideryAccentColor,
    '--pinner-opt-bg': c.productInnerOptionSelectedBgColor,
    '--pinner-opt-text': c.productInnerOptionSelectedTextColor,
    '--pinner-cart-bg': c.productInnerAddCartBgColor,
    '--pinner-cart-text': c.productInnerAddCartTextColor,
    '--pinner-added-bg': c.productInnerAddedBgColor,
    '--pinner-buy-bg': c.instantBuyBtnBgColor,
    '--pinner-buy-text': c.instantBuyBtnTextColor,
    '--pinner-wa-bg': c.whatsappBtnBgColor,
    '--pinner-wa-text': c.whatsappBtnTextColor,
    '--pinner-wa-border': c.whatsappBtnBorderColor,
    '--pinner-trust-bg': c.productInnerTrustBgColor,
    '--pinner-trust-text': c.productInnerTrustTextColor,

    // 6. Discounts & Coupons
    '--disc-badge-bg': c.discountBadgeBgColor,
    '--disc-badge-text': c.discountBadgeTextColor,
    '--disc-old-price': c.oldPriceTextColor,
    '--disc-shipping-bg': c.freeShippingBoxBgColor,
    '--disc-shipping-bar-bg': c.freeShippingBarBgColor,
    '--disc-shipping-fill': c.freeShippingBarFillColor,
    '--disc-coupon-btn-bg': c.couponBtnBgColor,
    '--disc-coupon-btn-text': c.couponBtnTextColor,
    '--disc-coupon-ok-bg': c.couponAppliedBgColor,
    '--disc-coupon-ok-text': c.couponAppliedTextColor,

    // 7. Reviews & Comments Cards
    '--rev-add-btn-bg': c.reviewsAddBtnBgColor,
    '--rev-add-btn-text': c.reviewsAddBtnTextColor,
    '--rev-card-bg': c.reviewCardBgColor,
    '--rev-card-border': c.reviewCardBorderColor,
    '--rev-avatar-bg': c.reviewAvatarBgColor,
    '--rev-avatar-text': c.reviewAvatarTextColor,
    '--rev-star': c.reviewStarColor,
    '--rev-author': c.reviewAuthorColor,
    '--rev-text': c.reviewTextColor,
    '--rev-date': c.reviewDateColor,
    '--rev-link': c.reviewProductLinkColor,
    '--rev-modal-bg': c.reviewModalBgColor,
    '--rev-modal-text': c.reviewModalTextColor,

    // 8. Sidebar, Cart & Checkout
    '--store-sidebar-bg': c.sidebarBgColor,
    '--store-sidebar-text': c.sidebarTextColor,
    '--store-sidebar-footer-bg': c.sidebarFooterBgColor,
    '--cart-bg': c.cartBgColor,
    '--cart-text': c.cartTextColor,
    '--cart-accent': c.cartAccentColor,
    '--checkout-btn-bg': c.checkoutBtnBgColor,
    '--checkout-btn-text': c.checkoutBtnTextColor,
    '--checkout-wa-bg': c.checkoutWhatsappBgColor,
    '--checkout-wa-text': c.checkoutWhatsappTextColor,

    // 9. Auth / Login Pages
    '--auth-page-bg': c.authPageBgColor,
    '--auth-card-bg': c.authCardBgColor,
    '--auth-input-bg': c.authInputBgColor,
    '--auth-text': c.authTextColor,
    '--auth-subtext': c.authSubTextColor,
    '--auth-button-bg': c.authButtonBgColor,
    '--auth-button-text': c.authButtonTextColor,
    '--auth-link': c.authLinkColor,

    // 10. Admin Panel
    '--admin-bg': c.adminBgColor,
    '--admin-card-bg': c.adminCardBgColor,
    '--admin-input-bg': c.adminInputBgColor,
    '--admin-border': c.adminBorderColor,
    '--admin-text': c.adminTextColor,
    '--admin-subtext': c.adminSubTextColor,
    '--admin-accent': c.adminAccentColor,
    '--admin-accent-text': c.adminAccentTextColor,
    '--admin-modal-header-bg': c.adminModalHeaderBgColor,
    '--admin-success-bg': c.adminSuccessBtnBgColor,
    '--admin-secondary-bg': c.adminSecondaryBtnBgColor
  };

  for (const [cssVar, val] of Object.entries(varMap)) {
    root.style.setProperty(cssVar, val);
  }

  let activeBg = c.storeBgColor;
  let activeText = c.textPrimaryColor;
  if (activeScope === 'admin') {
    activeBg = c.adminBgColor;
    activeText = c.adminTextColor;
  } else if (activeScope === 'auth') {
    activeBg = c.authPageBgColor;
    activeText = c.authTextColor;
  }
  root.style.setProperty('--active-page-bg', activeBg);
  root.style.setProperty('--active-page-text', activeText);
}
