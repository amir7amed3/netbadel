'use client';

import { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Star, Sparkles, Award } from 'lucide-react';

interface TestimonialDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (testimonialData: {
    testimonialText: string;
    rating: number;
    canPublish: boolean;
  }) => void;
  showBadgeAward?: boolean;
}

export function TestimonialDialog({
  open,
  onClose,
  onSubmit,
  showBadgeAward = false,
}: TestimonialDialogProps) {
  const { language } = useLanguage();
  const [testimonialText, setTestimonialText] = useState('');
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [canPublish, setCanPublish] = useState(false);

  const handleSubmit = () => {
    if (rating > 0) {
      onSubmit({
        testimonialText: testimonialText.trim(),
        rating,
        canPublish,
      });
    }
  };

  const handleSkip = () => {
    onSubmit({
      testimonialText: '',
      rating: 5,
      canPublish: false,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-yellow-500" />
            {language === 'en' ? 'Congratulations!' : 'تهانينا!'}
          </DialogTitle>
          <DialogDescription>
            {language === 'en'
              ? 'Your exchange was successful. Share your experience!'
              : 'تمت مبادلتك بنجاح. شارك تجربتك!'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {showBadgeAward && (
            <div className="bg-gradient-to-r from-[#E6F9FA] to-[#E6F9FA] p-4 rounded-lg border-2 border-[#99E6EB]">
              <div className="flex items-center gap-3">
                <div className="bg-white p-2 rounded-full">
                  <Award className="h-8 w-8 text-[#00B2BF]" />
                </div>
                <div>
                  <p className="font-semibold text-[#004D54]">
                    {language === 'en' ? 'Badge Earned!' : 'حصلت على شارة!'}
                  </p>
                  <p className="text-sm text-[#008A94]">
                    {language === 'en'
                      ? 'Verified Swapper - First successful exchange'
                      : 'مبادل موثق - أول مبادلة ناجحة'}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label>
              {language === 'en'
                ? 'How would you rate your experience?'
                : 'كيف تقيم تجربتك؟'}
              <span className="text-red-500 ml-1">*</span>
            </Label>
            <div className="flex gap-2 justify-center py-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(0)}
                  className="transition-transform hover:scale-110"
                >
                  <Star
                    className={`h-10 w-10 ${
                      star <= (hoveredRating || rating)
                        ? 'fill-yellow-400 text-yellow-400'
                        : 'text-gray-300'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="testimonial">
              {language === 'en'
                ? 'Tell us about your experience (Optional)'
                : 'أخبرنا عن تجربتك (اختياري)'}
            </Label>
            <Textarea
              id="testimonial"
              placeholder={
                language === 'en'
                  ? 'Share what you liked about the exchange process...'
                  : 'شارك ما أعجبك في عملية المبادلة...'
              }
              value={testimonialText}
              onChange={(e) => setTestimonialText(e.target.value)}
              rows={4}
              className="resize-none"
            />
            <p className="text-xs text-gray-500">
              {testimonialText.length}/500
            </p>
          </div>

          {testimonialText.trim().length > 0 && (
            <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
              <div className="flex-1">
                <Label htmlFor="can-publish" className="cursor-pointer">
                  {language === 'en'
                    ? 'Allow Netbadel to publish this testimonial'
                    : 'السماح لنتبادل بنشر هذه الشهادة'}
                </Label>
                <p className="text-xs text-gray-600 mt-1">
                  {language === 'en'
                    ? 'Help others discover the platform'
                    : 'ساعد الآخرين في اكتشاف المنصة'}
                </p>
              </div>
              <Switch
                id="can-publish"
                checked={canPublish}
                onCheckedChange={setCanPublish}
              />
            </div>
          )}
        </div>

        <div className="flex gap-3">
          <Button variant="ghost" onClick={handleSkip} className="flex-1">
            {language === 'en' ? 'Skip' : 'تخطي'}
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={rating === 0}
            className="flex-1 bg-[#0C032B] hover:bg-[#0C032B]/90 text-[#00B2BF]"
          >
            {language === 'en' ? 'Submit' : 'إرسال'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
