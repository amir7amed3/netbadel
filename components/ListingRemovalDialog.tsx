'use client';

import { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { CheckCircle2, XCircle, AlertCircle } from 'lucide-react';

interface ListingRemovalDialogProps {
  open: boolean;
  onClose: () => void;
  listingId: string;
  listingTitle: string;
  listingCategory: string;
  onReasonSelected: (reason: 'successful_swap' | 'item_unavailable' | 'no_match') => void;
}

export function ListingRemovalDialog({
  open,
  onClose,
  listingId,
  listingTitle,
  listingCategory,
  onReasonSelected,
}: ListingRemovalDialogProps) {
  const { language } = useLanguage();
  const [selectedReason, setSelectedReason] = useState<string>('');

  const handleContinue = () => {
    if (selectedReason) {
      onReasonSelected(selectedReason as 'successful_swap' | 'item_unavailable' | 'no_match');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {language === 'en' ? 'Before Removing Your Listing' : 'قبل حذف إعلانك'}
          </DialogTitle>
          <DialogDescription>
            {language === 'en'
              ? 'Please tell us why you are removing this listing:'
              : 'من فضلك أخبرنا لماذا تحذف هذا الإعلان:'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="bg-gray-50 p-3 rounded-lg">
            <p className="font-semibold text-sm">{listingTitle}</p>
            <p className="text-xs text-gray-500">{listingCategory}</p>
          </div>

          <RadioGroup value={selectedReason} onValueChange={setSelectedReason}>
            <div className="flex items-start space-x-3 space-y-0 p-4 border rounded-lg hover:bg-green-50 transition-colors cursor-pointer">
              <RadioGroupItem value="successful_swap" id="successful_swap" />
              <Label
                htmlFor="successful_swap"
                className="flex-1 cursor-pointer"
              >
                <div className="flex items-center gap-2 mb-1">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  <span className="font-semibold">
                    {language === 'en'
                      ? 'I successfully exchanged it on Netbadel'
                      : 'تمت المبادلة بنجاح على نتبادل'}
                  </span>
                </div>
                <p className="text-sm text-gray-600">
                  {language === 'en'
                    ? "Great! We'd love to hear about your experience"
                    : 'رائع! نود أن نسمع عن تجربتك'}
                </p>
              </Label>
            </div>

            <div className="flex items-start space-x-3 space-y-0 p-4 border rounded-lg hover:bg-blue-50 transition-colors cursor-pointer">
              <RadioGroupItem value="item_unavailable" id="item_unavailable" />
              <Label
                htmlFor="item_unavailable"
                className="flex-1 cursor-pointer"
              >
                <div className="flex items-center gap-2 mb-1">
                  <XCircle className="h-5 w-5 text-blue-600" />
                  <span className="font-semibold">
                    {language === 'en'
                      ? 'The item is no longer available'
                      : 'العنصر لم يعد متاحاً'}
                  </span>
                </div>
                <p className="text-sm text-gray-600">
                  {language === 'en'
                    ? 'No problem, things change'
                    : 'لا مشكلة، الأمور تتغير'}
                </p>
              </Label>
            </div>

            <div className="flex items-start space-x-3 space-y-0 p-4 border rounded-lg hover:bg-amber-50 transition-colors cursor-pointer">
              <RadioGroupItem value="no_match" id="no_match" />
              <Label
                htmlFor="no_match"
                className="flex-1 cursor-pointer"
              >
                <div className="flex items-center gap-2 mb-1">
                  <AlertCircle className="h-5 w-5 text-amber-600" />
                  <span className="font-semibold">
                    {language === 'en'
                      ? "I didn't find a match"
                      : 'لم أجد مطابقة'}
                  </span>
                </div>
                <p className="text-sm text-gray-600">
                  {language === 'en'
                    ? 'Help us understand what went wrong'
                    : 'ساعدنا في فهم ما حدث'}
                </p>
              </Label>
            </div>
          </RadioGroup>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" onClick={onClose} className="flex-1">
            {language === 'en' ? 'Cancel' : 'إلغاء'}
          </Button>
          <Button
            onClick={handleContinue}
            disabled={!selectedReason}
            className="flex-1 bg-[#0C032B] hover:bg-[#0C032B]/90 text-[#00B2BF]"
          >
            {language === 'en' ? 'Continue' : 'متابعة'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
