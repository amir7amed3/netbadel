'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useToast } from '@/hooks/use-toast';
import { Chrome } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [slogan, setSlogan] = useState({ en: 'Exchange what you have with what you need', ar: 'لنتبادل مانملك بما نحتاج' });
  const { signInWithEmail, signInWithGoogle } = useAuth();
  const { t, language } = useLanguage();
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    const fetchSlogan = async () => {
      try {
        const { data } = await supabase
          .from('app_settings')
          .select('setting_key, setting_value')
          .in('setting_key', ['slogan_en', 'slogan_ar']);

        if (data && data.length > 0) {
          const slogans: any = {};
          data.forEach((item: any) => {
            if (item.setting_key === 'slogan_en') slogans.en = item.setting_value;
            if (item.setting_key === 'slogan_ar') slogans.ar = item.setting_value;
          });
          setSlogan(prev => ({ ...prev, ...slogans }));
        }
      } catch (error) {
        console.error('Failed to fetch slogan:', error);
      }
    };

    fetchSlogan();
  }, []);

  // Check for OAuth callback errors
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get('error');

    if (error) {
      console.error('Auth error from callback:', error);
      toast({
        title: t.common.error,
        description: error,
        variant: 'destructive',
        duration: 10000, // Show for 10 seconds
      });

      // Clean up URL after a delay so user can see it
      setTimeout(() => {
        window.history.replaceState({}, '', '/auth/login');
      }, 500);
    }
  }, [toast, t.common.error]);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await signInWithEmail(email, password);
      router.push('/explore');
    } catch (error: any) {
      toast({
        title: t.common.error,
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      console.log('=== GOOGLE OAUTH DEBUG START ===');
      console.log('Current URL:', window.location.href);
      console.log('Origin:', window.location.origin);
      console.log('Supabase URL:', process.env.NEXT_PUBLIC_SUPABASE_URL);
      console.log('Starting Google OAuth...');

      await signInWithGoogle();

      console.log('OAuth initiated - waiting for redirect...');
      console.log('=== GOOGLE OAUTH DEBUG END ===');
      // If we reach here without redirect, something is wrong
    } catch (error: any) {
      console.error('=== GOOGLE OAUTH ERROR ===');
      console.error('Error:', error);
      console.error('Error message:', error.message);
      console.error('Error details:', JSON.stringify(error, null, 2));

      toast({
        title: t.common.error,
        description: error.message || 'Failed to initiate Google sign-in',
        variant: 'destructive',
        duration: 10000,
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#E6F9FA] to-[#E6F9FA] flex items-center justify-center p-4">
      <LanguageToggle />

      <Card className="w-full max-w-md !bg-[#0C032B] border-[#0C032B]">
        <CardHeader className="text-center">
          <div className="mb-2 flex justify-center">
            <img
              src="/type_face_logo.png"
              alt={t.app_name}
              className="h-12 w-auto"
            />
          </div>
          <p className="text-sm text-gray-400 mb-3" dir={language === 'ar' ? 'rtl' : 'ltr'}>
            {language === 'ar' ? slogan.ar : slogan.en}
          </p>
          <CardDescription className="text-gray-300">{t.auth.login}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <Button
            variant="outline"
            className="w-full"
            onClick={handleGoogleLogin}
          >
            <Chrome className="mr-2 h-4 w-4" />
            {t.auth.continue_with_google}
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">{t.auth.or}</span>
            </div>
          </div>

          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-gray-200">{t.auth.email}</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-gray-200">{t.auth.password}</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => router.push('/auth/forgot-password')}
                  className="text-sm text-[#00B2BF] hover:underline"
                >
                  {t.auth.forgot_password}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full bg-[#0C032B] hover:bg-[#0C032B]/90 text-[#00B2BF]"
              disabled={loading}
            >
              {loading ? t.common.loading : t.auth.login}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="flex justify-center">
          <p className="text-sm text-gray-300">
            {t.auth.dont_have_account}{' '}
            <button
              onClick={() => router.push('/auth/signup')}
              className="text-[#00B2BF] hover:underline font-medium"
            >
              {t.auth.signup}
            </button>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
