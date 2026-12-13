import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { DEFAULT_THEME_COLORS } from '../src/utils/themeColors.js';
import { initialProducts, initialCategories } from '../src/data/mockProducts.js';
import {
  normalizePhoneDigits as sharedNormalizePhoneDigits,
  normalizeOrderStatus,
  isOrderArchived
} from '../src/utils/orderStatuses.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = path.join(__dirname, 'data', 'store_db.json');

/**
 * Hash a plain password using scrypt with a random 16-byte salt.
 */
export function hashPassword(plainPassword) {
  const clean = String(plainPassword || '');
  if (!clean) return '';
  if (clean.startsWith('scrypt:')) return clean;
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(clean, salt, 64).toString('hex');
  return `scrypt:${salt}:${derivedKey}`;
}

/**
 * Verify a candidate password against stored hash (or legacy plaintext).
 */
export function verifyPassword(plainPassword, storedPassword) {
  if (!plainPassword || !storedPassword) return false;
  const candidate = String(plainPassword);
  const stored = String(storedPassword);

  if (stored.startsWith('scrypt:')) {
    const parts = stored.split(':');
    if (parts.length !== 3) return false;
    const [, salt, hashHex] = parts;
    try {
      const expected = Buffer.from(hashHex, 'hex');
      const actual = crypto.scryptSync(candidate, salt, 64);
      if (expected.length !== actual.length) return false;
      return crypto.timingSafeEqual(expected, actual);
    } catch {
      return false;
    }
  }

  // Legacy plaintext compatibility: constant-time compare when lengths match
  try {
    const a = Buffer.from(candidate, 'utf8');
    const b = Buffer.from(stored, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/**
 * Strip sensitive fields before returning any user object over API/SSE.
 */
export function sanitizeUser(user) {
  if (!user || typeof user !== 'object') return null;
  const { password, ...safeUser } = user;
  return safeUser;
}

/**
 * Normalize Saudi / international phone numbers to digits for exact comparison.
 */
export const normalizePhoneDigits = sharedNormalizePhoneDigits;

const DEFAULT_USERS = [
  {
    id: 'USR-ADMIN',
    name: 'مدير المتجر العام',
    email: 'msaawadi2016@gmail.com',
    phone: '0550000000',
    city: 'الرياض',
    address: 'حي النرجس، شارع عثمان بن عفان',
    password: '12345678',
    role: 'admin',
    createdAt: '2026-01-01',
    permissions: {
      categoriesMode: 'all',
      allowedCategories: [],
      canAddProduct: true,
      canEditProduct: true,
      canDeleteProduct: true,
      canEditPrice: true,
      canToggleStock: true,
      canToggleCustomName: true,
      canAddCategory: true,
      canEditCategory: true,
      canDeleteCategory: true,
      canManageOrders: true,
      canManageSettings: true,
      canManageUsers: true
    }
  },
  {
    id: 'USR-AMJAD',
    name: 'امجد البركاني (مسؤول توفر ومخزون)',
    email: 'ama2026@gmail.com',
    phone: '555545555',
    city: 'الرياض',
    address: 'العزيزه',
    password: '12345678',
    role: 'editor',
    createdAt: '2026-02-25',
    permissions: {
      categoriesMode: 'all',
      allowedCategories: [],
      canAddProduct: false,
      canUploadProductImages: false,
      canUploadProductVideos: false,
      canEditProduct: false,
      canEditProductBasic: false,
      canEditPrice: false,
      canEditProductImages: false,
      canEditProductVideos: false,
      canDeleteProduct: false,
      canToggleStock: true,
      canToggleCustomName: false,
      canAddCategory: false,
      canEditCategory: false,
      canDeleteCategory: false,
      canManageCategories: false,
      canManageOrders: false,
      canManageReviews: false,
      canManageSettings: false,
      canManageUsers: false
    }
  },
  {
    id: 'USR-SUP-1',
    name: 'ريم القحطاني (مشرفة أطقم وتطريز)',
    email: 'reem@littleangel.com',
    phone: '0551122334',
    city: 'الرياض',
    address: 'حي الملقا - شارع التحلية',
    password: '123',
    role: 'supervisor',
    createdAt: '2026-02-01',
    permissions: {
      categoriesMode: 'custom',
      allowedCategories: ['hospital-sets', 'custom-embroidery', 'baby-clothes', 'swaddles'],
      canAddProduct: true,
      canEditProduct: true,
      canDeleteProduct: false,
      canEditPrice: true,
      canToggleStock: true,
      canToggleCustomName: true,
      canAddCategory: false,
      canEditCategory: false,
      canDeleteCategory: false,
      canManageOrders: true,
      canManageSettings: false,
      canManageUsers: false
    }
  },
  {
    id: 'USR-101',
    name: 'سارة عبدالله',
    email: 'sarah@gmail.com',
    phone: '0551234567',
    city: 'الرياض',
    address: 'حي الياسمين، شارع أنس بن مالك، فيلا 14',
    password: '123',
    role: 'customer',
    createdAt: '2026-02-15',
    permissions: {
      categoriesMode: 'none',
      allowedCategories: [],
      canAddProduct: false,
      canUploadProductImages: false,
      canUploadProductVideos: false,
      canEditProduct: false,
      canEditProductBasic: false,
      canEditPrice: false,
      canEditProductImages: false,
      canEditProductVideos: false,
      canDeleteProduct: false,
      canToggleStock: false,
      canToggleCustomName: false,
      canAddCategory: false,
      canEditCategory: false,
      canDeleteCategory: false,
      canManageOrders: false,
      canManageSettings: false,
      canManageUsers: false
    }
  }
];

const DEFAULT_SETTINGS = {
  storeName: 'شركة تجهيز المواليد',
  storeSubtitle: 'شركة تجهيز المواليد',
  storeSlogan: 'عالم الأناقة والفخامة لمولودك الصغير',
  storeDescription: 'شركة تجهيز المواليد بالدمام لتجهيز واستقبال المواليد، تفصيل وتطريز الأسماء، ديكورات مواليد ومداخل نحت وأسماء 3D، سرائر نكستومي وعربيات طيّارة وجلاسات وملابس أطفال مع شحن لجميع مناطق المملكة ومدن الخليج.',
  whatsappNumber: '967775302137',
  displayPhoneNumber: '+967 775 302 137',
  instagramUrl: 'https://www.instagram.com/almalakalsageer',
  tiktokUrl: 'https://www.tiktok.com/@wiq7',
  snapchatUrl: 'https://snapchat.com',
  brandColor: '#DF7E93',
  brandColorHover: '#d06a80',
  ...DEFAULT_THEME_COLORS,
  logoUrl: '',
  announcementText: '✨ شحن مجاني للطلبات الأكثر من 299 ر.س | استخدمي كود FIRST10 لخصم 10%',
  couponCode: 'FIRST10',
  couponDiscountPercent: 10,
  shippingFee: 25,
  standardShippingFee: 25,
  freeShippingThreshold: 299,
  autoShippingEnabled: false,
  enableCustomNameEmbroidery: true,
  taxRatePercent: 15,
  coupons: [
    { code: 'FIRST10', discountPercent: 10, minOrder: 100, isActive: true },
    { code: 'ANGEL20', discountPercent: 20, minOrder: 250, isActive: true }
  ]
};

export const DEFAULT_REVIEWS = [
  {
    id: 'REV-101',
    productId: 12,
    productName: 'أطقم تطريز مواليد بتفاصيل أنيقة ولمسات فاخرة',
    customerName: 'أم ريان السبيعي',
    customerEmail: 'am.rayan@gmail.com',
    customerPhone: '0559988776',
    rating: 5,
    comment: 'ما شاء الله تبارك الله، جودة القماش والتطريز تفوق الخيال! التغليف ملكي فاخر والتوصيل سريع جداً.',
    createdAt: '2026-11-26T14:20:00Z',
    isVisible: true,
    status: 'approved'
  },
  {
    id: 'REV-102',
    productId: 1,
    productName: 'ديكور استقبال مواليد زهري وتنسيق طاولات حسب الطلب',
    customerName: 'نورة الشمري',
    customerEmail: 'noura.alshammari@gmail.com',
    customerPhone: '0561234890',
    rating: 5,
    comment: 'ديكور الاستقبال والتنسيق بالورود والأسماء الثري دي أعطى فخامة لا توصف. شكراً لشركة تجهيز المواليد!',
    createdAt: '2026-11-26T18:45:00Z',
    isVisible: true,
    status: 'approved'
  },
  {
    id: 'REV-103',
    productId: 76,
    productName: 'استقبال بديل حجري فاخر بالإضاءة والزهور البيضاء',
    customerName: 'فيصل الحربي',
    customerEmail: 'faisal.harbi99@gmail.com',
    customerPhone: '0505544332',
    rating: 5,
    comment: 'الاستقبال بالبديل الحجري أكثر من رائع، الإضاءة والزهور والنحت متقنة جداً ونالت إعجاب الجميع.',
    createdAt: '2026-11-27T10:15:00Z',
    isVisible: true,
    status: 'approved'
  },
  {
    id: 'REV-104',
    productId: 20,
    productName: 'سرير نكستومي بلمسات خشبية وشبك تهوية ومظلة حماية',
    customerName: 'هند القحطاني',
    customerEmail: 'hend.qahtani@gmail.com',
    customerPhone: '0558877112',
    rating: 5,
    comment: 'سرير نكستومي عملي جداً وسهل التعديل بجانب السرير والناموسية ممتازة.',
    createdAt: '2026-11-27T11:30:00Z',
    isVisible: true,
    status: 'approved'
  }
];

const DEFAULT_ORDERS = [
  {
    id: 'ORD-17955701',
    customer: {
      name: 'سارة عبدالله',
      phone: '0551234567',
      email: 'sarah@gmail.com',
      city: 'الدمام',
      address: 'حي الشاطئ، شارع الخليج، فيلا 14'
    },
    items: [
      {
        id: 12,
        name: 'أطقم تطريز مواليد بتفاصيل أنيقة ولمسات فاخرة',
        image: '/media/posts/tt-000.jpg',
        price: 350,
        quantity: 1,
        color: 'أبيض قطني',
        size: '0-3 أشهر',
        hasCustomName: true,
        embroideryName: 'حسن بن بشير',
        threadColor: 'سماوي'
      }
    ],
    subtotal: 350,
    discountAmount: 35,
    shippingFee: 0,
    total: 315,
    paymentMethod: 'apple_pay',
    status: 'جاري المعالجة',
    createdAt: '2026-11-24T18:30:00Z',
    notes: 'تغليف هدية فاخر مع تطريز الاسم'
  }
];

function getInitialDb() {
  return {
    products: initialProducts,
    categories: initialCategories,
    users: DEFAULT_USERS,
    orders: DEFAULT_ORDERS,
    reviews: DEFAULT_REVIEWS,
    settings: DEFAULT_SETTINGS,
    meta: {
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: '1.0.0'
    }
  };
}

let cachedDb = null;
let saveDebounceTimer = null;

export function loadDb() {
  if (cachedDb) return cachedDb;

  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      cachedDb = JSON.parse(raw);
      // Validate structure
      if (!cachedDb.products || !cachedDb.categories || !cachedDb.users) {
        throw new Error('Corrupted db structure, restoring defaults');
      }
      if (!cachedDb.reviews || !Array.isArray(cachedDb.reviews)) {
        cachedDb.reviews = DEFAULT_REVIEWS;
        saveDbImmediate(cachedDb);
      }
      return cachedDb;
    }
  } catch (err) {
    console.warn('[DB] Error loading database file, initializing defaults:', err.message);
  }

  cachedDb = getInitialDb();
  saveDbImmediate(cachedDb);
  return cachedDb;
}

export function saveDbImmediate(data) {
  try {
    data.meta = {
      ...(data.meta || {}),
      updatedAt: new Date().toISOString()
    };
    cachedDb = data;
    const tempFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tempFile, DB_FILE);
    return true;
  } catch (err) {
    console.error('[DB] Failed to save database file:', err.message);
    return false;
  }
}

