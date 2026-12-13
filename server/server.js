import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import crypto from 'crypto';
import dns from 'dns';
import fs from 'fs';
import path from 'path';
import nodemailer from 'nodemailer';
import { fileURLToPath } from 'url';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import { THEME_COLOR_KEYS } from '../src/utils/themeColors.js';
import {
  loadDb,
  getProducts,
  getProductById,
  addProduct,
  updateProduct,
  deleteProduct,
  getCategories,
  addCategory,
  updateCategory,
  deleteCategory,
  reorderCategories,
  getOrders,
  getOrderById,
  addOrder,
  updateOrderStatus,
  archiveOrder,
  getUsers,
  getUserById,
  findUserByIdentifier,
  findAuthUserByIdentifier,
  verifyPassword,
  upgradeUserPasswordHash,
  sanitizeUser,
  normalizePhoneDigits,
  addUser,
  updateUser,
  deleteUser,
  getSettings,
  updateSettings,
  getReviews,
  getReviewById,
  addReview,
  updateReviewVisibility,
  updateReviewStatus,
  deleteReview
} from './db.js';
import {
  ROLE_PRESETS,
  EMPTY_PERMISSIONS,
  getEffectivePermissions,
  hasCategoryPermission,
  canAccessProductsTab,
  canAccessCategoriesTab,
  canAccessOrdersTab,
  canAccessReviewsTab,
  canAccessUsersTab,
  canAccessSettingsTab
} from '../src/utils/permissionRules.js';
import {
  calculateOrderSummary,
  validateCoupon
} from '../src/utils/orderCalculations.js';
import {
  ORDER_STATUS_OPTIONS,
  normalizeOrderStatus,
  isOrderArchived,
  isOrderPending
} from '../src/utils/orderStatuses.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SECRET_FILE = path.join(__dirname, 'data', '.session_secret');

function loadOrCreateSessionSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32) {
    return process.env.SESSION_SECRET;
  }
  try {
    if (fs.existsSync(SECRET_FILE)) {
      const existing = fs.readFileSync(SECRET_FILE, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
    const generated = crypto.randomBytes(48).toString('hex');
    fs.mkdirSync(path.dirname(SECRET_FILE), { recursive: true });
    fs.writeFileSync(SECRET_FILE, generated, { encoding: 'utf8', mode: 0o600 });
    return generated;
  } catch (err) {
    console.warn('[Auth] Could not persist session secret, using ephemeral secret:', err.message);
    return crypto.randomBytes(48).toString('hex');
  }
}

const SESSION_SECRET = loadOrCreateSessionSecret();
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input) {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function signAuthToken(user) {
  const payload = {
    userId: user.id,
    role: user.role,
    exp: Date.now() + TOKEN_TTL_MS
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${sig}`;
}

function verifyAuthToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, sig] = parts;

  try {
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(encodedPayload)
      .digest('base64url');

    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    const payload = JSON.parse(base64UrlDecode(encodedPayload));
    if (!payload || !payload.userId || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function isStaffUser(user) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (['supervisor', 'editor', 'order_specialist'].includes(user.role)) return true;
  return (
    canAccessProductsTab(user) ||
    canAccessCategoriesTab(user) ||
    canAccessOrdersTab(user) ||
    canAccessReviewsTab(user) ||
    canAccessUsersTab(user) ||
    canAccessSettingsTab(user)
  );
}

function cleanSafeUrl(url, fallback = '') {
  if (!url || typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') || trimmed.startsWith('data:image/') || trimmed.startsWith('data:video/') || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol)) {
      return trimmed;
    }
  } catch {}
  return fallback;
}

function stripProtoKeys(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return obj;
  const clean = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    clean[k] = v;
  }
  return clean;
}

function cleanText(val, maxLen = 500) {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .trim()
    .slice(0, maxLen);
}

function sanitizeReviewPublic(review) {
  if (!review) return null;
  const { customerEmail, customerPhone, ...safe } = review;
  return safe;
}

const app = express();
const PORT = process.env.PORT || 5000;

app.disable('x-powered-by');
app.set('trust proxy', 1);

// ── Security Headers (Helmet) ──────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: false, // disabled so Vite HMR & CDN fonts work
  crossOriginEmbedderPolicy: false
}));

// ── CORS ───────────────────────────────────────────────────────────────────
const extraOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

function isOriginAllowed(origin) {
  if (!origin) return true; // Same-origin proxy / non-browser requests
  if (extraOrigins.includes(origin)) return true;
  try {
    const parsed = new URL(origin);
    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1') return true;
    if (host.endsWith('.trycloudflare.com')) return true;
    if (host === 'almalak-alsaghir.com' || host.endsWith('.almalak-alsaghir.com')) return true;
    // Allow private LAN IPs for local mobile testing
    if (/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) return true;
  } catch {
    return false;
  }
  return false;
}

app.use(cors({
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) return callback(null, true);
    return callback(new Error('Not allowed by CORS'));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// ── Rate Limiting ──────────────────────────────────────────────────────────
const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'طلبات كثيرة جداً، يرجى المحاولة بعد قليل.' }
});

// Auth endpoints: stricter brute-force protection
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'محاولات تسجيل دخول كثيرة، يرجى الانتظار 15 دقيقة.' }
});

// Helper: extract real client IP behind Cloudflare / local Vite proxy
function getClientIp(req) {
  const cfIp = req.headers['cf-connecting-ip'];
  if (typeof cfIp === 'string' && cfIp.trim()) return ipKeyGenerator(cfIp.trim());
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) return ipKeyGenerator(xff.split(',')[0].trim());
  return ipKeyGenerator(req.ip || '127.0.0.1');
}

// OTP sending limiter: max 5 codes per 15 minutes per IP + max 10 per hour per IP
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyGenerator: getClientIp,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'تم إرسال عدد كبير من رموز التحقق من جهازك، يرجى الانتظار 15 دقيقة.' }
});

const otpHourlyLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  keyGenerator: getClientIp,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'تم تجاوز الحد الأقصى لطلبات التحقق بالساعة، يرجى المحاولة لاحقاً.' }
});

// Email OTP & OAuth Config (supports .env OR Admin Panel persisted .auth_secrets.json)
const AUTH_SECRETS_FILE = path.join(__dirname, 'data', '.auth_secrets.json');

function readPersistedAuthConfig() {
  try {
    if (fs.existsSync(AUTH_SECRETS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(AUTH_SECRETS_FILE, 'utf8'));
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {}
  return {};
}

function writePersistedAuthConfig(cfg) {
  fs.mkdirSync(path.dirname(AUTH_SECRETS_FILE), { recursive: true });
  fs.writeFileSync(AUTH_SECRETS_FILE, JSON.stringify(cfg, null, 2), { encoding: 'utf8', mode: 0o600 });
}

function getRuntimeAuthConfig() {
  const saved = readPersistedAuthConfig();
  const smtpUser = String(saved.smtpUser !== undefined ? saved.smtpUser : (process.env.SMTP_USER || '')).trim();
  const smtpPass = String(saved.smtpPass !== undefined ? saved.smtpPass : (process.env.SMTP_PASS || '')).trim();
  const smtpHost = String(saved.smtpHost || process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const smtpPort = Number(saved.smtpPort || process.env.SMTP_PORT || 465);
  const smtpSecure = saved.smtpSecure !== undefined ? Boolean(saved.smtpSecure) : (process.env.SMTP_SECURE !== 'false' && smtpPort === 465);
  const smtpFromName = String(saved.smtpFromName || process.env.SMTP_FROM_NAME || 'شركة تجهيز المواليد').trim();
  const googleClientId = String(saved.googleClientId !== undefined ? saved.googleClientId : (process.env.GOOGLE_CLIENT_ID || '')).trim();
  const enableEmailOtp = saved.enableEmailOtp !== undefined ? Boolean(saved.enableEmailOtp) : true;
  const emailOtpEnabled = enableEmailOtp && Boolean(smtpUser && smtpPass);

  return {
    smtpUser,
    smtpPass,
    smtpHost,
    smtpPort,
    smtpSecure,
    smtpFromName,
    googleClientId,
    enableEmailOtp,
    emailOtpEnabled,
    googleEnabled: Boolean(googleClientId)
  };
}

let cachedTransporter = null;
let cachedTransporterKey = '';
function getMailTransporter() {
  const cfg = getRuntimeAuthConfig();
  if (!cfg.smtpUser || !cfg.smtpPass) return null;
  const key = `${cfg.smtpHost}:${cfg.smtpPort}:${cfg.smtpSecure}:${cfg.smtpUser}:${cfg.smtpPass}`;
  if (!cachedTransporter || cachedTransporterKey !== key) {
    cachedTransporter = nodemailer.createTransport({
      host: cfg.smtpHost,
      port: cfg.smtpPort,
      secure: cfg.smtpSecure,
      auth: {
        user: cfg.smtpUser,
        pass: cfg.smtpPass
      }
    });
    cachedTransporterKey = key;
  }
  return cachedTransporter;
}

// In-memory hashed OTP store (email -> { hash, salt, expiresAt, attempts, lastSentAt, hourlyCount, hourlyWindowStart })
const emailOtpStore = new Map();
const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const OTP_COOLDOWN_MS = 120 * 1000; // 120 seconds (2 minutes)
const OTP_MAX_ATTEMPTS = 5;
const OTP_MAX_PER_EMAIL_PER_HOUR = 3;
const MAX_OTP_STORE_SIZE = 5000;

// Global SMTP flood circuit breaker (protects Gmail 500/day quota against distributed botnets)
const OTP_GLOBAL_HOURLY_CAP = 40;
const OTP_GLOBAL_DAILY_CAP = 250;
let otpGlobalSendTimestamps = [];

function checkAndRecordGlobalSmtpQuota(recordSend = false) {
  const now = Date.now();
  const oneDayAgo = now - 24 * 60 * 60 * 1000;
  const oneHourAgo = now - 60 * 60 * 1000;
  otpGlobalSendTimestamps = otpGlobalSendTimestamps.filter((ts) => ts > oneDayAgo);
  const lastHourCount = otpGlobalSendTimestamps.filter((ts) => ts > oneHourAgo).length;

  if (lastHourCount >= OTP_GLOBAL_HOURLY_CAP || otpGlobalSendTimestamps.length >= OTP_GLOBAL_DAILY_CAP) {
    return false;
  }
  if (recordSend) {
    otpGlobalSendTimestamps.push(now);
  }
  return true;
}

function pruneExpiredOtpEntries() {
  const now = Date.now();
  for (const [k, v] of emailOtpStore.entries()) {
    if (!v || v.expiresAt < now) emailOtpStore.delete(k);
  }
  while (emailOtpStore.size >= MAX_OTP_STORE_SIZE) {
    const oldestKey = emailOtpStore.keys().next().value;
    if (!oldestKey) break;
    emailOtpStore.delete(oldestKey);
  }
}

function hashOtpCode(email, code, salt) {
  return crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${email}:${code}:${salt}`)
    .digest('hex');
}

function verifyStoredEmailOtp(email, candidateCode) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanCode = String(candidateCode || '').trim();
  const record = emailOtpStore.get(cleanEmail);
  if (!record) {
    return { valid: false, message: 'يرجى طلب رمز تحقق للبريد الإلكتروني أولاً' };
  }
  if (Date.now() > record.expiresAt) {
    emailOtpStore.delete(cleanEmail);
    return { valid: false, message: 'انتهت صلاحية رمز التحقق، يرجى طلب رمز جديد' };
  }
  if (!/^\d{6}$/.test(cleanCode)) {
    return { valid: false, message: 'يرجى إدخال رمز التحقق المكون من 6 أرقام' };
  }
  const expectedHash = Buffer.from(record.hash, 'hex');
  const actualHash = Buffer.from(hashOtpCode(cleanEmail, cleanCode, record.salt), 'hex');
  const matches = expectedHash.length === actualHash.length && crypto.timingSafeEqual(expectedHash, actualHash);

  if (!matches) {
    record.attempts += 1;
    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      emailOtpStore.delete(cleanEmail);
      return { valid: false, message: 'تم استنفاد المحاولات الخاطئة للرمز، يرجى طلب رمز تحقق جديد' };
    }
    return { valid: false, message: 'رمز التحقق غير صحيح، تأكد من الرمز المرسل إلى بريدك' };
  }

  emailOtpStore.delete(cleanEmail);
  return { valid: true };
}

