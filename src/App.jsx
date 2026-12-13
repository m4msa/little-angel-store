import React, { useState, useEffect, useLayoutEffect, useRef, useMemo, lazy, Suspense } from 'react';
import Header from './components/Header';
import SideDrawer from './components/SideDrawer';
import HeroCarousel from './components/HeroCarousel';
import CategoryVisualGrid from './components/CategoryVisualGrid';
import CategoriesView from './components/CategoriesView';
import CartView from './components/CartView';
import WishlistView from './components/WishlistView';
import HelpView from './components/HelpView';
import ProductCard from './components/ProductCard';
import ProductSectionCarousel from './components/ProductSectionCarousel';
import ProductDetailView from './components/ProductDetailView';
import ProductQuickView from './components/ProductQuickView';
import CartDrawer from './components/CartDrawer';
import AccountView from './components/AccountView';
import AdminLoginPage from './components/AdminLoginPage';
import ErrorBoundary from './components/ErrorBoundary';
import Footer from './components/Footer';
import QuickNavSubHeader from './components/QuickNavSubHeader';
import SplashTransition from './components/SplashTransition';
import { initialProducts, initialCategories } from './data/mockProducts';
import { ensureLocalStoreImage } from './utils/catalogUtils';
import { Sparkles, CheckCircle2, Heart, MessageCircle, ArrowLeft, Search, X } from 'lucide-react';
import {
  EMPTY_PERMISSIONS,
  canAccessUsersTab,
  canAccessReviewsTab,
  canAccessOrdersTab,
  canAccessProductsTab,
  canAccessCategoriesTab,
  canAccessSettingsTab,
  ROLE_PRESETS
} from './utils/permissionRules';
import { DEFAULT_THEME_COLORS, applyThemeCssVars } from './utils/themeColors';
import api from './services/api';

// ── Lazy-loaded heavy chunks ─────────────────────────────────────────────────
const AdminPanel      = lazy(() => import('./components/AdminPanel'));
const CheckoutModal   = lazy(() => import('./components/CheckoutModal'));
const StoriesModal    = lazy(() => import('./components/StoriesModal'));
const Testimonials    = lazy(() => import('./components/Testimonials'));

