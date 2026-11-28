// Centralized 100% customizable color palette registry for Storefront, Login/Auth, and Admin Panel

export const DEFAULT_THEME_COLORS = {
  // 1. Storefront (الواجهة الرئيسية والمتجر)
  headerBgColor: '#DF7E93',
  secondaryColor: '#E88E9F',
  headerTextColor: '#FFFFFF',
  announcementBgColor: '#C9667D',
  announcementTextColor: '#FFFFFF',
  subHeaderBgColor: '#FFFFFF',
  subHeaderTextColor: '#334155',
  sidebarBgColor: '#FFFFFF',
  sidebarTextColor: '#1E293B',
  storeBgColor: '#FDF1F4',
  cardBgColor: '#FFFFFF',
  surfaceAltBgColor: '#F8FAFC',
  borderColor: '#FCE7F3',
  primaryColor: '#DF7E93',
  buttonBgColor: '#DF7E93',
  buttonTextColor: '#FFFFFF',
  textPrimaryColor: '#0F172A',
  textSecondaryColor: '#64748B',
  accentColor: '#DF7E93',
  mobileNavBgColor: '#DF7E93',
  mobileNavTextColor: '#FFFFFF',
  footerBgColor: '#FCECEF',
  footerTextColor: '#334155',

  // 2. Auth / Login Pages (لوحة تسجيل الدخول والحساب)
  authPageBgColor: '#FDF1F4',
  authCardBgColor: '#FFFFFF',
  authInputBgColor: '#F8FAFC',
  authTextColor: '#0F172A',
  authSubTextColor: '#64748B',
  authButtonBgColor: '#DF7E93',
  authButtonTextColor: '#FFFFFF',

  // 3. Admin Panel (لوحة التحكم بالكامل)
  adminBgColor: '#F8FAFC',
  adminCardBgColor: '#FFFFFF',
  adminInputBgColor: '#F8FAFC',
  adminBorderColor: '#E2E8F0',
  adminTextColor: '#0F172A',
  adminSubTextColor: '#64748B',
  adminAccentColor: '#DF7E93',
  adminAccentTextColor: '#FFFFFF'
};

export const THEME_COLOR_KEYS = Object.keys(DEFAULT_THEME_COLORS);