function isStrictEmail(email) {
  return /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/.test(email);
}

// Public mutations (orders / reviews)
const publicWriteLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'تم تجاوز الحد المسموح للطلبات، يرجى المحاولة بعد قليل.' }
});

app.use('/api', generalLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// ── Body Parsing ───────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging in development
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) {
    console.log(`[API] ${req.method} ${req.path}`);
  }
  next();
});

// ── Authentication & RBAC Middleware ───────────────────────────────────────
app.use('/api', (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const token = bearerToken || (typeof req.query?.token === 'string' ? req.query.token : '');

  if (token) {
    const decoded = verifyAuthToken(token);
    if (decoded) {
      const liveUser = getUserById(decoded.userId);
      if (liveUser) {
        req.user = liveUser;
      }
    }
  }
  next();
});

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'يرجى تسجيل الدخول أولاً للمتابعة' });
  }
  next();
}

function requireStaff(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'غير مصرح — يرجى تسجيل الدخول' });
  }
  if (!isStaffUser(req.user)) {
    return res.status(403).json({ error: 'ليس لديك صلاحية للوصول إلى هذا المورد' });
  }
  next();
}

// ---------------- HEALTH & OVERVIEW ----------------
const sseClients = new Set();

app.get('/api/realtime-stream', (req, res) => {
  const origin = req.headers.origin;
  const headers = {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive'
  };
  if (origin && isOriginAllowed(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }

  res.writeHead(200, headers);

  const client = { id: Date.now() + Math.random(), res };
  sseClients.add(client);

  res.write(`data: ${JSON.stringify({ type: 'CONNECTED', timestamp: Date.now() })}\n\n`);

  req.on('close', () => {
    sseClients.delete(client);
  });
});

function broadcastRealtimeEvent(type, payload = {}) {
  const msg = `data: ${JSON.stringify({ type, payload, timestamp: Date.now() })}\n\n`;
  for (const client of sseClients) {
    try {
      client.res.write(msg);
    } catch {
      sseClients.delete(client);
    }
  }
}

app.get('/api/health', (req, res) => {
  const db = loadDb();
  res.json({
    status: 'ok',
    storeName: db.settings?.storeName || 'شركة تجهيز المواليد',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

app.get('/api/overview', requireStaff, (req, res) => {
  const db = loadDb();
  const orders = db.orders || [];
  const reviews = db.reviews || [];
  const totalSales = orders
    .filter(o => normalizeOrderStatus(o?.status) !== 'ملغي')
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const pendingOrders = orders.filter(o => isOrderPending(o)).length;
  const archivedOrders = orders.filter(o => isOrderArchived(o)).length;
  const pendingReviews = reviews.filter(r => r.status === 'pending' || !r.isVisible).length;

  res.json({
    totalSales: Math.round(totalSales * 100) / 100,
    ordersCount: orders.length,
    pendingOrdersCount: pendingOrders,
    archivedOrdersCount: archivedOrders,
    productsCount: db.products.length,
    categoriesCount: db.categories.filter(c => c && c.id !== 'all').length,
    usersCount: db.users.length,
    reviewsCount: reviews.length,
    pendingReviewsCount: pendingReviews
  });
});

// ---------------- PRODUCTS ----------------
app.get('/api/products', (req, res) => {
  try {
    const { category, search, inStock } = req.query;
    const products = getProducts({ category, search, inStock });
    res.json(products);
  } catch (err) {
    console.error('[API] GET /products error:', err);
    res.status(500).json({ error: 'تعذر جلب المنتجات حالياً' });
  }
});

app.get('/api/products/:id', (req, res) => {
  const product = getProductById(req.params.id);
  if (!product) return res.status(404).json({ error: 'المنتج غير موجود' });
  res.json(product);
});

app.post('/api/products', requireAuth, (req, res) => {
  try {
    const perms = getEffectivePermissions(req.user);
    if (req.user.role !== 'admin' && !perms.canAddProduct) {
      return res.status(403).json({ error: 'ليس لديك صلاحية إضافة منتجات' });
    }
    const { name, price, category } = req.body;
    if (!name || price === undefined) {
      return res.status(400).json({ error: 'اسم المنتج والسعر مطلوبان' });
    }
    if (req.user.role !== 'admin' && category && !hasCategoryPermission(req.user, category)) {
      return res.status(403).json({ error: 'ليس لديك صلاحية الإضافة في هذا القسم' });
    }
    const rawBody = stripProtoKeys(req.body);
    const safeImages = Array.isArray(rawBody.images)
      ? rawBody.images.map(u => cleanSafeUrl(u)).filter(Boolean)
      : undefined;
    const safeBody = {
      ...rawBody,
      name: cleanText(name, 200),
      description: cleanText(rawBody.description, 3000),
      price: Math.max(0, Number(price) || 0),
      ...(rawBody.image !== undefined ? { image: cleanSafeUrl(rawBody.image) } : {}),
      ...(safeImages !== undefined ? { images: safeImages } : {}),
      ...(rawBody.video !== undefined ? { video: cleanSafeUrl(rawBody.video) } : {})
    };
    const newProduct = addProduct(safeBody);
    broadcastRealtimeEvent('PRODUCTS_UPDATED', { action: 'ADD', productId: newProduct.id });
    res.status(201).json(newProduct);
  } catch (err) {
    console.error('[API] POST /products error:', err);
    res.status(500).json({ error: 'تعذر إنشاء المنتج' });
  }
});

app.put('/api/products/:id', requireAuth, (req, res) => {
  try {
    const existing = getProductById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'المنتج غير موجود' });

    if (req.user.role !== 'admin') {
      if (!canAccessProductsTab(req.user)) {
        return res.status(403).json({ error: 'ليس لديك صلاحية تعديل المنتجات' });
      }
      if (!hasCategoryPermission(req.user, existing.category)) {
        return res.status(403).json({ error: 'ليس لديك صلاحية تعديل هذا القسم' });
      }
      const perms = getEffectivePermissions(req.user);
      const filteredUpdates = {};
      if (perms.canEditProduct || perms.canEditProductBasic) {
        if (req.body.name !== undefined) filteredUpdates.name = cleanText(req.body.name, 200);
        if (req.body.description !== undefined) filteredUpdates.description = cleanText(req.body.description, 3000);
        if (req.body.category !== undefined && hasCategoryPermission(req.user, req.body.category)) {
          filteredUpdates.category = req.body.category;
        }
        if (req.body.tags !== undefined) filteredUpdates.tags = req.body.tags;
        if (req.body.badge !== undefined) filteredUpdates.badge = req.body.badge;
        if (req.body.piecesCount !== undefined) filteredUpdates.piecesCount = req.body.piecesCount;
        if (req.body.materials !== undefined) filteredUpdates.materials = req.body.materials;
        if (req.body.featured !== undefined) filteredUpdates.featured = req.body.featured;
      }
      if (perms.canEditProduct || perms.canEditPrice) {
        if (req.body.price !== undefined) filteredUpdates.price = Math.max(0, Number(req.body.price) || 0);
        if (req.body.originalPrice !== undefined) filteredUpdates.originalPrice = req.body.originalPrice;
        if (req.body.currency !== undefined) filteredUpdates.currency = req.body.currency;
      }
      if (perms.canEditProduct || perms.canEditProductImages) {
        if (req.body.image !== undefined) filteredUpdates.image = cleanSafeUrl(req.body.image);
        if (req.body.images !== undefined && Array.isArray(req.body.images)) {
          filteredUpdates.images = req.body.images.map(u => cleanSafeUrl(u)).filter(Boolean);
        }
      }
      if (perms.canEditProduct || perms.canEditProductVideos) {
        if (req.body.video !== undefined) filteredUpdates.video = cleanSafeUrl(req.body.video);
      }
      if (perms.canEditProduct || perms.canToggleStock) {
        if (req.body.inStock !== undefined) filteredUpdates.inStock = Boolean(req.body.inStock);
      }
      if (perms.canEditProduct || perms.canToggleCustomName) {
        if (req.body.hasCustomName !== undefined) filteredUpdates.hasCustomName = Boolean(req.body.hasCustomName);
        if (req.body.customNamePrice !== undefined) filteredUpdates.customNamePrice = req.body.customNamePrice;
      }
      if (perms.canEditProduct || perms.canEditProductColors) {
        if (req.body.availableColors !== undefined) filteredUpdates.availableColors = req.body.availableColors;
      }
      if (perms.canEditProduct || perms.canEditProductSizes) {
        if (req.body.availableSizes !== undefined) filteredUpdates.availableSizes = req.body.availableSizes;
      }

      if (Object.keys(filteredUpdates).length === 0) {
        return res.status(403).json({ error: 'ليس لديك صلاحية تعديل هذه الحقول' });
      }
      const updated = updateProduct(req.params.id, filteredUpdates);
      broadcastRealtimeEvent('PRODUCTS_UPDATED', { action: 'UPDATE', productId: updated.id });
      return res.json(updated);
    }

    const cleanAdminBody = stripProtoKeys(req.body);
    if (cleanAdminBody.image !== undefined) cleanAdminBody.image = cleanSafeUrl(cleanAdminBody.image);
    if (cleanAdminBody.images !== undefined && Array.isArray(cleanAdminBody.images)) {
      cleanAdminBody.images = cleanAdminBody.images.map(u => cleanSafeUrl(u)).filter(Boolean);
    }
    if (cleanAdminBody.video !== undefined) cleanAdminBody.video = cleanSafeUrl(cleanAdminBody.video);

    const updated = updateProduct(req.params.id, cleanAdminBody);
    broadcastRealtimeEvent('PRODUCTS_UPDATED', { action: 'UPDATE', productId: updated.id });
    res.json(updated);
  } catch (err) {
    console.error('[API] PUT /products error:', err);
    res.status(500).json({ error: 'تعذر تحديث المنتج' });
  }
});

app.patch('/api/products/:id/stock', requireAuth, (req, res) => {
  try {
    const existing = getProductById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'المنتج غير موجود' });

    const perms = getEffectivePermissions(req.user);
    if (req.user.role !== 'admin' && (!perms.canToggleStock || !hasCategoryPermission(req.user, existing.category))) {
      return res.status(403).json({ error: 'ليس لديك صلاحية تعديل حالة المخزون' });
    }
    const { inStock } = req.body;
    const updated = updateProduct(req.params.id, { inStock: Boolean(inStock) });
    broadcastRealtimeEvent('PRODUCTS_UPDATED', { action: 'STOCK', productId: updated.id, inStock: updated.inStock });
    res.json(updated);
  } catch (err) {
    console.error('[API] PATCH /products stock error:', err);
    res.status(500).json({ error: 'تعذر تحديث حالة التوفر' });
  }
});

app.delete('/api/products/:id', requireAuth, (req, res) => {
  try {
    const existing = getProductById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'المنتج غير موجود' });

    const perms = getEffectivePermissions(req.user);
    if (req.user.role !== 'admin' && (!perms.canDeleteProduct || !hasCategoryPermission(req.user, existing.category))) {
      return res.status(403).json({ error: 'ليس لديك صلاحية حذف المنتجات' });
    }
    deleteProduct(req.params.id);
    broadcastRealtimeEvent('PRODUCTS_UPDATED', { action: 'DELETE', productId: req.params.id });
    res.json({ success: true, message: 'تم حذف المنتج بنجاح' });
  } catch (err) {
    console.error('[API] DELETE /products error:', err);
    res.status(500).json({ error: 'تعذر حذف المنتج' });
  }
});