export function saveDb(data) {
  cachedDb = data;
  if (saveDebounceTimer) clearTimeout(saveDebounceTimer);
  saveDebounceTimer = setTimeout(() => {
    saveDbImmediate(data);
  }, 300);
}

// ---------------- PRODUCTS ----------------
export function getProducts(filters = {}) {
  const db = loadDb();
  let list = db.products || [];

  if (filters.category && filters.category !== 'all') {
    list = list.filter(p => p.category === filters.category);
  }
  if (filters.search) {
    const q = filters.search.trim().toLowerCase();
    list = list.filter(p => 
      (p.name && p.name.toLowerCase().includes(q)) || 
      (p.description && p.description.toLowerCase().includes(q)) ||
      (Array.isArray(p.tags) && p.tags.some(t => t.toLowerCase().includes(q)))
    );
  }
  if (filters.inStock !== undefined) {
    const isStock = filters.inStock === 'true' || filters.inStock === true;
    list = list.filter(p => Boolean(p.inStock) === isStock);
  }
  return list;
}

export function getProductById(id) {
  const db = loadDb();
  const numId = Number(id);
  return db.products.find(p => p.id === id || p.id === numId) || null;
}

export function addProduct(prodData) {
  const db = loadDb();
  const maxId = db.products.reduce((max, p) => Math.max(max, typeof p.id === 'number' ? p.id : 0), 0);
  const newProduct = {
    ...prodData,
    id: prodData.id || (maxId + 1),
    rating: prodData.rating || 5.0,
    reviewsCount: prodData.reviewsCount || 0,
    inStock: prodData.inStock !== undefined ? Boolean(prodData.inStock) : true,
    createdAt: new Date().toISOString()
  };
  db.products = [newProduct, ...db.products];
  saveDb(db);
  return newProduct;
}

