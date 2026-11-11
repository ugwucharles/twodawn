import { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

function normalizeImgUrl(img) {
  if (!img) return '';
  if (typeof img !== 'string') return '';
  if (img.startsWith('http://') || img.startsWith('https://') || img.startsWith('data:') || img.startsWith('/')) {
    return img;
  }
  return `/storage/${img}`;
}

function ImageCarousel({ images, autoRotate = false, interval = 6000 }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef(null);
  const touchEndX = useRef(null);

  // Parse gallery if it's a string
  let parsedImages = images;
  if (typeof images === 'string') {
    try {
      parsedImages = JSON.parse(images);
    } catch {
      parsedImages = [images];
    }
  }

  const allImages = (Array.isArray(parsedImages) ? parsedImages : [parsedImages])
    .filter(Boolean)
    .map(normalizeImgUrl);

  if (!allImages || allImages.length === 0) {
    return null;
  }

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % allImages.length);
  };

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev - 1 + allImages.length) % allImages.length);
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null || touchEndX.current === null) return;
    const distance = touchStartX.current - touchEndX.current;
    const minSwipeDistance = 45; // 45px swipe threshold
    if (distance > minSwipeDistance) {
      // Swiped left -> next
      nextSlide();
    } else if (distance < -minSwipeDistance) {
      // Swiped right -> prev
      prevSlide();
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  // Auto-rotation
  useEffect(() => {
    if (!autoRotate || isPaused || allImages.length <= 1) return;

    const intervalId = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % allImages.length);
    }, interval);

    return () => clearInterval(intervalId);
  }, [autoRotate, isPaused, allImages.length, interval]);

  return (
    <div 
      className="relative w-full h-full select-none touch-pan-y"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Main Image */}
      <img
        src={allImages[currentIndex]}
        alt={`Flyer ${currentIndex + 1}`}
        className="w-full h-full object-cover rounded-2xl transition-all duration-300"
      />

      {/* Navigation Arrows - Always usable, high contrast */}
      {allImages.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); prevSlide(); }}
            className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 active:scale-95 text-white p-2.5 rounded-full transition-all backdrop-blur-sm border border-white/20 shadow-lg z-10"
            aria-label="Previous flyer"
          >
            <ChevronLeft size={22} />
          </button>

          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); nextSlide(); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 active:scale-95 text-white p-2.5 rounded-full transition-all backdrop-blur-sm border border-white/20 shadow-lg z-10"
            aria-label="Next flyer"
          >
            <ChevronRight size={22} />
          </button>
        </>
      )}

      {/* Dots Indicator */}
      {allImages.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 z-10 bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
          {allImages.map((_, index) => (
            <button
              type="button"
              key={index}
              onClick={(e) => { e.stopPropagation(); setCurrentIndex(index); }}
              className={`h-2 rounded-full transition-all ${
                index === currentIndex ? 'bg-orange-500 w-6' : 'bg-white/50 hover:bg-white/80 w-2'
              }`}
              aria-label={`Go to flyer ${index + 1}`}
            />
          ))}
        </div>
      )}

      {/* Slide Badge */}
      {allImages.length > 1 && (
        <div className="absolute top-4 right-4 bg-black/70 backdrop-blur-md text-white text-xs font-bold px-3 py-1 rounded-full border border-white/10 z-10">
          {currentIndex + 1} / {allImages.length}
        </div>
      )}
    </div>
  );
}

export default ImageCarousel;