// ---------------- CATEGORIES ----------------
app.get('/api/categories', (req, res) => {
  try {
    const categories = getCategories();
    res.json(categories);
  } catch (err) {
    console.error('[API] GET /categories error:', err);
    res.status(500).json({ error: 'تعذر جلب الأقسام' });
  }
});

app.post('/api/categories', requireAuth, (req, res) => {
  try {
    const perms = getEffectivePermissions(req.user);
    if (req.user.role !== 'admin' && !perms.canAddCategory && !perms.canManageCategories) {
      return res.status(403).json({ error: 'ليس لديك صلاحية إضافة أقسام' });
    }
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'اسم القسم مطلوب' });
    const rawCat = stripProtoKeys(req.body);
    const newCat = addCategory({
      ...rawCat,
      name: cleanText(name, 120),
      storyName: cleanText(rawCat.storyName || name, 120),
      tagline: cleanText(rawCat.tagline, 140),
      subtitle: cleanText(rawCat.subtitle, 250),
      ...(rawCat.image !== undefined ? { image: cleanSafeUrl(rawCat.image) } : {})
    });
    broadcastRealtimeEvent('CATEGORIES_UPDATED', { action: 'ADD', categoryId: newCat.id });
    res.status(201).json(newCat);
  } catch (err) {
    console.error('[API] POST /categories error:', err);
    res.status(500).json({ error: 'تعذر إنشاء القسم' });
  }
});

app.put('/api/categories/reorder', requireAuth, (req, res) => {
  try {
    const perms = getEffectivePermissions(req.user);
    if (req.user.role !== 'admin' && !perms.canEditCategory && !perms.canManageCategories) {
      return res.status(403).json({ error: 'ليس لديك صلاحية إعادة ترتيب الأقسام' });
    }
    const { orderedIds } = req.body;
    if (!Array.isArray(orderedIds)) {
      return res.status(400).json({ error: 'قائمة الترتيب غير صالحة' });
    }
    const updated = reorderCategories(orderedIds.map((id) => cleanText(id, 80)).filter(Boolean));
    broadcastRealtimeEvent('CATEGORIES_UPDATED', { action: 'REORDER' });
    res.json({ success: true, categories: updated });
  } catch (err) {
    console.error('[API] PUT /categories/reorder error:', err);
    res.status(500).json({ error: 'تعذر حفظ ترتيب الأقسام' });
  }
});

app.put('/api/categories/:id', requireAuth, (req, res) => {
  try {
    const perms = getEffectivePermissions(req.user);
    if (req.user.role !== 'admin' && !perms.canEditCategory && !perms.canManageCategories) {
      return res.status(403).json({ error: 'ليس لديك صلاحية تعديل الأقسام' });
    }
    const rawCat = stripProtoKeys(req.body);
    const safeCat = {
      ...(rawCat.name !== undefined ? { name: cleanText(rawCat.name, 120) } : {}),
      ...(rawCat.storyName !== undefined ? { storyName: cleanText(rawCat.storyName, 120) } : {}),
      ...(rawCat.tagline !== undefined ? { tagline: cleanText(rawCat.tagline, 140) } : {}),
      ...(rawCat.subtitle !== undefined ? { subtitle: cleanText(rawCat.subtitle, 250) } : {}),
      ...(rawCat.image !== undefined ? { image: cleanSafeUrl(rawCat.image) } : {})
    };
    const updated = updateCategory(req.params.id, safeCat);
    if (!updated) return res.status(404).json({ error: 'القسم غير موجود' });
    broadcastRealtimeEvent('CATEGORIES_UPDATED', { action: 'UPDATE', categoryId: updated.id });
    res.json(updated);
  } catch (err) {
    console.error('[API] PUT /categories error:', err);
    res.status(500).json({ error: 'تعذر تحديث القسم' });
  }
});

app.delete('/api/categories/:id', requireAuth, (req, res) => {
  try {
    const perms = getEffectivePermissions(req.user);
    if (req.user.role !== 'admin' && !perms.canDeleteCategory && !perms.canManageCategories) {
      return res.status(403).json({ error: 'ليس لديك صلاحية حذف الأقسام' });
    }
    if (req.params.id === 'all') {
      return res.status(400).json({ error: 'لا يمكن حذف قسم الكل الافتراضي' });
    }
    const deleted = deleteCategory(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'القسم غير موجود' });
    broadcastRealtimeEvent('CATEGORIES_UPDATED', { action: 'DELETE', categoryId: req.params.id });
    res.json({ success: true, message: 'تم حذف القسم بنجاح' });
  } catch (err) {
    console.error('[API] DELETE /categories error:', err);
    res.status(500).json({ error: 'تعذر حذف القسم' });
  }
});

