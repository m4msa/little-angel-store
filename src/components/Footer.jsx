import React from 'react';
import { Phone, Mail, MapPin, Instagram, ShieldCheck, MessageCircle, Youtube, Facebook, Twitter, Video, Ghost } from 'lucide-react';
import { sanitizeUrl } from '../utils/security';

export default function Footer({ storeSettings }) {
  const storeName = storeSettings?.storeName || 'شركة تجهيز المواليد';
  const logoUrl = sanitizeUrl(storeSettings?.logoUrl, '/logo.png') || '/logo.png';
  const description = storeSettings?.storeDescription || 'نوفر أرقى مستلزمات المواليد والأمهات بأعلى جودة وعناية لملاككِ الصغير.';

  const displayPhone = String(storeSettings?.displayPhoneNumber || '').trim();
  const whatsappNum = String(storeSettings?.whatsappNumber || '').replace(/[^0-9]/g, '');
  const contactEmail = String(storeSettings?.contactEmail || '').trim();
  const storeLocation = String(storeSettings?.storeLocation || '').trim();
  const trustBadgeText = String(storeSettings?.footerTrustBadgeText || '').trim();
  const taxNumber = String(storeSettings?.taxNumber || '').trim();
  const commercialRegister = String(storeSettings?.commercialRegister || '').trim();
  const showImportantLinks = Boolean(storeSettings?.showFooterImportantLinks);
  const showPaymentMethods = Boolean(storeSettings?.showFooterPaymentMethods);

  const socialItems = [
    whatsappNum && {
      key: 'whatsapp',
      label: 'واتساب',
      href: `https://wa.me/${whatsappNum}`,
      icon: MessageCircle
    },
    contactEmail && {
      key: 'email',
      label: 'البريد الإلكتروني',
      href: `mailto:${contactEmail}`,
      icon: Mail,
      sameTab: true
    },
    sanitizeUrl(storeSettings?.instagramUrl, '') && {
      key: 'instagram',
      label: 'إنستغرام',
      href: sanitizeUrl(storeSettings?.instagramUrl, ''),
      icon: Instagram
    },
    sanitizeUrl(storeSettings?.tiktokUrl, '') && {
      key: 'tiktok',
      label: 'تيك توك',
      href: sanitizeUrl(storeSettings?.tiktokUrl, ''),
      icon: Video
    },
    sanitizeUrl(storeSettings?.snapchatUrl, '') && {
      key: 'snapchat',
      label: 'سناب شات',
      href: sanitizeUrl(storeSettings?.snapchatUrl, ''),
      icon: Ghost
    },
    sanitizeUrl(storeSettings?.twitterUrl, '') && {
      key: 'twitter',
      label: 'تويتر / X',
      href: sanitizeUrl(storeSettings?.twitterUrl, ''),
      icon: Twitter
    },
    sanitizeUrl(storeSettings?.facebookUrl, '') && {
      key: 'facebook',
      label: 'فيسبوك',
      href: sanitizeUrl(storeSettings?.facebookUrl, ''),
      icon: Facebook
    },
    sanitizeUrl(storeSettings?.youtubeUrl, '') && {
      key: 'youtube',
      label: 'يوتيوب',
      href: sanitizeUrl(storeSettings?.youtubeUrl, ''),
      icon: Youtube
    }
  ].filter(Boolean);

  const hasCustomerCare = Boolean(displayPhone || contactEmail || storeLocation || socialItems.length > 0);
  const hasPaymentsOrLegal = Boolean(showPaymentMethods || taxNumber || commercialRegister);

  return (
    <footer className="storefront-footer bg-[#FCECEF]/90 text-slate-700 pt-12 pb-28 sm:pb-32 mt-16 border-t border-pink-200/80 w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Col 1: Brand Info */}
          <div className="space-y-4 text-right">
            <img
              src={logoUrl}
              alt={storeName}
              width="160"
              height="64"
              className="h-16 w-auto object-contain drop-shadow-2xs"
            />
            {description && (
              <p className="text-xs text-slate-700 leading-relaxed font-medium">
                {description}
              </p>
            )}
            {trustBadgeText && (
              <div className="flex items-center gap-2 pt-1 text-[11px] text-slate-700 bg-white/90 p-2.5 rounded-2xl border border-pink-200 shadow-2xs font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{trustBadgeText}</span>
              </div>
            )}
          </div>

          {/* Col 2: Important Links (Optional) */}
          {showImportantLinks && (
            <div className="space-y-3 text-right">
              <h3 className="text-sm font-bold text-slate-900 border-b border-pink-200/80 pb-2">روابط مهمة</h3>
              <ul className="space-y-2 text-xs text-slate-700 font-medium">
                <li><a href="#top" className="hover:text-brand-700 transition-colors">من نحن</a></li>
                <li><a href="#top" className="hover:text-brand-700 transition-colors">سياسة الخصوصية</a></li>
                <li><a href="#top" className="hover:text-brand-700 transition-colors">الدفع والتوصيل</a></li>
                <li><a href="#top" className="hover:text-brand-700 transition-colors">الاستبدال والاسترجاع</a></li>
              </ul>
            </div>
          )}

          {/* Col 3: Customer Care & Social (Dynamic - only shown if admin entered data) */}
          {hasCustomerCare && (
            <div className="space-y-3 text-right">
              <h3 className="text-sm font-bold text-slate-900 border-b border-pink-200/80 pb-2">خدمة العملاء والتواصل</h3>
              {(displayPhone || contactEmail || storeLocation) && (
                <ul className="space-y-2.5 text-xs text-slate-700 font-medium">
                  {displayPhone && (
                    <li className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-brand-700 shrink-0" />
                      {whatsappNum ? (
                        <a href={`https://wa.me/${whatsappNum}`} target="_blank" rel="noopener noreferrer" dir="ltr" className="hover:text-brand-700 transition-colors font-bold">
                          {displayPhone}
                        </a>
                      ) : (
                        <span dir="ltr" className="font-bold">{displayPhone}</span>
                      )}
                    </li>
                  )}
                  {contactEmail && (
                    <li className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-brand-700 shrink-0" />
                      <a href={`mailto:${contactEmail}`} className="hover:text-brand-700 transition-colors truncate font-semibold">
                        {contactEmail}
                      </a>
                    </li>
                  )}
                  {storeLocation && (
                    <li className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-brand-700 shrink-0" />
                      <span>{storeLocation}</span>
                    </li>
                  )}
                </ul>
              )}

              {socialItems.length > 0 && (
                <div className="pt-1">
                  <p className="text-[11px] font-bold text-slate-700 mb-2">تابعونا على:</p>
                  <div className="flex flex-wrap items-center gap-2">
                    {socialItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <a
                          key={item.key}
                          href={item.href}
                          target={item.sameTab ? undefined : '_blank'}
                          rel={item.sameTab ? undefined : 'noopener noreferrer'}
                          className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-full bg-white border border-pink-200 hover:border-brand-500 text-slate-700 hover:text-brand-700 transition-colors shadow-2xs text-[11px] font-bold"
                          title={item.label}
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span>{item.label}</span>
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Col 4: Payments & Legal (Optional) */}
          {hasPaymentsOrLegal && (
            <div className="space-y-3 text-right">
              <h3 className="text-sm font-bold text-slate-900 border-b border-pink-200/80 pb-2">طرق الدفع والتوثيق</h3>
              {showPaymentMethods && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className="bg-white border border-slate-300 text-slate-900 font-bold px-2.5 py-1 rounded-xl text-[11px] shadow-2xs">مدى mada</span>
                  <span className="bg-white border border-slate-300 text-slate-900 font-bold px-2.5 py-1 rounded-xl text-[11px] shadow-2xs">Apple Pay</span>
                  <span className="bg-white border border-slate-300 text-slate-900 font-bold px-2.5 py-1 rounded-xl text-[11px] shadow-2xs">Visa</span>
                  <span className="bg-white border border-slate-300 text-slate-900 font-bold px-2.5 py-1 rounded-xl text-[11px] shadow-2xs">Mastercard</span>
                  <span className="bg-white border border-slate-300 text-pink-700 font-bold px-2.5 py-1 rounded-xl text-[11px] shadow-2xs">تابي Tabby</span>
                  <span className="bg-white border border-slate-300 text-amber-800 font-bold px-2.5 py-1 rounded-xl text-[11px] shadow-2xs">تمارا Tamara</span>
                  <span className="bg-white border border-slate-300 text-purple-700 font-bold px-2.5 py-1 rounded-xl text-[11px] shadow-2xs">stc pay</span>
                </div>
              )}
              {(taxNumber || commercialRegister) && (
                <div className="pt-1 text-[11px] text-slate-700 space-y-1 font-mono font-bold">
                  {taxNumber && <p>الرقم الضريبي: {taxNumber}</p>}
                  {commercialRegister && <p>السجل التجاري: {commercialRegister}</p>}
                </div>
              )}
            </div>
          )}
        </div>

        <div
          className="theme-exempt border-t border-pink-200/80 pt-6 flex flex-col items-center text-center gap-2.5"
          style={{ color: 'var(--store-footer-signature-text, #0F172A)' }}
        >
          <p className="text-sm sm:text-base font-extrabold leading-relaxed">
            جميع الحقوق محفوظة لصالح شركة{' '}
            <span
              className="font-black tracking-wider"
              style={{ color: 'var(--store-footer-signature-accent, #BE185D)' }}
            >
              A.M.A
            </span>{' '}
            البرمجية 2026
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-5 text-xs sm:text-sm font-semibold">
            <span className="inline-flex items-center gap-1.5 tracking-wide" dir="ltr">
              <Phone
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: 'var(--store-footer-signature-accent, #BE185D)' }}
              />
              <span>+967 775302137</span>
            </span>
            <span className="hidden sm:inline opacity-50">•</span>
            <span className="inline-flex items-center gap-1.5 tracking-wide" dir="ltr">
              <Mail
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: 'var(--store-footer-signature-accent, #BE185D)' }}
              />
              <span>msaawadi2016@gmail.com</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
