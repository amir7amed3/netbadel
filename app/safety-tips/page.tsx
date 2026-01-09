'use client';

import { useLanguage } from '@/contexts/LanguageContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, AlertTriangle, CheckCircle, Users, Camera, MapPin, MessageSquare } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

export default function SafetyTipsPage() {
  const { language } = useLanguage();

  const safetyTips = {
    en: [
      {
        icon: Users,
        title: 'Meet in Public Places',
        description: 'Always arrange to meet in busy, well-lit public locations such as cafes, shopping malls, or community centers. Never meet at private residences.',
      },
      {
        icon: Camera,
        title: 'Verify Items First',
        description: 'Ask for multiple photos and videos of the item. Check for authenticity, condition, and any defects before committing to an exchange.',
      },
      {
        icon: AlertTriangle,
        title: 'Trust Your Instincts',
        description: 'If something feels wrong or too good to be true, trust your gut. It is okay to cancel or walk away from any exchange.',
      },
      {
        icon: MapPin,
        title: 'Share Your Location',
        description: 'Let a friend or family member know where you are going, who you are meeting, and when you expect to return.',
      },
      {
        icon: MessageSquare,
        title: 'Keep Communication on Platform',
        description: 'Use Netbadel messaging system to maintain a record of all conversations. Avoid sharing personal contact information too early.',
      },
      {
        icon: CheckCircle,
        title: 'Inspect Before Exchanging',
        description: 'Thoroughly inspect the item in person before completing the exchange. Check functionality, authenticity, and condition.',
      },
    ],
    ar: [
      {
        icon: Users,
        title: 'التقاء في أماكن عامة',
        description: 'اتفق دائمًا على اللقاء في أماكن عامة مزدحمة ومضاءة جيدًا مثل المقاهي أو مراكز التسوق أو المراكز المجتمعية. لا تلتقي في منازل خاصة أبدًا.',
      },
      {
        icon: Camera,
        title: 'تحقق من العناصر أولاً',
        description: 'اطلب صورًا ومقاطع فيديو متعددة للعنصر. تحقق من الأصالة والحالة وأي عيوب قبل الالتزام بالتبادل.',
      },
      {
        icon: AlertTriangle,
        title: 'ثق بحدسك',
        description: 'إذا شعرت بأن هناك شيئًا خاطئًا أو جيدًا بشكل لا يصدق، ثق بحدسك. لا بأس بإلغاء أو الانسحاب من أي عملية تبادل.',
      },
      {
        icon: MapPin,
        title: 'شارك موقعك',
        description: 'أخبر صديقًا أو أحد أفراد العائلة بالمكان الذي تذهب إليه، ومن تقابل، ومتى تتوقع العودة.',
      },
      {
        icon: MessageSquare,
        title: 'حافظ على التواصل عبر المنصة',
        description: 'استخدم نظام المراسلة في نتبادل للاحتفاظ بسجل لجميع المحادثات. تجنب مشاركة معلومات الاتصال الشخصية مبكرًا.',
      },
      {
        icon: CheckCircle,
        title: 'افحص قبل التبادل',
        description: 'افحص العنصر بدقة شخصيًا قبل إتمام التبادل. تحقق من الوظيفة والأصالة والحالة.',
      },
    ],
  };

  const warnings = {
    en: [
      'Never send money or items before meeting in person',
      'Do not share sensitive personal information',
      'Report suspicious behavior immediately',
      'Verify item ownership and authenticity',
    ],
    ar: [
      'لا ترسل أموالًا أو عناصر قبل اللقاء شخصيًا',
      'لا تشارك معلومات شخصية حساسة',
      'أبلغ عن السلوك المشبوه فورًا',
      'تحقق من ملكية العنصر وأصالته',
    ],
  };

  const tips = language === 'en' ? safetyTips.en : safetyTips.ar;
  const warningList = language === 'en' ? warnings.en : warnings.ar;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="container mx-auto px-4 py-12 max-w-6xl">
        <div className="text-center mb-12">
          <div className="flex items-center justify-center mb-4">
            <Shield className="h-12 w-12 text-green-500" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            {language === 'en' ? 'Swap Rules & Safety Tips' : 'قواعد التبادل ونصائح السلامة'}
          </h1>
          <p className="text-gray-600 text-lg">
            {language === 'en'
              ? 'Stay safe while exchanging items on Netbadel'
              : 'ابق آمنًا أثناء تبادل العناصر على نتبادل'
            }
          </p>
        </div>

        <Alert className="mb-8 border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            <strong className="font-bold">
              {language === 'en' ? 'Important Warnings:' : 'تحذيرات مهمة:'}
            </strong>
            <ul className="mt-2 space-y-1 list-disc list-inside">
              {warningList.map((warning, index) => (
                <li key={index}>{warning}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {tips.map((tip, index) => {
            const Icon = tip.icon;
            return (
              <Card key={index} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-r from-green-500 to-emerald-500">
                      <Icon className="h-6 w-6 text-white" />
                    </div>
                    <span className="text-lg">{tip.title}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700 leading-relaxed">{tip.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card className="bg-gradient-to-r from-blue-50 to-cyan-50 border-blue-200">
          <CardContent className="py-8">
            <div className="text-center">
              <h3 className="text-2xl font-bold text-gray-900 mb-4">
                {language === 'en' ? 'Remember' : 'تذكر'}
              </h3>
              <p className="text-gray-700 text-lg mb-4">
                {language === 'en'
                  ? 'Netbadel provides a platform to connect users, but we are not responsible for the exchanges. Your safety is your responsibility.'
                  : 'توفر نتبادل منصة لربط المستخدمين، ولكننا لسنا مسؤولين عن عمليات التبادل. سلامتك هي مسؤوليتك.'
                }
              </p>
              <p className="text-gray-600">
                {language === 'en'
                  ? 'If you encounter any issues, please report them immediately through the app.'
                  : 'إذا واجهت أي مشاكل، يرجى الإبلاغ عنها فورًا من خلال التطبيق.'
                }
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Footer />
    </div>
  );
}
