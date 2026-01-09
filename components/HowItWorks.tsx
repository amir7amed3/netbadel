'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/lib/supabase';
import { useLanguage } from '@/contexts/LanguageContext';
import * as Icons from 'lucide-react';

interface HowItWorksStep {
  id: string;
  step_number: number;
  icon_name: string;
  title_en: string;
  title_ar: string;
  caption_en: string;
  caption_ar: string;
  is_active: boolean;
}

const DEMO_STEPS: HowItWorksStep[] = [
  {
    id: 'demo-step-1',
    step_number: 1,
    icon_name: 'Upload',
    title_en: 'Add Your Item',
    title_ar: 'أضف ممتلكاتك',
    caption_en: 'Upload your item with details and photos.',
    caption_ar: 'حمّل ممتلكاتك مع التفاصيل والصور.',
    is_active: true,
  },
  {
    id: 'demo-step-2',
    step_number: 2,
    icon_name: 'Target',
    title_en: 'Set What You Want',
    title_ar: 'حدد ما تريده',
    caption_en: 'Choose what you want to exchange for.',
    caption_ar: 'اختر ما ترغب في استبداله.',
    is_active: true,
  },
  {
    id: 'demo-step-3',
    step_number: 3,
    icon_name: 'Search',
    title_en: 'Find a Match',
    title_ar: 'اعثر على التبادل',
    caption_en: 'See matching users and listings.',
    caption_ar: 'شاهد المستخدمين والعروض المطابقة.',
    is_active: true,
  },
  {
    id: 'demo-step-4',
    step_number: 4,
    icon_name: 'RefreshCw',
    title_en: 'Click "Netbadel"',
    title_ar: 'اضغط "نتبادل"',
    caption_en: 'Send your exchange request instantly.',
    caption_ar: 'أرسل طلب التبادل فورًا.',
    is_active: true,
  },
  {
    id: 'demo-step-5',
    step_number: 5,
    icon_name: 'MessageCircle',
    title_en: 'Connect & Exchange',
    title_ar: 'تواصل وتبادل',
    caption_en: 'Chat and finalize your deal directly.',
    caption_ar: 'تحدث وأكمل التبادل مباشرة.',
    is_active: true,
  },
];

export function HowItWorks() {
  const { language } = useLanguage();
  const [steps, setSteps] = useState<HowItWorksStep[]>(DEMO_STEPS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSteps();
  }, []);

  const fetchSteps = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('how_it_works')
        .select('*')
        .eq('is_active', true)
        .order('step_number', { ascending: true });

      if (error) throw error;

      if (data && data.length > 0) {
        setSteps(data);
      } else {
        setSteps(DEMO_STEPS);
      }
    } catch (error) {
      console.error('Error fetching steps:', error);
      setSteps(DEMO_STEPS);
    } finally {
      setLoading(false);
    }
  };

  const getIcon = (iconName: string) => {
    const Icon = (Icons as any)[iconName] || Icons.Circle;
    return <Icon className="h-12 w-12 text-[#00B2BF]" />;
  };

  if (loading) {
    return (
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Loading...
            </h2>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 bg-gradient-to-b from-white to-[#E6F9FA]">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            {language === 'en' ? 'How It Works' : 'كيف يعمل'}
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            {language === 'en'
              ? 'Get started with Netbadel in 5 simple steps'
              : 'ابدأ مع نتبادل في 5 خطوات بسيطة'
            }
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          {steps.map((step) => (
            <Card
              key={step.id}
              className="relative overflow-hidden hover:shadow-xl transition-all duration-300 border-2 hover:border-[#66D9E0]"
            >
              <CardContent className="p-6">
                <div className="absolute top-4 right-4">
                  <Badge variant="default" className="bg-gradient-to-r from-[#00B2BF] to-[#00B2BF] text-white font-bold text-lg w-10 h-10 rounded-full flex items-center justify-center">
                    {step.step_number}
                  </Badge>
                </div>

                <div className="flex flex-col items-center text-center space-y-4 pt-8">
                  <div className="p-4 bg-[#CCF3F5] rounded-full">
                    {getIcon(step.icon_name)}
                  </div>

                  <div className="space-y-3 w-full">
                    <div>
                      <h3 className="font-bold text-lg text-gray-900 mb-1">
                        {language === 'en' ? step.title_en : step.title_ar}
                      </h3>
                      <h3 className="font-semibold text-sm text-[#00B2BF] mb-2" dir="rtl">
                        {language === 'en' ? step.title_ar : step.title_en}
                      </h3>
                    </div>

                    <div>
                      <p className="text-sm text-gray-600 leading-relaxed">
                        {language === 'en' ? step.caption_en : step.caption_ar}
                      </p>
                      <p
                        className="text-xs text-gray-500 leading-relaxed mt-2"
                        dir={language === 'en' ? 'rtl' : 'ltr'}
                      >
                        {language === 'en' ? step.caption_ar : step.caption_en}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="text-center mt-12">
          <p className="text-sm text-gray-500">
            {language === 'en'
              ? "It's that simple! Start exchanging today."
              : 'الأمر بهذه البساطة! ابدأ التبادل اليوم.'
            }
          </p>
        </div>
      </div>
    </section>
  );
}