export function updateProduct(id, updates) {
  const db = loadDb();
  const numId = Number(id);
  const index = db.products.findIndex(p => p.id === id || p.id === numId);
  if (index === -1) return null;

  db.products[index] = {
    ...db.products[index],
    ...updates,
    id: db.products[index].id, // preserve id
    updatedAt: new Date().toISOString()
  };
  saveDb(db);
  return db.products[index];
}

export function deleteProduct(id) {
  const db = loadDb();
  const numId = Number(id);
  const initialLen = db.products.length;
  db.products = db.products.filter(p => p.id !== id && p.id !== numId);
  if (db.products.length !== initialLen) {
    saveDb(db);
    return true;
  }
  return false;
}

// ---------------- CATEGORIES ----------------
export function getCategories() {
  const db = loadDb();
  return db.categories || [];
}

export function addCategory(catData) {
  const db = loadDb();
  const newCat = {
    ...catData,
    id: catData.id || `cat-${Date.now()}`
  };
  db.categories = [...db.categories, newCat];
  saveDb(db);
  return newCat;
}

export function updateCategory(id, updates) {
  const db = loadDb();
  const index = db.categories.findIndex(c => c.id === id);
  if (index === -1) return null;

  db.categories[index] = {
    ...db.categories[index],
    ...updates,
    id: db.categories[index].id
  };
  saveDb(db);
  return db.categories[index];
}

