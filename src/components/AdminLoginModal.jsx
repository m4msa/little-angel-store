import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Lock, Mail, KeyRound, AlertCircle, ShieldCheck, Eye, EyeOff, ShieldAlert, ArrowRight } from 'lucide-react';
import { sanitizeString } from '../utils/security';
import api from '../services/api';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 30;

export default function AdminLoginModal({
  isOpen = false,
  onClose = () => {},
  onLoginSuccess = () => {}
}) {
  if (!isOpen) return null;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Rate limiting / Lockout state
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutRemaining, setLockoutRemaining] = useState(0);

  const lockoutIntervalRef = useRef(null);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && typeof onClose === 'function') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (lockoutIntervalRef.current) clearInterval(lockoutIntervalRef.current);
    };
  }, [onClose]);

  // Lockout timer
  useEffect(() => {
    if (lockoutRemaining > 0) {
      lockoutIntervalRef.current = setInterval(() => {
        setLockoutRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(lockoutIntervalRef.current);
            setFailedAttempts(0);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (lockoutIntervalRef.current) clearInterval(lockoutIntervalRef.current);
    };
  }, [lockoutRemaining]);

  const registerFailedAttempt = () => {
    const nextAttempts = failedAttempts + 1;
    setFailedAttempts(nextAttempts);
    setPassword('');

    if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
      setLockoutRemaining(LOCKOUT_SECONDS);
      setError(`تم تجاوز الحد الأقصى للمحاولات الخاطئة! تم القفل مؤقتاً لمدة ${LOCKOUT_SECONDS} ثانية.`);
    } else {
      const attemptsLeft = MAX_FAILED_ATTEMPTS - nextAttempts;
      setError(`بيانات الدخول غير صحيحة! تأكد من البريد وكلمة المرور (المحاولات المتبقية: ${attemptsLeft}).`);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (lockoutRemaining > 0) {
      setError(`تم تجميد محاولات الدخول مؤقتاً لحماية الحساب. يرجى الانتظار ${lockoutRemaining} ثانية.`);
      return;
    }

    const cleanEmail = sanitizeString(email, 100).toLowerCase();
    const cleanPass = sanitizeString(password, 100);

    if (!cleanEmail || !cleanPass) {
      setError('يرجى إدخال البريد الإلكتروني وكلمة المرور.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await api.login(cleanEmail, cleanPass);
      setIsLoading(false);

      if (!res || !res.success || !res.user) {
        registerFailedAttempt();
        return;
      }

      if (!res.isStaff) {
        setError('هذا الحساب لا يملك صلاحية الدخول إلى لوحة الإدارة.');
        return;
      }

      if (res.token) {
        api.setAuthToken(res.token);
      }

      setFailedAttempts(0);
      if (typeof onLoginSuccess === 'function') {
        onLoginSuccess(res.user, res.token);
      }
      if (typeof onClose === 'function') {
        onClose();
      }
    } catch (err) {
      setIsLoading(false);
      if (err?.status === 429) {
        setError(err.message || 'محاولات تسجيل دخول كثيرة، يرجى الانتظار قليلاً.');
      } else if (err?.status === 401) {
        registerFailedAttempt();
      } else {
        setError('تعذر الاتصال بخادم المصادقة.');
      }
    }
  };

  const isLockedOut = lockoutRemaining > 0;

  const loginPage = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
      className="fixed inset-0 z-[9995] bg-slate-50 overflow-y-auto flex flex-col"
    >
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-6 py-3.5 shadow-2xs shrink-0">
        <div className="max-w-xl mx-auto flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black transition-all cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>رجوع للمتجر</span>
          </button>
          <h3 className="text-sm sm:text-base font-black text-slate-900">بوابة إدارة المتجر</h3>
        </div>
      </header>

      <div className="flex-1 w-full max-w-md mx-auto px-4 py-8 sm:py-14">
        <div className="bg-white rounded-3xl shadow-xs border border-slate-200/80 overflow-hidden">

        <div className="p-6 sm:p-8 space-y-6">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-900 text-brand-400 flex items-center justify-center shadow-lg shadow-slate-200">
              <Lock className="w-7 h-7 text-brand-400" />
            </div>
            <h3 id="admin-modal-title" className="text-xl font-black text-slate-900">
              بوابة إدارة المتجر
            </h3>
            <p className="text-xs text-slate-500">
              تسجيل الدخول مخصص فقط لإدارة شركة تجهيز المواليد
            </p>
          </div>

          {/* Lockout alert */}
          {isLockedOut && (
            <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3.5 flex items-center gap-2.5 text-amber-900 text-xs font-bold animate-pulse">
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <p>تم تجميد المحاولات مؤقتاً لأسباب أمنية.</p>
                <p className="text-[11px] text-amber-700 font-mono mt-0.5">
                  الوقت المتبقي: {lockoutRemaining} ثانية
                </p>
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Field */}
            <div className="space-y-1.5">
              <label htmlFor="modal-admin-email" className="block text-xs font-bold text-slate-700">
                البريد الإلكتروني أو الجوال
              </label>
              <div className="relative">
                <input
                  id="modal-admin-email"
                  type="text"
                  required
                  disabled={isLoading || isLockedOut}
                  dir="ltr"
                  autoComplete="username"
                  maxLength={100}
                  placeholder="admin@littleangel.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-brand-500 focus:bg-white rounded-xl py-2.5 pl-10 pr-3 text-xs outline-none transition-all text-left disabled:opacity-60 disabled:cursor-not-allowed"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <label htmlFor="modal-admin-pass" className="block text-xs font-bold text-slate-700">
                كلمة المرور
              </label>
              <div className="relative">
                <input
                  id="modal-admin-pass"
                  type={showPassword ? 'text' : 'password'}
                  required
                  disabled={isLoading || isLockedOut}
                  dir="ltr"
                  autoComplete="current-password"
                  maxLength={64}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-brand-500 focus:bg-white rounded-xl py-2.5 pl-10 pr-10 text-xs outline-none transition-all text-left font-mono disabled:opacity-60 disabled:cursor-not-allowed"
                />
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 p-0.5 focus:outline-none"
                  title={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Error banner */}
            {error && !isLockedOut && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex items-center gap-2 text-rose-600 text-xs font-bold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={isLoading || isLockedOut}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-black py-3 rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 text-xs active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <span>جاري التحقق من الهوية...</span>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-brand-400" />
                  <span>دخول لوحة التحكم</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(loginPage, document.body) : loginPage;
}
