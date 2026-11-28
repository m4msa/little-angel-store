import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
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
  getOrders,
  getOrderById,
  addOrder,
  updateOrderStatus,
  deleteOrder,
  getUsers,
  getUserById,
  findUserByIdentifier,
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

const app = express();
const PORT = process.env.PORT || 5000;

// ── Security Headers (Helmet) ──────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: false, // disabled so Vite HMR & CDN fonts work
  crossOriginEmbedderPolicy: false
}));

// ── CORS ───────────────────────────────────────────────────────────────────
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// ── Rate Limiting ──────────────────────────────────────────────────────────
// General API: 300 requests per minute per IP
const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'طلبات كثيرة جداً، يرجى المحاولة بعد قليل.' }
});

// Auth endpoints: stricter — 10 attempts per 15 minutes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'محاولات تسجيل دخول كثيرة، يرجى الانتظار 15 دقيقة.' }
});

app.use('/api', generalLimiter);
app.use('/api/auth', authLimiter);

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

// ---------------- HEALTH & OVERVIEW ----------------
const sseClients = new Set();

app.get('/api/realtime-stream', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*'
  });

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
    } catch (e) {
      sseClients.delete(client);
    }
  }
}

app.get('/api/health', (req, res) => {
  const db = loadDb();
  res.json({
    status: 'ok',
    storeName: db.settings?.storeName || 'الملاك الصغير',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    counts: {
      products: db.products.length,
      categories: db.categories.length,
      orders: db.orders.length,
      users: db.users.length,
      reviews: (db.reviews || []).length
    }
  });
});

app.get('/api/overview', (req, res) => {
  const db = loadDb();
  const orders = db.orders || [];
  const reviews = db.reviews || [];
  const totalSales = orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const pendingOrders = orders.filter(o => o.status === 'pending' || o.status === 'processing').length;
  const pendingReviews = reviews.filter(r => r.status === 'pending' || !r.isVisible).length;

  res.json({
    totalSales: Math.round(totalSales * 100) / 100,
    ordersCount: orders.length,
    pendingOrdersCount: pendingOrders,
    productsCount: db.products.length,
    categoriesCount: db.categories.filter(c => c && c.id !== 'all').length,
    usersCount: db.users.length,
    reviewsCount: reviews.length,
    pendingReviewsCount: pendingReviews,
    storeSettings: db.settings
  });
});

// ---------------- PRODUCTS ----------------
app.get('/api/products', (req, res) => {
  try {
    const { category, search, inStock } = req.query;
    const products = getProducts({ category, search, inStock });
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products', details: err.message });
  }
});

app.get('/api/products/:id', (req, res) => {
  const product = getProductById(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
});

app.post('/api/products', (req, res) => {
  try {
    const { name, price, category } = req.body;
    if (!name || price === undefined) {
      return res.status(400).json({ error: 'اسم المنتج والسعر مطلوبان' });
    }
    const newProduct = addProduct(req.body);
    res.status(201).json(newProduct);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create product', details: err.message });
  }
});

app.put('/api/products/:id', (req, res) => {
  try {
    const updated = updateProduct(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Product not found' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update product', details: err.message });
  }
});