export function deleteCategory(id) {
  const db = loadDb();
  if (id === 'all') return false;
  const initialLen = db.categories.length;
  db.categories = db.categories.filter(c => c.id !== id);
  if (db.categories.length !== initialLen) {
    saveDb(db);
    return true;
  }
  return false;
}

export function reorderCategories(orderedIds) {
  const db = loadDb();
  if (!Array.isArray(orderedIds) || orderedIds.length === 0) return db.categories;

  const allCat = db.categories.find(c => c && c.id === 'all');
  const others = db.categories.filter(c => c && c.id !== 'all');
  const byId = new Map(others.map(c => [c.id, c]));

  const reordered = [];
  const seen = new Set();
  for (const id of orderedIds) {
    if (id && id !== 'all' && byId.has(id) && !seen.has(id)) {
      reordered.push(byId.get(id));
      seen.add(id);
    }
  }
  for (const cat of others) {
    if (!seen.has(cat.id)) reordered.push(cat);
  }

  db.categories = allCat ? [allCat, ...reordered] : reordered;
  saveDb(db);
  return db.categories;
}

// ---------------- ORDERS ----------------
function formatOrderRecord(order) {
  if (!order || typeof order !== 'object') return order;
  const normalizedStatus = normalizeOrderStatus(order.status);
  const archived = isOrderArchived({ ...order, status: normalizedStatus });
  return {
    ...order,
    status: normalizedStatus,
    isArchived: archived
  };
}

