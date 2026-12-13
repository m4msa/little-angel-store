import React, { useState, useEffect } from 'react';
import { ArrowLeft, Sparkles } from 'lucide-react';

export default function HeroCarousel({ onExploreClick }) {
  const slides = [
    {
      id: 1,
      badge: 'شركة تجهيز المواليد • الدمام',
      title: 'لأن استقبال المولود حكاية من الحب والجمال',
      subtitle: 'أطقم استقبال وتطريز مواليد بتفاصيل أنيقة ولمسات فاخرة تزيّن أجمل لحظات استقبال صغيركم.',
      buttonText: 'تسوقي أطقم الاستقبال',
      image: '/media/banners/card-hospital-sets.jpg',
      category: 'hospital-sets'
    },
    {
      id: 2,
      badge: 'تفصيل وتطريز حسب الطلب • 3D ونحت',
      title: 'ديكورات مواليد ومداخل نحت وأسماء 3D',
      subtitle: 'ديكور زهري حسب الطلب ولون حسب الطلب، استقبال بديل حجري، مداخل نحت وتوزيعات خدمة فاخرة.',
      buttonText: 'اكتشفي التفصيل والديكورات',
      image: '/media/banners/card-custom-embroidery.jpg',
      category: 'custom-embroidery'
    },
    {
      id: 3,
      badge: 'شحن لجميع مناطق المملكة والخليج',
      title: 'سرائر نكستومي وسرائر خشبية وعربيات طيّارة',
      subtitle: 'سرير نكستومي بلمسات خشبية وناموسية مدمجة، عربيات أطفال بدوران 360 درجة، وجلاسات كهربائية.',
      buttonText: 'تصفحي السرائر والعربيات',
      image: '/media/banners/card-strollers-cribs.jpg',
      category: 'strollers-cribs'
    },
    {
      id: 4,
      badge: 'أناقة التفاصيل تبدأ من أول غرزة',
      title: 'بطانيات مواليد وسلال موسى مطرزة بالاسم',
      subtitle: 'تشكيلة مميزة من بطانيات التطريز برسومات المناطيد والغيوم مع إمكانية إضافة اسم المولود حسب الطلب.',
      buttonText: 'تصفحي البطانيات والمفارش',
      image: '/media/banners/card-play-mats.jpg',
      category: 'play-mats'
    }
  ];

  const [currentSlide, setCurrentSlide] = useState(0);
  const [dragStartX, setDragStartX] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (isDragging) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [slides.length, isDragging]);

  const handleDragStart = (clientX) => {
    setDragStartX(clientX);
    setIsDragging(true);
  };

  const handleDragEnd = (clientX) => {
    if (dragStartX === null || !isDragging) return;
    const diff = clientX - dragStartX;
    // Natural RTL swipe: dragging right (diff > 45) advances to next slide, dragging left (diff < -45) goes back
    if (diff > 45) {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    } else if (diff < -45) {
      setCurrentSlide((prev) => (prev > 0 ? prev - 1 : slides.length - 1));
    }
    setDragStartX(null);
    setIsDragging(false);
  };

  const slide = slides[currentSlide];

  return (
    <div className="storefront-hero relative w-full overflow-hidden pt-2 pb-2 select-none">
      <div className="w-full max-w-[1600px] mx-auto px-2 sm:px-4 md:px-6 lg:px-8">
        {/* Compact Half-Height Luxury Single-Photo Editorial Hero */}
        <div
          className="storefront-hero-card relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-xs hover:shadow-md transition-shadow border cursor-grab active:cursor-grabbing"
          onTouchStart={(e) => handleDragStart(e.touches[0].clientX)}
          onTouchEnd={(e) => handleDragEnd(e.changedTouches[0].clientX)}
          onMouseDown={(e) => handleDragStart(e.clientX)}
          onMouseUp={(e) => handleDragEnd(e.clientX)}
          onMouseLeave={() => {
            if (isDragging) {
              setIsDragging(false);
              setDragStartX(null);
            }
          }}
        >
          {/* Decorative Soft Ambient Glow */}
          <div className="storefront-banner-glow pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full blur-2xl" />

          <div className="grid grid-cols-12 items-stretch min-h-[126px] sm:min-h-[205px] lg:min-h-[235px]">
            {/* Right Editorial Copy Column (RTL Start) */}
            <div className="col-span-7 sm:col-span-7 lg:col-span-7 relative z-10 px-2.5 pt-2.5 pb-6 sm:p-6 sm:pb-8 lg:p-8 flex flex-col justify-center gap-1 sm:gap-2.5 text-right">
              <div className="hero-badge inline-flex items-center gap-1 sm:gap-1.5 w-fit bg-[#A32E45] text-white text-[8.5px] sm:text-xs font-bold px-2 sm:px-3 py-0.5 sm:py-1 rounded-full shadow-2xs">
                <Sparkles className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                <span className="truncate">{slide.badge}</span>
              </div>

              <h2 className="text-xs sm:text-xl lg:text-[28px] font-black text-slate-900 leading-snug tracking-tight line-clamp-2">
                {slide.title}
              </h2>

              <p className="text-[9.5px] sm:text-xs lg:text-sm text-slate-600 leading-snug sm:leading-relaxed max-w-xl font-medium line-clamp-2">
                {slide.subtitle}
              </p>

              <div className="pt-0.5 sm:pt-1 flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => onExploreClick(slide.category)}
                  className="hero-cta-btn bg-[#A32E45] hover:bg-[#8F2338] text-white font-bold text-[9.5px] sm:text-xs px-3 sm:px-5 py-1.5 sm:py-2.5 rounded-lg sm:rounded-xl shadow-xs inline-flex items-center gap-1 sm:gap-1.5 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
                >
                  <span>{slide.buttonText}</span>
                  <ArrowLeft className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </button>
              </div>
            </div>

            {/* Left Single-Photo Showcase Column (RTL End) */}
            <div className="col-span-5 sm:col-span-5 lg:col-span-5 relative overflow-hidden min-h-[126px] sm:min-h-[205px] lg:min-h-[235px]">
              <img
                key={slide.id}
                src={slide.image}
                alt={slide.title}
                className="absolute inset-0 w-full h-full object-cover transition-all duration-700 pointer-events-none select-none"
                draggable="false"
              />
              {/* Soft Feathered Seam Blending Photo into Luxury Card */}
              <div className="storefront-banner-seam absolute inset-y-0 right-0 w-10 sm:w-16 pointer-events-none select-none" />
            </div>
          </div>

          {/* Compact Pagination Indicators */}
          <div className="absolute bottom-0.5 sm:bottom-2 right-3 sm:right-6 z-20 flex items-center gap-1">
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentSlide(idx)}
                className="min-w-[22px] min-h-[22px] flex items-center justify-center p-0.5 rounded-full transition-transform active:scale-90 cursor-pointer"
                aria-label={`الانتقال إلى الشريحة ${idx + 1}`}
              >
                <span
                  className={`h-1.5 rounded-full transition-all duration-300 block ${
                    currentSlide === idx ? 'hero-dot-active w-6' : 'storefront-hero-dot-idle w-1.5'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
