'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useDemo } from '@/contexts/DemoContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { LanguageToggle } from '@/components/LanguageToggle';
import { HowItWorks } from '@/components/HowItWorks';
import { Footer } from '@/components/Footer';
import { supabase } from '@/lib/supabase';
import { RefreshCw } from 'lucide-react';

export default function Home() {
  const { user, profile, loading } = useAuth();
  const { isDemoMode, demoAds } = useDemo();
  const { t, language } = useLanguage();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      if (!profile) {
        router.push('/profile-setup');
      } else if (profile.full_name && profile.city) {
        router.push('/explore');
      } else {
        router.push('/profile-setup');
      }
    }
  }, [user, profile, loading, router]);


  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0C032B]">
      <LanguageToggle />

      <div className="container mx-auto px-4 py-16 flex flex-col items-center justify-center text-center">
        <div className="mb-8">
          <img
            src="/type_face_logo.png"
            alt={t.app_name}
            className="w-64 h-auto mx-auto mb-4"
          />
          <p className="text-xl text-gray-200 max-w-md mx-auto">
            {t.tagline}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-16">
          <Button
            size="lg"
            className="bg-[#0C032B] hover:bg-[#0C032B]/90 text-[#00B2BF] px-8 py-6 text-lg"
            onClick={() => router.push('/auth/signup')}
          >
            {t.auth.signup}
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="border-[#00B2BF] text-[#00B2BF] hover:bg-[#00B2BF] hover:text-white px-8 py-6 text-lg"
            onClick={() => router.push('/auth/login')}
          >
            {t.auth.login}
          </Button>
        </div>
      </div>

      <HowItWorks />

      <div className="py-16 bg-white">
        <div className="container mx-auto px-4 text-center">
          <h3 className="text-2xl font-bold text-gray-900 mb-8">
            {language === 'en' ? 'Ready to start exchanging?' : 'مستعد لبدء التبادل؟'}
          </h3>
          <Button
            size="lg"
            className="bg-[#0C032B] hover:bg-[#0C032B]/90 text-[#00B2BF] px-12 py-6 text-lg"
            onClick={() => router.push('/explore')}
          >
            {language === 'en' ? 'Explore Now' : 'استكشف الآن'}
          </Button>
        </div>
      </div>

      <Footer />
    </div>
  );
}