// ---------------- ORDERS ----------------
function doesOrderBelongToUser(order, user) {
  if (!order || !user) return false;
  if (order.customerId && order.customerId === user.id) return true;
  if (user.email && order.customer?.email && order.customer.email.toLowerCase() === user.email.toLowerCase()) return true;
  const userPhone = normalizePhoneDigits(user.phone);
  const orderPhone = normalizePhoneDigits(order.customer?.phone);
  if (userPhone && orderPhone && userPhone === orderPhone) return true;
  return false;
}

app.get('/api/orders', requireAuth, (req, res) => {
  try {
    const orders = getOrders();
    if (req.user.role === 'admin' || canAccessOrdersTab(req.user)) {
      return res.json(orders);
    }
    // Customers see ONLY their own orders
    const ownOrders = orders.filter(o => doesOrderBelongToUser(o, req.user));
    res.json(ownOrders);
  } catch (err) {
    console.error('[API] GET /orders error:', err);
    res.status(500).json({ error: 'تعذر جلب الطلبات' });
  }
});

app.get('/api/orders/:id', requireAuth, (req, res) => {
  const order = getOrderById(req.params.id);
  if (!order) return res.status(404).json({ error: 'الطلب غير موجود' });
  if (req.user.role !== 'admin' && !canAccessOrdersTab(req.user) && !doesOrderBelongToUser(order, req.user)) {
    return res.status(403).json({ error: 'ليس لديك صلاحية عرض هذا الطلب' });
  }
  res.json(order);
});

app.post('/api/orders', publicWriteLimiter, (req, res) => {
  try {
    const { customer, items, appliedCoupon } = req.body;
    if (!customer || !items || !Array.isArray(items) || items.length === 0 || items.length > 100) {
      return res.status(400).json({ error: 'بيانات العميل وعناصر السلة مطلوبة' });
    }

    const cleanCustomerName = cleanText(customer.name, 120);
    const cleanPhone = cleanText(customer.phone, 30);
    const cleanCity = cleanText(customer.city, 80);
    const cleanAddress = cleanText(customer.address, 300);

    if (!cleanCustomerName || !cleanPhone || !cleanAddress) {
      return res.status(400).json({ error: 'الاسم ورقم الجوال والعنوان مطلوبون لإتمام الطلب' });
    }

    // Re-price items authoritatively from DB when possible to prevent client price tampering
    const verifiedItems = items.map(item => {
      const dbProd = item?.id !== undefined ? getProductById(item.id) : null;
      const unitPrice = dbProd ? Math.max(0, Number(dbProd.price) || 0) : Math.max(0, Number(item.price) || 0);
      const quantity = Math.min(99, Math.max(1, parseInt(item.quantity, 10) || 1));
      return {
        ...item,
        name: cleanText(dbProd?.name || item.name, 200),
        price: unitPrice,
        quantity,
        customBabyName: cleanText(item.customBabyName, 60),
        customNotes: cleanText(item.customNotes, 300)
      };
    });

    const settings = getSettings();
    let discountPercent = 0;
    let validCouponCode = null;
    if (appliedCoupon) {
      const existingOrdersCount = req.user?.id
        ? getOrders().filter((o) => o && o.customerId === req.user.id).length
        : 0;
      const check = validateCoupon(appliedCoupon, settings, {
        cartItems: verifiedItems,
        existingOrdersCount
      });
      if (check.isValid) {
        discountPercent = check.discount || 0;
        validCouponCode = check.code;
      }
    }

    const summary = calculateOrderSummary({
      cartItems: verifiedItems,
      discount: discountPercent,
      appliedCoupon: validCouponCode,
      storeSettings: settings
    });

    if (validCouponCode && Array.isArray(settings.coupons)) {
      const updatedCoupons = settings.coupons.map((c) =>
        c && String(c.code).trim().toUpperCase() === validCouponCode
          ? { ...c, usageCount: (parseInt(c.usageCount, 10) || 0) + 1 }
          : c
      );
      updateSettings({ coupons: updatedCoupons });
    }

    const rawPaymentDetails = Array.isArray(customer.paymentDetails)
      ? customer.paymentDetails.slice(0, 20).map((d) => {
          const type = ['readonly', 'text', 'image'].includes(d?.type) ? d.type : 'text';
          return {
            id: cleanText(d?.id || '', 60),
            label: cleanText(d?.label || '', 120),
            type,
            value: type === 'image' ? cleanSafeUrl(d?.value || '') : cleanText(d?.value || '', 300)
          };
        }).filter((d) => d.label && d.value)
      : [];

    const sanitizedOrder = {
      id: cleanText(req.body.id, 40) || undefined,
      date: cleanText(req.body.date, 40) || new Date().toLocaleDateString('ar-SA'),
      customerId: req.user?.id || 'guest',
      customer: {
        name: cleanCustomerName,
        phone: cleanPhone,
        email: cleanText(customer.email || req.user?.email || '', 120),
        city: cleanCity,
        address: cleanAddress,
        paymentMethod: cleanText(customer.paymentMethod, 40) || 'cod',
        paymentReference: cleanText(customer.paymentReference || '', 140),
        paymentReceiptImage: cleanSafeUrl(customer.paymentReceiptImage || ''),
        paymentDetails: rawPaymentDetails
      },
      items: verifiedItems,
      subtotal: summary.subtotal,
      discountAmount: summary.discountAmount,
      shippingCost: summary.shippingCost,
      shippingPendingApproval: Boolean(summary.shippingPendingApproval),
      shippingApprovedByAdmin: !summary.shippingPendingApproval,
      total: summary.total,
      appliedCoupon: validCouponCode,
      notes: cleanText(req.body.notes, 300),
      status: 'قيد الانتظار' // Always enforce initial order status server-side
    };

    const newOrder = addOrder(sanitizedOrder);
    broadcastRealtimeEvent('ORDERS_UPDATED', { orderId: newOrder.id, action: 'CREATE' });
    res.status(201).json(newOrder);
  } catch (err) {
    console.error('[API] POST /orders error:', err);
    res.status(500).json({ error: 'تعذر حفظ الطلب' });
  }
});

app.patch('/api/orders/:id/status', requireAuth, (req, res) => {
  try {
    if (req.user.role !== 'admin' && !canAccessOrdersTab(req.user)) {
      return res.status(403).json({ error: 'ليس لديك صلاحية تحديث حالة الطلبات' });
    }
    const { status, shippingCost, approveShipping, archive } = req.body;
    const rawCleanStatus = status ? cleanText(status, 60) : undefined;
    const cleanStatus = rawCleanStatus ? normalizeOrderStatus(rawCleanStatus) : undefined;

    if (cleanStatus && !ORDER_STATUS_OPTIONS.some((opt) => opt.value === cleanStatus)) {
      return res.status(400).json({ error: 'حالة الطلب غير صالحة' });
    }
    if (!cleanStatus && shippingCost === undefined && !approveShipping && !archive) {
      return res.status(400).json({ error: 'حالة الطلب أو رسوم التوصيل مطلوبة' });
    }
    const updated = updateOrderStatus(req.params.id, cleanStatus, {
      shippingCost: shippingCost !== undefined && shippingCost !== null ? Number(shippingCost) : undefined,
      approveShipping: Boolean(approveShipping),
      archive: Boolean(archive)
    });
    if (!updated) return res.status(404).json({ error: 'الطلب غير موجود' });
    broadcastRealtimeEvent('ORDERS_UPDATED', { orderId: updated.id, status: updated.status, isArchived: updated.isArchived });
    res.json(updated);
  } catch (err) {
    console.error('[API] PATCH /orders status error:', err);
    res.status(500).json({ error: 'تعذر تحديث حالة الطلب' });
  }
});

app.patch('/api/orders/:id/archive', requireAuth, (req, res) => {
  try {
    if (req.user.role !== 'admin' && !canAccessOrdersTab(req.user)) {
      return res.status(403).json({ error: 'ليس لديك صلاحية أرشفة الطلبات' });
    }
    const archived = archiveOrder(req.params.id);
    if (!archived) return res.status(404).json({ error: 'الطلب غير موجود' });
    broadcastRealtimeEvent('ORDERS_UPDATED', { orderId: archived.id, status: archived.status, isArchived: true });
    res.json(archived);
  } catch (err) {
    console.error('[API] PATCH /orders archive error:', err);
    res.status(500).json({ error: 'تعذر أرشفة الطلب' });
  }
});

app.delete('/api/orders/:id', requireAuth, (req, res) => {
  return res.status(403).json({
    error: 'حذف الطلبات ممنوع نهائياً للحفاظ على السجلات؛ يرجى أرشفة الطلب وترحيله إلى منتهية بدلاً من الحذف.'
  });
});

// ---------------- USERS & RBAC ----------------
app.get('/api/users', requireAuth, (req, res) => {
  try {
    if (req.user.role !== 'admin' && !canAccessUsersTab(req.user)) {
      return res.status(403).json({ error: 'ليس لديك صلاحية عرض قائمة المستخدمين' });
    }
    const users = getUsers(); // Always sanitized without password hashes
    res.json(users);
  } catch (err) {
    console.error('[API] GET /users error:', err);
    res.status(500).json({ error: 'تعذر جلب المستخدمين' });
  }
});

app.get('/api/users/:id', requireAuth, (req, res) => {
  if (req.user.role !== 'admin' && !canAccessUsersTab(req.user) && req.params.id !== req.user.id) {
    return res.status(403).json({ error: 'غير مصرح بعرض هذا الحساب' });
  }
  const user = getUserById(req.params.id);
  if (!user) return res.status(404).json({ error: 'المستخدم غير موجود' });
  res.json(user);
});

