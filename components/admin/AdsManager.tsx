'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Plus, Edit2, Trash2, Eye, Upload, X, Smartphone, Tablet, Monitor, Tv, Calendar, Clock } from 'lucide-react';

interface Ad {
  id: string;
  ad_group: number;
  image_url: string;
  image_mobile?: string;
  image_small?: string;
  image_medium?: string;
  image_large?: string;
  link_url: string;
  active: boolean;
  display_order: number;
  start_date?: string;
  end_date?: string;
  created_at: string;
}

interface ImageFile {
  file: File | null;
  preview: string;
}

const RESPONSIVE_SIZES = {
  mobile: { label: 'Mobile', icon: Smartphone, width: 640, height: 160, breakpoint: '< 640px' },
  small: { label: 'Small', icon: Tablet, width: 768, height: 192, breakpoint: '≥ 640px' },
  medium: { label: 'Medium', icon: Monitor, width: 1024, height: 224, breakpoint: '≥ 768px' },
  large: { label: 'Large', icon: Tv, width: 1920, height: 256, breakpoint: '≥ 1024px' },
};

export function AdsManager() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewAd, setPreviewAd] = useState<Ad | null>(null);
  const [editingAd, setEditingAd] = useState<Ad | null>(null);
  const [formData, setFormData] = useState({
    ad_group: 1,
    link_url: '',
    active: true,
    display_order: 1,
    start_date: '',
    end_date: '',
  });
  const [imageFiles, setImageFiles] = useState<{
    mobile: ImageFile;
    small: ImageFile;
    medium: ImageFile;
    large: ImageFile;
  }>({
    mobile: { file: null, preview: '' },
    small: { file: null, preview: '' },
    medium: { file: null, preview: '' },
    large: { file: null, preview: '' },
  });

  useEffect(() => {
    fetchAds();
  }, []);

  const fetchAds = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('ads')
        .select('*')
        .order('ad_group', { ascending: true })
        .order('display_order', { ascending: true });

      if (error) throw error;
      setAds(data || []);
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

  const handleFileChange = (size: keyof typeof imageFiles, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast({
          title: 'Error',
          description: 'Please select an image file',
          variant: 'destructive',
        });
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setImageFiles(prev => ({
          ...prev,
          [size]: {
            file,
            preview: reader.result as string,
          },
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = (size: keyof typeof imageFiles) => {
    setImageFiles(prev => ({
      ...prev,
      [size]: { file: null, preview: '' },
    }));
  };

  const uploadImage = async (file: File, size: string): Promise<string | null> => {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2)}-${size}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('ads')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('ads')
        .getPublicUrl(filePath);

      return publicUrl;
    } catch (error: any) {
      console.error(`Error uploading ${size} image:`, error);
      return null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!imageFiles.mobile.file && !imageFiles.small.file && !imageFiles.medium.file && !imageFiles.large.file && !editingAd) {
      toast({
        title: 'Error',
        description: 'Please upload at least one image',
        variant: 'destructive',
      });
      return;
    }

    setUploading(true);
    try {
      const imageUrls: any = {};

      for (const [size, imageFile] of Object.entries(imageFiles)) {
        if (imageFile.file) {
          const url = await uploadImage(imageFile.file, size);
          if (url) {
            imageUrls[`image_${size}`] = url;
          }
        }
      }

      const fallbackUrl = imageUrls.image_large || imageUrls.image_medium || imageUrls.image_small || imageUrls.image_mobile || editingAd?.image_url || '';

      const adData = {
        ad_group: formData.ad_group,
        image_url: fallbackUrl,
        ...imageUrls,
        link_url: formData.link_url,
        active: formData.active,
        display_order: formData.display_order,
        start_date: formData.start_date || null,
        end_date: formData.end_date || null,
      };

      if (editingAd) {
        const { error } = await supabase
          .from('ads')
          .update(adData)
          .eq('id', editingAd.id);

        if (error) throw error;
        toast({
          title: 'Success',
          description: 'Ad updated successfully',
        });
      } else {
        const { error } = await supabase.from('ads').insert({
          ...adData,
          created_by: profile?.id,
        });

        if (error) throw error;
        toast({
          title: 'Success',
          description: 'Ad created successfully',
        });
      }

      setIsDialogOpen(false);
      resetForm();
      fetchAds();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this ad?')) return;

    try {
      const { error } = await supabase.from('ads').delete().eq('id', id);

      if (error) throw error;
      toast({
        title: 'Success',
        description: 'Ad deleted successfully',
      });
      fetchAds();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleEdit = (ad: Ad) => {
    setEditingAd(ad);
    setFormData({
      ad_group: ad.ad_group,
      link_url: ad.link_url,
      active: ad.active,
      display_order: ad.display_order,
      start_date: ad.start_date ? new Date(ad.start_date).toISOString().slice(0, 16) : '',
      end_date: ad.end_date ? new Date(ad.end_date).toISOString().slice(0, 16) : '',
    });
    setImageFiles({
      mobile: { file: null, preview: ad.image_mobile || '' },
      small: { file: null, preview: ad.image_small || '' },
      medium: { file: null, preview: ad.image_medium || '' },
      large: { file: null, preview: ad.image_large || '' },
    });
    setIsDialogOpen(true);
  };

  const handlePreview = (ad: Ad) => {
    setPreviewAd(ad);
    setIsPreviewOpen(true);
  };

  const resetForm = () => {
    setEditingAd(null);
    setFormData({
      ad_group: 1,
      link_url: '',
      active: true,
      display_order: 1,
      start_date: '',
      end_date: '',
    });
    setImageFiles({
      mobile: { file: null, preview: '' },
      small: { file: null, preview: '' },
      medium: { file: null, preview: '' },
      large: { file: null, preview: '' },
    });
  };

  const getScheduleStatus = (ad: Ad) => {
    const now = new Date();
    const startDate = ad.start_date ? new Date(ad.start_date) : null;
    const endDate = ad.end_date ? new Date(ad.end_date) : null;

    if (startDate && startDate > now) {
      return { status: 'scheduled', label: 'Scheduled', color: 'bg-blue-100 text-blue-800' };
    } else if (endDate && endDate < now) {
      return { status: 'expired', label: 'Expired', color: 'bg-red-100 text-red-800' };
    } else if ((!startDate || startDate <= now) && (!endDate || endDate >= now)) {
      return { status: 'live', label: 'Live', color: 'bg-green-100 text-green-800' };
    }
    return { status: 'inactive', label: 'Inactive', color: 'bg-gray-100 text-gray-800' };
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const toggleActive = async (ad: Ad) => {
    try {
      const { error } = await supabase
        .from('ads')
        .update({ active: !ad.active })
        .eq('id', ad.id);

      if (error) throw error;
      fetchAds();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const groupedAds = {
    1: ads.filter((ad) => ad.ad_group === 1),
    2: ads.filter((ad) => ad.ad_group === 2),
    3: ads.filter((ad) => ad.ad_group === 3),
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Advertising Management</h2>
          <p className="text-gray-600 mt-1">Manage responsive ad banners displayed on the home page</p>
        </div>
        <Dialog
          open={isDialogOpen}
          onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) resetForm();
          }}
        >
          <DialogTrigger asChild>
            <Button className="bg-[#0C032B] hover:bg-[#0C032B]/90 text-[#00B2BF]">
              <Plus className="h-4 w-4 mr-2" />
              Add New Ad
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingAd ? 'Edit Ad' : 'Create New Ad'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="ad_group">Ad Group (1-3)</Label>
                  <Select
                    value={String(formData.ad_group)}
                    onValueChange={(value) =>
                      setFormData({ ...formData, ad_group: parseInt(value) })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select ad group" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">Group 1 (Top)</SelectItem>
                      <SelectItem value="2">Group 2 (Middle)</SelectItem>
                      <SelectItem value="3">Group 3 (Bottom)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="display_order">Display Order (1-3)</Label>
                  <Select
                    value={String(formData.display_order)}
                    onValueChange={(value) =>
                      setFormData({ ...formData, display_order: parseInt(value) })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select display order" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 (First)</SelectItem>
                      <SelectItem value="2">2 (Second)</SelectItem>
                      <SelectItem value="3">3 (Third)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="link_url">Link URL</Label>
                <Input
                  id="link_url"
                  type="url"
                  placeholder="https://example.com"
                  value={formData.link_url}
                  onChange={(e) =>
                    setFormData({ ...formData, link_url: e.target.value })
                  }
                  required
                />
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="active"
                  checked={formData.active}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, active: checked })
                  }
                />
                <Label htmlFor="active">Active</Label>
              </div>

              <div className="border-t pt-4 space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="h-5 w-5 text-gray-600" />
                  <h3 className="font-semibold text-lg">Schedule (Optional)</h3>
                </div>
                <p className="text-sm text-gray-600">
                  Set when this ad should start and stop displaying. Leave blank for immediate/indefinite display.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="start_date" className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      Start Date & Time
                    </Label>
                    <Input
                      id="start_date"
                      type="datetime-local"
                      value={formData.start_date}
                      onChange={(e) =>
                        setFormData({ ...formData, start_date: e.target.value })
                      }
                    />
                    <p className="text-xs text-gray-500">
                      When the ad should start displaying
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="end_date" className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      End Date & Time
                    </Label>
                    <Input
                      id="end_date"
                      type="datetime-local"
                      value={formData.end_date}
                      onChange={(e) =>
                        setFormData({ ...formData, end_date: e.target.value })
                      }
                      min={formData.start_date}
                    />
                    <p className="text-xs text-gray-500">
                      When the ad should stop displaying
                    </p>
                  </div>
                </div>

                {formData.start_date && formData.end_date && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-sm text-blue-900">
                      <strong>Duration:</strong> {formatDate(formData.start_date)} → {formatDate(formData.end_date)}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="border-t pt-4">
                  <h3 className="font-semibold text-lg mb-4">Responsive Images</h3>
                  <p className="text-sm text-gray-600 mb-4">
                    Upload different images optimized for each screen size. At least one image is required.
                  </p>

                  <Tabs defaultValue="mobile" className="w-full">
                    <TabsList className="grid w-full grid-cols-4">
                      {Object.entries(RESPONSIVE_SIZES).map(([key, config]) => {
                        const Icon = config.icon;
                        return (
                          <TabsTrigger key={key} value={key} className="gap-2">
                            <Icon className="h-4 w-4" />
                            {config.label}
                          </TabsTrigger>
                        );
                      })}
                    </TabsList>

                    {Object.entries(RESPONSIVE_SIZES).map(([key, config]) => (
                      <TabsContent key={key} value={key} className="space-y-4">
                        <div className="bg-gray-50 p-4 rounded-lg">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <h4 className="font-medium">{config.label} Screen</h4>
                              <p className="text-sm text-gray-600">
                                Breakpoint: {config.breakpoint} | Recommended: {config.width}×{config.height}px
                              </p>
                            </div>
                          </div>

                          {imageFiles[key as keyof typeof imageFiles].preview ? (
                            <div className="space-y-3">
                              <div className="relative border-2 border-gray-300 rounded-lg overflow-hidden">
                                <img
                                  src={imageFiles[key as keyof typeof imageFiles].preview}
                                  alt={`${config.label} preview`}
                                  className="w-full object-cover"
                                  style={{ height: `${config.height}px` }}
                                />
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="destructive"
                                  className="absolute top-2 right-2"
                                  onClick={() => removeImage(key as keyof typeof imageFiles)}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-gray-400 transition-colors">
                              <Upload className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                              <Label
                                htmlFor={`file-${key}`}
                                className="cursor-pointer text-[#00B2BF] hover:text-[#00B2BF]/90 font-medium"
                              >
                                Click to upload or drag and drop
                              </Label>
                              <p className="text-sm text-gray-500 mt-2">
                                PNG, JPG or WebP (recommended: {config.width}×{config.height}px)
                              </p>
                              <Input
                                id={`file-${key}`}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => handleFileChange(key as keyof typeof imageFiles, e)}
                              />
                            </div>
                          )}
                        </div>
                      </TabsContent>
                    ))}
                  </Tabs>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsDialogOpen(false);
                    resetForm();
                  }}
                  disabled={uploading}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-[#0C032B] hover:bg-[#0C032B]/90 text-[#00B2BF]"
                  disabled={uploading}
                >
                  {uploading ? 'Uploading...' : editingAd ? 'Update Ad' : 'Create Ad'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-semibold text-blue-900 mb-2">Responsive Image Guidelines</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          {Object.entries(RESPONSIVE_SIZES).map(([key, config]) => {
            const Icon = config.icon;
            return (
              <div key={key} className="flex items-start gap-2">
                <Icon className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <p className="font-medium text-blue-900">{config.label}</p>
                  <p className="text-blue-700">{config.breakpoint}</p>
                  <p className="text-blue-600 text-xs">{config.width}×{config.height}px</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-6">
        {[1, 2, 3].map((group) => (
          <Card key={group}>
            <CardHeader>
              <CardTitle>
                Ad Group {group} - {group === 1 ? 'Top' : group === 2 ? 'Middle' : 'Bottom'}{' '}
                ({groupedAds[group as keyof typeof groupedAds].length}/3 ads)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {groupedAds[group as keyof typeof groupedAds].length === 0 ? (
                <p className="text-gray-500 text-center py-8">No ads in this group</p>
              ) : (
                <div className="space-y-4">
                  {groupedAds[group as keyof typeof groupedAds].map((ad) => (
                    <div
                      key={ad.id}
                      className="flex items-center gap-4 p-4 border rounded-lg"
                    >
                      <div className="w-32 h-20 flex-shrink-0">
                        <img
                          src={ad.image_large || ad.image_medium || ad.image_small || ad.image_mobile || ad.image_url}
                          alt="Ad"
                          className="w-full h-full object-cover rounded"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold">Order: {ad.display_order}</p>
                        <p className="text-sm text-gray-600 truncate">{ad.link_url}</p>
                        <div className="flex items-center gap-2 mt-2 flex-wrap">
                          <span
                            className={`text-xs px-2 py-1 rounded ${
                              ad.active
                                ? 'bg-green-100 text-green-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {ad.active ? 'Active' : 'Inactive'}
                          </span>
                          {ad.active && (
                            <span className={`text-xs px-2 py-1 rounded flex items-center gap-1 ${getScheduleStatus(ad).color}`}>
                              <Clock className="h-3 w-3" /> {getScheduleStatus(ad).label}
                            </span>
                          )}
                          {ad.image_mobile && (
                            <span className="text-xs px-2 py-1 rounded bg-blue-100 text-blue-800 flex items-center gap-1">
                              <Smartphone className="h-3 w-3" /> Mobile
                            </span>
                          )}
                          {ad.image_small && (
                            <span className="text-xs px-2 py-1 rounded bg-blue-100 text-blue-800 flex items-center gap-1">
                              <Tablet className="h-3 w-3" /> Small
                            </span>
                          )}
                          {ad.image_medium && (
                            <span className="text-xs px-2 py-1 rounded bg-blue-100 text-blue-800 flex items-center gap-1">
                              <Monitor className="h-3 w-3" /> Medium
                            </span>
                          )}
                          {ad.image_large && (
                            <span className="text-xs px-2 py-1 rounded bg-blue-100 text-blue-800 flex items-center gap-1">
                              <Tv className="h-3 w-3" /> Large
                            </span>
                          )}
                        </div>
                        {(ad.start_date || ad.end_date) && (
                          <div className="text-xs text-gray-500 mt-2">
                            {ad.start_date && (
                              <div>Start: {formatDate(ad.start_date)}</div>
                            )}
                            {ad.end_date && (
                              <div>End: {formatDate(ad.end_date)}</div>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2 flex-shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handlePreview(ad)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toggleActive(ad)}
                        >
                          <Switch checked={ad.active} />
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleEdit(ad)}>
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDelete(ad.id)}
                          className="text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-5xl">
          <DialogHeader>
            <DialogTitle>Ad Preview - All Responsive Sizes</DialogTitle>
          </DialogHeader>
          {previewAd && (
            <div className="space-y-6">
              {Object.entries(RESPONSIVE_SIZES).map(([key, config]) => {
                const Icon = config.icon;
                const imageUrl = previewAd[`image_${key}` as keyof Ad] || previewAd.image_url;
                return (
                  <div key={key} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Icon className="h-5 w-5" />
                      <h4 className="font-medium">{config.label} ({config.breakpoint})</h4>
                    </div>
                    <div className="border rounded-lg overflow-hidden bg-gray-100">
                      <img
                        src={imageUrl as string}
                        alt={`${config.label} preview`}
                        className="w-full object-cover"
                        style={{ height: `${config.height}px` }}
                      />
                    </div>
                  </div>
                );
              })}
              <div className="pt-4 border-t space-y-3">
                <p>
                  <span className="font-semibold">Link:</span>{' '}
                  <a
                    href={previewAd.link_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    {previewAd.link_url}
                  </a>
                </p>
                <p>
                  <span className="font-semibold">Group:</span> {previewAd.ad_group}
                </p>
                <p>
                  <span className="font-semibold">Display Order:</span>{' '}
                  {previewAd.display_order}
                </p>
                <p>
                  <span className="font-semibold">Status:</span>{' '}
                  <span className={`text-xs px-2 py-1 rounded ${getScheduleStatus(previewAd).color}`}>
                    {getScheduleStatus(previewAd).label}
                  </span>
                </p>
                {(previewAd.start_date || previewAd.end_date) && (
                  <div className="bg-gray-50 rounded-lg p-3 space-y-1">
                    <p className="font-semibold text-sm flex items-center gap-2">
                      <Calendar className="h-4 w-4" /> Schedule
                    </p>
                    {previewAd.start_date && (
                      <p className="text-sm">
                        <span className="font-medium">Start:</span> {formatDate(previewAd.start_date)}
                      </p>
                    )}
                    {previewAd.end_date && (
                      <p className="text-sm">
                        <span className="font-medium">End:</span> {formatDate(previewAd.end_date)}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
