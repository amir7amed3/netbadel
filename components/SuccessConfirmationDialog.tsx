'use client';

import { useLanguage } from '@/contexts/LanguageContext';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Share2, Home } from 'lucide-react';

interface SuccessConfirmationDialogProps {
  open: boolean;
  onClose: () => void;
  onGoHome: () => void;
}

export function SuccessConfirmationDialog({
  open,
  onClose,
  onGoHome,
}: SuccessConfirmationDialogProps) {
  const { language } = useLanguage();

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md text-center">
        <div className="flex flex-col items-center gap-4 py-6">
          <div className="bg-green-100 p-4 rounded-full">
            <CheckCircle2 className="h-16 w-16 text-green-600" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-gray-900">
              {language === 'en' ? 'Thank You!' : 'شكراً لك!'}
            </h2>
            <p className="text-gray-600">
              {language === 'en'
                ? 'Your feedback helps us improve Netbadel for everyone'
                : 'ملاحظاتك تساعدنا في تحسين نتبادل للجميع'}
            </p>
          </div>

          <div className="w-full space-y-3 pt-4">
            <Button
              onClick={onGoHome}
              className="w-full bg-[#0C032B] hover:bg-[#0C032B]/90 text-[#00B2BF]"
            >
              <Home className="h-4 w-4 mr-2" />
              {language === 'en' ? 'Go to Home' : 'الذهاب للرئيسية'}
            </Button>

            <Button
              variant="outline"
              onClick={onClose}
              className="w-full"
            >
              <Share2 className="h-4 w-4 mr-2" />
              {language === 'en' ? 'Share Your Success' : 'شارك نجاحك'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
