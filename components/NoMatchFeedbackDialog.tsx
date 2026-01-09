'use client';

import { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';

interface NoMatchFeedbackDialogProps {
  open: boolean;
  onClose: () => void;
  onFeedbackSubmit: (feedback: string) => void;
}

export function NoMatchFeedbackDialog({
  open,
  onClose,
  onFeedbackSubmit,
}: NoMatchFeedbackDialogProps) {
  const { language } = useLanguage();
  const [selectedFeedback, setSelectedFeedback] = useState<string>('');

  const handleSubmit = () => {
    if (selectedFeedback) {
      onFeedbackSubmit(selectedFeedback);
    }
  };

  const handleSkip = () => {
    onFeedbackSubmit('skipped');
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {language === 'en' ? 'Help Us Improve' : 'ساعدنا في التحسين'}
          </DialogTitle>
          <DialogDescription>
            {language === 'en'
              ? "What was the main reason you didn't find a match?"
              : 'ما السبب الرئيسي لعدم العثور على مطابقة؟'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-4">
          <RadioGroup value={selectedFeedback} onValueChange={setSelectedFeedback}>
            <div className="flex items-center space-x-3 space-y-0 p-3 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer">
              <RadioGroupItem value="no_contact" id="no_contact" />
              <Label htmlFor="no_contact" className="flex-1 cursor-pointer">
                {language === 'en' ? 'No one contacted me' : 'لم يتواصل معي أحد'}
              </Label>
            </div>

            <div className="flex items-center space-x-3 space-y-0 p-3 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer">
              <RadioGroupItem value="unfair_offers" id="unfair_offers" />
              <Label htmlFor="unfair_offers" className="flex-1 cursor-pointer">
                {language === 'en' ? 'Offers were unfair' : 'العروض لم تكن عادلة'}
              </Label>
            </div>

            <div className="flex items-center space-x-3 space-y-0 p-3 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer">
              <RadioGroupItem value="wrong_category" id="wrong_category" />
              <Label htmlFor="wrong_category" className="flex-1 cursor-pointer">
                {language === 'en' ? 'Wrong category' : 'الفئة خاطئة'}
              </Label>
            </div>

            <div className="flex items-center space-x-3 space-y-0 p-3 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer">
              <RadioGroupItem value="time_availability" id="time_availability" />
              <Label htmlFor="time_availability" className="flex-1 cursor-pointer">
                {language === 'en' ? 'Time/availability issues' : 'مشاكل في الوقت/التوفر'}
              </Label>
            </div>

            <div className="flex items-center space-x-3 space-y-0 p-3 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer">
              <RadioGroupItem value="other" id="other" />
              <Label htmlFor="other" className="flex-1 cursor-pointer">
                {language === 'en' ? 'Other' : 'أخرى'}
              </Label>
            </div>
          </RadioGroup>
        </div>

        <div className="flex gap-3">
          <Button variant="ghost" onClick={handleSkip} className="flex-1">
            {language === 'en' ? 'Skip' : 'تخطي'}
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!selectedFeedback}
            className="flex-1 bg-[#0C032B] hover:bg-[#0C032B]/90 text-[#00B2BF]"
          >
            {language === 'en' ? 'Submit' : 'إرسال'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