export function getOrders() {
  const db = loadDb();
  return (db.orders || []).map(formatOrderRecord);
}

export function getOrderById(id) {
  const db = loadDb();
  const found = (db.orders || []).find(o => o.id === id) || null;
  return found ? formatOrderRecord(found) : null;
}

export function addOrder(orderData) {
  const db = loadDb();
  const orderId = orderData.id || `ORD-${Date.now().toString().slice(-6)}`;
  const normalizedStatus = normalizeOrderStatus(orderData.status || 'قيد الانتظار');
  const newOrder = {
    ...orderData,
    id: orderId,
    status: normalizedStatus,
    isArchived: isOrderArchived({ ...orderData, status: normalizedStatus }),
    createdAt: orderData.createdAt || new Date().toISOString()
  };
  db.orders = [newOrder, ...(db.orders || [])];
  saveDbImmediate(db);
  return formatOrderRecord(newOrder);
}

export function updateOrderStatus(id, status, extra = {}) {
  const db = loadDb();
  const index = (db.orders || []).findIndex(o => o.id === id);
  if (index === -1) return null;

  const current = db.orders[index];
  const nowIso = new Date().toISOString();
  const normalizedStatus = status !== undefined && status !== null && String(status).trim()
    ? normalizeOrderStatus(status)
    : undefined;

  const nextOrder = {
    ...current,
    updatedAt: nowIso
  };

  if (extra.archive === true || normalizedStatus === 'منتهية') {
    nextOrder.status = 'منتهية';
    nextOrder.isArchived = true;
    nextOrder.archivedAt = current.archivedAt || nowIso;
    nextOrder.completedAt = current.completedAt || nowIso;
  } else if (normalizedStatus !== undefined) {
    nextOrder.status = normalizedStatus;
    nextOrder.isArchived = false;
    delete nextOrder.archivedAt;
  }

  if (extra.shippingCost !== undefined && extra.shippingCost !== null && !Number.isNaN(Number(extra.shippingCost))) {
    const cleanShip = Math.max(0, Math.round(Number(extra.shippingCost)));
    const sub = Math.max(0, Number(current.subtotal ?? current.total) || 0);
    const disc = Math.max(0, Number(current.discountAmount) || 0);
    nextOrder.shippingCost = cleanShip;
    nextOrder.shippingApprovedByAdmin = true;
    nextOrder.shippingPendingApproval = false;
    nextOrder.total = Math.max(0, sub - disc + cleanShip);
  } else if (extra.approveShipping) {
    nextOrder.shippingApprovedByAdmin = true;
    nextOrder.shippingPendingApproval = false;
  }

  db.orders[index] = nextOrder;
  saveDbImmediate(db);
  return formatOrderRecord(db.orders[index]);
}