app.post('/api/users', requireAuth, (req, res) => {
  try {
    if (req.user.role !== 'admin' && !canAccessUsersTab(req.user)) {
      return res.status(403).json({ error: 'ليس لديك صلاحية إضافة مستخدمين' });
    }
    const { name, phone, email, city, address, password, role, permissions } = req.body;
    if (!name || !phone) return res.status(400).json({ error: 'اسم المستخدم ورقم الجوال مطلوبان' });

    const requestedRole = role || 'customer';
    if (requestedRole === 'admin' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'فقط المدير العام يمكنه إنشاء حساب مدير عام' });
    }

    const newUser = addUser({
      name: cleanText(name, 100),
      phone: cleanText(phone, 30),
      email: cleanText(email, 120).toLowerCase(),
      city: cleanText(city, 60) || 'الرياض',
      address: cleanText(address, 250),
      password: cleanText(password, 100),
      role: requestedRole,
      permissions: permissions || ROLE_PRESETS[requestedRole]?.permissions || EMPTY_PERMISSIONS
    });
    res.status(201).json(newUser);
  } catch (err) {
    console.error('[API] POST /users error:', err);
    res.status(500).json({ error: 'تعذر إنشاء المستخدم' });
  }
});

app.put('/api/users/:id', requireAuth, (req, res) => {
  try {
    if (req.user.role !== 'admin' && !canAccessUsersTab(req.user)) {
      return res.status(403).json({ error: 'ليس لديك صلاحية تعديل بيانات المستخدمين' });
    }
    const target = getUserById(req.params.id);
    if (!target) return res.status(404).json({ error: 'المستخدم غير موجود' });

    if ((target.role === 'admin' || req.body.role === 'admin') && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'فقط المدير العام يمكنه تعديل حساب مدير عام' });
    }

    const safeUpdates = {};
    if (req.body.name !== undefined) safeUpdates.name = cleanText(req.body.name, 100);
    if (req.body.phone !== undefined) safeUpdates.phone = cleanText(req.body.phone, 30);
    if (req.body.email !== undefined) safeUpdates.email = cleanText(req.body.email, 120).toLowerCase();
    if (req.body.city !== undefined) safeUpdates.city = cleanText(req.body.city, 60);
    if (req.body.address !== undefined) safeUpdates.address = cleanText(req.body.address, 250);
    if (req.body.role !== undefined) safeUpdates.role = req.body.role;
    if (req.body.permissions !== undefined) safeUpdates.permissions = req.body.permissions;
    if (req.body.password && String(req.body.password).trim().length > 0) {
      safeUpdates.password = cleanText(req.body.password, 100);
    }

    const updated = updateUser(req.params.id, safeUpdates);
    res.json(updated);
  } catch (err) {
    console.error('[API] PUT /users error:', err);
    res.status(500).json({ error: 'تعذر تحديث بيانات المستخدم' });
  }
});

app.put('/api/users/:id/permissions', requireAuth, (req, res) => {
  try {
    if (req.user.role !== 'admin' && !canAccessUsersTab(req.user)) {
      return res.status(403).json({ error: 'ليس لديك صلاحية تعديل الصلاحيات' });
    }
    const target = getUserById(req.params.id);
    if (!target) return res.status(404).json({ error: 'المستخدم غير موجود' });

    const { permissions, role } = req.body;
    if ((target.role === 'admin' || role === 'admin') && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'فقط المدير العام يمكنه تعديل صلاحيات مدير عام' });
    }

    const updates = { permissions };
    if (role) updates.role = role;
    const updated = updateUser(req.params.id, updates);

    // Broadcast strictly sanitized permissions update
    broadcastRealtimeEvent('PERMISSIONS_UPDATED', {
      userId: req.params.id,
      permissions: updated.permissions,
      role: updated.role
    });

    res.json(updated);
  } catch (err) {
    console.error('[API] PUT /users permissions error:', err);
    res.status(500).json({ error: 'تعذر تحديث الصلاحيات' });
  }
});

app.delete('/api/users/:id', requireAuth, (req, res) => {
  try {
    if (req.user.role !== 'admin' && !canAccessUsersTab(req.user)) {
      return res.status(403).json({ error: 'ليس لديك صلاحية حذف المستخدمين' });
    }
    const target = getUserById(req.params.id);
    if (!target) return res.status(404).json({ error: 'المستخدم غير موجود' });
    if (target.role === 'admin' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'فقط المدير العام يمكنه حذف حساب مدير عام' });
    }
    deleteUser(req.params.id);
    res.json({ success: true, message: 'تم حذف حساب المستخدم بنجاح' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ---------------- AUTHENTICATION ----------------
app.get('/api/auth/providers', (req, res) => {
  const cfg = getRuntimeAuthConfig();
  res.json({
    emailOtpEnabled: cfg.emailOtpEnabled,
    googleEnabled: cfg.googleEnabled,
    googleClientId: cfg.googleClientId || ''
  });
});

app.get('/api/admin/auth-config', requireAuth, (req, res) => {
  if (req.user.role !== 'admin' && !canAccessSettingsTab(req.user)) {
    return res.status(403).json({ error: 'ليس لديك صلاحية عرض إعدادات التحقق والأمان' });
  }
  const cfg = getRuntimeAuthConfig();
  res.json({
    enableEmailOtp: cfg.enableEmailOtp,
    smtpUser: cfg.smtpUser,
    hasSmtpPass: Boolean(cfg.smtpPass),
    smtpHost: cfg.smtpHost,
    smtpPort: cfg.smtpPort,
    googleClientId: cfg.googleClientId,
    emailOtpEnabled: cfg.emailOtpEnabled,
    googleEnabled: cfg.googleEnabled
  });
});

app.put('/api/admin/auth-config', requireAuth, (req, res) => {
  try {
    if (req.user.role !== 'admin' && !canAccessSettingsTab(req.user)) {
      return res.status(403).json({ error: 'ليس لديك صلاحية تعديل إعدادات التحقق والأمان' });
    }
    const current = readPersistedAuthConfig();
    const nextCfg = {
      ...current,
      enableEmailOtp: req.body.enableEmailOtp !== undefined ? Boolean(req.body.enableEmailOtp) : true,
      smtpHost: cleanText(req.body.smtpHost || current.smtpHost || 'smtp.gmail.com', 120),
      smtpPort: Math.min(65535, Math.max(1, Number(req.body.smtpPort || current.smtpPort || 465))),
      smtpUser: cleanText(req.body.smtpUser !== undefined ? req.body.smtpUser : current.smtpUser, 120).toLowerCase(),
      googleClientId: cleanText(req.body.googleClientId !== undefined ? req.body.googleClientId : current.googleClientId, 200)
    };
    if (req.body.smtpPass && String(req.body.smtpPass).trim().length > 0) {
      nextCfg.smtpPass = String(req.body.smtpPass).trim().replace(/\s+/g, '');
    }
    writePersistedAuthConfig(nextCfg);
    cachedTransporter = null;

    const live = getRuntimeAuthConfig();
    res.json({
      success: true,
      enableEmailOtp: live.enableEmailOtp,
      smtpUser: live.smtpUser,
      hasSmtpPass: Boolean(live.smtpPass),
      smtpHost: live.smtpHost,
      smtpPort: live.smtpPort,
      googleClientId: live.googleClientId,
      emailOtpEnabled: live.emailOtpEnabled,
      googleEnabled: live.googleEnabled
    });
  } catch (err) {
    console.error('[API] PUT /admin/auth-config error:', err);
    res.status(500).json({ error: 'تعذر حفظ إعدادات التحقق والأمان' });
  }
});

app.post('/api/admin/auth-config/test-email', requireAuth, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && !canAccessSettingsTab(req.user)) {
      return res.status(403).json({ error: 'ليس لديك صلاحية اختبار البريد' });
    }
    const cfg = getRuntimeAuthConfig();
    if (!cfg.smtpUser || !cfg.smtpPass) {
      return res.status(400).json({ error: 'يرجى إدخال بريد Gmail وكلمة مرور التطبيقات وحفظها أولاً' });
    }
    const targetEmail = cleanText(req.body?.testEmail || req.user.email || cfg.smtpUser, 120).toLowerCase();
    if (!isStrictEmail(targetEmail)) {
      return res.status(400).json({ error: 'يرجى إدخال بريد إلكتروني صحيح لاستقبال رسالة الاختبار' });
    }
    const transporter = getMailTransporter();
    await transporter.verify();
    await transporter.sendMail({
      from: `"${cfg.smtpFromName}" <${cfg.smtpUser}>`,
      to: targetEmail,
      subject: 'اختبار نجاح خدمة التحقق بالبريد - شركة تجهيز المواليد',
      html: `<div dir="rtl" style="font-family: Tahoma, Arial, sans-serif; padding: 20px; border: 1px solid #DF7E93; border-radius: 12px;">
        <h3 style="color: #DF7E93; margin-top: 0;">تم ربط بريد المتجر بنجاح ✅</h3>
        <p>رسائل رموز التحقق الرقمية لعملاء شركة تجهيز المواليد جاهزة للعمل والإرسال الآن.</p>
      </div>`
    });
    res.json({ success: true, message: `تم إرسال رسالة الاختبار بنجاح إلى ${targetEmail}` });
  } catch (err) {
    console.error('[API] Test email failed:', err);
    res.status(400).json({
      error: 'فشل الاتصال بـ Gmail: تأكد من تفعيل التحقق بخطوتين واستخدام كلمة مرور التطبيقات (16 حرفاً) وليس كلمة مرور Gmail العادية'
    });
  }
});

const COMMON_EMAIL_DOMAIN_TYPOS = {
  'gmai.csom': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gmail.om': 'gmail.com',
  'hotmial.com': 'hotmail.com',
  'hotmal.com': 'hotmail.com',
  'hotmail.con': 'hotmail.com',
  'outlok.com': 'outlook.com',
  'outlook.con': 'outlook.com',
  'yaho.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'icloud.con': 'icloud.com'
};

