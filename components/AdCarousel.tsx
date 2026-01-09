'use client';

import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Ad {
  id: string;
  image_url: string;
  image_mobile?: string;
  image_small?: string;
  image_medium?: string;
  image_large?: string;
  link_url: string;
  display_order: number;
}

interface AdCarouselProps {
  ads: Ad[];
  autoSlideInterval?: number;
}

export function AdCarousel({ ads, autoSlideInterval = 3000 }: AdCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    if (ads.length === 0 || isHovered) return;

    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % ads.length);
    }, autoSlideInterval);

    return () => clearInterval(interval);
  }, [ads.length, autoSlideInterval, isHovered]);

  if (ads.length === 0) {
    return null;
  }

  const goToNext = () => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % ads.length);
  };

  const goToPrevious = () => {
    setCurrentIndex((prevIndex) => (prevIndex - 1 + ads.length) % ads.length);
  };

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
  };

  const getResponsiveImage = (ad: Ad) => {
    return ad.image_large || ad.image_medium || ad.image_small || ad.image_mobile || ad.image_url;
  };

  return (
    <div
      className="relative w-full overflow-hidden rounded-lg bg-gray-100 group"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="relative h-40 sm:h-48 md:h-56 lg:h-64">
        {ads.map((ad, index) => (
          <a
            key={ad.id}
            href={ad.link_url}
            target="_blank"
            rel="noopener noreferrer"
            className={`absolute inset-0 transition-opacity duration-500 ${
              index === currentIndex ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            <picture>
              {ad.image_mobile && (
                <source
                  media="(max-width: 639px)"
                  srcSet={ad.image_mobile}
                />
              )}
              {ad.image_small && (
                <source
                  media="(min-width: 640px) and (max-width: 767px)"
                  srcSet={ad.image_small}
                />
              )}
              {ad.image_medium && (
                <source
                  media="(min-width: 768px) and (max-width: 1023px)"
                  srcSet={ad.image_medium}
                />
              )}
              {ad.image_large && (
                <source
                  media="(min-width: 1024px)"
                  srcSet={ad.image_large}
                />
              )}
              <img
                src={getResponsiveImage(ad)}
                alt="Advertisement"
                className="w-full h-full object-cover"
              />
            </picture>
          </a>
        ))}

        {ads.length > 1 && (
          <>
            <Button
              variant="ghost"
              size="icon"
              className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity md:h-10 md:w-10"
              onClick={(e) => {
                e.preventDefault();
                goToPrevious();
              }}
            >
              <ChevronLeft className="h-4 w-4 md:h-5 md:w-5" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity md:h-10 md:w-10"
              onClick={(e) => {
                e.preventDefault();
                goToNext();
              }}
            >
              <ChevronRight className="h-4 w-4 md:h-5 md:w-5" />
            </Button>
          </>
        )}
      </div>

      {ads.length > 1 && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-2">
          {ads.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={`w-2 h-2 rounded-full transition-all ${
                index === currentIndex
                  ? 'bg-white w-6'
                  : 'bg-white/50 hover:bg-white/75'
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