export function archiveOrder(id) {
  return updateOrderStatus(id, 'منتهية', { archive: true });
}

export function deleteOrder() {
  // Orders are permanently preserved and never deleted (archive instead).
  return false;
}

// ---------------- USERS & RBAC ----------------
export function getUsers({ includeSecrets = false } = {}) {
  const db = loadDb();
  const list = db.users || [];
  return includeSecrets ? list : list.map(sanitizeUser);
}

export function getUserById(id, { includeSecrets = false } = {}) {
  const db = loadDb();
  const found = db.users.find(u => u.id === id) || null;
  if (!found) return null;
  return includeSecrets ? found : sanitizeUser(found);
}

/**
 * Internal auth lookup (includes password hash ONLY for server-side login verification).
 * Requires exact email or exact normalized phone (>= 8 digits).
 */
export function findAuthUserByIdentifier(identifier) {
  const db = loadDb();
  const cleanId = String(identifier || '').trim().toLowerCase();
  if (!cleanId) return null;

  // Check if input looks like email vs phone
  const looksLikeEmail = cleanId.includes('@');
  const normInputPhone = !looksLikeEmail ? normalizePhoneDigits(cleanId) : '';

  return db.users.find(u => {
    if (!u) return false;
    const uEmail = (u.email || '').trim().toLowerCase();
    if (uEmail && uEmail === cleanId) return true;

    if (normInputPhone && normInputPhone.length >= 8) {
      const uPhone = normalizePhoneDigits(u.phone);
      if (uPhone && uPhone === normInputPhone) return true;
    }
    return false;
  }) || null;
}

export function findUserByIdentifier(identifier) {
  const found = findAuthUserByIdentifier(identifier);
  return found ? sanitizeUser(found) : null;
}

export function addUser(userData) {
  const db = loadDb();
  const rawPassword = userData.password ? String(userData.password).trim() : '';
  const newUser = {
    ...userData,
    id: userData.id || `USR-${Date.now()}`,
    password: rawPassword ? hashPassword(rawPassword) : '',
    createdAt: userData.createdAt || new Date().toLocaleDateString('ar-SA')
  };
  db.users = [newUser, ...db.users];
  saveDb(db);
  return sanitizeUser(newUser);
}

export function updateUser(id, updates) {
  const db = loadDb();
  const index = db.users.findIndex(u => u.id === id);
  if (index === -1) return null;

  const existing = db.users[index];
  const nextUpdates = { ...updates };

  // Hash new password if supplied; preserve existing password if blank/omitted
  if (nextUpdates.password !== undefined) {
    const trimmedPass = String(nextUpdates.password || '').trim();
    if (trimmedPass) {
      nextUpdates.password = hashPassword(trimmedPass);
    } else {
      delete nextUpdates.password;
    }
  }

  db.users[index] = {
    ...existing,
    ...nextUpdates,
    id: existing.id // preserve id
  };
  saveDb(db);
  return sanitizeUser(db.users[index]);
}

export function upgradeUserPasswordHash(id, plainPassword) {
  const db = loadDb();
  const index = db.users.findIndex(u => u.id === id);
  if (index === -1) return;
  if (!String(db.users[index].password || '').startsWith('scrypt:')) {
    db.users[index].password = hashPassword(plainPassword);
    saveDb(db);
  }
}

export function deleteUser(id) {
  const db = loadDb();
  const user = db.users.find(u => u.id === id);
  if (user && user.role === 'admin' && db.users.filter(u => u.role === 'admin').length <= 1) {
    throw new Error('لا يمكن حذف حساب المدير العام الأساسي!');
  }
  const initialLen = db.users.length;
  db.users = db.users.filter(u => u.id !== id);
  if (db.users.length !== initialLen) {
    saveDb(db);
    return true;
  }
  return false;
}

