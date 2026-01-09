'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [slogan, setSlogan] = useState({ en: 'Exchange what you have with what you need', ar: 'لنتبادل مانملك بما نحتاج' });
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

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast({
        title: t.common.error,
        description: t.auth.passwords_dont_match,
        variant: 'destructive',
      });
      return;
    }

    if (password.length < 6) {
      toast({
        title: t.common.error,
        description: 'Password must be at least 6 characters',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: password,
      });

      if (error) throw error;

      toast({
        title: t.common.success,
        description: t.auth.password_updated,
      });

      setTimeout(() => {
        router.push('/auth/login');
      }, 1500);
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
          <CardDescription className="text-gray-300">{t.auth.reset_password}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password" className="text-gray-200">{t.auth.new_password}</Label>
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
              <Label htmlFor="confirmPassword" className="text-gray-200">{t.auth.confirm_new_password}</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>

            <Button
              type="submit"
              className="w-full bg-[#0C032B] hover:bg-[#0C032B]/90 text-[#00B2BF]"
              disabled={loading}
            >
              {loading ? t.common.loading : t.auth.update_password}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
