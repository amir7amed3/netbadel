'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { supabase, Database } from '@/lib/supabase';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MapPin, RefreshCw, Search, Sparkles, Flag, Heart, SlidersHorizontal, Eye, Edit } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { ViewingIndicator } from '@/components/ViewingIndicator';
import { LiveActivityFeed } from '@/components/LiveActivityFeed';
import { LiveStatsBar } from '@/components/LiveStatsBar';
import { SimulationBanner } from '@/components/SimulationBanner';
import { ReportItemDialog } from '@/components/ReportItemDialog';
import { TrustLevelBadge } from '@/components/TrustLevelBadge';
import { AdCarousel } from '@/components/AdCarousel';
import { useDemo } from '@/contexts/DemoContext';
import { DEMO_LISTINGS } from '@/lib/demoData';
import { getMatchQuality } from '@/lib/priceRangeMatching';
import { toArabicNumerals } from '@/lib/utils';
import { ListingTags } from '@/components/ListingTags';
import { shouldShowCondition, shouldShowUsageLevel, shouldShowFinishingLevel } from '@/lib/tagVisibility';

type Listing = Database['public']['Tables']['listings']['Row'] & {
  users: Database['public']['Tables']['users']['Row'];
};

export default function ExplorePage() {
  const { user, profile } = useAuth();
  const { t, language } = useLanguage();
  const { isDemoMode, demoAds } = useDemo();
  const router = useRouter();
  const { toast } = useToast();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [priceRangeFilter, setPriceRangeFilter] = useState('all');
  const [conditionFilter, setConditionFilter] = useState('all');
  const [usageLevelFilter, setUsageLevelFilter] = useState('all');
  const [swapPreferenceFilter, setSwapPreferenceFilter] = useState('all');
  const [finishingLevelFilter, setFinishingLevelFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [userRequests, setUserRequests] = useState<Set<string>>(new Set());
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [reportingListingId, setReportingListingId] = useState<string | null>(null);
  const [adGroup1, setAdGroup1] = useState<any[]>([]);
  const [adGroup2, setAdGroup2] = useState<any[]>([]);
  const [adGroup3, setAdGroup3] = useState<any[]>([]);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchListings();
    }, 300); // Debounce search by 300ms

    return () => clearTimeout(timer);
  }, [search, category, cityFilter, priceRangeFilter, conditionFilter, usageLevelFilter, swapPreferenceFilter, finishingLevelFilter, isDemoMode]);

  useEffect(() => {
    if (profile) {
      fetchFavorites();
      fetchUserRequests();
    }
  }, [profile]);

  useEffect(() => {
    fetchAds();
  }, [isDemoMode, demoAds]);

  const fetchAds = async () => {
    if (isDemoMode) {
      setAdGroup1(demoAds.filter(ad => ad.ad_group === 1 && ad.active));
      setAdGroup2(demoAds.filter(ad => ad.ad_group === 2 && ad.active));
      setAdGroup3(demoAds.filter(ad => ad.ad_group === 3 && ad.active));
    } else {
      const { data: ads1 } = await supabase
        .from('active_ads')
        .select('*')
        .eq('ad_group', 1)
        .order('display_order', { ascending: true });

      const { data: ads2 } = await supabase
        .from('active_ads')
        .select('*')
        .eq('ad_group', 2)
        .order('display_order', { ascending: true });

      const { data: ads3 } = await supabase
        .from('active_ads')
        .select('*')
        .eq('ad_group', 3)
        .order('display_order', { ascending: true });

      if (ads1) setAdGroup1(ads1);
      if (ads2) setAdGroup2(ads2);
      if (ads3) setAdGroup3(ads3);
    }
  };

  const fetchUserRequests = async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('netbadel_requests')
      .select('to_listing_id')
      .eq('from_user_id', profile.id);

    if (data) {
      setUserRequests(new Set(data.map(r => r.to_listing_id)));
    }
  };

  const fetchFavorites = async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('favorites')
      .select('listing_id')
      .eq('user_id', profile.id);

    if (data) {
      setFavorites(new Set(data.map(f => f.listing_id)));
    }
  };

  const toggleFavorite = async (listingId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    if (!profile) {
      toast({
        title: t.common.error,
        description: 'Please login to save favorites',
        variant: 'destructive',
      });
      return;
    }

    const isFavorited = favorites.has(listingId);

    try {
      if (isFavorited) {
        const { error } = await supabase
          .from('favorites')
          .delete()
          .eq('user_id', profile.id)
          .eq('listing_id', listingId);

        if (error) throw error;

        setFavorites(prev => {
          const newSet = new Set(prev);
          newSet.delete(listingId);
          return newSet;
        });

        toast({
          title: t.common.success,
          description: 'Removed from favorites',
        });
      } else {
        const { error } = await supabase
          .from('favorites')
          .insert({ user_id: profile.id, listing_id: listingId });

        if (error) throw error;

        setFavorites(prev => new Set([...Array.from(prev), listingId]));

        toast({
          title: t.common.success,
          description: 'Added to favorites',
        });
      }
    } catch (error: any) {
      toast({
        title: t.common.error,
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const fetchListings = async () => {
    setLoading(true);
    try {
      if (isDemoMode) {
        let filteredData = [...DEMO_LISTINGS];

        if (category !== 'all') {
          filteredData = filteredData.filter(l => l.offered_category === category);
        }

        if (cityFilter !== 'all') {
          filteredData = filteredData.filter((l: any) => l.users.city === cityFilter);
        }

        if (priceRangeFilter !== 'all') {
          filteredData = filteredData.filter((l: any) => l.price_range === priceRangeFilter);
        }

        if (conditionFilter !== 'all') {
          filteredData = filteredData.filter((l: any) => l.condition === conditionFilter);
        }

        if (usageLevelFilter !== 'all') {
          filteredData = filteredData.filter((l: any) => l.usage_level === usageLevelFilter);
        }

        if (swapPreferenceFilter !== 'all') {
          filteredData = filteredData.filter((l: any) => l.swap_preference === swapPreferenceFilter);
        }

        if (finishingLevelFilter !== 'all') {
          filteredData = filteredData.filter((l: any) => l.finishing_level === finishingLevelFilter);
        }

        if (search) {
          filteredData = filteredData.filter((l: any) =>
            l.offered_title.toLowerCase().includes(search.toLowerCase()) ||
            l.offered_description.toLowerCase().includes(search.toLowerCase())
          );
        }

        setListings(filteredData as any);
        setLoading(false);
        return;
      }

      let query = supabase
        .from('listings')
        .select('*, users!listings_user_id_fkey(*)')
        .eq('is_active', true)
        .eq('approval_status', 'approved')
        .order('created_at', { ascending: false });

      if (category !== 'all') {
        query = query.eq('offered_category', category);
      }

      const { data, error } = await query;

      if (error) throw error;

      let filteredData = data as Listing[];

      if (cityFilter !== 'all') {
        filteredData = filteredData.filter((l: Listing) => l.users.city === cityFilter);
      }

      if (search) {
        filteredData = filteredData.filter((l: Listing) =>
          l.offered_title.toLowerCase().includes(search.toLowerCase()) ||
          l.offered_description.toLowerCase().includes(search.toLowerCase())
        );
      }

      setListings(filteredData);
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

  const handleNetbadel = async (listing: Listing) => {
    if (!profile) return;

    const { data: myListings } = await supabase
      .from('listings')
      .select('*')
      .eq('user_id', profile.id)
      .eq('is_active', true)
      .limit(1)
      .maybeSingle();

    if (!myListings) {
      toast({
        title: t.common.error,
        description: 'You need to create a listing first',
        variant: 'destructive',
      });
      router.push('/listings/new');
      return;
    }

    try {
      const { error } = await supabase.from('netbadel_requests').insert({
        from_user_id: profile.id,
        to_user_id: listing.user_id,
        from_listing_id: myListings.id,
        to_listing_id: listing.id,
      });

      if (error) throw error;

      toast({
        title: t.common.success,
        description: 'Request sent successfully!',
      });

      fetchUserRequests();
    } catch (error: any) {
      toast({
        title: t.common.error,
        description: error.message,
        variant: 'destructive',
      });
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

  const showConditionFilter = category === 'all' || shouldShowCondition(category, t);
  const showUsageLevelFilter = category === 'all' || shouldShowUsageLevel(category, t);
  const showFinishingFilter = category === 'all' || shouldShowFinishingLevel(category, t);

  const getMatchQualityBadge = (listing: any) => {
    if (!profile || !listing.price_range) return null;

    const userPriceRange = (profile as any).price_range || '100k_to_500k';
    const userFlexible = (profile as any).flexible_exchange || false;

    const quality = getMatchQuality(
      userPriceRange as any,
      listing.price_range as any,
      userFlexible,
      listing.flexible_exchange
    );

    if (quality >= 1.0) {
      return (
        <Badge variant="default" className="bg-green-500 hover:bg-green-600 text-white gap-1">
          <Sparkles className="h-3 w-3" />
          {t.match_labels.exact_match}
        </Badge>
      );
    }

    if (quality >= 0.7) {
      return (
        <Badge variant="default" className="bg-blue-500 hover:bg-blue-600 text-white">
          {t.match_labels.close_match}
        </Badge>
      );
    }

    if (listing.flexible_exchange) {
      return (
        <Badge variant="outline" className="border-purple-500 text-purple-700">
          {t.match_labels.flexible_deal}
        </Badge>
      );
    }

    return null;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <SimulationBanner />
      <LiveStatsBar />
      <LiveActivityFeed />

      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder={t.explore.search}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>

            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" className="w-full sm:w-auto gap-2">
                  <SlidersHorizontal className="h-4 w-4" />
                  Search Filters
                </Button>
              </SheetTrigger>
              <SheetContent className="w-full sm:max-w-md overflow-y-auto">
                <SheetHeader>
                  <SheetTitle>Search Filters</SheetTitle>
                </SheetHeader>
                <div className="space-y-6 mt-6">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Category</label>
                    <Select value={category} onValueChange={setCategory}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">{t.explore.all_categories}</SelectItem>
                        {categories.map(({ key, value }) => (
                          <SelectItem key={key} value={value}>
                            {value}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-2 block">City</label>
                    <Select value={cityFilter} onValueChange={setCityFilter}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">{t.explore.all_cities}</SelectItem>
                        {cities.map(({ key, value }) => (
                          <SelectItem key={key} value={value}>
                            {value}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-2 block">Price Range</label>
                    <Select value={priceRangeFilter} onValueChange={setPriceRangeFilter}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">{t.explore.all_price_ranges}</SelectItem>
                        {priceRanges.map(({ key, value }) => (
                          <SelectItem key={key} value={key}>
                            {value}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {showConditionFilter && (
                    <div>
                      <label className="text-sm font-medium mb-2 block">Condition</label>
                      <Select value={conditionFilter} onValueChange={setConditionFilter}>
                        <SelectTrigger>
                          <SelectValue placeholder={t.listing.condition} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Conditions</SelectItem>
                          {conditions.map(({ key, value }) => (
                            <SelectItem key={key} value={key}>
                              {value}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {showUsageLevelFilter && (
                    <div>
                      <label className="text-sm font-medium mb-2 block">Usage Level</label>
                      <Select value={usageLevelFilter} onValueChange={setUsageLevelFilter}>
                        <SelectTrigger>
                          <SelectValue placeholder={t.listing.usage_level} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Usage Levels</SelectItem>
                          {usageLevels.map(({ key, value }) => (
                            <SelectItem key={key} value={key}>
                              {value}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div>
                    <label className="text-sm font-medium mb-2 block">Swap Preference</label>
                    <Select value={swapPreferenceFilter} onValueChange={setSwapPreferenceFilter}>
                      <SelectTrigger>
                        <SelectValue placeholder={t.listing.swap_preference} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Preferences</SelectItem>
                        {swapPreferences.map(({ key, value }) => (
                          <SelectItem key={key} value={key}>
                            {value}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {showFinishingFilter && (
                    <div>
                      <label className="text-sm font-medium mb-2 block">Finishing Level</label>
                      <Select value={finishingLevelFilter} onValueChange={setFinishingLevelFilter}>
                        <SelectTrigger>
                          <SelectValue placeholder={t.listing.finishing_level} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Finishing</SelectItem>
                          {finishingLevels.map(({ key, value }) => (
                            <SelectItem key={key} value={key}>
                              {value}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <Button onClick={fetchListings} className="w-full">
                    Apply Filters
                  </Button>
                </div>
              </SheetContent>
            </Sheet>

            <Button onClick={fetchListings} variant="outline" size="icon">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <RefreshCw className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : listings.length === 0 ? (
          <div className="text-center py-12 text-gray-500">{t.explore.no_listings}</div>
        ) : (
          <>
            {adGroup1.length > 0 && (
              <div className="mb-8">
                <AdCarousel ads={adGroup1} />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((listing, index) => (
              <>
                {index === Math.floor(listings.length / 2) && adGroup2.length > 0 && (
                  <div className="col-span-1 sm:col-span-2 lg:col-span-3 my-6">
                    <AdCarousel ads={adGroup2} />
                  </div>
                )}
                <Card key={listing.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <CardHeader className="p-0">
                  <div
                    className="relative group cursor-pointer"
                    onClick={() => setSelectedListing(listing)}
                  >
                    {listing.offered_photos.length > 0 ? (
                      <img
                        src={listing.offered_photos[0]}
                        alt={listing.offered_title}
                        className="w-full h-48 object-cover"
                      />
                    ) : (
                      <div className="w-full h-48 bg-gradient-to-br from-[#CCF3F5] to-[#CCF3F5] flex items-center justify-center">
                        <span className="text-4xl">📦</span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <div className="text-white flex flex-col items-center gap-2">
                        <Eye className="h-8 w-8" />
                        <span className="text-sm font-medium">{t.common.learn_more}</span>
                      </div>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <p className="text-xs text-gray-500 flex items-center">
                      <MapPin className="h-3 w-3 mr-1" />
                      {listing.users.city}
                    </p>
                    <div className="flex items-center gap-2">
                      <TrustLevelBadge trustLevel={(listing.users as any).trust_level || 1} showLabel={false} />
                      <ViewingIndicator listingId={listing.id} />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mb-2">
                    {profile?.id === listing.user_id && (
                      <Badge className="bg-blue-500 hover:bg-blue-600 text-white">
                        Your Listing
                      </Badge>
                    )}
                  </div>

                  <h3 className="font-semibold text-lg mb-2 line-clamp-1">{listing.offered_title}</h3>

                  <ListingTags
                    condition={(listing as any).condition}
                    usageLevel={(listing as any).usage_level}
                    swapPreference={(listing as any).swap_preference}
                    finishingLevel={(listing as any).finishing_level}
                    category={listing.offered_category}
                  />

                  <div className="mb-2 flex flex-wrap gap-2">
                    {(listing as any).price_range && (
                      <Badge variant="default" className="bg-emerald-500 hover:bg-emerald-600 text-white">
                        {t.price_ranges[(listing as any).price_range as keyof typeof t.price_ranges]}
                      </Badge>
                    )}
                    {getMatchQualityBadge(listing)}
                    {(listing.users as any).account_status === 'under_review' && (
                      <Badge variant="outline" className="border-yellow-500 text-yellow-700">
                        {t.safety.account_under_review}
                      </Badge>
                    )}
                    {(listing as any).report_count > 0 && (
                      <Badge variant="destructive">
                        {language === 'ar'
                          ? `${toArabicNumerals((listing as any).report_count)} ${t.safety.reports}`
                          : `${(listing as any).report_count} ${t.safety.reports}`
                        }
                      </Badge>
                    )}
                  </div>

                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">{listing.offered_description}</p>

                  <div className="space-y-2">
                    <div>
                      <Badge variant="secondary" className="mb-1">
                        {t.explore.offering}
                      </Badge>
                      <p className="text-xs text-gray-500">{listing.offered_category}</p>
                    </div>
                    <div>
                      <Badge variant="outline" className="mb-1">
                        {t.explore.seeking}
                      </Badge>
                      <p className="text-xs text-gray-500">{listing.desired_category}</p>
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="p-4 pt-0 flex flex-col gap-2">
                  {profile?.id === listing.user_id ? (
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => router.push(`/listings/new?edit=${listing.id}`)}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Edit Your Listing
                    </Button>
                  ) : (
                    <>
                      <div className="flex gap-2 w-full">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => toggleFavorite(listing.id, e)}
                          className="shrink-0"
                        >
                          <Heart
                            className={`h-5 w-5 ${
                              favorites.has(listing.id)
                                ? 'fill-red-500 text-red-500'
                                : 'text-gray-400'
                            }`}
                          />
                        </Button>
                        {userRequests.has(listing.id) ? (
                          <Button variant="outline" className="flex-1" disabled>
                            {t.explore.matched}
                          </Button>
                        ) : (
                          <Button
                            className="flex-1 bg-[#0C032B] hover:bg-[#0C032B]/90 text-[#00B2BF]"
                            onClick={() => handleNetbadel(listing)}
                          >
                            <Image
                              src="/netbadel_icon.png"
                              alt="Swap"
                              width={16}
                              height={16}
                              className={language === 'ar' ? 'ml-2' : 'mr-2'}
                            />
                            {t.explore.netbadel}
                          </Button>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => setReportingListingId(listing.id)}
                      >
                        <Flag className="h-4 w-4 mr-2" />
                        {t.safety.report_item}
                      </Button>
                    </>
                  )}
                </CardFooter>
              </Card>
              </>
            ))}
          </div>

          {adGroup3.length > 0 && (
            <div className="mt-8">
              <AdCarousel ads={adGroup3} />
            </div>
          )}
          </>
        )}
      </div>

      <Dialog open={!!selectedListing} onOpenChange={() => setSelectedListing(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedListing && (
            <>
              <DialogHeader>
                <DialogTitle className="text-2xl">{selectedListing.offered_title}</DialogTitle>
                <DialogDescription className="flex items-center text-sm">
                  <MapPin className="h-4 w-4 mr-1" />
                  {selectedListing.users.city}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6">
                {selectedListing.offered_photos.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2">
                    {selectedListing.offered_photos.map((photo, idx) => (
                      <img
                        key={idx}
                        src={photo}
                        alt={`${selectedListing.offered_title} ${idx + 1}`}
                        className="w-full h-48 object-cover rounded-lg"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="w-full h-64 bg-gradient-to-br from-[#CCF3F5] to-[#CCF3F5] rounded-lg flex items-center justify-center">
                    <span className="text-6xl">📦</span>
                  </div>
                )}

                <div>
                  <h3 className="font-semibold text-lg mb-2">Description</h3>
                  <p className="text-gray-700">{selectedListing.offered_description}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                      <Badge variant="secondary">{t.explore.offering}</Badge>
                    </h3>
                    <p className="text-gray-700">{selectedListing.offered_category}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                      <Badge variant="outline">{t.explore.seeking}</Badge>
                    </h3>
                    <p className="text-gray-700">{selectedListing.desired_category}</p>
                    {selectedListing.desired_description && (
                      <p className="text-sm text-gray-600 mt-1">{selectedListing.desired_description}</p>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 pt-4">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={(e) => toggleFavorite(selectedListing.id, e)}
                  >
                    <Heart
                      className={`h-5 w-5 ${
                        favorites.has(selectedListing.id)
                          ? 'fill-red-500 text-red-500'
                          : 'text-gray-400'
                      }`}
                    />
                  </Button>
                  {userRequests.has(selectedListing.id) ? (
                    <Button variant="outline" className="flex-1" disabled>
                      {t.explore.matched}
                    </Button>
                  ) : (
                    <Button
                      className="flex-1 bg-[#0C032B] hover:bg-[#0C032B]/90 text-[#00B2BF]"
                      onClick={() => {
                        handleNetbadel(selectedListing);
                        setSelectedListing(null);
                      }}
                    >
                      <Image
                        src="/netbadel_icon.png"
                        alt="Swap"
                        width={16}
                        height={16}
                        className={language === 'ar' ? 'ml-2' : 'mr-2'}
                      />
                      {t.explore.netbadel}
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ReportItemDialog
        listingId={reportingListingId || ''}
        open={!!reportingListingId}
        onOpenChange={(open) => !open && setReportingListingId(null)}
      />
    </div>
  );
}
