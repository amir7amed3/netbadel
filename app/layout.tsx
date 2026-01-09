'use client';

import './globals.css';
import { Poppins } from 'next/font/google';
import { AuthProvider } from '@/contexts/AuthContext';
import { DemoProvider } from '@/contexts/DemoContext';
import { LanguageProvider, useLanguage } from '@/contexts/LanguageContext';
import { SimulationProvider } from '@/contexts/SimulationContext';
import { Toaster } from '@/components/ui/toaster';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { useEffect } from 'react';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
});

function LayoutContent({ children }: { children: React.ReactNode }) {
  const { language } = useLanguage();

  useEffect(() => {
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [language]);

  return <>{children}</>;
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={poppins.className}>
        <LanguageProvider>
          <AuthProvider>
            <DemoProvider>
              <SimulationProvider>
                <LayoutContent>{children}</LayoutContent>
                <Toaster />
                <Sonner />
              </SimulationProvider>
            </DemoProvider>
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