const mxDomainCache = new Map();
const MX_CACHE_TTL_MS = 10 * 60 * 1000;

async function verifyEmailDomainMx(email) {
  const domain = String(email || '').split('@')[1]?.toLowerCase().trim();
  if (!domain || !domain.includes('.')) return { valid: false };

  if (COMMON_EMAIL_DOMAIN_TYPOS[domain]) {
    return { valid: false, suggestion: COMMON_EMAIL_DOMAIN_TYPOS[domain] };
  }

  const cached = mxDomainCache.get(domain);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.result;
  }

  const cacheAndReturn = (result) => {
    if (mxDomainCache.size > 1000) mxDomainCache.clear();
    mxDomainCache.set(domain, { result, expiresAt: Date.now() + MX_CACHE_TTL_MS });
    return result;
  };

  const withTimeout = (promise, ms = 3500) =>
    Promise.race([
      promise,
      new Promise((_, reject) => setTimeout(() => reject(Object.assign(new Error('DNS_TIMEOUT'), { code: 'ETIMEOUT' })), ms))
    ]);

  try {
    const mxRecords = await withTimeout(dns.promises.resolveMx(domain));
    if (Array.isArray(mxRecords) && mxRecords.length > 0) {
      return cacheAndReturn({ valid: true });
    }
    return cacheAndReturn({ valid: false });
  } catch (err) {
    if (err?.code === 'ENOTFOUND' || err?.code === 'ENODATA' || err?.code === 'ENOTIMP') {
      try {
        const aRecords = await withTimeout(dns.promises.resolve4(domain));
        if (Array.isArray(aRecords) && aRecords.length > 0) return cacheAndReturn({ valid: true });
      } catch (aErr) {
        if (aErr?.code === 'ENOTFOUND' || aErr?.code === 'ENODATA') {
          return cacheAndReturn({ valid: false });
        }
      }
      return cacheAndReturn({ valid: false });
    }
    // Fail open on transient DNS timeouts so legitimate users aren't blocked
    return { valid: true };
  }
}

app.post('/api/auth/send-otp', otpLimiter, otpHourlyLimiter, async (req, res) => {
  try {
    // Silent honeypot trap against automated bot submissions
    if (req.body?.hp_field && String(req.body.hp_field).trim() !== '') {
      return res.status(400).json({ success: false, message: 'طلب غير صالح' });
    }

    const cfg = getRuntimeAuthConfig();
    if (!cfg.emailOtpEnabled) {
      return res.status(503).json({
        success: false,
        message: 'خدمة إرسال رموز التحقق عبر البريد غير مفعّلة بعد من لوحة الإدارة'
      });
    }

    const cleanEmail = cleanText(req.body?.email, 100).toLowerCase();
    if (!cleanEmail || !isStrictEmail(cleanEmail)) {
      return res.status(400).json({ success: false, message: 'يرجى إدخال بريد إلكتروني صحيح أولاً' });
    }

    const domainCheck = await verifyEmailDomainMx(cleanEmail);
    if (!domainCheck.valid) {
      return res.status(400).json({
        success: false,
        message: domainCheck.suggestion
          ? `البريد الإلكتروني غير صحيح (هل تقصد @${domainCheck.suggestion}؟)، يرجى تصحيحه والمحاولة مجدداً`
          : 'عنوان البريد الإلكتروني غير صحيح أو غير موجود، يرجى التأكد من كتابته وتصحيحه'
      });
    }

    const existing = findUserByIdentifier(cleanEmail);
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'هذا البريد الإلكتروني مسجل مسبقاً، يرجى تسجيل الدخول مباشرة'
      });
    }

    const prevRecord = emailOtpStore.get(cleanEmail);
    if (prevRecord && Date.now() - prevRecord.lastSentAt < OTP_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_COOLDOWN_MS - (Date.now() - prevRecord.lastSentAt)) / 1000);
      return res.status(429).json({
        success: false,
        message: `يرجى الانتظار ${waitSec} ثانية قبل طلب رمز تحقق جديد`
      });
    }

    const now = Date.now();
    const withinHour = prevRecord && prevRecord.hourlyWindowStart && (now - prevRecord.hourlyWindowStart < 60 * 60 * 1000);
    const currentEmailHourlyCount = withinHour ? (prevRecord.hourlyCount || 0) : 0;
    if (currentEmailHourlyCount >= OTP_MAX_PER_EMAIL_PER_HOUR) {
      return res.status(429).json({
        success: false,
        message: 'تم الوصول للحد الأقصى لإرسال الرموز لهذا البريد خلال ساعة، يرجى المحاولة لاحقاً'
      });
    }

    if (!checkAndRecordGlobalSmtpQuota(false)) {
      return res.status(503).json({
        success: false,
        message: 'الخدمة مشغولة حالياً بسبب كثرة الطلبات، يرجى المحاولة بعد قليل'
      });
    }

    pruneExpiredOtpEntries();

    const otpCode = crypto.randomInt(100000, 1000000).toString();
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashOtpCode(cleanEmail, otpCode, salt);

    const db = loadDb();
    const storeName = db.settings?.storeName || 'شركة تجهيز المواليد';
    const transporter = getMailTransporter();

    await transporter.sendMail({
      from: `"${cfg.smtpFromName}" <${cfg.smtpUser}>`,
      to: cleanEmail,
      subject: `رمز التحقق (${otpCode}) - متجر ${storeName}`,
      text: `مرحباً بك في متجر ${storeName}\n\nرمز التحقق لتأكيد بريدك الإلكتروني هو: ${otpCode}\nصالح لمدة 10 دقائق فقط. لا تشارك هذا الرمز مع أي شخص.`,
      html: `
        <div dir="rtl" style="font-family: Tahoma, Arial, sans-serif; max-width: 520px; margin: auto; padding: 24px; border: 1px solid #f5d0d8; border-radius: 16px; background: #fff;">
          <h2 style="color: #DF7E93; margin-top: 0;">تأكيد بريدك الإلكتروني - ${storeName}</h2>
          <p style="color: #334155; font-size: 14px; line-height: 1.7;">شكراً لتسجيلك معنا. أدخل الرمز الرقمي التالي لإتمام إنشاء حسابك:</p>
          <div style="text-align: center; margin: 24px 0;">
            <span style="display: inline-block; font-size: 28px; font-weight: bold; letter-spacing: 6px; padding: 14px 28px; background: #FDF1F4; color: #8F2338; border: 2px dashed #DF7E93; border-radius: 12px;">${otpCode}</span>
          </div>
          <p style="color: #64748b; font-size: 12px;">هذا الرمز صالح لمدة <strong>10 دقائق</strong> لمرة واحدة فقط. إذا لم تطلب هذا الرمز، يمكنك تجاهل الرسالة بأمان.</p>
        </div>
      `
    });

    checkAndRecordGlobalSmtpQuota(true);
    emailOtpStore.set(cleanEmail, {
      hash,
      salt,
      expiresAt: Date.now() + OTP_TTL_MS,
      attempts: 0,
      lastSentAt: Date.now(),
      hourlyWindowStart: withinHour ? prevRecord.hourlyWindowStart : now,
      hourlyCount: currentEmailHourlyCount + 1
    });

    res.json({
      success: true,
      message: 'تم إرسال رمز التحقق المكون من 6 أرقام إلى بريدك الإلكتروني بنجاح',
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000)
    });
  } catch (err) {
    console.error('[API] POST /auth/send-otp error:', err);
    res.status(500).json({ success: false, message: 'تعذر إرسال رمز التحقق عبر البريد حالياً' });
  }
});

app.post('/api/auth/google', authLimiter, async (req, res) => {
  try {
    const cfg = getRuntimeAuthConfig();
    if (!cfg.googleClientId) {
      return res.status(503).json({
        success: false,
        message: 'تسجيل الدخول عبر Google غير مفعّل بعد من لوحة الإدارة'
      });
    }

    const credential = String(req.body?.credential || '').trim();
    if (!credential) {
      return res.status(400).json({ success: false, message: 'رمز المصادقة من Google مفقود' });
    }

    const googleRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    if (!googleRes.ok) {
      return res.status(401).json({ success: false, message: 'فشل التحقق من جلسة Google، حاول مرة أخرى' });
    }

    const tokenInfo = await googleRes.json();
    const validIssuer = tokenInfo.iss === 'accounts.google.com' || tokenInfo.iss === 'https://accounts.google.com';
    const isVerifiedEmail = tokenInfo.email_verified === true || tokenInfo.email_verified === 'true';
    const isUnexpired = Number(tokenInfo.exp) * 1000 > Date.now();

    if (tokenInfo.aud !== cfg.googleClientId || !validIssuer || !isVerifiedEmail || !isUnexpired || !tokenInfo.email) {
      return res.status(401).json({ success: false, message: 'بيانات التحقق من Google غير صالحة أو منتهية' });
    }

    const verifiedEmail = String(tokenInfo.email).trim().toLowerCase();
    const verifiedName = cleanText(tokenInfo.name || verifiedEmail.split('@')[0], 80);

    let userRecord = findUserByIdentifier(verifiedEmail);
    if (!userRecord) {
      userRecord = addUser({
        name: verifiedName,
        phone: '',
        email: verifiedEmail,
        city: 'الرياض',
        address: '',
        deliveryNotes: '',
        password: '',
        authProvider: 'google',
        emailVerified: true,
        role: 'customer',
        permissions: { ...EMPTY_PERMISSIONS, categoriesMode: 'none' }
      });
    } else if (!userRecord.emailVerified) {
      userRecord = updateUser(userRecord.id, { emailVerified: true });
    }

    const safeUser = sanitizeUser(userRecord);
    const token = signAuthToken(safeUser);
    const isStaff = isStaffUser(safeUser);

    res.json({
      success: true,
      token,
      user: safeUser,
      role: safeUser.role,
      isStaff
    });
  } catch (err) {
    console.error('[API] POST /auth/google error:', err);
    res.status(500).json({ success: false, message: 'تعذر إتمام الدخول عبر Google' });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ success: false, message: 'يرجى إدخال اسم المستخدم/البريد وكلمة المرور' });
    }

    const cleanPass = String(password).trim();
    const userRecord = findAuthUserByIdentifier(identifier);

    if (!userRecord) {
      return res.status(401).json({ success: false, message: 'بيانات الدخول غير صحيحة، يرجى التأكد من الجوال/البريد وكلمة المرور' });
    }

    const isPassValid = verifyPassword(cleanPass, userRecord.password);
    if (!isPassValid) {
      return res.status(401).json({ success: false, message: 'بيانات الدخول غير صحيحة، يرجى التأكد من الجوال/البريد وكلمة المرور' });
    }

    // Automatically upgrade any legacy plaintext password in DB to scrypt hash
    if (!String(userRecord.password || '').startsWith('scrypt:')) {
      upgradeUserPasswordHash(userRecord.id, cleanPass);
    }

    const safeUser = sanitizeUser(userRecord);
    const token = signAuthToken(safeUser);
    const isStaff = isStaffUser(safeUser);

    res.json({
      success: true,
      token,
      user: safeUser,
      role: safeUser.role,
      isStaff
    });
  } catch (err) {
    console.error('[API] POST /auth/login error:', err);
    res.status(500).json({ success: false, message: 'خطأ في معالجة تسجيل الدخول' });
  }
});