export const THEME_COLOR_SECTIONS = [
  {
    id: 'storefront',
    title: 'واجهة المتجر الرئيسية وجميع عناصرها',
    subtitle: 'تحكم كامل بألوان الهيدر، القائمة الجانبية، الخلفيات، المنتجات، الأزرار، الخطوط والفوتر',
    controls: [
      { key: 'headerBgColor', label: 'الشريط العلوي (الخلفية)', hint: 'اللون الأساسي للشريط العلوي' },
      { key: 'secondaryColor', label: 'تدرج الشريطين العلوي والسفلي', hint: 'الدرجة الثانية للتدرج اللوني' },
      { key: 'headerTextColor', label: 'نصوص وأيقونات الشريط العلوي', hint: 'اسم المتجر وأزرار الهيدر' },
      { key: 'announcementBgColor', label: 'خلفية شريط الإعلانات', hint: 'الشريط الترحيبي أسفل الهيدر' },
      { key: 'announcementTextColor', label: 'خط شريط الإعلانات', hint: 'نص إعلان الشحن والكود' },
      { key: 'subHeaderBgColor', label: 'خلفية شريط الأقسام السريع', hint: 'الشريط الأبيض أسفل الإعلان' },
      { key: 'subHeaderTextColor', label: 'خط شريط الأقسام السريع', hint: 'روابط الأقسام والرئيسية' },
      { key: 'sidebarBgColor', label: 'خلفية القائمة الجانبية والسلة', hint: 'القائمة الجانبية وسلة المشتريات' },
      { key: 'sidebarTextColor', label: 'خطوط القائمة الجانبية والسلة', hint: 'نصوص القائمة والعناصر' },
      { key: 'storeBgColor', label: 'خلفية المتجر العامة', hint: 'كامل خلفية صفحات المتجر' },
      { key: 'cardBgColor', label: 'خلفية بطاقات المنتجات واللوحات', hint: 'كروت المنتجات والتفاصيل' },
      { key: 'surfaceAltBgColor', label: 'خلفية الحقول والمربعات الداخلية', hint: 'مربعات البحث والمقاسات' },
      { key: 'borderColor', label: 'لون الحدود والفواصل', hint: 'إطارات البطاقات والأقسام' },
      { key: 'buttonBgColor', label: 'خلفية الأزرار الرئيسية', hint: 'إضافة للسلة والشراء والاعتماد' },
      { key: 'buttonTextColor', label: 'نص الأزرار الرئيسية', hint: 'لون الكتابة داخل الأزرار' },
      { key: 'textPrimaryColor', label: 'الخطوط والعناوين الرئيسية', hint: 'أسماء المنتجات والعناوين' },
      { key: 'textSecondaryColor', label: 'الخطوط الفرعية والأوصاف', hint: 'النصوص التوضيحية والوصف' },
      { key: 'accentColor', label: 'لون التمييز والأسعار والشارات', hint: 'الأسعار والنجوم والروابط' },
      { key: 'mobileNavBgColor', label: 'خلفية شريط الجوال السفلي', hint: 'شريط التنقل أسفل الجوال' },
      { key: 'mobileNavTextColor', label: 'أيقونات وخط شريط الجوال', hint: 'عناصر الشريط السفلي للجوال' },
      { key: 'footerBgColor', label: 'خلفية الشريط السفلي (Footer)', hint: 'المنطقة السفلية للمتجر' },
      { key: 'footerTextColor', label: 'نصوص الشريط السفلي', hint: 'روابط وحقوق المتجر السفلية' }
    ]
  },
  {
    id: 'auth',
    title: 'لوحة تسجيل الدخول وحساب العملاء والإدارة',
    subtitle: 'تخصيص ألوان صفحة تسجيل الدخول، بطاقة الحساب، الحقول، وأزرار الدخول',
    controls: [
      { key: 'authPageBgColor', label: 'خلفية صفحة تسجيل الدخول', hint: 'كامل الخلفية المحيطة بنموذج الدخول' },
      { key: 'authCardBgColor', label: 'خلفية بطاقة تسجيل الدخول', hint: 'صندوق تسجيل الدخول والتسجيل' },
      { key: 'authInputBgColor', label: 'خلفية حقول الإدخال بالتسجيل', hint: 'حقول البريد والجوال وكلمة المرور' },
      { key: 'authTextColor', label: 'العناوين والخطوط بالتسجيل', hint: 'عناوين وأوصاف الحقول' },
      { key: 'authSubTextColor', label: 'الخطوط الفرعية بالتسجيل', hint: 'نصوص التلميح والعودة' },
      { key: 'authButtonBgColor', label: 'خلفية أزرار تسجيل الدخول', hint: 'زر دخول وإرسال رمز التحقق' },
      { key: 'authButtonTextColor', label: 'نص أزرار تسجيل الدخول', hint: 'لون النص والأيقونة داخل الزر' }
    ]
  },
  {
    id: 'admin',
    title: 'لوحة التحكم (Admin Panel) بالكامل',
    subtitle: 'تحكم 100% بألوان الخلفية، البطاقات، الجداول، التبويبات، الحدود والخطوط داخل لوحة التحكم',
    controls: [
      { key: 'adminBgColor', label: 'خلفية لوحة التحكم', hint: 'كامل خلفية صفحات لوحة الإدارة' },
      { key: 'adminCardBgColor', label: 'خلفية بطاقات وجداول التحكم', hint: 'الهيدر والإحصائيات والتبويبات' },
      { key: 'adminInputBgColor', label: 'خلفية حقول الإدخال بالتحكم', hint: 'مربعات البحث ونماذج الإضافة' },
      { key: 'adminBorderColor', label: 'حدود وفواصل لوحة التحكم', hint: 'إطارات البطاقات والجداول' },
      { key: 'adminTextColor', label: 'العناوين والخطوط بالتحكم', hint: 'النصوص الرئيسية والأرقام' },
      { key: 'adminSubTextColor', label: 'النصوص الفرعية بالتحكم', hint: 'الأوصاف والتلميحات الثانوية' },
      { key: 'adminAccentColor', label: 'اللون المميز والتبويبات النشطة', hint: 'أزرار الحفظ والتبويب المختار' },
      { key: 'adminAccentTextColor', label: 'نص الأزرار والتبويب النشط', hint: 'لون الخط فوق اللون المميز' }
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
    } else if (['headerBgColor', 'buttonBgColor', 'accentColor', 'mobileNavBgColor', 'authButtonBgColor', 'adminAccentColor'].includes(key) && s.primaryColor) {
      resolved[key] = legacyPrimary;
    } else {
      resolved[key] = DEFAULT_THEME_COLORS[key];
    }
  }

  // Keep primaryColor synced with buttonBgColor for backwards-compatibility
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

  // Storefront CSS variables
  root.style.setProperty('--store-header-bg', c.headerBgColor);
  root.style.setProperty('--store-secondary', c.secondaryColor);
  root.style.setProperty('--store-header-text', c.headerTextColor);
  root.style.setProperty('--store-announcement-bg', c.announcementBgColor);
  root.style.setProperty('--store-announcement-text', c.announcementTextColor);
  root.style.setProperty('--store-subheader-bg', c.subHeaderBgColor);
  root.style.setProperty('--store-subheader-text', c.subHeaderTextColor);
  root.style.setProperty('--store-sidebar-bg', c.sidebarBgColor);
  root.style.setProperty('--store-sidebar-text', c.sidebarTextColor);
  root.style.setProperty('--store-bg', c.storeBgColor);
  root.style.setProperty('--store-card-bg', c.cardBgColor);
  root.style.setProperty('--store-alt-bg', c.surfaceAltBgColor);
  root.style.setProperty('--store-border', c.borderColor);
  root.style.setProperty('--store-button-bg', c.buttonBgColor);
  root.style.setProperty('--store-button-text', c.buttonTextColor);
  root.style.setProperty('--store-text-primary', c.textPrimaryColor);
  root.style.setProperty('--store-text-secondary', c.textSecondaryColor);
  root.style.setProperty('--store-accent', c.accentColor);
  root.style.setProperty('--store-mobilenav-bg', c.mobileNavBgColor);
  root.style.setProperty('--store-mobilenav-text', c.mobileNavTextColor);
  root.style.setProperty('--store-footer-bg', c.footerBgColor);
  root.style.setProperty('--store-footer-text', c.footerTextColor);
  root.style.setProperty('--brand-primary', c.buttonBgColor);
  root.style.setProperty('--brand-secondary', c.secondaryColor);

  // Auth CSS variables
  root.style.setProperty('--auth-page-bg', c.authPageBgColor);
  root.style.setProperty('--auth-card-bg', c.authCardBgColor);
  root.style.setProperty('--auth-input-bg', c.authInputBgColor);
  root.style.setProperty('--auth-text', c.authTextColor);
  root.style.setProperty('--auth-subtext', c.authSubTextColor);
  root.style.setProperty('--auth-button-bg', c.authButtonBgColor);
  root.style.setProperty('--auth-button-text', c.authButtonTextColor);

  // Admin Panel CSS variables
  root.style.setProperty('--admin-bg', c.adminBgColor);
  root.style.setProperty('--admin-card-bg', c.adminCardBgColor);
  root.style.setProperty('--admin-input-bg', c.adminInputBgColor);
  root.style.setProperty('--admin-border', c.adminBorderColor);
  root.style.setProperty('--admin-text', c.adminTextColor);
  root.style.setProperty('--admin-subtext', c.adminSubTextColor);
  root.style.setProperty('--admin-accent', c.adminAccentColor);
  root.style.setProperty('--admin-accent-text', c.adminAccentTextColor);

  // Active viewport backdrop so mobile rubber-band scroll / root matches current view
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
