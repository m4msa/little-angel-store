import React from 'react';
import { Banknote, Building2, CreditCard } from 'lucide-react';

/**
 * Crisp, device-independent SVG logos for Saudi & international payment methods.
 * Supports optional custom logoUrl uploaded by the Admin.
 */
export default function PaymentMethodLogo({ methodId, logoUrl = '', size = 'md' }) {
  const sizeClass = size === 'sm' ? 'h-5' : 'h-6';

  if (logoUrl && typeof logoUrl === 'string' && logoUrl.trim()) {
    return (
      <img
        src={logoUrl}
        alt={methodId || 'payment'}
        className={`${sizeClass} max-w-[68px] object-contain rounded shrink-0`}
      />
    );
  }

  switch (methodId) {
    case 'cod':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-black shrink-0">
          <Banknote className="w-3.5 h-3.5" />
          <span>عند الاستلام</span>
        </span>
      );

    case 'apple-pay':
      return (
        <span
          className={`inline-flex items-center justify-center gap-1 px-2 rounded-md bg-slate-950 text-white border border-slate-800 ${sizeClass} shrink-0`}
          dir="ltr"
          aria-label="Apple Pay"
        >
          <svg viewBox="0 0 24 28" className="w-3 h-3.5 fill-current" aria-hidden="true">
            <path d="M19.66 14.85c-.03-2.92 2.38-4.33 2.49-4.4-1.36-1.99-3.47-2.26-4.22-2.29-1.78-.18-3.5 1.06-4.41 1.06-.92 0-2.32-1.04-3.82-1.01-1.95.03-3.77 1.15-4.78 2.91-2.06 3.57-.53 8.85 1.46 11.75.98 1.41 2.14 2.99 3.66 2.93 1.48-.06 2.04-.95 3.82-.95 1.77 0 2.28.95 3.83.92 1.59-.03 2.59-1.43 3.55-2.85 1.13-1.63 1.59-3.22 1.61-3.3-.04-.02-3.16-1.22-3.19-4.77zM16.77 6.26c.81-.99 1.36-2.35 1.21-3.72-1.17.05-2.61.78-3.45 1.76-.75.86-1.41 2.26-1.23 3.59 1.31.1 2.66-.66 3.47-1.63z" />
          </svg>
          <span className="text-[11px] font-bold tracking-tight leading-none">Pay</span>
        </span>
      );

    case 'mada':
      return (
        <span
          className={`inline-flex items-center gap-1 px-2 rounded-md bg-white border border-slate-200 ${sizeClass} shrink-0`}
          dir="ltr"
          aria-label="mada"
        >
          <svg viewBox="0 0 20 14" className="w-4 h-3 shrink-0" aria-hidden="true">
            <rect x="0" y="1" width="10" height="4.5" rx="1.2" fill="#00A651" />
            <rect x="0" y="8" width="10" height="4.5" rx="1.2" fill="#0095DA" />
            <rect x="11.5" y="1" width="8.5" height="11.5" rx="1.2" fill="#005587" />
          </svg>
          <span className="text-[11px] font-black tracking-tight text-slate-800 leading-none">mada</span>
        </span>
      );

    case 'tabby':
      return (
        <span
          className={`inline-flex items-center justify-center px-2.5 rounded-md ${sizeClass} shrink-0`}
          style={{ backgroundColor: '#3BFFC0', color: '#111827' }}
          dir="ltr"
          aria-label="tabby"
        >
          <span className="text-[11px] font-black tracking-tight leading-none lowercase">tabby</span>
        </span>
      );

    case 'tamara':
      return (
        <span
          className={`inline-flex items-center justify-center px-2.5 rounded-md text-white ${sizeClass} shrink-0`}
          style={{ background: 'linear-gradient(135deg, #FF9A62 0%, #E056B1 55%, #6366F1 100%)' }}
          dir="ltr"
          aria-label="tamara"
        >
          <span className="text-[11px] font-black tracking-tight leading-none lowercase">tamara</span>
        </span>
      );

    case 'stc-pay':
      return (
        <span
          className={`inline-flex items-center justify-center gap-0.5 px-2 rounded-md ${sizeClass} shrink-0`}
          style={{ backgroundColor: '#4F008C' }}
          dir="ltr"
          aria-label="stc pay"
        >
          <span className="text-[11px] font-black text-white leading-none lowercase">stc</span>
          <span className="text-[10px] font-extrabold leading-none lowercase" style={{ color: '#FF375E' }}>pay</span>
        </span>
      );

    case 'visa':
      return (
        <span
          className={`inline-flex items-center gap-1 px-1.5 rounded-md bg-white border border-slate-200 ${sizeClass} shrink-0`}
          dir="ltr"
          aria-label="Visa Mastercard"
        >
          <span className="text-[10px] font-black italic tracking-tighter text-[#1A1F71] leading-none">VISA</span>
          <svg viewBox="0 0 22 14" className="w-4.5 h-3 shrink-0" aria-hidden="true">
            <circle cx="8" cy="7" r="5.5" fill="#EB001B" />
            <circle cx="14" cy="7" r="5.5" fill="#F79E1B" fillOpacity="0.88" />
          </svg>
        </span>
      );

    case 'bank-transfer':
      return (
        <span className={`inline-flex items-center gap-1 px-2 rounded-md bg-sky-50 border border-sky-200 text-sky-800 text-[10px] font-black ${sizeClass} shrink-0`}>
          <Building2 className="w-3.5 h-3.5" />
          <span>تحويل بنكي</span>
        </span>
      );

    case 'urpay':
      return (
        <span
          className={`inline-flex items-center justify-center px-2 rounded-md text-white ${sizeClass} shrink-0`}
          style={{ backgroundColor: '#0052CC' }}
          dir="ltr"
          aria-label="urpay"
        >
          <span className="text-[11px] font-black tracking-tight leading-none lowercase">urpay</span>
        </span>
      );

    case 'mispay':
      return (
        <span
          className={`inline-flex items-center justify-center px-2 rounded-md text-white ${sizeClass} shrink-0`}
          style={{ background: 'linear-gradient(135deg, #0EA5E9 0%, #4F46E5 100%)' }}
          dir="ltr"
          aria-label="MISpay"
        >
          <span className="text-[10px] font-black tracking-tight leading-none">MISpay</span>
        </span>
      );

    case 'barq':
      return (
        <span
          className={`inline-flex items-center justify-center px-2 rounded-md ${sizeClass} shrink-0`}
          style={{ backgroundColor: '#0F172A', color: '#38BDF8' }}
          dir="ltr"
          aria-label="barq"
        >
          <span className="text-[11px] font-black tracking-tight leading-none lowercase">barq⚡</span>
        </span>
      );

    case 'tiqmo':
      return (
        <span
          className={`inline-flex items-center justify-center px-2 rounded-md text-white ${sizeClass} shrink-0`}
          style={{ backgroundColor: '#6D28D9' }}
          dir="ltr"
          aria-label="tiqmo"
        >
          <span className="text-[11px] font-black tracking-tight leading-none lowercase">tiqmo</span>
        </span>
      );

    default:
      return (
        <span className={`inline-flex items-center justify-center px-1.5 rounded-md bg-slate-100 border border-slate-200 text-slate-600 ${sizeClass} shrink-0`}>
          <CreditCard className="w-3.5 h-3.5" />
        </span>
      );
  }
}
