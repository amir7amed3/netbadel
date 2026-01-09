'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Mail, ArrowLeft, Globe } from 'lucide-react';
import Link from 'next/link';

export default function WelcomeDemoPage() {
  const [language, setLanguage] = useState<'en' | 'ar'>('en');
  const [showMessage, setShowMessage] = useState(false);

  const welcomeMessage = {
    subject_en: 'Welcome to Netbadel!',
    subject_ar: 'أهلاً بك في نتبادل!',
    body_en: `Welcome to Netbadel!

We're happy to have you with us.

For your safety, please meet people only in public places and never share sensitive personal information.

For exchanges involving high-value items or complex arrangements, we strongly recommend consulting a qualified lawyer to draft appropriate contracts and protect your interests.

We hope you enjoy safe and successful exchanges!`,
    body_ar: `مرحبًا بك في نتبادل!

يسعدنا انضمامك إلينا.

لأجل سلامتك، نرجو أن تكون مقابلاتك في أماكن عامة وألا تشارك أي معلومات شخصية حساسة.

بالنسبة للمقايضات التي تتضمن أشياء ذات قيمة عالية أو ترتيبات معقدة، نوصي بشدة باستشارة محامٍ مؤهل لصياغة العقود المناسبة وحماية مصالحك.

نتمنى لك تجربة تبادل ناجحة وآمنة!`,
  };

  const getSubject = () => language === 'ar' ? welcomeMessage.subject_ar : welcomeMessage.subject_en;
  const getBody = () => language === 'ar' ? welcomeMessage.body_ar : welcomeMessage.body_en;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Home
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
            >
              <Globe className="h-4 w-4 mr-2" />
              {language === 'en' ? 'العربية' : 'English'}
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">
            {language === 'en' ? 'Welcome Message Simulation' : 'محاكاة رسالة الترحيب'}
          </h1>
          <p className="text-gray-600">
            {language === 'en'
              ? 'This is how Demo User would receive a welcome message when joining Netbadel'
              : 'هكذا يستقبل المستخدم التجريبي رسالة الترحيب عند الانضمام إلى نتبادل'}
          </p>
        </div>

        <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <div className="bg-blue-100 rounded-full p-2">
              <Mail className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-blue-900 mb-1">
                {language === 'en' ? 'New User Scenario' : 'سيناريو المستخدم الجديد'}
              </h3>
              <p className="text-sm text-blue-800">
                {language === 'en'
                  ? 'Demo User (demo@netbadel.com) has just signed up for Netbadel. They receive an automated welcome message in their System Messages inbox.'
                  : 'المستخدم التجريبي (demo@netbadel.com) قد انضم للتو إلى نتبادل. يستقبل رسالة ترحيب تلقائية في صندوق الرسائل النظامية.'}
              </p>
            </div>
          </div>
        </div>

        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">
              {language === 'en' ? 'System Messages Inbox' : 'صندوق الرسائل النظامية'}
            </h2>
            <Badge className="bg-[#00B2BF]">
              {language === 'en' ? '1 New Message' : 'رسالة جديدة'}
            </Badge>
          </div>

          <Card
            className="cursor-pointer hover:shadow-md transition-shadow border-[#00B2BF] border-2"
            onClick={() => setShowMessage(true)}
          >
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-[#00B2BF]" />
                  <div>
                    <CardTitle className="text-lg">
                      {getSubject()}
                    </CardTitle>
                    <p className="text-sm text-gray-500 mt-1">
                      {language === 'en' ? 'From: Netbadel Team' : 'من: فريق نتبادل'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <Badge variant="secondary">
                    {language === 'en' ? 'Welcome' : 'ترحيب'}
                  </Badge>
                  <span className="text-xs text-gray-500">
                    {new Date().toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US')}
                  </span>
                </div>
              </div>
            </CardHeader>
          </Card>
        </div>

        <div className="bg-gray-100 rounded-lg p-6">
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <span className="text-2xl">👤</span>
            {language === 'en' ? 'Demo User Profile' : 'ملف المستخدم التجريبي'}
          </h3>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-gray-600">{language === 'en' ? 'Name:' : 'الاسم:'}</dt>
              <dd className="font-medium">Demo User</dd>
            </div>
            <div>
              <dt className="text-gray-600">{language === 'en' ? 'Email:' : 'البريد الإلكتروني:'}</dt>
              <dd className="font-medium">demo@netbadel.com</dd>
            </div>
            <div>
              <dt className="text-gray-600">{language === 'en' ? 'City:' : 'المدينة:'}</dt>
              <dd className="font-medium">Cairo</dd>
            </div>
            <div>
              <dt className="text-gray-600">{language === 'en' ? 'Join Date:' : 'تاريخ الانضمام:'}</dt>
              <dd className="font-medium">{new Date().toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US')}</dd>
            </div>
          </dl>
        </div>

        <Dialog open={showMessage} onOpenChange={setShowMessage}>
          <DialogContent className="max-w-2xl" dir={language === 'ar' ? 'rtl' : 'ltr'}>
            <DialogHeader>
              <DialogTitle>{getSubject()}</DialogTitle>
              <DialogDescription>
                {language === 'en' ? 'From: Netbadel Team' : 'من: فريق نتبادل'} •{' '}
                {new Date().toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US')}
              </DialogDescription>
            </DialogHeader>

            <div className="py-4">
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">
                {getBody()}
              </pre>
            </div>

            <DialogFooter>
              <Button onClick={() => setShowMessage(false)} className="bg-[#00B2BF] hover:bg-[#00B2BF]/90">
                {language === 'en' ? 'Close' : 'إغلاق'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
