'use client';

import { useState, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/lib/supabase';
import { FileText, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface TermsSection {
  id: string;
  section_number: number;
  title_en: string;
  title_ar: string;
  content_en: string;
  content_ar: string;
  is_active: boolean;
}

const DEMO_SECTIONS: TermsSection[] = [
  {
    id: 'demo-1',
    section_number: 1,
    title_en: 'Purpose of Netbadel',
    title_ar: 'الغرض من نتبادل',
    content_en: 'Netbadel is a digital platform that connects users who wish to exchange goods and services. The platform itself does not own, verify, or guarantee any listed item.',
    content_ar: 'نتبادل هو منصة رقمية تربط المستخدمين الراغبين في تبادل السلع أو الخدمات. المنصة لا تمتلك أو تتحقق أو تضمن أي من العناصر المعروضة.',
    is_active: true,
  },
  {
    id: 'demo-2',
    section_number: 2,
    title_en: 'User Responsibility',
    title_ar: 'مسؤولية المستخدم',
    content_en: 'Users are fully responsible for ensuring the authenticity, ownership, and condition of items before any exchange. Users must take all legal and safety precautions during transactions.',
    content_ar: 'المستخدمون مسؤولون بالكامل عن التأكد من صحة وملكية وحالة العناصر قبل أي عملية تبادل. ويتعين عليهم اتخاذ جميع الاحتياطات القانونية والأمنية أثناء المعاملات.',
    is_active: true,
  },
  {
    id: 'demo-3',
    section_number: 3,
    title_en: 'Netbadel Liability',
    title_ar: 'مسؤولية نتبادل',
    content_en: 'Netbadel shall not be held liable for any loss, theft, damage, or dispute arising from user interactions or exchanges.',
    content_ar: 'لا تتحمل نتبادل أي مسؤولية عن أي خسارة أو سرقة أو ضرر أو نزاع ناتج عن تعاملات المستخدمين أو عمليات التبادل.',
    is_active: true,
  },
  {
    id: 'demo-4',
    section_number: 4,
    title_en: 'Content Rules',
    title_ar: 'قواعد المحتوى',
    content_en: 'Users must not upload illegal, offensive, or counterfeit items. Any violation may result in account suspension.',
    content_ar: 'يُمنع على المستخدمين تحميل عناصر غير قانونية أو مسيئة أو مقلدة. أي مخالفة قد تؤدي إلى إيقاف الحساب.',
    is_active: true,
  },
  {
    id: 'demo-5',
    section_number: 5,
    title_en: 'Privacy',
    title_ar: 'الخصوصية',
    content_en: 'Netbadel respects your privacy and will not share your personal data without consent, except as required by law.',
    content_ar: 'تحترم نتبادل خصوصيتك ولن تشارك بياناتك الشخصية دون موافقتك، إلا إذا تطلب القانون ذلك.',
    is_active: true,
  },
  {
    id: 'demo-6',
    section_number: 6,
    title_en: 'Acceptance',
    title_ar: 'القبول',
    content_en: 'By using Netbadel, you agree to these Terms & Conditions.',
    content_ar: 'باستخدامك لنتبادل، فإنك توافق على هذه الشروط والأحكام.',
    is_active: true,
  },
];

export default function TermsPage() {
  const { language } = useLanguage();
  const [sections, setSections] = useState<TermsSection[]>(DEMO_SECTIONS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSections();
  }, []);

  const fetchSections = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('terms_and_conditions')
        .select('*')
        .eq('is_active', true)
        .order('section_number', { ascending: true });

      if (error) throw error;

      if (data && data.length > 0) {
        setSections(data);
      } else {
        setSections(DEMO_SECTIONS);
      }
    } catch (error) {
      console.error('Error fetching terms:', error);
      setSections(DEMO_SECTIONS);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="text-center mb-12">
          <div className="flex items-center justify-center mb-4">
            <FileText className="h-12 w-12 text-[#00B2BF]" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            {language === 'en' ? 'Terms & Conditions' : 'الشروط والأحكام'}
          </h1>
          <p className="text-gray-600">
            {language === 'en'
              ? 'Last updated: November 2024'
              : 'آخر تحديث: نوفمبر 2024'
            }
          </p>
        </div>

        <Alert className="mb-8 border-[#99E6EB] bg-[#E6F9FA]">
          <AlertCircle className="h-4 w-4 text-[#00B2BF]" />
          <AlertDescription className="text-[#006973]">
            {language === 'en'
              ? 'Please read these terms carefully before using Netbadel. By accessing or using our platform, you agree to be bound by these terms.'
              : 'يُرجى قراءة هذه الشروط بعناية قبل استخدام نتبادل. باستخدامك للمنصة، فإنك توافق على الالتزام بهذه الشروط.'
            }
          </AlertDescription>
        </Alert>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-[#00B2BF] border-r-transparent"></div>
          </div>
        ) : (
          <div className="space-y-6">
            {sections.map((section) => (
              <Card key={section.id} className="overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-[#E6F9FA] to-[#E6F9FA]">
                  <CardTitle className="flex items-center gap-3">
                    <span className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-r from-[#00B2BF] to-[#00B2BF] text-white font-bold text-lg">
                      {section.section_number}
                    </span>
                    <div className="flex-1">
                      <div className="text-lg font-bold text-gray-900">
                        {language === 'en' ? section.title_en : section.title_ar}
                      </div>
                      <div className="text-sm font-semibold text-[#00B2BF] mt-1" dir={language === 'en' ? 'rtl' : 'ltr'}>
                        {language === 'en' ? section.title_ar : section.title_en}
                      </div>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    <p className="text-gray-700 leading-relaxed">
                      {language === 'en' ? section.content_en : section.content_ar}
                    </p>
                    <p
                      className="text-sm text-gray-600 leading-relaxed border-t pt-4"
                      dir={language === 'en' ? 'rtl' : 'ltr'}
                    >
                      {language === 'en' ? section.content_ar : section.content_en}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Card className="mt-8 bg-gradient-to-r from-[#E6F9FA] to-[#E6F9FA] border-[#99E6EB]">
          <CardContent className="py-6">
            <p className="text-center text-gray-700">
              {language === 'en'
                ? 'If you have any questions about these Terms & Conditions, please contact us.'
                : 'إذا كان لديك أي أسئلة حول هذه الشروط والأحكام، يرجى الاتصال بنا.'
              }
            </p>
          </CardContent>
        </Card>
      </div>

      <Footer />
    </div>
  );
}
