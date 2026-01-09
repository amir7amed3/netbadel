'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Upload, X } from 'lucide-react';

export default function ProfileSetupPage() {
  const { user, profile, refreshProfile, loading: authLoading } = useAuth();
  const { t, language } = useLanguage();
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [fullName, setFullName] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!user) {
      router.push('/auth/login');
      return;
    }

    if (profile) {
      setFullName(profile.full_name || '');
      setCity(profile.city || '');
      setPhone(profile.phone || '');
      setProfileImage(profile.profile_image_url || null);

      // Don't redirect if user is editing their profile
      // Only redirect on initial setup when profile is incomplete
    }
  }, [user, profile, authLoading, router]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user?.id}-${Math.random()}.${fileExt}`;
      const { error: uploadError, data } = await supabase.storage
        .from('avatars')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);

      setProfileImage(publicUrl);
    } catch (error: any) {
      toast({
        title: t.common.error,
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const isDemoUser = user?.id === 'demo-user-001';

      if (isDemoUser) {
        await new Promise(resolve => setTimeout(resolve, 500));
        await refreshProfile();
        toast({
          title: t.common.success,
          description: profile ? 'Profile updated successfully!' : 'Profile created successfully!',
        });
        router.push(profile ? '/profile' : '/explore');
        return;
      }

      if (profile) {
        const { error } = await supabase
          .from('users')
          .update({
            full_name: fullName,
            phone,
            city,
            profile_image_url: profileImage,
          })
          .eq('id', user!.id);

        if (error) throw error;

        await refreshProfile();
        toast({
          title: t.common.success,
          description: 'Profile updated successfully!',
        });
        router.push('/profile');
      } else {
        const { error } = await supabase.from('users').insert({
          id: user!.id,
          full_name: fullName,
          email: user!.email!,
          phone,
          city,
          profile_image_url: profileImage,
          preferred_language: language,
        });

        if (error) throw error;

        await refreshProfile();
        toast({
          title: t.common.success,
          description: 'Profile created successfully!',
        });
        router.push('/explore');
      }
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

  const cities = Object.entries(t.cities).map(([key, value]) => ({ key, value }));
  const isEditing = !!profile;

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#E6F9FA] to-[#E6F9FA] flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0C032B]"></div>
            <p className="mt-4 text-sm text-gray-600">{t.common.loading}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleSkip = () => {
    router.push('/explore');
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      router.push('/auth/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#E6F9FA] to-[#E6F9FA] flex items-center justify-center p-4">
      <Card className="w-full max-w-md relative">
        {isEditing && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-4 top-4"
            onClick={() => router.push('/profile')}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">
            {isEditing ? t.profile.edit_profile : t.profile.setup_profile}
          </CardTitle>
          <CardDescription>Tell us about yourself</CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-col items-center space-y-2">
              <Avatar className="h-24 w-24">
                <AvatarImage src={profileImage || undefined} />
                <AvatarFallback>{fullName[0] || 'U'}</AvatarFallback>
              </Avatar>
              <Label htmlFor="avatar" className="cursor-pointer">
                <div className="flex items-center gap-2 text-sm text-[#00B2BF] hover:text-[#008A94]">
                  <Upload className="h-4 w-4" />
                  {t.profile.upload_image}
                </div>
                <Input
                  id="avatar"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                  disabled={uploading}
                />
              </Label>
            </div>

            <div className="space-y-2">
              <Label htmlFor="fullName">{t.profile.full_name}</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="city">{t.profile.city}</Label>
              <Select value={city} onValueChange={setCity} required>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {cities.map(({ key, value }) => (
                    <SelectItem key={key} value={value}>
                      {value}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">{t.auth.phone}</Label>
              <Input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Button
                type="submit"
                className="w-full bg-[#0C032B] hover:bg-[#0C032B]/90 text-[#00B2BF]"
                disabled={loading || uploading}
              >
                {loading ? t.common.loading : (isEditing ? t.common.save : t.common.finish)}
              </Button>
              {isEditing && (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => router.push('/profile')}
                  disabled={loading || uploading}
                >
                  {t.common.cancel}
                </Button>
              )}
              {!isEditing && (
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={handleSkip}
                    disabled={loading || uploading}
                  >
                    Skip for now
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="flex-1"
                    onClick={handleLogout}
                    disabled={loading || uploading}
                  >
                    Log out
                  </Button>
                </div>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
