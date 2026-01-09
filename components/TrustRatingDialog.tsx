'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';
import { ThumbsUp, ThumbsDown, Star } from 'lucide-react';

interface TrustRatingDialogProps {
  ratedUserId: string;
  matchId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TrustRatingDialog({ ratedUserId, matchId, open, onOpenChange }: TrustRatingDialogProps) {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const handleRating = async (rating: 'positive' | 'negative') => {
    if (!profile) return;

    setLoading(true);
    try {
      const { error } = await supabase.from('trust_ratings').insert({
        rater_id: profile.id,
        rated_user_id: ratedUserId,
        match_id: matchId,
        rating,
      });

      if (error) throw error;

      toast({
        title: t.common.success,
        description: t.safety.rating_submitted,
      });

      onOpenChange(false);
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Star className="h-5 w-5 text-yellow-500" />
            {t.safety.rate_user}
          </DialogTitle>
          <DialogDescription>
            {t.safety.rate_user_description}
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-4 py-6">
          <Button
            onClick={() => handleRating('positive')}
            className="flex-1 h-24 flex-col gap-2 bg-green-500 hover:bg-green-600"
            disabled={loading}
          >
            <ThumbsUp className="h-8 w-8" />
            <span className="text-lg">{t.safety.positive_rating}</span>
          </Button>
          <Button
            onClick={() => handleRating('negative')}
            className="flex-1 h-24 flex-col gap-2 bg-red-500 hover:bg-red-600"
            disabled={loading}
          >
            <ThumbsDown className="h-8 w-8" />
            <span className="text-lg">{t.safety.negative_rating}</span>
          </Button>
        </div>

        <Button
          variant="outline"
          onClick={() => onOpenChange(false)}
          disabled={loading}
        >
          {t.common.cancel}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