// ---------------- SETTINGS ----------------
export function getSettings() {
  const db = loadDb();
  return {
    ...DEFAULT_SETTINGS,
    ...(db.settings || {})
  };
}

export function updateSettings(updates) {
  const db = loadDb();
  db.settings = {
    ...DEFAULT_SETTINGS,
    ...(db.settings || {}),
    ...updates
  };
  saveDb(db);
  return db.settings;
}

// ---------------- REVIEWS & RATINGS ----------------
export function getReviews(filters = {}) {
  const db = loadDb();
  let list = db.reviews || [];

  if (filters.productId) {
    list = list.filter(r => String(r.productId) === String(filters.productId));
  }
  if (filters.status && filters.status !== 'all') {
    list = list.filter(r => r.status === filters.status);
  }
  if (filters.isVisible !== undefined && filters.isVisible !== null && filters.isVisible !== '') {
    const visibleBool = String(filters.isVisible) === 'true';
    list = list.filter(r => Boolean(r.isVisible) === visibleBool);
  }
  if (filters.search) {
    const q = filters.search.trim().toLowerCase();
    list = list.filter(r =>
      (r.customerName && r.customerName.toLowerCase().includes(q)) ||
      (r.customerEmail && r.customerEmail.toLowerCase().includes(q)) ||
      (r.customerPhone && String(r.customerPhone).includes(q)) ||
      (r.productName && r.productName.toLowerCase().includes(q)) ||
      (r.comment && r.comment.toLowerCase().includes(q))
    );
  }

  return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function getReviewById(id) {
  const db = loadDb();
  return (db.reviews || []).find(r => r.id === id) || null;
}

export function addReview(reviewData) {
  const db = loadDb();
  if (!db.reviews) db.reviews = [];

  const newReview = {
    id: reviewData.id || `REV-${Date.now()}`,
    productId: reviewData.productId || null,
    productName: reviewData.productName || 'منتج عام',
    productImage: reviewData.productImage || '',
    customerName: reviewData.customerName || 'عميل المتجر',
    customerEmail: reviewData.customerEmail || '',
    customerPhone: reviewData.customerPhone || '',
    rating: Math.min(5, Math.max(1, Number(reviewData.rating) || 5)),
    comment: reviewData.comment || '',
    createdAt: reviewData.createdAt || new Date().toISOString(),
    // New reviews are hidden & pending by default for admin approval!
    isVisible: reviewData.isVisible !== undefined ? Boolean(reviewData.isVisible) : false,
    status: reviewData.status || (reviewData.isVisible ? 'approved' : 'pending')
  };

  db.reviews = [newReview, ...db.reviews];
  saveDb(db);
  return newReview;
}

export function updateReviewVisibility(id, isVisible) {
  const db = loadDb();
  if (!db.reviews) db.reviews = [];
  const index = db.reviews.findIndex(r => r.id === id);
  if (index === -1) return null;

  const visibleBool = Boolean(isVisible);
  db.reviews[index] = {
    ...db.reviews[index],
    isVisible: visibleBool,
    status: visibleBool ? 'approved' : 'hidden',
    updatedAt: new Date().toISOString()
  };
  saveDb(db);
  return db.reviews[index];
}

export function updateReviewStatus(id, status) {
  const db = loadDb();
  if (!db.reviews) db.reviews = [];
  const index = db.reviews.findIndex(r => r.id === id);
  if (index === -1) return null;

  db.reviews[index] = {
    ...db.reviews[index],
    status,
    isVisible: status === 'approved',
    updatedAt: new Date().toISOString()
  };
  saveDb(db);
  return db.reviews[index];
}

export function deleteReview(id) {
  const db = loadDb();
  if (!db.reviews) return false;
  const initialLen = db.reviews.length;
  db.reviews = db.reviews.filter(r => r.id !== id);
  if (db.reviews.length !== initialLen) {
    saveDb(db);
    return true;
  }
  return false;
}