app.post('/api/auth/register', (req, res) => {
  try {
    const { name, phone, email, country, city, district, address, deliveryNotes, password, otpCode } = req.body;
    const cleanName = cleanText(name, 80);
    const cleanPhone = cleanText(phone, 20);
    const cleanEmail = cleanText(email, 100).toLowerCase();
    const cleanCountry = cleanText(country, 50) || 'السعودية';
    const cleanCity = cleanText(city, 50);
    const cleanDistrict = cleanText(district, 80);
    const cleanAddress = cleanText(address, 20).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const cleanPass = String(password || '').trim();

    if (!cleanName || !cleanPhone || !cleanPass) {
      return res.status(400).json({ success: false, message: 'يرجى إكمال الحقول الإلزامية (الاسم، الجوال، كلمة المرور)' });
    }
    const hasValidShortAddr = /^[A-Z]{4}[0-9]{4}$/.test(cleanAddress);
    const hasManualLoc = Boolean(cleanCity && cleanDistrict);
    if (cleanAddress && !hasValidShortAddr) {
      return res.status(400).json({ success: false, message: 'يرجى إكمال العنوان الوطني المختصر من 8 خانات (4 حروف إنجليزية كابيتال + 4 أرقام مثل: EDGA4282)' });
    }
    if (!hasValidShortAddr && !hasManualLoc) {
      return res.status(400).json({ success: false, message: 'يرجى تحديد (المحافظة والحي) معاً، أو إدخال العنوان الوطني المختصر (مثال: EDGA4282)' });
    }
    if (normalizePhoneDigits(cleanPhone).length < 8) {
      return res.status(400).json({ success: false, message: 'يرجى إدخال رقم جوال صحيح' });
    }
    if (cleanPass.length < 4 || cleanPass.length > 64) {
      return res.status(400).json({ success: false, message: 'كلمة المرور يجب أن تكون بين 4 و 64 خانة' });
    }

    const authCfg = getRuntimeAuthConfig();

    // Enforce verified email ownership when SMTP OTP verification is active
    if (authCfg.emailOtpEnabled) {
      if (!cleanEmail || !isStrictEmail(cleanEmail)) {
        return res.status(400).json({ success: false, message: 'البريد الإلكتروني الصحيح مطلوب للتحقق من ملكيته' });
      }
      const otpCheck = verifyStoredEmailOtp(cleanEmail, otpCode);
      if (!otpCheck.valid) {
        return res.status(400).json({ success: false, message: otpCheck.message });
      }
    }

    const existing = findUserByIdentifier(cleanPhone) || (cleanEmail && findUserByIdentifier(cleanEmail));
    if (existing) {
      return res.status(409).json({ success: false, message: 'رقم الجوال أو البريد مسجل مسبقاً، يرجى تسجيل الدخول' });
    }

    // Strictly whitelist customer-only fields (prevent role/permission injection)
    const newUser = addUser({
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      country: cleanCountry,
      city: cleanCity || 'الرياض',
      district: cleanDistrict,
      address: cleanAddress,
      deliveryNotes: cleanText(deliveryNotes, 200),
      password: cleanPass,
      emailVerified: Boolean(authCfg.emailOtpEnabled && cleanEmail),
      role: 'customer',
      permissions: { ...EMPTY_PERMISSIONS, categoriesMode: 'none' }
    });

    const token = signAuthToken(newUser);

    res.status(201).json({
      success: true,
      token,
      user: newUser,
      role: 'customer'
    });
  } catch (err) {
    console.error('[API] POST /auth/register error:', err);
    res.status(500).json({ success: false, message: 'فشل إنشاء الحساب' });
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({
    success: true,
    user: req.user,
    role: req.user.role,
    isStaff: isStaffUser(req.user)
  });
});

app.put('/api/auth/profile', requireAuth, (req, res) => {
  try {
    const rawAddr = req.body.address !== undefined ? req.body.address : req.user.address;
    const cleanAddress = cleanText(rawAddr, 20).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const cleanCity = cleanText(req.body.city !== undefined ? req.body.city : req.user.city, 50);
    const cleanDistrict = cleanText(req.body.district !== undefined ? req.body.district : req.user.district, 80);
    const hasValidShortAddr = /^[A-Z]{4}[0-9]{4}$/.test(cleanAddress);
    const hasManualLoc = Boolean(cleanCity && cleanDistrict);
    if (cleanAddress && !hasValidShortAddr) {
      return res.status(400).json({ success: false, message: 'يرجى إكمال العنوان الوطني المختصر من 8 خانات (4 حروف إنجليزية كابيتال + 4 أرقام مثل: EDGA4282)' });
    }
    if (!hasValidShortAddr && !hasManualLoc) {
      return res.status(400).json({ success: false, message: 'يرجى تحديد (المحافظة والحي) معاً، أو إدخال العنوان الوطني المختصر (مثال: EDGA4282)' });
    }
    const allowedProfile = {
      name: cleanText(req.body.name || req.user.name, 80),
      phone: cleanText(req.body.phone || req.user.phone, 20),
      email: cleanText(req.body.email !== undefined ? req.body.email : req.user.email, 100).toLowerCase(),
      country: cleanText(req.body.country !== undefined ? req.body.country : req.user.country, 50) || 'السعودية',
      city: cleanCity || 'الرياض',
      district: cleanDistrict,
      address: cleanAddress,
      deliveryNotes: cleanText(req.body.deliveryNotes !== undefined ? req.body.deliveryNotes : req.user.deliveryNotes, 200)
    };
    const updated = updateUser(req.user.id, allowedProfile);
    res.json({ success: true, user: updated });
  } catch (err) {
    console.error('[API] PUT /auth/profile error:', err);
    res.status(500).json({ error: 'تعذر تحديث الملف الشخصي' });
  }
});

// ---------------- SETTINGS ----------------
app.get('/api/settings', (req, res) => {
  try {
    const settings = getSettings();
    res.json(settings);
  } catch (err) {
    console.error('[API] GET /settings error:', err);
    res.status(500).json({ error: 'تعذر جلب الإعدادات' });
  }
});

app.put('/api/settings', requireAuth, (req, res) => {
  try {
    if (req.user.role !== 'admin' && !canAccessSettingsTab(req.user)) {
      return res.status(403).json({ error: 'ليس لديك صلاحية تعديل إعدادات المتجر' });
    }
    const colorKeys = [
      'brandColor',
      'brandColorHover',
      ...THEME_COLOR_KEYS
    ];
    const allowedKeys = [
      'storeName', 'storeSubtitle', 'storeSlogan', 'storeDescription', 'logoUrl',
      ...colorKeys,
      'announcementText', 'couponCode', 'couponDiscountPercent', 'coupons',
      'shippingFee', 'standardShippingFee', 'freeShippingThreshold', 'autoShippingEnabled',
      'whatsappNumber', 'displayPhoneNumber', 'contactEmail', 'storeLocation',
      'instagramUrl', 'tiktokUrl', 'snapchatUrl', 'twitterUrl', 'facebookUrl', 'youtubeUrl',
      'footerTrustBadgeText', 'showFooterImportantLinks', 'showFooterPaymentMethods',
      'taxNumber', 'commercialRegister', 'testimonialsSubtitle',
      'enableCustomNameEmbroidery', 'taxRatePercent', 'paymentMethodsConfig'
    ];
    const urlKeys = new Set(['logoUrl', 'instagramUrl', 'tiktokUrl', 'snapchatUrl', 'twitterUrl', 'facebookUrl', 'youtubeUrl']);
    const colorKeySet = new Set(colorKeys);
    const safeSettings = {};
    for (const key of allowedKeys) {
      if (req.body[key] !== undefined) {
        if (urlKeys.has(key)) {
          safeSettings[key] = cleanSafeUrl(req.body[key]);
        } else if (colorKeySet.has(key)) {
          const hex = String(req.body[key] || '').trim();
          if (/^#[0-9A-Fa-f]{6}$/.test(hex) || /^#[0-9A-Fa-f]{3}$/.test(hex)) {
            safeSettings[key] = hex.toUpperCase();
          }
        } else if (key === 'coupons' && Array.isArray(req.body.coupons)) {
          safeSettings.coupons = req.body.coupons
            .filter((c) => c && c.code)
            .slice(0, 100)
            .map((c) => {
              const code = cleanText(String(c.code).toUpperCase().replace(/\s+/g, ''), 30);
              const type = ['percentage', 'fixed', 'free_shipping', 'percentage_and_free_shipping', 'fixed_and_free_shipping'].includes(c.type)
                ? c.type
                : 'percentage';
              const freeShipping = Boolean(
                c.freeShipping ||
                type === 'free_shipping' ||
                type === 'percentage_and_free_shipping' ||
                type === 'fixed_and_free_shipping'
              );
              return {
                id: cleanText(c.id || `CPN-${code}`, 50),
                code,
                type,
                discountPercent: Math.min(100, Math.max(0, Number(c.discountPercent) || 0)),
                fixedAmount: Math.max(0, Number(c.fixedAmount) || 0),
                freeShipping,
                minOrder: Math.max(0, Number(c.minOrder) || 0),
                maxDiscount: Math.max(0, Number(c.maxDiscount) || 0),
                usageLimit: Math.max(0, parseInt(c.usageLimit, 10) || 0),
                usageCount: Math.max(0, parseInt(c.usageCount, 10) || 0),
                expiresAt: cleanText(c.expiresAt || '', 20),
                firstOrderOnly: Boolean(c.firstOrderOnly),
                description: cleanText(c.description || '', 150),
                isActive: c.isActive !== false
              };
            });
        } else if (key === 'paymentMethodsConfig' && req.body.paymentMethodsConfig && typeof req.body.paymentMethodsConfig === 'object' && !Array.isArray(req.body.paymentMethodsConfig)) {
          const cleanCfg = {};
          let methodCount = 0;
          for (const [rawMethodId, m] of Object.entries(req.body.paymentMethodsConfig)) {
            if (methodCount >= 30) break;
            if (!m || typeof m !== 'object' || !/^[a-z0-9_-]{2,50}$/i.test(rawMethodId)) continue;
            const fields = Array.isArray(m.fields)
              ? m.fields.slice(0, 20).map((f, idx) => {
                  const type = ['readonly', 'text', 'image'].includes(f?.type) ? f.type : 'text';
                  return {
                    id: cleanText(f?.id || `pf-${rawMethodId}-${idx}`, 60),
                    label: cleanText(f?.label || '', 120) || 'حقل دفع',
                    type,
                    value: type === 'readonly' ? cleanText(f?.value || '', 300) : '',
                    placeholder: type === 'text' ? cleanText(f?.placeholder || '', 140) : '',
                    required: type === 'readonly' ? false : Boolean(f?.required)
                  };
                })
              : [];
            cleanCfg[rawMethodId] = {
              id: rawMethodId,
              label: cleanText(m.label || '', 80),
              logoUrl: cleanSafeUrl(m.logoUrl || ''),
              isCustom: Boolean(m.isCustom),
              enabled: m.enabled !== false,
              fields
            };
            methodCount++;
          }
          safeSettings.paymentMethodsConfig = cleanCfg;
        } else {
          safeSettings[key] = req.body[key];
        }
      }
    }
    const updated = updateSettings(safeSettings);
    broadcastRealtimeEvent('SETTINGS_UPDATED', { at: Date.now() });
    res.json(updated);
  } catch (err) {
    console.error('[API] PUT /settings error:', err);
    res.status(500).json({ error: 'تعذر حفظ الإعدادات' });
  }
});

// ---------------- REVIEWS & RATINGS ----------------
app.get('/api/reviews', (req, res) => {
  try {
    const { productId, status, isVisible, search } = req.query;
    const isReviewModerator = req.user && (req.user.role === 'admin' || canAccessReviewsTab(req.user));

    if (isReviewModerator) {
      const reviews = getReviews({ productId, status, isVisible, search });
      return res.json(reviews);
    }

    // Public storefront callers ONLY receive visible/approved reviews and NO reviewer PII
    const approved = getReviews({ productId, search }).filter(r => r && (r.isVisible || r.status === 'approved'));
    res.json(approved.map(sanitizeReviewPublic));
  } catch (err) {
    console.error('[API] GET /reviews error:', err);
    res.status(500).json({ error: 'تعذر جلب التقييمات' });
  }
});

app.get('/api/reviews/:id', (req, res) => {
  const review = getReviewById(req.params.id);
  if (!review) return res.status(404).json({ error: 'التعليق غير موجود' });
  const isReviewModerator = req.user && (req.user.role === 'admin' || canAccessReviewsTab(req.user));
  if (!isReviewModerator) {
    if (!review.isVisible && review.status !== 'approved') {
      return res.status(404).json({ error: 'التعليق غير موجود' });
    }
    return res.json(sanitizeReviewPublic(review));
  }
  res.json(review);
});

app.post('/api/reviews', publicWriteLimiter, (req, res) => {
  try {
    const cleanName = cleanText(req.body.customerName, 80);
    const cleanComment = cleanText(req.body.comment, 1000);
    if (!cleanName || !cleanComment) {
      return res.status(400).json({ error: 'اسم العميل والتعليق مطلوبان' });
    }

    const isReviewModerator = req.user && (req.user.role === 'admin' || canAccessReviewsTab(req.user));
    const safeReview = {
      productId: req.body.productId || null,
      productName: cleanText(req.body.productName, 200) || 'منتج عام',
      productImage: req.body.productImage || '',
      customerName: cleanName,
      customerEmail: cleanText(req.body.customerEmail, 120),
      customerPhone: cleanText(req.body.customerPhone, 30),
      rating: Math.min(5, Math.max(1, Number(req.body.rating) || 5)),
      comment: cleanComment,
      // Enforce moderation unless created by an authorized review moderator
      isVisible: isReviewModerator ? Boolean(req.body.isVisible) : false,
      status: isReviewModerator && req.body.isVisible ? 'approved' : 'pending'
    };

    const newReview = addReview(safeReview);
    broadcastRealtimeEvent('REVIEWS_UPDATED', {
      action: 'ADD_REVIEW',
      reviewId: newReview.id
    });
    res.status(201).json(isReviewModerator ? newReview : sanitizeReviewPublic(newReview));
  } catch (err) {
    console.error('[API] POST /reviews error:', err);
    res.status(500).json({ error: 'تعذر حفظ التعليق' });
  }
});

app.patch('/api/reviews/:id/visibility', requireAuth, (req, res) => {
  try {
    if (req.user.role !== 'admin' && !canAccessReviewsTab(req.user)) {
      return res.status(403).json({ error: 'ليس لديك صلاحية إدارة التعليقات' });
    }
    const { isVisible } = req.body;
    const updated = updateReviewVisibility(req.params.id, isVisible);
    if (!updated) return res.status(404).json({ error: 'التعليق غير موجود' });
    broadcastRealtimeEvent('REVIEWS_UPDATED', {
      action: 'UPDATE_VISIBILITY',
      reviewId: updated.id
    });
    res.json(updated);
  } catch (err) {
    console.error('[API] PATCH /reviews visibility error:', err);
    res.status(500).json({ error: 'تعذر تحديث ظهور التعليق' });
  }
});

app.patch('/api/reviews/:id/status', requireAuth, (req, res) => {
  try {
    if (req.user.role !== 'admin' && !canAccessReviewsTab(req.user)) {
      return res.status(403).json({ error: 'ليس لديك صلاحية إدارة التعليقات' });
    }
    const { status } = req.body;
    if (!['approved', 'pending', 'hidden'].includes(status)) {
      return res.status(400).json({ error: 'حالة تعليق غير صالحة' });
    }
    const updated = updateReviewStatus(req.params.id, status);
    if (!updated) return res.status(404).json({ error: 'التعليق غير موجود' });
    broadcastRealtimeEvent('REVIEWS_UPDATED', {
      action: 'UPDATE_STATUS',
      reviewId: updated.id
    });
    res.json(updated);
  } catch (err) {
    console.error('[API] PATCH /reviews status error:', err);
    res.status(500).json({ error: 'تعذر تحديث حالة التعليق' });
  }
});

app.delete('/api/reviews/:id', requireAuth, (req, res) => {
  try {
    if (req.user.role !== 'admin' && !canAccessReviewsTab(req.user)) {
      return res.status(403).json({ error: 'ليس لديك صلاحية حذف التعليقات' });
    }
    const deleted = deleteReview(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'التعليق غير موجود' });
    broadcastRealtimeEvent('REVIEWS_UPDATED', {
      action: 'DELETE_REVIEW',
      reviewId: req.params.id
    });
    res.json({ success: true, message: 'تم حذف التعليق بنجاح' });
  } catch (err) {
    console.error('[API] DELETE /reviews error:', err);
    res.status(500).json({ error: 'تعذر حذف التعليق' });
  }
});

// 404 handler for API routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: `مسار API غير موجود: ${req.method} ${req.originalUrl}` });
});

// Start Server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`=================================================`);
  console.log(`🚀 شركة تجهيز المواليد Backend API Server is Running!`);
  console.log(`📡 URL: http://localhost:${PORT}`);
  console.log(`🩺 Health: http://localhost:${PORT}/api/health`);
  console.log(`🔒 Auth & RBAC Middleware Active`);
  console.log(`=================================================`);
});
