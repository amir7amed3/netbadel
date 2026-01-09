'use client';

import { Suspense, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useDemo } from '@/contexts/DemoContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { supabase, Database } from '@/lib/supabase';
import { Upload, X, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Switch } from '@/components/ui/switch';
import { shouldShowCondition, shouldShowUsageLevel, shouldShowSwapPreference, shouldShowFinishingLevel } from '@/lib/tagVisibility';

type Listing = Database['public']['Tables']['listings']['Row'];

function NewListingForm() {
  const { user, profile } = useAuth();
  const { addListing, listings: demoListings, updateListing } = useDemo();
  const { t } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const isDemoMode = profile?.id === 'demo-user-001';

  const [offeredCategory, setOfferedCategory] = useState('');
  const [offeredTitle, setOfferedTitle] = useState('');
  const [offeredDescription, setOfferedDescription] = useState('');
  const [offeredLocation, setOfferedLocation] = useState('');
  const [offeredPhotos, setOfferedPhotos] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState('');
  const [flexibleExchange, setFlexibleExchange] = useState(false);
  const [desiredCategory, setDesiredCategory] = useState('');
  const [desiredDescription, setDesiredDescription] = useState('');
  const [condition, setCondition] = useState('');
  const [usageLevel, setUsageLevel] = useState('');
  const [swapPreference, setSwapPreference] = useState('');
  const [finishingLevel, setFinishingLevel] = useState('');

  useEffect(() => {
    if (!user) {
      router.push('/auth/login');
      return;
    }

    if (!profile) {
      return;
    }

    if (profile.city === 'Not Set' || profile.full_name === 'User') {
      toast({
        title: 'Profile Setup Required',
        description: 'Please complete your profile setup before creating a listing',
      });
      router.push('/profile-setup');
      return;
    }

    // Check if we're in edit mode
    const editId = searchParams.get('edit');
    if (editId) {
      setEditingId(editId);
      setIsEditMode(true);
      loadListingForEdit(editId);
    }
  }, [user, profile, router, toast, searchParams]);

  const loadListingForEdit = async (listingId: string) => {
    setLoading(true);
    try {
      if (isDemoMode) {
        const listing = demoListings.find(l => l.id === listingId);
        if (listing) {
          populateFormWithListing(listing);
        }
      } else {
        const { data, error } = await supabase
          .from('listings')
          .select('*')
          .eq('id', listingId)
          .maybeSingle();

        if (error) throw error;
        if (data) {
          populateFormWithListing(data);
        }
      }
    } catch (error: any) {
      toast({
        title: t.common.error,
        description: error.message,
        variant: 'destructive',
      });
      router.push('/profile');
    } finally {
      setLoading(false);
    }
  };

  const populateFormWithListing = (listing: any) => {
    setOfferedCategory(listing.offered_category);
    setOfferedTitle(listing.offered_title);
    setOfferedDescription(listing.offered_description);
    setOfferedLocation(listing.offered_location);
    setOfferedPhotos(listing.offered_photos || []);
    setPriceRange(listing.price_range || '');
    setFlexibleExchange(listing.flexible_exchange || false);
    setDesiredCategory(listing.desired_category);
    setDesiredDescription(listing.desired_description);
    setCondition(listing.condition || '');
    setUsageLevel(listing.usage_level || '');
    setSwapPreference(listing.swap_preference || '');
    setFinishingLevel(listing.finishing_level || '');
  };

  const compressImage = async (file: File): Promise<File> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1920;
          const MAX_HEIGHT = 1920;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              if (blob) {
                const compressedFile = new File([blob], file.name, {
                  type: 'image/jpeg',
                  lastModified: Date.now(),
                });
                resolve(compressedFile);
              } else {
                reject(new Error('Compression failed'));
              }
            },
            'image/jpeg',
            0.85
          );
        };
        img.onerror = reject;
      };
      reader.onerror = reject;
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
    const MAX_FILES = 10;

    if (offeredPhotos.length + files.length > MAX_FILES) {
      toast({
        title: t.common.error,
        description: `Maximum ${MAX_FILES} photos allowed`,
        variant: 'destructive',
      });
      return;
    }

    setUploading(true);
    const uploadedUrls: string[] = [];

    try {
      for (const file of Array.from(files)) {
        if (file.size > MAX_FILE_SIZE) {
          toast({
            title: t.common.error,
            description: `${file.name} is too large. Compressing...`,
          });
        }

        let fileToUpload = file;
        if (file.size > MAX_FILE_SIZE || file.type.startsWith('image/')) {
          try {
            fileToUpload = await compressImage(file);
          } catch (compressionError) {
            console.error('Compression error:', compressionError);
            toast({
              title: t.common.error,
              description: `Failed to compress ${file.name}. Please choose a smaller image.`,
              variant: 'destructive',
            });
            continue;
          }
        }

        const fileExt = 'jpg';
        const fileName = `${user?.id}-${Date.now()}-${Math.random()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('listings')
          .upload(fileName, fileToUpload);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('listings')
          .getPublicUrl(fileName);

        uploadedUrls.push(publicUrl);
      }

      setOfferedPhotos([...offeredPhotos, ...uploadedUrls]);

      if (uploadedUrls.length > 0) {
        toast({
          title: t.common.success,
          description: `${uploadedUrls.length} photo(s) uploaded successfully`,
        });
      }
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

  const removePhoto = (index: number) => {
    setOfferedPhotos(offeredPhotos.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!profile?.id || !user?.id) {
        toast({
          title: t.common.error,
          description: 'Please complete your profile setup first',
          variant: 'destructive',
        });
        router.push('/profile-setup');
        return;
      }

      if (isDemoMode) {
        if (isEditMode && editingId) {
          // Update existing demo listing
          const updatedListing = {
            id: editingId,
            user_id: profile!.id,
            offered_category: offeredCategory,
            offered_title: offeredTitle,
            offered_description: offeredDescription,
            offered_location: offeredLocation,
            offered_photos: offeredPhotos,
            price_range: priceRange || null,
            flexible_exchange: flexibleExchange,
            desired_category: desiredCategory,
            desired_description: desiredDescription,
            condition: condition || null,
            usage_level: usageLevel || null,
            swap_preference: swapPreference || null,
            finishing_level: finishingLevel || null,
            updated_at: new Date().toISOString(),
          };

          updateListing(editingId, updatedListing);

          toast({
            title: t.common.success,
            description: 'Listing updated successfully in demo mode!',
          });
        } else {
          // Create new demo listing
          const newListing = {
            id: `demo-listing-${Date.now()}`,
            user_id: profile!.id,
            offered_category: offeredCategory,
            offered_title: offeredTitle,
            offered_description: offeredDescription,
            offered_location: offeredLocation,
            offered_photos: offeredPhotos,
            price_range: priceRange || null,
            flexible_exchange: flexibleExchange,
            desired_category: desiredCategory,
            desired_description: desiredDescription,
            condition: condition || null,
            usage_level: usageLevel || null,
            swap_preference: swapPreference || null,
            finishing_level: finishingLevel || null,
            offered_value: null,
            desired_value: null,
            is_active: true,
            approval_status: 'pending' as const,
            rejection_reason: null,
            approved_by: null,
            approved_at: null,
            expires_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };

          addListing(newListing);

          toast({
            title: t.common.success,
            description: 'Listing created successfully in demo mode!',
          });
        }
      } else {
        if (isEditMode && editingId) {
          // Update existing listing
          const { error } = await supabase
            .from('listings')
            .update({
              offered_category: offeredCategory,
              offered_title: offeredTitle,
              offered_description: offeredDescription,
              offered_location: offeredLocation,
              offered_photos: offeredPhotos,
              price_range: priceRange ? priceRange : null,
              flexible_exchange: flexibleExchange,
              desired_category: desiredCategory,
              desired_description: desiredDescription,
              condition: condition ? condition : null,
              usage_level: usageLevel ? usageLevel : null,
              swap_preference: swapPreference ? swapPreference : null,
              finishing_level: finishingLevel ? finishingLevel : null,
            })
            .eq('id', editingId);

          if (error) throw error;

          toast({
            title: t.common.success,
            description: 'Listing updated successfully!',
          });
        } else {
          // Create new listing
          const { error } = await supabase.from('listings').insert({
            user_id: profile.id,
            offered_category: offeredCategory,
            offered_title: offeredTitle,
            offered_description: offeredDescription,
            offered_location: offeredLocation,
            offered_photos: offeredPhotos,
            price_range: priceRange ? priceRange : null,
            flexible_exchange: flexibleExchange,
            desired_category: desiredCategory,
            desired_description: desiredDescription,
            condition: condition ? condition : null,
            usage_level: usageLevel ? usageLevel : null,
            swap_preference: swapPreference ? swapPreference : null,
            finishing_level: finishingLevel ? finishingLevel : null,
          });

          if (error) throw error;

          toast({
            title: t.common.success,
            description: 'Listing created successfully!',
          });
        }
      }

      router.push('/profile');
    } catch (error: any) {
      console.error('Listing operation error:', error);
      toast({
        title: t.common.error,
        description: error.message || `Failed to ${isEditMode ? 'update' : 'create'} listing. Please try again.`,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const categories = Object.entries(t.categories).map(([key, value]) => ({ key, value }));
  const cities = Object.entries(t.cities).map(([key, value]) => ({ key, value }));
  const priceRanges = Object.entries(t.price_ranges)
    .filter(([key]) => key !== 'all_ranges')
    .map(([key, value]) => ({ key, value }));
  const conditions = Object.entries(t.conditions).map(([key, value]) => ({ key, value }));
  const usageLevels = Object.entries(t.usage_levels).map(([key, value]) => ({ key, value }));
  const swapPreferences = Object.entries(t.swap_preferences).map(([key, value]) => ({ key, value }));
  const finishingLevels = Object.entries(t.finishing_levels).map(([key, value]) => ({ key, value }));

  const showCondition = offeredCategory ? shouldShowCondition(offeredCategory, t) : false;
  const showUsageLevel = offeredCategory ? shouldShowUsageLevel(offeredCategory, t) : false;
  const showSwapPreference = offeredCategory ? shouldShowSwapPreference(offeredCategory, t) : false;
  const showFinishing = offeredCategory ? shouldShowFinishingLevel(offeredCategory, t) : false;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>{isEditMode ? 'Edit Listing' : t.listing.add_listing}</CardTitle>
          </CardHeader>

          <CardContent>
            {isDemoMode && (
              <Alert className="mb-6 border-blue-200 bg-blue-50">
                <AlertCircle className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-800">
                  Demo Mode: Your listing will be added to the demo data only and won't be saved to the database.
                </AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-[#00B2BF]">{t.listing.offered_item}</h3>

                <div className="space-y-2">
                  <Label>{t.listing.category}</Label>
                  <Select value={offeredCategory} onValueChange={setOfferedCategory} required>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(({ key, value }) => (
                        <SelectItem key={key} value={value}>
                          {value}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>{t.listing.title}</Label>
                  <Input
                    value={offeredTitle}
                    onChange={(e) => setOfferedTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>{t.listing.description}</Label>
                  <Textarea
                    value={offeredDescription}
                    onChange={(e) => setOfferedDescription(e.target.value)}
                    rows={4}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>{t.listing.location}</Label>
                  <Select value={offeredLocation} onValueChange={setOfferedLocation} required>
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
                  <Label>{t.listing.photos}</Label>
                  <div className="grid grid-cols-3 gap-4 mb-4">
                    {offeredPhotos.map((photo, index) => (
                      <div key={index} className="relative">
                        <img src={photo} alt={`Photo ${index + 1}`} className="w-full h-24 object-cover rounded" />
                        <Button
                          type="button"
                          size="icon"
                          variant="destructive"
                          className="absolute -top-2 -right-2 h-6 w-6"
                          onClick={() => removePhoto(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                  <Label htmlFor="photos" className="cursor-pointer">
                    <div className="border-2 border-dashed rounded-lg p-8 text-center hover:border-[#00B2BF] transition-colors">
                      <Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                      <p className="text-sm text-gray-600">{t.listing.upload_photos}</p>
                    </div>
                    <Input
                      id="photos"
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={handleImageUpload}
                      disabled={uploading}
                    />
                  </Label>
                </div>

                <div className="space-y-2">
                  <Label>{t.listing.price_range}</Label>
                  <Select value={priceRange} onValueChange={setPriceRange} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Select price range" />
                    </SelectTrigger>
                    <SelectContent>
                      {priceRanges.map(({ key, value }) => (
                        <SelectItem key={key} value={key}>
                          {value}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="space-y-0.5">
                    <Label htmlFor="flexible-exchange" className="text-base">
                      {t.listing.flexible_exchange}
                    </Label>
                    <p className="text-sm text-gray-500">
                      {t.listing.flexible_exchange_hint}
                    </p>
                  </div>
                  <Switch
                    id="flexible-exchange"
                    checked={flexibleExchange}
                    onCheckedChange={setFlexibleExchange}
                  />
                </div>

                {showCondition && (
                  <div className="space-y-2">
                    <Label>{t.listing.condition}</Label>
                    <Select value={condition} onValueChange={setCondition}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select condition" />
                      </SelectTrigger>
                      <SelectContent>
                        {conditions.map(({ key, value }) => (
                          <SelectItem key={key} value={key}>
                            {value}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {showUsageLevel && (
                  <div className="space-y-2">
                    <Label>{t.listing.usage_level} (Optional)</Label>
                    <Select value={usageLevel} onValueChange={setUsageLevel}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select usage level" />
                      </SelectTrigger>
                      <SelectContent>
                        {usageLevels.map(({ key, value }) => (
                          <SelectItem key={key} value={key}>
                            {value}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {showSwapPreference && (
                  <div className="space-y-2">
                    <Label>{t.listing.swap_preference}</Label>
                    <Select value={swapPreference} onValueChange={setSwapPreference}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select swap preference" />
                      </SelectTrigger>
                      <SelectContent>
                        {swapPreferences.map(({ key, value }) => (
                          <SelectItem key={key} value={key}>
                            {value}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {showFinishing && (
                  <div className="space-y-2">
                    <Label>{t.listing.finishing_level}</Label>
                    <Select value={finishingLevel} onValueChange={setFinishingLevel}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select finishing level" />
                      </SelectTrigger>
                      <SelectContent>
                        {finishingLevels.map(({ key, value }) => (
                          <SelectItem key={key} value={key}>
                            {value}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              <div className="space-y-4 pt-6 border-t">
                <h3 className="text-lg font-semibold text-[#00B2BF]">{t.listing.desired_item}</h3>

                <div className="space-y-2">
                  <Label>{t.listing.category}</Label>
                  <Select value={desiredCategory} onValueChange={setDesiredCategory} required>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(({ key, value }) => (
                        <SelectItem key={key} value={value}>
                          {value}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>{t.listing.description}</Label>
                  <Textarea
                    value={desiredDescription}
                    onChange={(e) => setDesiredDescription(e.target.value)}
                    rows={4}
                    required
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push('/profile')}
                  disabled={loading || uploading}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1 bg-[#0C032B] hover:bg-[#0C032B]/90 text-[#00B2BF]"
                  disabled={loading || uploading}
                >
                  {loading ? t.common.loading : (isEditMode ? 'Update' : t.listing.submit)}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function NewListingPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="container mx-auto px-4 py-8 max-w-2xl">
          <Card>
            <CardContent className="py-12 flex justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0C032B]"></div>
            </CardContent>
          </Card>
        </div>
      </div>
    }>
      <NewListingForm />
    </Suspense>
  );
}
