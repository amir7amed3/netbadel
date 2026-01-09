'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';
import { Save, RefreshCw } from 'lucide-react';

interface WelcomeMessage {
  id: number;
  subject_en: string;
  subject_ar: string;
  body_en: string;
  body_ar: string;
  is_active: boolean;
  updated_at: string;
}

export function WelcomeMessageManager() {
  const { toast } = useToast();
  const [message, setMessage] = useState<WelcomeMessage | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [subjectEn, setSubjectEn] = useState('');
  const [subjectAr, setSubjectAr] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [bodyAr, setBodyAr] = useState('');
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    fetchWelcomeMessage();
  }, []);

  const fetchWelcomeMessage = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('welcome_message')
        .select('*')
        .eq('id', 1)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setMessage(data);
        setSubjectEn(data.subject_en);
        setSubjectAr(data.subject_ar);
        setBodyEn(data.body_en);
        setBodyAr(data.body_ar);
        setIsActive(data.is_active);
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!subjectEn || !subjectAr || !bodyEn || !bodyAr) {
      toast({
        title: 'Error',
        description: 'All fields are required',
        variant: 'destructive',
      });
      return;
    }

    setSaving(true);
    try {
      const { data: userData } = await supabase.auth.getUser();

      const { error } = await supabase
        .from('welcome_message')
        .update({
          subject_en: subjectEn,
          subject_ar: subjectAr,
          body_en: bodyEn,
          body_ar: bodyAr,
          is_active: isActive,
          updated_at: new Date().toISOString(),
          updated_by: userData.user?.id,
        })
        .eq('id', 1);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Welcome message updated successfully',
      });

      fetchWelcomeMessage();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (message) {
      setSubjectEn(message.subject_en);
      setSubjectAr(message.subject_ar);
      setBodyEn(message.body_en);
      setBodyAr(message.body_ar);
      setIsActive(message.is_active);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Welcome Message</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">Loading...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Welcome Message</CardTitle>
        <div className="flex items-center space-x-2">
          <Label htmlFor="active-toggle">Active</Label>
          <Switch
            id="active-toggle"
            checked={isActive}
            onCheckedChange={setIsActive}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="subject-en">Subject (English)</Label>
              <Input
                id="subject-en"
                value={subjectEn}
                onChange={(e) => setSubjectEn(e.target.value)}
                placeholder="Welcome to Netbadel!"
              />
            </div>
            <div>
              <Label htmlFor="body-en">Message (English)</Label>
              <Textarea
                id="body-en"
                value={bodyEn}
                onChange={(e) => setBodyEn(e.target.value)}
                placeholder="Enter welcome message in English"
                rows={12}
                className="font-mono text-sm"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="subject-ar">Subject (Arabic)</Label>
              <Input
                id="subject-ar"
                value={subjectAr}
                onChange={(e) => setSubjectAr(e.target.value)}
                placeholder="أهلاً بك في نتبادل!"
                dir="rtl"
              />
            </div>
            <div>
              <Label htmlFor="body-ar">Message (Arabic)</Label>
              <Textarea
                id="body-ar"
                value={bodyAr}
                onChange={(e) => setBodyAr(e.target.value)}
                placeholder="أدخل رسالة الترحيب بالعربية"
                rows={12}
                className="font-mono text-sm"
                dir="rtl"
              />
            </div>
          </div>
        </div>

        {message && (
          <div className="text-sm text-muted-foreground">
            Last updated: {new Date(message.updated_at).toLocaleString()}
          </div>
        )}

        <div className="flex gap-3">
          <Button onClick={handleSave} disabled={saving}>
            <Save className="h-4 w-4 mr-2" />
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
          <Button onClick={handleReset} variant="outline" disabled={saving}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Reset
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
