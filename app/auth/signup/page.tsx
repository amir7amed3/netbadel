'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useToast } from '@/hooks/use-toast';
import { Chrome } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function SignupPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [slogan, setSlogan] = useState({ en: 'Exchange what you have with what you need', ar: 'لنتبادل مانملك بما نحتاج' });
  const { signUpWithEmail, signInWithGoogle } = useAuth();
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
      toast({
        title: t.common.error,
        description: error,
        variant: 'destructive',
      });

      // Clean up URL
      window.history.replaceState({}, '', '/auth/signup');
    }
  }, [toast, t.common.error]);

  const handleEmailSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast({
        title: t.common.error,
        description: t.auth.passwords_dont_match,
        variant: 'destructive',
      });
      return;
    }

    if (!acceptedTerms) {
      toast({
        title: t.common.error,
        description: language === 'en'
          ? 'You must accept the Terms & Conditions to continue'
          : 'يجب عليك قبول الشروط والأحكام للمتابعة',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      await signUpWithEmail(email, password);
      router.push('/profile-setup');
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

  const handleGoogleSignup = async () => {
    try {
      console.log('handleGoogleSignup: Starting Google OAuth...');
      await signInWithGoogle();
      console.log('handleGoogleSignup: OAuth initiated successfully');
      // If we reach here without redirect, something is wrong
    } catch (error: any) {
      console.error('handleGoogleSignup: Error caught:', error);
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
          <CardDescription className="text-gray-300">{t.auth.signup}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <Button
            variant="outline"
            className="w-full"
            onClick={handleGoogleSignup}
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

          <form onSubmit={handleEmailSignup} className="space-y-4">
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
                minLength={6}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-gray-200">{t.auth.confirm_password}</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>

            <div className="flex items-start space-x-2">
              <Checkbox
                id="terms"
                checked={acceptedTerms}
                onCheckedChange={(checked) => setAcceptedTerms(checked as boolean)}
                className="mt-1"
              />
              <label
                htmlFor="terms"
                className="text-sm text-gray-200 leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                {language === 'en' ? (
                  <>
                    I agree to the{' '}
                    <Link href="/terms" className="text-[#00B2BF] hover:underline font-medium">
                      Terms & Conditions
                    </Link>
                  </>
                ) : (
                  <>
                    أوافق على{' '}
                    <Link href="/terms" className="text-[#00B2BF] hover:underline font-medium">
                      الشروط والأحكام
                    </Link>
                  </>
                )}
              </label>
            </div>

            <Button
              type="submit"
              className="w-full bg-[#0C032B] hover:bg-[#0C032B]/90 text-[#00B2BF]"
              disabled={loading}
            >
              {loading ? t.common.loading : t.auth.signup}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="flex justify-center">
          <p className="text-sm text-gray-300">
            {t.auth.already_have_account}{' '}
            <button
              onClick={() => router.push('/auth/login')}
              className="text-[#00B2BF] hover:underline font-medium"
            >
              {t.auth.login}
            </button>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}