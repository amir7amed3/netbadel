'use client';

import Link from 'next/link';
import { useLanguage } from '@/contexts/LanguageContext';

export function Footer() {
  const { language } = useLanguage();

  return (
    <footer className="bg-gray-900 text-gray-300 py-8 mt-auto">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-center md:text-left">
            <p className="text-sm">
              {language === 'en'
                ? '© 2024 Netbadel. All rights reserved.'
                : '© 2024 نتبادل. جميع الحقوق محفوظة.'
              }
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-6 text-sm">
            <Link
              href="/terms"
              className="hover:text-[#33CCD6] transition-colors"
            >
              {language === 'en' ? 'Terms & Conditions' : 'الشروط والأحكام'}
            </Link>
            <Link
              href="/safety-tips"
              className="hover:text-[#33CCD6] transition-colors"
            >
              {language === 'en' ? 'Safety Tips' : 'نصائح الأمان'}
            </Link>
            <Link
              href="/advertise"
              className="hover:text-[#33CCD6] transition-colors"
            >
              {language === 'en' ? 'Advertise with Us' : 'أعلن معانا'}
            </Link>
            <a
              href="mailto:info@netbadelapp.com"
              className="hover:text-[#33CCD6] transition-colors"
            >
              {language === 'en' ? 'Contact Us' : 'اتصل بنا'}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