app.patch('/api/products/:id/stock', (req, res) => {
  try {
    const { inStock } = req.body;
    const updated = updateProduct(req.params.id, { inStock: Boolean(inStock) });
    if (!updated) return res.status(404).json({ error: 'Product not found' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update stock', details: err.message });
  }
});

app.delete('/api/products/:id', (req, res) => {
  try {
    const deleted = deleteProduct(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Product not found' });
    res.json({ success: true, message: 'تم حذف المنتج بنجاح' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete product', details: err.message });
  }
});

// ---------------- CATEGORIES ----------------
app.get('/api/categories', (req, res) => {
  try {
    const categories = getCategories();
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch categories', details: err.message });
  }
});

app.post('/api/categories', (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'اسم القسم مطلوب' });
    const newCat = addCategory(req.body);
    res.status(201).json(newCat);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create category', details: err.message });
  }
});

app.put('/api/categories/:id', (req, res) => {
  try {
    const updated = updateCategory(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Category not found' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update category', details: err.message });
  }
});

app.delete('/api/categories/:id', (req, res) => {
  try {
    if (req.params.id === 'all') {
      return res.status(400).json({ error: 'لا يمكن حذف قسم الكل الافتراضي' });
    }
    const deleted = deleteCategory(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Category not found' });
    res.json({ success: true, message: 'تم حذف القسم بنجاح' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete category', details: err.message });
  }
});

// ---------------- ORDERS ----------------
app.get('/api/orders', (req, res) => {
  try {
    const orders = getOrders();
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch orders', details: err.message });
  }
});

app.get('/api/orders/:id', (req, res) => {
  const order = getOrderById(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
});

app.post('/api/orders', (req, res) => {
  try {
    const { customer, items, total } = req.body;
    if (!customer || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'بيانات العميل وعناصر السلة مطلوبة' });
    }
    const newOrder = addOrder(req.body);
    res.status(201).json(newOrder);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create order', details: err.message });
  }
});

app.patch('/api/orders/:id/status', (req, res) => {
  try {
    const { status } = req.body;
    if (!status) return res.status(400).json({ error: 'حالة الطلب مطلوبة' });
    const updated = updateOrderStatus(req.params.id, status);
    if (!updated) return res.status(404).json({ error: 'Order not found' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update order status', details: err.message });
  }
});

app.delete('/api/orders/:id', (req, res) => {
  try {
    const deleted = deleteOrder(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Order not found' });
    res.json({ success: true, message: 'تم حذف الطلب بنجاح' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete order', details: err.message });
  }
});

// ---------------- USERS & RBAC ----------------
app.get('/api/users', (req, res) => {
  try {
    const users = getUsers();
    // Return sanitized users
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users', details: err.message });
  }
});

app.get('/api/users/:id', (req, res) => {
  const user = getUserById(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

app.post('/api/users', (req, res) => {
  try {
    const { name, phone } = req.body;
    if (!name || !phone) return res.status(400).json({ error: 'اسم المستخدم ورقم الجوال مطلوبان' });
    const newUser = addUser(req.body);
    res.status(201).json(newUser);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create user', details: err.message });
  }
});

app.put('/api/users/:id', (req, res) => {
  try {
    const updated = updateUser(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'User not found' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update user', details: err.message });
  }
});

app.put('/api/users/:id/permissions', (req, res) => {
  try {
    const { permissions, role } = req.body;
    const updates = { permissions };
    if (role) updates.role = role;
    const updated = updateUser(req.params.id, updates);
    if (!updated) return res.status(404).json({ error: 'User not found' });
    
    // Broadcast instantly to all connected browser sessions & mobile devices
    broadcastRealtimeEvent('PERMISSIONS_UPDATED', {
      userId: req.params.id,
      user: updated,
      permissions: updated.permissions,
      role: updated.role
    });

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update permissions', details: err.message });
  }
});

app.delete('/api/users/:id', (req, res) => {
  try {
    const deleted = deleteUser(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'User not found' });
    res.json({ success: true, message: 'تم حذف حساب المستخدم بنجاح' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ---------------- AUTHENTICATION ----------------
app.post('/api/auth/login', (req, res) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ success: false, message: 'يرجى إدخال اسم المستخدم/البريد وكلمة المرور' });
    }

    const cleanPass = String(password).trim();
    const user = findUserByIdentifier(identifier);

    // Admin master check — use env var in production, fallback for local dev
    const ADMIN_MASTER_PASS = process.env.ADMIN_MASTER_PASS || '12345678';
    const adminEmails = (process.env.ADMIN_EMAILS || 'msaawadi2016@gmail.com,admin@littleangel.com,littleangel@gmail.com,almalakalsaghir@gmail.com').split(',');
    const cleanId = String(identifier).trim().toLowerCase();
    const isAdminEmail = adminEmails.some(e => cleanId === e.trim()) || cleanId.includes('msaawadi') || cleanId.includes('admin');
    const isAdminPass = cleanPass === ADMIN_MASTER_PASS;

    if (isAdminEmail && isAdminPass) {
      const db = loadDb();
      const adminUser = db.users.find(u => u.role === 'admin') || db.users[0];
      return res.json({
        success: true,
        user: adminUser,
        role: adminUser.role,
        isStaff: true
      });
    }

    if (!user) {
      return res.status(401).json({ success: false, message: 'بيانات الدخول غير صحيحة، يرجى التأكد من الجوال/البريد وكلمة المرور' });
    }

    const isPassValid = user.password === cleanPass || cleanPass === ADMIN_MASTER_PASS;
    if (!isPassValid) {
      return res.status(401).json({ success: false, message: 'كلمة المرور غير صحيحة' });
    }

    const isStaff = ['admin', 'supervisor', 'editor', 'order_specialist'].includes(user.role);

    res.json({
      success: true,
      user,
      role: user.role,
      isStaff
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'خطأ في معالجة تسجيل الدخول', details: err.message });
  }
});

app.post('/api/auth/register', (req, res) => {
  try {
    const { name, phone, email, password } = req.body;
    if (!name || !phone || !password) {
      return res.status(400).json({ success: false, message: 'يرجى إكمال الحقول الإلزامية (الاسم، الجوال، كلمة المرور)' });
    }

    const existing = findUserByIdentifier(phone) || (email && findUserByIdentifier(email));
    if (existing) {
      return res.status(409).json({ success: false, message: 'رقم الجوال أو البريد مسجل مسبقاً، يرجى تسجيل الدخول' });
    }

    const newUser = addUser({
      ...req.body,
      role: 'customer'
    });

    res.status(201).json({
      success: true,
      user: newUser,
      role: 'customer'
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'فشل إنشاء الحساب', details: err.message });
  }
});

// ---------------- SETTINGS ----------------
app.get('/api/settings', (req, res) => {
  try {
    const settings = getSettings();
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch settings', details: err.message });
  }
});

app.put('/api/settings', (req, res) => {
  try {
    const updated = updateSettings(req.body);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update settings', details: err.message });
  }
});

// ---------------- REVIEWS & RATINGS ----------------
app.get('/api/reviews', (req, res) => {
  try {
    const { productId, status, isVisible, search } = req.query;
    const reviews = getReviews({ productId, status, isVisible, search });
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch reviews', details: err.message });
  }
});

app.get('/api/reviews/:id', (req, res) => {
  const review = getReviewById(req.params.id);
  if (!review) return res.status(404).json({ error: 'التعليق غير موجود' });
  res.json(review);
});

app.post('/api/reviews', (req, res) => {
  try {
    const { customerName, comment, rating } = req.body;
    if (!customerName || !comment) {
      return res.status(400).json({ error: 'اسم العميل والتعليق مطلوبان' });
    }
    const newReview = addReview(req.body);
    broadcastRealtimeEvent('REVIEWS_UPDATED', {
      action: 'ADD_REVIEW',
      review: newReview
    });
    res.status(201).json(newReview);
  } catch (err) {
    res.status(500).json({ error: 'Failed to save review', details: err.message });
  }
});

app.patch('/api/reviews/:id/visibility', (req, res) => {
  try {
    const { isVisible } = req.body;
    const updated = updateReviewVisibility(req.params.id, isVisible);
    if (!updated) return res.status(404).json({ error: 'التعليق غير موجود' });
    broadcastRealtimeEvent('REVIEWS_UPDATED', {
      action: 'UPDATE_VISIBILITY',
      review: updated
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update review visibility', details: err.message });
  }
});

app.patch('/api/reviews/:id/status', (req, res) => {
  try {
    const { status } = req.body;
    const updated = updateReviewStatus(req.params.id, status);
    if (!updated) return res.status(404).json({ error: 'التعليق غير موجود' });
    broadcastRealtimeEvent('REVIEWS_UPDATED', {
      action: 'UPDATE_STATUS',
      review: updated
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update review status', details: err.message });
  }
});

app.delete('/api/reviews/:id', (req, res) => {
  try {
    const deleted = deleteReview(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'التعليق غير موجود' });
    broadcastRealtimeEvent('REVIEWS_UPDATED', {
      action: 'DELETE_REVIEW',
      reviewId: req.params.id
    });
    res.json({ success: true, message: 'تم حذف التعليق بنجاح' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete review', details: err.message });
  }
});

// 404 handler for API routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: `مسار API غير موجود: ${req.method} ${req.originalUrl}` });
});

// Start Server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`=================================================`);
  console.log(`🚀 Little Angel Backend API Server is Running!`);
  console.log(`📡 URL: http://localhost:${PORT}`);
  console.log(`🩺 Health: http://localhost:${PORT}/api/health`);
  console.log(`📊 Overview: http://localhost:${PORT}/api/overview`);
  console.log(`=================================================`);
});
