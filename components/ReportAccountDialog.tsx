'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';
import { AlertCircle } from 'lucide-react';

interface ReportAccountDialogProps {
  reportedUserId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ReportAccountDialog({ reportedUserId, open, onOpenChange }: ReportAccountDialogProps) {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const [reason, setReason] = useState('');
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  const reasons = Object.entries(t.safety.account_report_reasons).map(([key, value]) => ({
    key,
    value,
  }));

  const handleSubmit = async () => {
    if (!profile || !reason) return;

    setLoading(true);
    try {
      const { error: reportError } = await supabase.from('account_reports').insert({
        reporter_id: profile.id,
        reported_user_id: reportedUserId,
        reason,
        comment: comment || null,
      });

      if (reportError) throw reportError;

      const { error: blockError } = await supabase.from('blocked_users').insert([
        {
          blocker_id: profile.id,
          blocked_id: reportedUserId,
        },
        {
          blocker_id: reportedUserId,
          blocked_id: profile.id,
        }
      ]);

      if (blockError && blockError.code !== '23505') {
        console.error('Error creating mutual block:', blockError);
      }

      toast({
        title: t.common.success,
        description: t.safety.report_submitted,
      });

      setReason('');
      setComment('');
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
            <AlertCircle className="h-5 w-5 text-red-500" />
            {t.safety.report_account}
          </DialogTitle>
          <DialogDescription>
            Report suspicious or inappropriate account behavior.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label>{t.safety.report_reason}</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger>
                <SelectValue placeholder="Select a reason" />
              </SelectTrigger>
              <SelectContent>
                {reasons.map(({ key, value }) => (
                  <SelectItem key={key} value={key}>
                    {value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>{t.safety.report_comment}</Label>
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Provide additional details..."
              rows={4}
            />
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
              disabled={loading}
            >
              {t.common.cancel}
            </Button>
            <Button
              onClick={handleSubmit}
              className="flex-1 bg-red-500 hover:bg-red-600"
              disabled={!reason || loading}
            >
              {t.safety.submit_report}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