export default function App() {
  // Routing state based on URL (e.g. /admin or #admin)
  const getIsAdminRoute = () => {
    const path = window.location.pathname.toLowerCase();
    const hash = window.location.hash.toLowerCase();
    return path.includes('/admin') || hash.includes('#admin');
  };

  const [currentRoute, setCurrentRoute] = useState(() => (getIsAdminRoute() ? 'admin' : 'store'));

  useEffect(() => {
    // Ensure body scroll is unlocked on initial store load
    document.body.style.overflow = '';
  }, []);

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentRoute(getIsAdminRoute() ? 'admin' : 'store');
    };

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  const navigateTo = (route) => {
    if (route === 'admin') {
      window.history.pushState(null, '', '/admin');
      setCurrentRoute('admin');
    } else {
      window.history.pushState(null, '', '/');
      setCurrentRoute('store');
    }
  };

  // Load initial data from localStorage (v11 enforces un-mixed per-post galleries + شركة تجهيز المواليد)
  const [products, setProducts] = useState(() => {
    const saved = localStorage.getItem('angel_products_v11');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= initialProducts.length) {
          return parsed.map((p) => ({
            ...p,
            image: ensureLocalStoreImage(p.image, '/media/posts/tt-000.jpg'),
            images: Array.isArray(p.images)
              ? p.images.map((im) => ensureLocalStoreImage(im, '/media/posts/tt-000.jpg'))
              : [ensureLocalStoreImage(p.image, '/media/posts/tt-000.jpg')]
          }));
        }
      } catch (e) {
        // fallback to initialProducts
      }
    }
    return initialProducts;
  });

  const [categories, setCategories] = useState(() => {
    const saved = localStorage.getItem('angel_categories_v10');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 10) {
          return parsed.map((c) => {
            const init = initialCategories.find((i) => i.id === c.id);
            const fallbackCard = init?.cardImage || init?.image || `/media/banners/card-${c.id}.jpg`;
            return {
              ...init,
              ...c,
              storyName: c.storyName || init?.storyName || c.name,
              image: ensureLocalStoreImage(c.cardImage || c.image, fallbackCard),
              cardImage: ensureLocalStoreImage(c.cardImage || c.image, fallbackCard),
              bannerImage: ensureLocalStoreImage(c.cardImage || c.image, fallbackCard),
              subtitle: c.subtitle || init?.subtitle
            };
          });
        }
      } catch (e) {
        // fallback to initialCategories
      }
    }
    return initialCategories;
  });

  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem('angel_cart');
    try {
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [orders, setOrders] = useState([]);

  const [wishlist, setWishlist] = useState(() => {
    const saved = localStorage.getItem('angel_wishlist');
    try {
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Global Store Settings (Colors, Names, Socials, Shipping & Coupons)
  const defaultStoreSettings = {
    storeName: 'شركة تجهيز المواليد',
    storeSubtitle: 'شركة تجهيز المواليد',
    storeDescription: 'شركة تجهيز المواليد بالدمام لتجهيز واستقبال المواليد، تفصيل وتطريز الأسماء، ديكورات مواليد ومداخل نحت وأسماء 3D، سرائر نكستومي وعربيات طيّارة وجلاسات وملابس أطفال مع شحن لجميع مناطق المملكة ومدن الخليج.',
    logoUrl: '/logo.png',
    ...DEFAULT_THEME_COLORS,
    announcementText: 'شحن مجاني للطلبات الأكثر من 299 ر.س | استخدمي كود FIRST10 لخصم 10%',
    couponCode: 'FIRST10',
    couponDiscountPercent: 10,
    freeShippingThreshold: 299,
    standardShippingFee: 25,
    autoShippingEnabled: false,
    whatsappNumber: '967775302137',
    displayPhoneNumber: '+967 775 302 137',
    instagramUrl: 'https://www.instagram.com/almalakalsageer',
    tiktokUrl: 'https://www.tiktok.com/@wiq7',
    snapchatUrl: 'https://snapchat.com'
  };

  const [storeSettings, setStoreSettings] = useState(() => {
    const saved = localStorage.getItem('angel_store_settings');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return { ...defaultStoreSettings, ...parsed };
      } catch (e) {}
    }
    return defaultStoreSettings;
  });

  const handleUpdateSettings = async (newSettings) => {
    try {
      const saved = await api.updateSettings(newSettings);
      const merged = { ...storeSettings, ...(saved || newSettings) };
      setStoreSettings(merged);
      localStorage.setItem('angel_store_settings', JSON.stringify(merged));
    } catch (err) {
      showToast(err?.message || 'تعذر حفظ الإعدادات');
    }
  };

  // Helper: checks if user object has staff/admin panel access
  const checkIsStaff = (user) => {
    if (!user) return false;
    if (['admin', 'supervisor', 'editor', 'order_specialist'].includes(user.role)) return true;
    return (
      canAccessProductsTab(user) ||
      canAccessCategoriesTab(user) ||
      canAccessOrdersTab(user) ||
      canAccessReviewsTab(user) ||
      canAccessUsersTab(user) ||
      canAccessSettingsTab(user)
    );
  };

  // Auth provider capabilities (Email OTP via SMTP, Google OAuth)
  const [authProviders, setAuthProviders] = useState({
    emailOtpEnabled: false,
    googleEnabled: false,
    googleClientId: ''
  });

  // Fetch protected resources for an authenticated user
  const syncAuthenticatedData = async (authUser) => {
    if (!authUser || !api.getAuthToken()) return;
    try {
      const promises = [api.getOrders().catch(() => null)];
      if (authUser.role === 'admin' || canAccessUsersTab(authUser)) {
        promises.push(api.getUsers().catch(() => null));
      } else {
        promises.push(Promise.resolve(null));
      }
      if (authUser.role === 'admin' || canAccessReviewsTab(authUser)) {
        promises.push(api.getReviews().catch(() => null));
      } else {
        promises.push(Promise.resolve(null));
      }

      const [ordersRes, usersRes, reviewsRes] = await Promise.all(promises);
      if (Array.isArray(ordersRes)) setOrders(ordersRes);
      if (Array.isArray(usersRes)) setUsersList(usersRes);
      if (Array.isArray(reviewsRes)) setReviewsList(reviewsRes);
    } catch {}
  };

  // Real-time synchronization with Backend Database API (public storefront + authenticated session)
  useEffect(() => {
    let isMounted = true;

    // Purge any legacy insecure or stale stock-image/brand caches from older versions
    try {
      localStorage.removeItem('angel_users_v2');
      localStorage.removeItem('angel_users');
      localStorage.removeItem('angel_orders');
      localStorage.removeItem('angel_products');
      localStorage.removeItem('angel_products_v6');
      localStorage.removeItem('angel_products_v7');
      localStorage.removeItem('angel_products_v9');
      localStorage.removeItem('angel_products_v10');
      localStorage.removeItem('angel_categories');
      localStorage.removeItem('angel_categories_v6');
      localStorage.removeItem('angel_categories_v9');
      localStorage.removeItem('angel_store_settings');
    } catch {}

    async function syncWithBackend() {
      try {
        const hasToken = Boolean(api.getAuthToken());
        const [pRes, cRes, sRes, rRes, provRes, meRes] = await Promise.allSettled([
          api.getProducts(),
          api.getCategories(),
          api.getSettings(),
          api.getReviews(),
          api.getAuthProviders(),
          hasToken ? api.getMe() : Promise.resolve(null)
        ]);

        if (!isMounted) return;

        if (provRes.status === 'fulfilled' && provRes.value) {
          setAuthProviders({
            emailOtpEnabled: Boolean(provRes.value.emailOtpEnabled),
            googleEnabled: Boolean(provRes.value.googleEnabled),
            googleClientId: provRes.value.googleClientId || ''
          });
        }

        if (pRes.status === 'fulfilled' && Array.isArray(pRes.value) && pRes.value.length > 0) {
          setProducts(
            pRes.value.map((p) => ({
              ...p,
              image: ensureLocalStoreImage(p.image, '/media/posts/tt-000.jpg'),
              images: Array.isArray(p.images)
                ? p.images.map((im) => ensureLocalStoreImage(im, '/media/posts/tt-000.jpg'))
                : [ensureLocalStoreImage(p.image, '/media/posts/tt-000.jpg')]
            }))
          );
        }
        if (cRes.status === 'fulfilled' && Array.isArray(cRes.value) && cRes.value.length > 0) {
          setCategories(
            cRes.value.map((c) => {
              if (!c || c.id === 'all') return c;
              const init = initialCategories.find((i) => i.id === c.id);
              const fallbackCard = init?.cardImage || init?.image || `/media/banners/card-${c.id}.jpg`;
              return {
                ...init,
                ...c,
                image: ensureLocalStoreImage(c.cardImage || c.image, fallbackCard),
                cardImage: ensureLocalStoreImage(c.cardImage || c.image, fallbackCard),
                bannerImage: ensureLocalStoreImage(c.cardImage || c.image, fallbackCard)
              };
            })
          );
        }
        if (sRes.status === 'fulfilled' && sRes.value && typeof sRes.value === 'object') {
          setStoreSettings(prev => ({ ...prev, ...sRes.value }));
        }
        if (rRes.status === 'fulfilled' && Array.isArray(rRes.value)) {
          setReviewsList(rRes.value);
        }

        if (hasToken) {
          if (meRes.status === 'fulfilled' && meRes.value?.user) {
            const verifiedUser = meRes.value.user;
            setCurrentUser(verifiedUser);
            const staffFlag = Boolean(meRes.value.isStaff || checkIsStaff(verifiedUser));
            setIsAdminLoggedIn(staffFlag);
            await syncAuthenticatedData(verifiedUser);
          } else if (meRes.status === 'rejected' && meRes.reason?.status === 401) {
            api.clearAuthToken();
            setCurrentUser(null);
            setIsAdminLoggedIn(false);
            setOrders([]);
            setUsersList([]);
            sessionStorage.removeItem('angel_admin_logged');
          }
        }
      } catch (err) {
        console.warn('[API] Backend sync warning:', err.message);
      }
    }

    syncWithBackend();
    return () => { isMounted = false; };
  }, []);

  // Store settings side effects moved below isAdminLoggedIn declaration to prevent TDZ

  // Users list is ONLY populated from authenticated backend when currentUser has user-management permission
  const [usersList, setUsersList] = useState([]);

  // Customer Reviews & Ratings state (only public approved reviews loaded via API)
  const [reviewsList, setReviewsList] = useState([]);

  useEffect(() => {
    localStorage.setItem('angel_store_reviews', JSON.stringify(reviewsList));
  }, [reviewsList]);

  // Live product ratings calculation based on approved customer reviews (defaulting to 5 if unrated)
  const productsWithLiveRatings = useMemo(() => {
    if (!Array.isArray(products) || products.length === 0) return products;
    const ratingsMap = {};
    const countMap = {};
    if (Array.isArray(reviewsList)) {
      reviewsList.forEach((r) => {
        if (r && (r.isVisible || r.status === 'approved') && r.productId) {
          const pid = String(r.productId);
          ratingsMap[pid] = (ratingsMap[pid] || 0) + (Number(r.rating) || 5);
          countMap[pid] = (countMap[pid] || 0) + 1;
        }
      });
    }

    return products.map((p) => {
      const pid = String(p.id);
      if (countMap[pid] > 0) {
        const avg = Number((ratingsMap[pid] / countMap[pid]).toFixed(2));
        return { ...p, rating: avg, reviewsCount: countMap[pid] };
      }
      // If product has no approved customer reviews yet: Default to 5.0 (5 full stars)
      return { ...p, rating: 5, reviewsCount: 0 };
    });
  }, [products, reviewsList]);

  // Storefront-only available products (strictly hides products where inStock === false)
  const activeStoreProducts = useMemo(() => {
    if (!Array.isArray(productsWithLiveRatings)) return [];
    return productsWithLiveRatings.filter((p) => p && p.inStock !== false);
  }, [productsWithLiveRatings]);

  const [currentUser, setCurrentUser] = useState(() => {
    if (!api.getAuthToken()) {
      try {
        localStorage.removeItem('angel_current_user');
      } catch {}
      return null;
    }
    const saved = localStorage.getItem('angel_current_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return null;
  });

  // Admin authentication state (requires real backend token + staff user)
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(() => {
    return Boolean(
      api.getAuthToken() &&
      sessionStorage.getItem('angel_admin_logged') === 'true' &&
      checkIsStaff(currentUser)
    );
  });

  useEffect(() => {
    if (currentUser && api.getAuthToken()) {
      localStorage.setItem('angel_current_user', JSON.stringify(currentUser));
      const staff = checkIsStaff(currentUser);
      setIsAdminLoggedIn(staff);
      if (staff) {
        sessionStorage.setItem('angel_admin_logged', 'true');
      } else {
        sessionStorage.removeItem('angel_admin_logged');
      }
    } else {
      localStorage.removeItem('angel_current_user');
      sessionStorage.removeItem('angel_admin_logged');
    }
  }, [currentUser]);

  useLayoutEffect(() => {
    localStorage.setItem('angel_store_settings', JSON.stringify(storeSettings));
    if (storeSettings.storeName) {
      document.title = `${storeSettings.storeName} | ${storeSettings.storeSubtitle || 'متجر المواليد الفاخر'}`;
    }
    const activeThemeScope =
      currentRoute === 'admin'
        ? (isAdminLoggedIn ? 'admin' : 'auth')
        : 'storefront';
    applyThemeCssVars(storeSettings, activeThemeScope);
  }, [storeSettings, currentRoute, isAdminLoggedIn]);

  // Synchronize currentUser with usersList whenever usersList changes (0ms instant reactivity)
  useEffect(() => {
    if (!currentUser || !Array.isArray(usersList) || usersList.length === 0) return;
    const freshUser = usersList.find(u => 
      u && (
        (u.id && currentUser.id && u.id === currentUser.id) ||
        (u.email && currentUser.email && u.email.toLowerCase() === currentUser.email.toLowerCase())
      )
    );
    if (freshUser) {
      const permsChanged = JSON.stringify(freshUser.permissions) !== JSON.stringify(currentUser.permissions);
      const roleChanged = freshUser.role !== currentUser.role;
      const nameChanged = freshUser.name !== currentUser.name;
      if (permsChanged || roleChanged || nameChanged) {
        setCurrentUser(prev => ({
          ...prev,
          ...freshUser,
          role: freshUser.role || prev.role,
          permissions: {
            ...EMPTY_PERMISSIONS,
            ...(freshUser.permissions || {})
          }
        }));
      }
    }
  }, [usersList, currentUser]);

  // Instant Cross-Tab Real-time Sync (0ms delay across tabs on same device)
  useEffect(() => {
    let channel;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel('angel_realtime_channel');
        channel.onmessage = (event) => {
          if (!event || !event.data) return;
          const { type, payload } = event.data;
          if (type === 'PERMISSIONS_UPDATED' && payload) {
            const { userId, user, permissions, role } = payload;
            setUsersList(prev => prev.map(u => {
              if (u.id === userId || (user && user.email && u.email && u.email.toLowerCase() === user.email.toLowerCase())) {
                return {
                  ...u,
                  ...(user || {}),
                  role: role || (user ? user.role : u.role),
                  permissions: { ...EMPTY_PERMISSIONS, ...(permissions || (user ? user.permissions : {})) }
                };
              }
              return u;
            }));
            setCurrentUser(prev => {
              if (!prev) return prev;
              if (prev.id === userId || (user && user.email && prev.email && prev.email.toLowerCase() === user.email.toLowerCase())) {
                return {
                  ...prev,
                  ...(user || {}),
                  role: role || (user ? user.role : prev.role),
                  permissions: { ...EMPTY_PERMISSIONS, ...(permissions || (user ? user.permissions : {})) }
                };
              }
              return prev;
            });
          }
        };
      }
    } catch (e) {
      console.warn('[Sync] BroadcastChannel not supported:', e.message);
    }

    return () => {
      if (channel) channel.close();
    };
  }, []);

  // Live Cross-Device Push via Server-Sent Events (SSE) & Authenticated Sync Polling
  useEffect(() => {
    let evtSource = null;
    let pollInterval = null;

    try {
      if (typeof EventSource !== 'undefined') {
        evtSource = new EventSource('/api/realtime-stream');
        evtSource.onmessage = async (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'PERMISSIONS_UPDATED' && data.payload) {
              const { userId, permissions, role } = data.payload;
              setUsersList(prev => prev.map(u => {
                if (u.id === userId) {
                  return {
                    ...u,
                    role: role || u.role,
                    permissions: { ...EMPTY_PERMISSIONS, ...(permissions || {}) }
                  };
                }
                return u;
              }));
              setCurrentUser(prev => {
                if (!prev) return prev;
                if (prev.id === userId) {
                  return {
                    ...prev,
                    role: role || prev.role,
                    permissions: { ...EMPTY_PERMISSIONS, ...(permissions || {}) }
                  };
                }
                return prev;
              });
            }
            if (data.type === 'REVIEWS_UPDATED') {
              try {
                const freshReviews = await api.getReviews();
                if (Array.isArray(freshReviews)) {
                  setReviewsList(prev => JSON.stringify(freshReviews) !== JSON.stringify(prev) ? freshReviews : prev);
                }
              } catch (e) {}
            }
            if (data.type === 'PRODUCTS_UPDATED') {
              try {
                const freshProducts = await api.getProducts();
                if (Array.isArray(freshProducts) && freshProducts.length > 0) {
                  setProducts(prev => JSON.stringify(freshProducts) !== JSON.stringify(prev) ? freshProducts : prev);
                }
              } catch (e) {}
            }
            if (data.type === 'CATEGORIES_UPDATED') {
              try {
                const freshCategories = await api.getCategories();
                if (Array.isArray(freshCategories) && freshCategories.length > 0) {
                  setCategories(prev => JSON.stringify(freshCategories) !== JSON.stringify(prev) ? freshCategories : prev);
                }
              } catch (e) {}
            }
            if (data.type === 'SETTINGS_UPDATED') {
              try {
                const freshSettings = await api.getSettings();
                if (freshSettings && typeof freshSettings === 'object') {
                  setStoreSettings(prev => {
                    const merged = { ...defaultStoreSettings, ...prev, ...freshSettings };
                    return JSON.stringify(merged) !== JSON.stringify(prev) ? merged : prev;
                  });
                }
              } catch (e) {}
            }
            if (data.type === 'ORDERS_UPDATED' && api.getAuthToken()) {
              try {
                const freshOrders = await api.getOrders();
                if (Array.isArray(freshOrders)) {
                  setOrders(freshOrders);
                }
              } catch (e) {}
            }
          } catch (e) {}
        };
        evtSource.onerror = () => {};
      }
    } catch (e) {
      console.warn('[Sync] EventSource initialization failed:', e.message);
    }

    // Periodic sync every 4 seconds (only accesses protected endpoints if user has an active token)
    pollInterval = setInterval(async () => {
      try {
        const [freshProducts, freshReviews, freshSettings] = await Promise.all([
          api.getProducts().catch(() => null),
          api.getReviews().catch(() => null),
          api.getSettings().catch(() => null)
        ]);
        if (Array.isArray(freshProducts) && freshProducts.length > 0) {
          setProducts(prev => JSON.stringify(freshProducts) !== JSON.stringify(prev) ? freshProducts : prev);
        }
        if (Array.isArray(freshReviews)) {
          setReviewsList(prev => JSON.stringify(freshReviews) !== JSON.stringify(prev) ? freshReviews : prev);
        }
        if (freshSettings && typeof freshSettings === 'object') {
          setStoreSettings(prev => {
            const merged = { ...defaultStoreSettings, ...prev, ...freshSettings };
            return JSON.stringify(merged) !== JSON.stringify(prev) ? merged : prev;
          });
        }

        if (api.getAuthToken()) {
          const [meRes, freshOrders] = await Promise.all([
            api.getMe().catch((err) => {
              if (err?.status === 401) {
                api.clearAuthToken();
                setCurrentUser(null);
                setIsAdminLoggedIn(false);
                setOrders([]);
                setUsersList([]);
              }
              return null;
            }),
            api.getOrders().catch(() => null)
          ]);

          if (Array.isArray(freshOrders)) {
            setOrders(prev => JSON.stringify(freshOrders) !== JSON.stringify(prev) ? freshOrders : prev);
          }

          if (meRes?.user) {
            setCurrentUser(prev => JSON.stringify(prev) !== JSON.stringify(meRes.user) ? meRes.user : prev);
            if (meRes.user.role === 'admin' || canAccessUsersTab(meRes.user)) {
              const freshUsers = await api.getUsers().catch(() => null);
              if (Array.isArray(freshUsers)) {
                setUsersList(prev => JSON.stringify(freshUsers) !== JSON.stringify(prev) ? freshUsers : prev);
              }
            }
          }
        }
      } catch (err) {}
    }, 4000);

    const refreshOrdersOnFocus = async () => {
      if (document.visibilityState === 'hidden' || !api.getAuthToken()) return;
      try {
        const freshOrders = await api.getOrders();
        if (Array.isArray(freshOrders)) {
          setOrders(prev => JSON.stringify(freshOrders) !== JSON.stringify(prev) ? freshOrders : prev);
        }
      } catch {}
    };

    window.addEventListener('focus', refreshOrdersOnFocus);
    document.addEventListener('visibilitychange', refreshOrdersOnFocus);

    return () => {
      if (evtSource) evtSource.close();
      if (pollInterval) clearInterval(pollInterval);
      window.removeEventListener('focus', refreshOrdersOnFocus);
      document.removeEventListener('visibilitychange', refreshOrdersOnFocus);
    };
  }, []);

  const [activeCategory, setActiveCategory] = useState('all');
  const [selectedCategoryForView, setSelectedCategoryForView] = useState(null);
  const [currentTab, setCurrentTab] = useState(() => (window.location.hash.toLowerCase() === '#account' ? 'account' : 'home')); // 'home' | 'categories' | 'account'
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSideDrawerOpen, setIsSideDrawerOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isStoriesOpen, setIsStoriesOpen] = useState(false);
  const [selectedStoryIndex, setSelectedStoryIndex] = useState(0);
  const [selectedQuickViewProduct, setSelectedQuickViewProduct] = useState(null);

  // Immediately refresh orders whenever user opens Account orders or Admin panel
  useEffect(() => {
    if ((currentTab === 'account' || currentRoute === 'admin') && api.getAuthToken()) {
      api.getOrders()
        .then((freshOrders) => {
          if (Array.isArray(freshOrders)) {
            setOrders((prev) => (JSON.stringify(freshOrders) !== JSON.stringify(prev) ? freshOrders : prev));
          }
        })
        .catch(() => {});
    }
  }, [currentTab, currentRoute]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [previousTab, setPreviousTab] = useState('home');
  const [previousCategory, setPreviousCategory] = useState(null);

  // Splash & fast-transition logo screen (matching Tefly Frhaty)
  const [isSplashLoading, setIsSplashLoading] = useState(true);
  const splashTimeoutRef = useRef(null);

  const triggerSplash = (duration = 450) => {
    if (splashTimeoutRef.current) clearTimeout(splashTimeoutRef.current);
    setIsSplashLoading(true);
    splashTimeoutRef.current = setTimeout(() => {
      setIsSplashLoading(false);
    }, duration);
  };

  useEffect(() => {
    // Initial site opening splash
    const timer = setTimeout(() => {
      setIsSplashLoading(false);
    }, 850);
    return () => clearTimeout(timer);
  }, []);

  // Exact scroll positions map to prevent any jarring jumps or scrolling down upon return
  const scrollPositionsRef = useRef({
    home: 0,
    categories: 0
  });

  // Disable browser's delayed automatic scroll restoration so we control exact scroll positions
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  // Synchronously restore scroll position before the browser paints the frame
  useLayoutEffect(() => {
    if (currentTab === 'home') {
      const savedY = scrollPositionsRef.current.home || 0;
      if (savedY > 0) {
        window.scrollTo({ top: savedY, behavior: 'instant' });
      }
    } else if (currentTab === 'categories') {
      const key = selectedCategoryForView ? `category-${selectedCategoryForView}` : 'categories';
      const savedY = scrollPositionsRef.current[key] || 0;
      if (savedY > 0) {
        window.scrollTo({ top: savedY, behavior: 'instant' });
      }
    }
  }, [currentTab, selectedCategoryForView]);

  // Initialize and sync browser history for phone native back button support
  useEffect(() => {
    if (!window.history.state && !getIsAdminRoute()) {
      window.history.replaceState({ tab: 'home' }, '', window.location.pathname);
    }

    const handlePopState = (e) => {
      if (getIsAdminRoute()) return;

      // 1. Close open modals or drawers on phone back button
      if (isCheckoutOpen) {
        setIsCheckoutOpen(false);
        return;
      }
      if (isCartOpen) {
        setIsCartOpen(false);
        return;
      }
      if (isStoriesOpen) {
        setIsStoriesOpen(false);
        return;
      }
      if (isSideDrawerOpen) {
        setIsSideDrawerOpen(false);
        return;
      }

      // 2. Step-by-step navigation history
      const state = e.state;
      triggerSplash(320);
      if (!state || state.tab === 'home' || !state.tab) {
        setCurrentTab('home');
        setSelectedProduct(null);
        setSelectedCategoryForView(null);
        const savedY = state?.fromScrollY !== undefined ? state.fromScrollY : (scrollPositionsRef.current.home || 0);
        window.scrollTo({ top: savedY, behavior: 'instant' });
        return;
      }

      if (state.tab === 'categories') {
        setSelectedProduct(null);
        setCurrentTab('categories');
        setSelectedCategoryForView(state.categoryId || null);
        const key = state.categoryId ? `category-${state.categoryId}` : 'categories';
        const savedY = scrollPositionsRef.current[key] || 0;
        window.scrollTo({ top: savedY, behavior: 'instant' });
        return;
      }

      if (state.tab === 'product') {
        const prod = products.find((p) => p.id === state.productId);
        if (prod) {
          setSelectedProduct(prod);
          setSelectedCategoryForView(state.categoryId || prod.category || null);
          setCurrentTab('product');
          window.scrollTo({ top: 0, behavior: 'instant' });
        } else {
          setCurrentTab('categories');
          setSelectedCategoryForView(state.categoryId || null);
        }
        return;
      }

      if (state.tab === 'cart') {
        setSelectedProduct(null);
        setCurrentTab('cart');
        window.scrollTo({ top: 0, behavior: 'instant' });
        return;
      }

      if (state.tab === 'wishlist') {
        setSelectedProduct(null);
        setCurrentTab('wishlist');
        window.scrollTo({ top: 0, behavior: 'instant' });
        return;
      }

      if (state.tab === 'help') {
        setSelectedProduct(null);
        setCurrentTab('help');
        window.scrollTo({ top: 0, behavior: 'instant' });
        return;
      }

      if (state.tab === 'account') {
        setSelectedProduct(null);
        setCurrentTab('account');
        window.scrollTo({ top: 0, behavior: 'instant' });
        return;
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [products, isCheckoutOpen, isCartOpen, isStoriesOpen, isSideDrawerOpen]);

  const navigateHome = () => {
    triggerSplash(380);
    scrollPositionsRef.current.home = 0;
    setCurrentTab('home');
    setSelectedProduct(null);
    setActiveCategory('all');
    setSelectedCategoryForView(null);
    setSearchTerm('');
    setIsSearchOpen(false);
    if (window.history.state && window.history.state.tab !== 'home') {
      window.history.pushState({ tab: 'home' }, '', window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAllCategories = () => {
    triggerSplash(380);
    setCurrentTab('categories');
    setSelectedCategoryForView(null);
    setSelectedProduct(null);
    window.history.pushState({ tab: 'categories', categoryId: null }, '', '#categories');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCartView = () => {
    triggerSplash(350);
    setSelectedProduct(null);
    setCurrentTab('cart');
    window.history.pushState({ tab: 'cart' }, '', '#cart');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openWishlistView = () => {
    triggerSplash(350);
    setSelectedProduct(null);
    setCurrentTab('wishlist');
    window.history.pushState({ tab: 'wishlist' }, '', '#wishlist');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openHelpView = () => {
    triggerSplash(350);
    setSelectedProduct(null);
    setCurrentTab('help');
    window.history.pushState({ tab: 'help' }, '', '#help');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenStories = (idx = 0) => {
    setSelectedStoryIndex(idx);
    setIsStoriesOpen(true);
    window.history.pushState({ modal: 'stories' }, '', '#story');
  };

  const handleCloseStories = (skipHistoryBack = false) => {
    setIsStoriesOpen(false);
    if (skipHistoryBack !== true && window.history.state && window.history.state.modal === 'stories') {
      window.history.back();
    }
  };

  const handleOpenCartDrawer = () => {
    setIsCartOpen(true);
    window.history.pushState({ modal: 'cart-drawer' }, '', '#cart');
  };

  const handleCloseCartDrawer = (skipHistoryBack = false) => {
    setIsCartOpen(false);
    if (skipHistoryBack !== true && window.history.state && window.history.state.modal === 'cart-drawer') {
      window.history.back();
    }
  };

  const [pendingCheckout, setPendingCheckout] = useState(() => {
    return sessionStorage.getItem('angel_pending_checkout') === 'true';
  });

  const handleOpenCheckout = () => {
    if (!currentUser) {
      setPendingCheckout(true);
      sessionStorage.setItem('angel_pending_checkout', 'true');
      showToast('يرجى إنشاء حساب أو تسجيل الدخول لحفظ موقع التوصيل وإتمام طلبك');
      openAccountView();
      return;
    }
    setIsCheckoutOpen(true);
    window.history.pushState({ modal: 'checkout' }, '', '#checkout');
  };

  const handleDirectCheckout = (prod, qty, customData) => {
    handleAddToCart(prod, qty, customData);
    if (!currentUser) {
      setPendingCheckout(true);
      sessionStorage.setItem('angel_pending_checkout', 'true');
      showToast('يرجى إنشاء حساب أو تسجيل الدخول لحفظ موقع التوصيل وإتمام طلبك');
      openAccountView();
      return;
    }
    setIsCheckoutOpen(true);
    window.history.pushState({ modal: 'checkout' }, '', '#checkout');
  };

  const handleCloseCheckout = () => {
    setIsCheckoutOpen(false);
    if (window.history.state && window.history.state.modal === 'checkout') {
      window.history.back();
    }
  };

  const handleOpenSideDrawer = () => {
    setIsSideDrawerOpen(true);
    window.history.pushState({ modal: 'menu' }, '', '#menu');
  };

  const handleCloseSideDrawer = () => {
    setIsSideDrawerOpen(false);
    if (window.history.state && window.history.state.modal === 'menu') {
      window.history.back();
    }
  };

  const handleOpenProduct = (prod, fromCategoryId = null) => {
    triggerSplash(420);
    const currentScroll = window.scrollY || document.documentElement.scrollTop || 0;
    if (currentTab === 'home') {
      scrollPositionsRef.current.home = currentScroll;
    } else if (currentTab === 'categories') {
      const key = selectedCategoryForView ? `category-${selectedCategoryForView}` : 'categories';
      scrollPositionsRef.current[key] = currentScroll;
    }

    const targetCat = fromCategoryId || selectedCategoryForView || prod?.category || null;
    const fromStoriesModal = window.history.state?.modal === 'stories';
    setIsStoriesOpen(false);
    setPreviousTab(currentTab);
    setPreviousCategory(targetCat);
    setSelectedCategoryForView(targetCat);
    setSelectedProduct(prod);
    setCurrentTab('product');
    const nextState = { 
      tab: 'product', 
      productId: prod.id, 
      categoryId: targetCat,
      fromTab: currentTab,
      fromScrollY: currentScroll
    };
    if (fromStoriesModal) {
      window.history.replaceState(nextState, '', `#product-${prod.id}`);
    } else {
      window.history.pushState(nextState, '', `#product-${prod.id}`);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleBackFromProduct = () => {
    triggerSplash(350);
    if (window.history.state && window.history.state.tab === 'product') {
      window.history.back();
    } else {
      setSelectedProduct(null);
      if (previousTab === 'cart') {
        setCurrentTab('cart');
      } else if (previousTab === 'wishlist') {
        setCurrentTab('wishlist');
      } else if (previousTab === 'home') {
        setCurrentTab('home');
        const savedY = scrollPositionsRef.current.home || 0;
        window.scrollTo({ top: savedY, behavior: 'instant' });
      } else {
        setCurrentTab('categories');
        if (previousCategory) {
          setSelectedCategoryForView(previousCategory);
          const key = `category-${previousCategory}`;
          const savedY = scrollPositionsRef.current[key] || 0;
          window.scrollTo({ top: savedY, behavior: 'instant' });
        }
      }
    }
  };

  const handleBackToCategories = () => {
    setSelectedCategoryForView(null);
    setCurrentTab('categories');
    setSelectedProduct(null);
    window.history.pushState({ tab: 'categories', categoryId: null }, '', '#categories');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  
  // Coupon state
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [discountPercent, setDiscountPercent] = useState(0);

  const [toastMessage, setToastMessage] = useState(null);

  // Dynamic Featured Sections configuration matching the exact AdminPanel category order
  const homeSections = useMemo(() => {
    const hiddenSectionIds = new Set(['all', 'offers', 'mom-care', 'care-feeding']);
    return categories
      .filter((c) => c && c.id && !hiddenSectionIds.has(c.id))
      .map((cat, idx) => ({
        id: cat.id,
        title: cat.name || cat.id,
        storyName: cat.storyName || cat.name || '',
        tagline: cat.tagline || '',
        subtitle: cat.subtitle || '',
        bannerImage: ensureLocalStoreImage(
          cat.cardImage || cat.image || `/media/banners/card-${cat.id}.jpg`,
          `/media/banners/card-${cat.id}.jpg`
        ),
        categoryId: cat.id,
        filter: (p) => {
          if (cat.id === 'custom-embroidery') return p.hasCustomName || p.category === 'custom-embroidery';
          if (cat.id === 'baby-clothes') return p.category === 'baby-clothes' || p.category === 'mom-care';
          return p.category === cat.id;
        },
        autoScrollInterval: 3600 + (idx % 4) * 200
      }));
  }, [categories]);

  // Strictly dynamic stories: ONLY sections present below that contain at least one AVAILABLE item with a valid video!
  const activeStories = useMemo(() => {
    return homeSections
      .map((section) => {
        const sectionProducts = activeStoreProducts.filter(section.filter);
        const videoProducts = sectionProducts.filter(
          (p) => p.video && typeof p.video === 'string' && p.video.trim() !== ''
        );

        // Strict condition: If no item in this section has a video, DO NOT DISPLAY IT AT ALL!
        if (videoProducts.length === 0) return null;

        return {
          id: section.id,
          title: section.title, // Full section name for modal and actions
          tag: section.storyName || section.title, // Compact story name for circle to bring stories closer!
          subtitle: section.subtitle,
          image: section.bannerImage,
          categoryId: section.categoryId,
          actionText: `تسوقي قسم ${section.title}`,
          videoProducts: videoProducts,
          video: videoProducts[0].video,
          products: sectionProducts
        };
      })
      .filter(Boolean);
  }, [homeSections, activeStoreProducts]);

  // Sync with LocalStorage (v11)
  useEffect(() => {
    localStorage.setItem('angel_products_v11', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('angel_categories_v10', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem('angel_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('angel_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Admin Login / Logout handlers
  const handleAdminLoginSuccess = async (operatorUser = null, token = null) => {
    if (token) {
      api.setAuthToken(token);
    }
    if (operatorUser) {
      setCurrentUser(operatorUser);
      setIsAdminLoggedIn(true);
      sessionStorage.setItem('angel_admin_logged', 'true');
      const roleLabel = ROLE_PRESETS[operatorUser.role]?.label || operatorUser.role || 'مسؤول';
      showToast(`مرحباً بك يا ${operatorUser.name} (${roleLabel})! تم تسجيل الدخول بنجاح`);
      await syncAuthenticatedData(operatorUser);
    }
  };

  const handleAdminLogout = () => {
    api.clearAuthToken();
    setCurrentUser(null);
    setIsAdminLoggedIn(false);
    setOrders([]);
    setUsersList([]);
    sessionStorage.removeItem('angel_admin_logged');
    api.getReviews().then(r => { if (Array.isArray(r)) setReviewsList(r); }).catch(() => {});
    navigateTo('store');
    showToast('تم تسجيل الخروج وقفل لوحة التحكم بأمان');
  };

  // Customer & Staff Account handlers (Verified via Backend API)
  const handleUserLogin = async (identifier, password) => {
    try {
      const res = await api.login(identifier, password);
      if (!res || !res.success || !res.user) {
        return { success: false, message: 'بيانات الدخول غير صحيحة، يرجى التأكد من الجوال/البريد وكلمة المرور' };
      }

      if (res.token) {
        api.setAuthToken(res.token);
      }

      const loggedUser = res.user;
      const staff = Boolean(res.isStaff || checkIsStaff(loggedUser));
      setCurrentUser(loggedUser);
      setIsAdminLoggedIn(staff);
      if (staff) {
        sessionStorage.setItem('angel_admin_logged', 'true');
      } else {
        sessionStorage.removeItem('angel_admin_logged');
      }

      await syncAuthenticatedData(loggedUser);

      const hasPendingCheckout = pendingCheckout || sessionStorage.getItem('angel_pending_checkout') === 'true';
      if (hasPendingCheckout) {
        setPendingCheckout(false);
        sessionStorage.removeItem('angel_pending_checkout');
        navigateTo('store');
        setTimeout(() => {
          setIsCheckoutOpen(true);
          window.history.pushState({ modal: 'checkout' }, '', '#checkout');
          showToast(`مرحباً بعودتك يا ${loggedUser.name}! جاري نقلك لإتمام طلبك والدفع`);
        }, 200);
        return { success: true, role: loggedUser.role, isStaff: staff };
      }

      showToast(`مرحباً بعودتك يا ${loggedUser.name}! تم تسجيل الدخول بنجاح`);
      return { success: true, role: loggedUser.role, isStaff: staff };
    } catch (err) {
      return {
        success: false,
        message: err?.message || 'بيانات الدخول غير صحيحة، يرجى التأكد من الجوال/البريد وكلمة المرور'
      };
    }
  };

  const handleUserRegister = async (data) => {
    try {
      const res = await api.register({
        name: data.name.trim(),
        phone: data.phone.trim(),
        email: (data.email || '').trim().toLowerCase(),
        country: data.country || 'السعودية',
        city: data.city,
        district: (data.district || '').trim(),
        address: data.address.trim(),
        deliveryNotes: (data.deliveryNotes || '').trim(),
        password: data.password.trim(),
        otpCode: data.otpCode ? String(data.otpCode).trim() : undefined
      });

      if (!res || !res.success || !res.user) {
        return { success: false, message: res?.message || 'تعذر إنشاء الحساب حالياً' };
      }

      if (res.token) {
        api.setAuthToken(res.token);
      }

      const newUser = res.user;
      setCurrentUser(newUser);
      setIsAdminLoggedIn(false);

      const hasPendingCheckout = pendingCheckout || sessionStorage.getItem('angel_pending_checkout') === 'true';
      if (hasPendingCheckout) {
        setPendingCheckout(false);
        sessionStorage.removeItem('angel_pending_checkout');
        navigateTo('store');
        setTimeout(() => {
          setIsCheckoutOpen(true);
          window.history.pushState({ modal: 'checkout' }, '', '#checkout');
          showToast(`أهلاً بك يا ${newUser.name}! تم إنشاء حسابك وجاري نقلك لإتمام طلبك والدفع`);
        }, 200);
        return { success: true };
      }

      showToast(`أهلاً بك يا ${newUser.name}! تم إنشاء حسابك وحفظ موقعك بنجاح`);
      return { success: true };
    } catch (err) {
      return {
        success: false,
        message: err?.message || 'رقم الجوال أو البريد مسجل مسبقاً أو البيانات غير صالحة'
      };
    }
  };

  const handleSendEmailOtp = async (email, hpField = '') => {
    try {
      const res = await api.sendEmailOtp(email, hpField);
      return { success: true, message: res?.message || 'تم إرسال رمز التحقق إلى بريدك الإلكتروني' };
    } catch (err) {
      return { success: false, message: err?.message || 'تعذر إرسال رمز التحقق حالياً' };
    }
  };

  const handleGoogleLogin = async (credential) => {
    try {
      const res = await api.loginWithGoogle(credential);
      if (!res || !res.success || !res.user) {
        return { success: false, message: res?.message || 'تعذر تسجيل الدخول عبر Google' };
      }

      if (res.token) {
        api.setAuthToken(res.token);
      }

      const loggedUser = res.user;
      const staff = Boolean(res.isStaff || checkIsStaff(loggedUser));
      setCurrentUser(loggedUser);
      setIsAdminLoggedIn(staff);
      if (staff) {
        sessionStorage.setItem('angel_admin_logged', 'true');
      } else {
        sessionStorage.removeItem('angel_admin_logged');
      }

      await syncAuthenticatedData(loggedUser);

      const hasPendingCheckout = pendingCheckout || sessionStorage.getItem('angel_pending_checkout') === 'true';
      if (hasPendingCheckout) {
        setPendingCheckout(false);
        sessionStorage.removeItem('angel_pending_checkout');
        navigateTo('store');
        setTimeout(() => {
          setIsCheckoutOpen(true);
          window.history.pushState({ modal: 'checkout' }, '', '#checkout');
          showToast(`أهلاً بك يا ${loggedUser.name}! جاري نقلك لإتمام طلبك والدفع`);
        }, 200);
        return { success: true };
      }

      showToast(`أهلاً بك يا ${loggedUser.name}! تم الدخول عبر Google بنجاح`);
      return { success: true };
    } catch (err) {
      return { success: false, message: err?.message || 'فشل التحقق من حساب Google' };
    }
  };

  // User & Staff Management Handlers for Admin
  const handleAddUser = async (newUserData) => {
    const userRole = newUserData.role || 'customer';
    const basePreset = ROLE_PRESETS[userRole]?.permissions || EMPTY_PERMISSIONS;
    const finalUser = {
      ...newUserData,
      permissions: newUserData.permissions || basePreset
    };
    try {
      const created = await api.createUser(finalUser);
      setUsersList(prev => [created, ...prev]);
      showToast(`تمت إضافة المستخدم (${created.name}) بنجاح`);
    } catch (err) {
      showToast(err?.message || 'تعذر إضافة المستخدم');
    }
  };

  const handleUpdateUser = async (userId, updatedData) => {
    try {
      const updated = await api.updateUser(userId, updatedData);
      setUsersList(prev => prev.map(u => u.id === userId ? updated : u));
      if (currentUser && currentUser.id === userId) {
        setCurrentUser(updated);
      }
      showToast('تم حفظ وتحديث بيانات المستخدم بنجاح');
    } catch (err) {
      showToast(err?.message || 'تعذر تحديث بيانات المستخدم');
    }
  };

  const handleDeleteUser = async (userId) => {
    const userToDelete = usersList.find(u => u.id === userId);
    if (userToDelete?.role === 'admin' && usersList.filter(u => u.role === 'admin').length <= 1) {
      showToast('تحذير: لا يمكن حذف حساب المدير العام الأساسي للمتجر!');
      return;
    }
    try {
      await api.deleteUser(userId);
      setUsersList(prev => prev.filter(u => u.id !== userId));
      showToast('تم حذف حساب المستخدم بنجاح');
    } catch (err) {
      showToast(err?.message || 'تعذر حذف حساب المستخدم');
    }
  };

  const handleUpdateUserPermissions = async (userId, newPermissions, newRole) => {
    try {
      const updated = await api.updateUserPermissions(userId, newPermissions, newRole);
      setUsersList(prev => prev.map(u => (u.id === userId ? updated : u)));
      if (currentUser && currentUser.id === userId) {
        setCurrentUser(updated);
      }
      try {
        if (typeof BroadcastChannel !== 'undefined') {
          const bc = new BroadcastChannel('angel_realtime_channel');
          bc.postMessage({
            type: 'PERMISSIONS_UPDATED',
            payload: {
              userId,
              permissions: updated.permissions,
              role: updated.role
            }
          });
          bc.close();
        }
      } catch (e) {}
      showToast('تم تحديث وتثبيت صلاحيات المستخدم بنجاح في نفس اللحظة!');
    } catch (err) {
      showToast(err?.message || 'تعذر تحديث الصلاحيات');
    }
  };

  const handleUpdateProfile = async (updatedData) => {
    if (!currentUser) return;
    try {
      const res = await api.updateProfile({
        name: updatedData.name.trim(),
        phone: updatedData.phone.trim(),
        email: (updatedData.email || '').trim(),
        city: updatedData.city,
        address: updatedData.address.trim(),
        deliveryNotes: (updatedData.deliveryNotes || '').trim()
      });
      if (res?.user) {
        setCurrentUser(res.user);
      }
      showToast('تم حفظ وتحديث بيانات حسابك وموقع التوصيل بنجاح');
    } catch (err) {
      showToast(err?.message || 'تعذر حفظ البيانات حالياً');
    }
  };

  const handleUserLogout = () => {
    api.clearAuthToken();
    setCurrentUser(null);
    setIsAdminLoggedIn(false);
    setOrders([]);
    setUsersList([]);
    sessionStorage.removeItem('angel_admin_logged');
    api.getReviews().then(r => { if (Array.isArray(r)) setReviewsList(r); }).catch(() => {});
    showToast('تم تسجيل الخروج بنجاح');
  };

  // Review & Rating Handlers
  const handleAddReview = async (reviewData) => {
    const tempId = `REV-${Date.now()}`;
    const newRev = {
      ...reviewData,
      id: reviewData.id || tempId,
      createdAt: reviewData.createdAt || new Date().toISOString(),
      isVisible: false,
      status: 'pending'
    };
    setReviewsList(prev => [newRev, ...prev]);

    try {
      const created = await api.createReview(newRev);
      if (created && created.id) {
        setReviewsList(prev => prev.map(r => r.id === tempId ? created : r));
      }
    } catch (err) {
      console.warn('[API] Review stored locally in offline mode:', err.message);
    }
  };

  const handleToggleReviewVisibility = async (reviewId, newVisibility) => {
    try {
      const updated = await api.toggleReviewVisibility(reviewId, newVisibility);
      setReviewsList(prev => prev.map(r => (r.id === reviewId ? updated : r)));
    } catch (err) {
      showToast(err?.message || 'تعذر تحديث ظهور التعليق');
    }
  };

  const handleDeleteReview = async (reviewId) => {
    try {
      await api.deleteReview(reviewId);
      setReviewsList(prev => prev.filter(r => r.id !== reviewId));
    } catch (err) {
      showToast(err?.message || 'تعذر حذف التعليق');
    }
  };

  const openAccountView = () => {
    triggerSplash(380);
    const fromCartDrawer = window.history.state?.modal === 'cart-drawer';
    setIsCartOpen(false);
    setSelectedProduct(null);
    setCurrentTab('account');
    if (fromCartDrawer) {
      window.history.replaceState({ tab: 'account' }, '', '#account');
    } else {
      window.history.pushState({ tab: 'account' }, '', '#account');
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  // Cart operations
  const handleAddToCart = (product) => {
    if (!product || product.inStock === false) {
      showToast('عذراً، هذا المنتج غير متوفر بالمخزون حالياً');
      return;
    }
    const qty = product.quantity || 1;
    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex(
        (item) => item.id === product.id && 
                  item.selectedSize === product.selectedSize &&
                  item.selectedColor === product.selectedColor &&
                  item.customBabyName === product.customBabyName
      );
      if (existingIndex > -1) {
        const updated = [...prevCart];
        updated[existingIndex].quantity += qty;
        return updated;
      }
      return [...prevCart, { ...product, quantity: qty }];
    });
    showToast(`تمت إضافة "${product.name}" إلى السلة`);
  };

  const handleUpdateQuantity = (productId, newQuantity) => {
    if (newQuantity <= 0) {
      handleRemoveFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.id === productId ? { ...item, quantity: newQuantity } : item))
    );
  };

  const handleRemoveFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => item.id !== productId));
  };

  const handleCompleteOrder = async (order) => {
    try {
      const created = await api.createOrder(order);
      setOrders((prev) => [created, ...prev]);
    } catch (err) {
      setOrders((prev) => [order, ...prev]);
    }
    setCart([]);
    setAppliedCoupon(null);
    setDiscountPercent(0);
    showToast(`تم استلام وتأكيد طلبك بنجاح #${order.id}`);
  };

  // Wishlist toggle
  const handleToggleFavorite = (productId) => {
    if (wishlist.includes(productId)) {
      setWishlist((prev) => prev.filter((id) => id !== productId));
      showToast('تمت الإزالة من المفضلة');
    } else {
      setWishlist((prev) => [...prev, productId]);
      showToast('تمت الإضافة إلى قائمة المفضلة');
    }
  };

  // Coupons
  const handleApplyCoupon = (code, percent) => {
    setAppliedCoupon(code);
    setDiscountPercent(percent);
    showToast(`تم تفعيل كود الخصم ${code} بنجاح`);
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setDiscountPercent(0);
    showToast('تم إلغاء كود الخصم');
  };

  // Product CRUD
  const handleAddProduct = async (newProduct) => {
    try {
      const created = await api.createProduct(newProduct);
      setProducts((prev) => [created, ...prev]);
      showToast('تمت إضافة المنتج الجديد بنجاح إلى قاعدة البيانات');
    } catch (err) {
      showToast(err?.message || 'تعذر إضافة المنتج');
    }
  };

  const handleUpdateProduct = async (updatedProduct) => {
    try {
      const saved = await api.updateProduct(updatedProduct.id, updatedProduct);
      setProducts((prev) =>
        prev.map((p) => (p.id === updatedProduct.id ? (saved || updatedProduct) : p))
      );
      showToast('تم تحديث بيانات المنتج وصوره بنجاح');
    } catch (err) {
      showToast(err?.message || 'تعذر تحديث بيانات المنتج');
    }
  };

  const handleDeleteProduct = async (productId) => {
    try {
      await api.deleteProduct(productId);
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      showToast('تم حذف المنتج بنجاح من قاعدة البيانات.');
    } catch (err) {
      showToast(err?.message || 'تعذر حذف المنتج');
    }
  };

  // Category CRUD
  const handleAddCategory = async (newCat) => {
    try {
      const created = await api.createCategory(newCat);
      setCategories((prev) => [...prev, created]);
      showToast(`تمت إضافة صنف "${created.name}" الجديد بنجاح`);
    } catch (err) {
      showToast(err?.message || 'تعذر إضافة الصنف');
    }
  };

  const handleUpdateCategory = async (updatedCat) => {
    try {
      const saved = await api.updateCategory(updatedCat.id, updatedCat);
      setCategories((prev) =>
        prev.map((c) => (c.id === updatedCat.id ? (saved || updatedCat) : c))
      );
      showToast('تم تحديث اسم الصنف بنجاح!');
    } catch (err) {
      showToast(err?.message || 'تعذر تحديث الصنف');
    }
  };

  const handleDeleteCategory = async (catId) => {
    try {
      await api.deleteCategory(catId);
      setCategories((prev) => prev.filter((c) => c.id !== catId));
      showToast('تم حذف الصنف بنجاح.');
    } catch (err) {
      showToast(err?.message || 'تعذر حذف الصنف');
    }
  };

  const handleReorderCategories = async (orderedIds) => {
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) return;
    const prevSnapshot = categories;
    setCategories((prev) => {
      const allCat = prev.find((c) => c && c.id === 'all');
      const others = prev.filter((c) => c && c.id !== 'all');
      const byId = new Map(others.map((c) => [c.id, c]));
      const next = [];
      const seen = new Set();
      for (const id of orderedIds) {
        if (id && id !== 'all' && byId.has(id) && !seen.has(id)) {
          next.push(byId.get(id));
          seen.add(id);
        }
      }
      for (const c of others) {
        if (!seen.has(c.id)) next.push(c);
      }
      return allCat ? [allCat, ...next] : next;
    });
    try {
      const res = await api.reorderCategories(orderedIds);
      if (Array.isArray(res?.categories)) {
        setCategories(res.categories);
      }
      showToast('تم حفظ ترتيب الأقسام وتحديث الواجهة الرئيسية بنجاح');
    } catch (err) {
      setCategories(prevSnapshot);
      showToast(err?.message || 'تعذر حفظ ترتيب الأقسام');
    }
  };

  // Order status update & archival (orders are never deleted)
  const handleUpdateOrderStatus = async (orderId, newStatus, extra = {}) => {
    try {
      const updated = await api.updateOrderStatus(orderId, newStatus, extra);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? (updated || { ...o, status: newStatus, ...extra }) : o))
      );
      if (extra.shippingCost !== undefined) {
        showToast(`تمت الموافقة على الطلب #${orderId} وتحديد رسوم التوصيل (${extra.shippingCost} ر.س)`);
      } else if (extra.archive || newStatus === 'منتهية') {
        showToast(`تم إنهاء وأرشفة الطلب #${orderId} وترحيله إلى الأرشيف`);
      } else {
        showToast(`تم تحديث حالة الطلب #${orderId} إلى: ${updated?.status || newStatus}`);
      }
      return updated;
    } catch (err) {
      showToast(err?.message || 'تعذر تحديث حالة الطلب');
      return null;
    }
  };

  const handleArchiveOrder = async (orderId) => {
    try {
      const archived = await api.archiveOrder(orderId);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? (archived || { ...o, status: 'منتهية', isArchived: true, archivedAt: new Date().toISOString() })
            : o
        )
      );
      showToast(`تم إنهاء الطلب #${orderId} وأرشفته بنجاح`);
      return archived;
    } catch (err) {
      showToast(err?.message || 'تعذر أرشفة الطلب');
      return null;
    }
  };

  const handleSelectCategory = (catId) => {
    triggerSplash(380);
    setSelectedProduct(null);
    if (!catId || catId === 'all') {
      setSelectedCategoryForView(null);
      setCurrentTab('categories');
      window.history.pushState({ tab: 'categories', categoryId: null }, '', '#categories');
    } else {
      setSelectedCategoryForView(catId);
      setCurrentTab('categories');
      window.history.pushState({ tab: 'categories', categoryId: catId }, '', `#category-${catId}`);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  // Helper to normalize Arabic text (strips harakat, unifies alef/yaa/taa marbouta and hashtags)
  const normalizeArabic = (text) => {
    if (!text) return '';
    return text
      .toString()
      .toLowerCase()
      .replace(/[أإآ]/g, 'ا')
      .replace(/[ة]/g, 'ه')
      .replace(/[ى]/g, 'ي')
      .replace(/[ًٌٍَُِّْـ]/g, '')
      .replace(/[#]/g, '')
      .trim();
  };

  // Filter available storefront products by category, search term, or wishlist
  const filteredProducts = activeStoreProducts.filter((product) => {
    // When searching, search globally across ALL store products
    if (searchTerm.trim()) {
      const term = normalizeArabic(searchTerm);
      if (!term) return true;

      // 1. Search in product title
      const nameMatch = normalizeArabic(product.name).includes(term);
      // 2. Search in description
      const descMatch = normalizeArabic(product.description).includes(term);
      // 3. Search in category ID & category name
      const catObj = categories.find(c => c.id === product.category);
      const catMatch = normalizeArabic(product.category).includes(term) || (catObj && normalizeArabic(catObj.name).includes(term));
      // 4. Search in tags & hashtags
      const tagMatch = Array.isArray(product.tags) && product.tags.some(t => normalizeArabic(t).includes(term));
      // 5. Search in available sizes
      const sizeMatch = Array.isArray(product.availableSizes) && product.availableSizes.some(s => normalizeArabic(s).includes(term));
      // 6. Search in available colors
      const colorMatch = Array.isArray(product.availableColors) && product.availableColors.some(c => {
        const cName = typeof c === 'string' ? c : c.name;
        return normalizeArabic(cName).includes(term);
      });

      return nameMatch || descMatch || catMatch || tagMatch || sizeMatch || colorMatch;
    }

    if (activeCategory === 'wishlist') {
      return wishlist.includes(product.id);
    }
    if (activeCategory === 'offers') {
      return Boolean(product.originalPrice && product.originalPrice > product.price);
    }
    if (activeCategory === 'custom-embroidery') {
      return Boolean(product.hasCustomName || product.category === 'hospital-sets' || product.category === 'custom-embroidery');
    }
    if (activeCategory === 'strollers-cribs') {
      return Boolean(product.category === 'strollers-cribs' || product.category === 'moses-baskets');
    }
    if (activeCategory === 'play-mats') {
      return Boolean(product.category === 'play-mats' || product.category === 'swaddles');
    }
    if (activeCategory === 'baby-clothes') {
      return Boolean(product.category === 'baby-clothes' || product.category === 'heritage-clothes');
    }
    return activeCategory === 'all' || product.category === activeCategory;
  });

  const cartTotalCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  // If URL route is /admin or #admin
  if (currentRoute === 'admin') {
    if (!isAdminLoggedIn) {
      return (
        <AdminLoginPage
          onLoginSuccess={handleAdminLoginSuccess}
          onReturnToStore={() => navigateTo('store')}
          onGoToCustomerLogin={() => {
            navigateTo('store');
            openAccountView();
          }}
        />
      );
    }

    return (
      <div className="min-h-screen admin-themed bg-slate-50 text-slate-800 selection:bg-brand-500 selection:text-white">
        <ErrorBoundary onReset={() => window.location.reload()}>
          <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><div className="animate-spin rounded-full h-12 w-12 border-4 border-brand-300 border-t-brand-600"/></div>}>
          <AdminPanel
            products={products}
            onAddProduct={handleAddProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
            categories={categories}
            onAddCategory={handleAddCategory}
            onUpdateCategory={handleUpdateCategory}
            onDeleteCategory={handleDeleteCategory}
            onReorderCategories={handleReorderCategories}
            orders={orders}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onArchiveOrder={handleArchiveOrder}
            onLogout={handleAdminLogout}
            onReturnToStore={() => navigateTo('store')}
            storeSettings={storeSettings}
            onUpdateSettings={handleUpdateSettings}
            users={usersList}
            onAddUser={handleAddUser}
            onUpdateUser={handleUpdateUser}
            onDeleteUser={handleDeleteUser}
            onUpdateUserPermissions={handleUpdateUserPermissions}
            currentUser={currentUser}
            reviews={reviewsList}
            onToggleReviewVisibility={handleToggleReviewVisibility}
            onDeleteReview={handleDeleteReview}
            onAddReview={handleAddReview}
            onAuthProvidersUpdated={(prov) => {
              if (prov) {
                setAuthProviders({
                  emailOtpEnabled: Boolean(prov.emailOtpEnabled),
                  googleEnabled: Boolean(prov.googleEnabled),
                  googleClientId: prov.googleClientId || ''
                });
              }
            }}
          />
          </Suspense>
        </ErrorBoundary>
      </div>
    );
  }

  // Regular Storefront View
  return (
    <div 
      className="min-h-screen flex flex-col storefront-themed bg-[#FDF1F4] text-slate-800 relative w-full overflow-x-hidden selection:bg-brand-500 selection:text-white"
    >
      
      {/* Tefly Frhaty Style Splash Screen / Transition Screen with Store Logo */}
      <SplashTransition
        isVisible={isSplashLoading}
        logoUrl={storeSettings?.logoUrl || '/logo.png'}
        storeName={storeSettings?.storeName || 'شركة تجهيز المواليد'}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 left-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 border border-slate-800 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Header with Hamburger Menu */}
      <Header
        cartCount={cartTotalCount}
        wishlistCount={wishlist.length}
        onOpenCart={openCartView}
        onOpenWishlist={openWishlistView}
        onOpenStories={() => handleOpenStories(0)}
        onOpenMenu={handleOpenSideDrawer}
        searchTerm={searchTerm}
        setSearchTerm={(term) => {
          setSearchTerm(term);
          if (term.trim() && (currentTab !== 'home' || selectedProduct)) {
            setCurrentTab('home');
            setSelectedProduct(null);
          }
        }}
        isSearchOpen={isSearchOpen}
        setIsSearchOpen={setIsSearchOpen}
        isAdminLoggedIn={isAdminLoggedIn}
        isAdminView={false}
        setIsAdminView={() => navigateTo('admin')}
        onAdminLogout={handleAdminLogout}
        onLogoClick={navigateHome}
        storeSettings={storeSettings}
        currentUser={currentUser}
        onOpenAccount={openAccountView}
      />

      {/* Slide-over Side Drawer Menu */}
      <SideDrawer
        isOpen={isSideDrawerOpen}
        onClose={handleCloseSideDrawer}
        categories={categories}
        activeCategory={activeCategory}
        onSelectCategory={(catId) => {
          setSelectedProduct(null);
          handleSelectCategory(catId);
        }}
        onOpenWishlist={() => {
          handleCloseSideDrawer();
          openWishlistView();
        }}
        onOpenCart={() => {
          handleCloseSideDrawer();
          openCartView();
        }}
        wishlistCount={wishlist.length}
        cartCount={cartTotalCount}
        currentUser={currentUser}
        onOpenAccount={openAccountView}
        onNavigateHome={navigateHome}
        onOpenHelp={openHelpView}
      />

      <main className={`w-full flex-1 space-y-8 sm:space-y-12 pb-10 sm:pb-12 transition-all duration-300 ${
        currentTab === 'account' && !currentUser ? 'auth-themed' : ''
      } ${
        isSearchOpen ? 'pt-[150px] sm:pt-[172px]' : 'pt-[94px] sm:pt-[110px]'
      }`}>
        {currentTab === 'product' && selectedProduct ? (
          <ProductDetailView
            product={productsWithLiveRatings.find((p) => p.id === selectedProduct.id) || selectedProduct}
            onAddToCart={handleAddToCart}
            onDirectCheckout={handleDirectCheckout}
            isFavorite={wishlist.includes(selectedProduct.id)}
            onToggleFavorite={handleToggleFavorite}
            onSelectProduct={handleOpenProduct}
            allProducts={activeStoreProducts}
            categories={categories}
            onNavigateCategory={(catId) => {
              handleSelectCategory(catId);
              setSelectedProduct(null);
            }}
            onReturnHome={navigateHome}
            onGoBack={handleBackFromProduct}
            storeSettings={storeSettings}
            reviews={reviewsList}
            onAddReview={handleAddReview}
            currentUser={currentUser}
          />
        ) : currentTab === 'categories' ? (
          <CategoriesView
            categories={categories}
            products={activeStoreProducts}
            selectedCategoryId={selectedCategoryForView}
            onSelectCategory={(catId) => {
              handleSelectCategory(catId);
            }}
            onBackToCategories={handleBackToCategories}
            onAddToCart={handleAddToCart}
            cart={cart}
            onOpenQuickView={handleOpenProduct}
            wishlist={wishlist}
            onToggleFavorite={handleToggleFavorite}
          />
        ) : currentTab === 'cart' ? (
          <CartView
            cartItems={cart}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={handleRemoveFromCart}
            onProceedCheckout={handleOpenCheckout}
            onOpenProductDetails={(p) => handleOpenProduct(p)}
            discount={discountPercent}
            appliedCoupon={appliedCoupon}
            onApplyCoupon={handleApplyCoupon}
            onRemoveCoupon={handleRemoveCoupon}
            onReturnHome={navigateHome}
            storeSettings={storeSettings}
          />
        ) : currentTab === 'wishlist' ? (
          <WishlistView
            wishlist={wishlist}
            products={products}
            onAddToCart={handleAddToCart}
            onToggleFavorite={handleToggleFavorite}
            onOpenProductDetails={(p) => handleOpenProduct(p)}
            onReturnHome={navigateHome}
          />
        ) : currentTab === 'help' ? (
          <HelpView
            onReturnHome={navigateHome}
          />
        ) : currentTab === 'account' ? (
          <AccountView
            currentUser={currentUser}
            onLogin={handleUserLogin}
            onRegister={handleUserRegister}
            onSendEmailOtp={handleSendEmailOtp}
            onGoogleLogin={handleGoogleLogin}
            authProviders={authProviders}
            onUpdateProfile={handleUpdateProfile}
            onLogout={handleUserLogout}
            onNavigateHome={navigateHome}
            orders={orders}
            wishlist={wishlist}
            products={products}
            onOpenProduct={handleOpenProduct}
            onAddToCart={handleAddToCart}
            onGoToAdmin={() => navigateTo('admin')}
            isAdminLoggedIn={isAdminLoggedIn}
            storeSettings={storeSettings}
            isPendingCheckout={pendingCheckout || sessionStorage.getItem('angel_pending_checkout') === 'true'}
          />
        ) : (
          <>
            {/* Instagram-Style Story Reels Row: ONLY displays sections with video matching sections below */}
            {activeStories.length > 0 && (
              <div 
                className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 overflow-x-auto no-scrollbar scrollbar-none select-none scroll-smooth snap-x snap-mandatory"
                style={{ 
                  scrollbarWidth: 'none', 
                  msOverflowStyle: 'none',
                  WebkitOverflowScrolling: 'touch',
                  overscrollBehaviorX: 'contain'
                }}
              >
                <div className="flex items-center gap-2.5 sm:gap-4 justify-start sm:justify-center py-1">
                  {activeStories.map((story, idx) => (
                    <div 
                      key={story.id}
                      onClick={() => {
                        handleOpenStories(idx);
                      }}
                      className="flex flex-col items-center gap-1 cursor-pointer shrink-0 snap-start select-none touch-manipulation group w-16 sm:w-20"
                      title={`ستوري ${story.tag}`}
                    >
                      <div className="story-ring-outer w-14 h-14 sm:w-16 sm:h-16 rounded-full p-0.5 bg-gradient-to-tr from-[#DF7E93] via-rose-300 to-amber-200 shadow-xs shrink-0 group-hover:scale-105 transition-transform duration-300">
                        <div className="w-full h-full rounded-full overflow-hidden border-2 border-white bg-white pointer-events-none select-none">
                          <img 
                            src={story.image} 
                            alt={story.tag} 
                            className="w-full h-full object-cover pointer-events-none select-none" 
                            draggable="false"
                          />
                        </div>
                      </div>
                      <span className="story-ring-label text-[11px] font-bold text-slate-700 whitespace-nowrap text-center max-w-full truncate pointer-events-none select-none group-hover:text-[#DF7E93] transition-colors">
                        {story.tag}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* LIVE TOP SEARCH RESULTS (Appears instantly right below stories when searching) */}
            {searchTerm.trim() ? (
              <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-5 pt-2 animate-fadeIn">
                <div className="bg-white rounded-3xl p-5 sm:p-8 border border-pink-200 shadow-sm space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-pink-100 pb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-pink-100/80 flex items-center justify-center text-[#DF7E93] shrink-0">
                        <Search className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-base sm:text-xl font-black text-slate-900">
                          نتائج البحث عن: <span className="text-[#DF7E93]">"{searchTerm}"</span>
                        </h2>
                        <p className="text-xs text-slate-500 font-semibold mt-0.5">
                          تم العثور على {filteredProducts.length} منتج يطابق بحثك
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm('');
                        setIsSearchOpen(false);
                      }}
                      className="self-start sm:self-auto text-xs text-slate-700 hover:text-rose-600 bg-slate-100 hover:bg-rose-50 px-3.5 py-2 rounded-xl font-bold transition-all flex items-center gap-1.5 shadow-2xs"
                    >
                      <X className="w-4 h-4" />
                      <span>إلغاء ومسح البحث</span>
                    </button>
                  </div>

                  {filteredProducts.length === 0 ? (
                    <div className="py-14 text-center space-y-3">
                      <p className="text-base font-bold text-slate-800">
                        لم يتم العثور على أي منتج يطابق "{searchTerm}"
                      </p>
                      <p className="text-xs text-slate-500 max-w-md mx-auto">
                        جربي البحث بكلمات أخرى أو تصفحي الهاشتاجات الأكثر طلباً في المتجر:
                      </p>
                      <div className="flex flex-wrap justify-center gap-2 pt-2">
                        {['طقم استقبال', 'تطريز بالاسم', 'مهادات', 'سرير', 'مفارش', 'تفصيل ملكي'].map((sug) => (
                          <button
                            key={sug}
                            type="button"
                            onClick={() => setSearchTerm(sug)}
                            className="bg-pink-50 hover:bg-pink-100 text-[#DF7E93] text-xs font-bold px-3.5 py-1.5 rounded-full transition-all border border-pink-200"
                          >
                            #{sug}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 xs:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5">
                      {filteredProducts.map((product) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          onAddToCart={handleAddToCart}
                          isInCart={cart.some((item) => item.id === product.id)}
                          onOpenQuickView={handleOpenProduct}
                          isFavorite={wishlist.includes(product.id)}
                          onToggleFavorite={handleToggleFavorite}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </section>
            ) : (
              <>
                {/* Dynamic Multi-Slide Hero Carousel (Inspired by Tefly & Mini Baby) */}
                <HeroCarousel
                  onExploreClick={(catId) => handleSelectCategory(catId || 'all')}
                />

            {/* Store Sections: كل قسم له كرت بنر فاخر (الصورة المربعة الكبيرة + الاسم + الوصف) وشريط منتجات أفقي */}
            {homeSections.map((section, idx) => (
              <React.Fragment key={section.id}>
                <ProductSectionCarousel
                  title={section.title}
                  tagline={section.tagline}
                  subtitle={section.subtitle}
                  storyName={section.storyName}
                  image={section.bannerImage}
                  categoryId={section.categoryId}
                  onExploreCategory={handleSelectCategory}
                  products={activeStoreProducts.filter(section.filter)}
                  onAddToCart={handleAddToCart}
                  cart={cart}
                  onOpenQuickView={handleOpenProduct}
                  wishlist={wishlist}
                  onToggleFavorite={handleToggleFavorite}
                  autoScrollInterval={section.autoScrollInterval}
                />

                {/* Elegant Theme-Aware Single-Photo Split Brand Banner between section 4 and 5 */}
                {idx === 3 && (
                  <section className="w-full max-w-[1600px] mx-auto px-2 sm:px-4 md:px-6 lg:px-8 py-2">
                    <div className="storefront-lifestyle-banner relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-xs border">
                      <div className="storefront-banner-glow pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full blur-2xl" />
                      <div className="grid grid-cols-12 items-stretch min-h-[160px] sm:min-h-[195px]">
                        <div className="col-span-7 relative z-10 p-5 sm:p-8 flex flex-col justify-center gap-2 text-right">
                          <span className="lifestyle-badge text-[10px] sm:text-xs font-bold px-3 py-1 rounded-full shadow-2xs w-fit">
                            شركة تجهيز المواليد • الدمام
                          </span>
                          <h3 className="storefront-section-title text-base sm:text-2xl lg:text-[26px] font-black leading-snug">
                            أناقة التفاصيل تبدأ من أول غرزة... كل تفصيلة صُنعت بحب
                          </h3>
                          <p className="storefront-section-subtitle text-[11px] sm:text-sm leading-relaxed font-medium max-w-xl line-clamp-2">
                            أطقم استقبال مواليد بتطريز متقن، ديكورات استقبال بديل حجري وأسماء 3D، وسرائر وعربيات أطفال مع شحن لجميع مناطق المملكة ومدن الخليج.
                          </p>
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() => handleSelectCategory('all')}
                              className="lifestyle-cta-btn font-bold px-5 py-2 rounded-xl text-[11px] sm:text-xs shadow-xs transition-all active:scale-95 inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <span>تصفحي جميع المنتجات</span>
                              <ArrowLeft className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="col-span-5 relative overflow-hidden min-h-[160px] sm:min-h-[195px]">
                          <img
                            src="/media/banners/card-lifestyle.jpg"
                            alt="أطقم استقبال وتطريز المواليد - شركة تجهيز المواليد"
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                          <div className="storefront-banner-seam absolute inset-y-0 right-0 w-10 sm:w-16 pointer-events-none" />
                        </div>
                      </div>
                    </div>
                  </section>
                )}
              </React.Fragment>
            ))}
      </>
    )}

        {/* STORE SPECIALTIES SECTION */}
        <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4">
          <div className="text-center space-y-1 mb-6">
            <h3 className="text-base sm:text-lg font-bold text-slate-800">تخصصات شركة تجهيز المواليد</h3>
            <div className="w-12 h-0.5 bg-brand-500 rounded-full mx-auto" />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-12 opacity-85 hover:opacity-100 transition-all duration-500">
            <span className="text-base sm:text-xl font-black text-slate-700 tracking-wide">تطريز حسب الطلب</span>
            <span className="text-base sm:text-xl font-black text-slate-700 tracking-wide">ديكورات 3D ونحت</span>
            <span className="text-base sm:text-xl font-black text-slate-700 tracking-wide">سرائر نكستومي</span>
            <span className="text-base sm:text-xl font-black text-slate-700 tracking-wide">عربيات الطيّارة</span>
            <span className="text-base sm:text-xl font-black text-slate-700 tracking-wide">سلال موسى</span>
            <span className="text-base sm:text-xl font-black text-[#8F2338] tracking-wide">شركة تجهيز المواليد • الدمام</span>
          </div>
        </section>

        {/* Customer Testimonials & Reviews */}
        <Suspense fallback={null}>
        <Testimonials 
          customReviews={reviewsList} 
          onAddReview={handleAddReview}
          currentUser={currentUser}
          onOpenProduct={handleOpenProduct}
          allProducts={products}
          storeSettings={storeSettings}
        />
        </Suspense>
      </>
    )}
  </main>

      {/* Stories Modal */}
      <Suspense fallback={null}>
      <StoriesModal
        isOpen={isStoriesOpen}
        onClose={handleCloseStories}
        initialStoryIndex={selectedStoryIndex}
        stories={activeStories}
        onSelectCategory={handleSelectCategory}
        onOpenProduct={handleOpenProduct}
        storeSettings={storeSettings}
      />
      </Suspense>

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={handleCloseCartDrawer}
        cartItems={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveFromCart}
        onProceedCheckout={handleOpenCheckout}
        onOpenProductDetails={(item) => {
          handleCloseCartDrawer();
          handleOpenProduct(item);
        }}
        discount={discountPercent}
        appliedCoupon={appliedCoupon}
        onApplyCoupon={handleApplyCoupon}
        onRemoveCoupon={handleRemoveCoupon}
        storeSettings={storeSettings}
      />

      {/* Checkout Modal */}
      <Suspense fallback={null}>
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={handleCloseCheckout}
        cartItems={cart}
        discount={discountPercent}
        appliedCoupon={appliedCoupon}
        onCompleteOrder={handleCompleteOrder}
        storeSettings={storeSettings}
        currentUser={currentUser}
      />
      </Suspense>

      {/* Clean Footer */}
      <Footer storeSettings={storeSettings} />

    </div>
  );
}
