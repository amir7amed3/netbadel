'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from '@/components/ui/card';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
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
    setLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });

      if (error) {
        console.error('Password reset error:', error);
        throw error;
      }

      setEmailSent(true);
      toast({
        title: t.common.success,
        description: language === 'en'
          ? 'Password reset link has been sent to your email. Please check your inbox and spam folder.'
          : 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني. يرجى التحقق من صندوق الوارد ومجلد الرسائل غير المرغوب فيها.',
      });
    } catch (error: any) {
      const errorMessage = error.message.includes('SMTP')
        ? language === 'en'
          ? 'Email service is not configured. Please contact support or check AUTH_CONFIGURATION_GUIDE.md'
          : 'خدمة البريد الإلكتروني غير مهيأة. يرجى الاتصال بالدعم'
        : error.message;

      toast({
        title: t.common.error,
        description: errorMessage,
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
          {!emailSent ? (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-gray-200">{t.auth.email}</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder={t.auth.email}
                />
              </div>

              <Button
                type="submit"
                className="w-full bg-[#0C032B] hover:bg-[#0C032B]/90 text-[#00B2BF]"
                disabled={loading}
              >
                {loading ? t.common.loading : t.auth.send_reset_link}
              </Button>
            </form>
          ) : (
            <div className="text-center py-4">
              <p className="text-gray-300 mb-4" dir={language === 'ar' ? 'rtl' : 'ltr'}>
                {t.auth.reset_link_sent}
              </p>
              <Button
                onClick={() => router.push('/auth/login')}
                variant="outline"
                className="w-full"
              >
                {t.auth.back_to_login}
              </Button>
            </div>
          )}
        </CardContent>

        <CardFooter className="flex justify-center">
          <button
            onClick={() => router.push('/auth/login')}
            className="text-sm text-[#00B2BF] hover:underline flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            {t.auth.back_to_login}
          </button>
        </CardFooter>
      </Card>
    </div>
  );
}
