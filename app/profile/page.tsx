'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Navbar } from '@/components/Navbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { supabase, Database } from '@/lib/supabase';
import { RefreshCw, Edit, MapPin, Mail, Phone, Shield, Trash2 } from 'lucide-react';
import { ListingRemovalDialog } from '@/components/ListingRemovalDialog';
import { NoMatchFeedbackDialog } from '@/components/NoMatchFeedbackDialog';
import { TestimonialDialog } from '@/components/TestimonialDialog';
import { SuccessConfirmationDialog } from '@/components/SuccessConfirmationDialog';
import { UserBadges } from '@/components/UserBadges';
import { useToast } from '@/hooks/use-toast';

type Listing = Database['public']['Tables']['listings']['Row'];

export default function ProfilePage() {
  const { user, profile } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingListing, setRemovingListing] = useState<Listing | null>(null);
  const [removalReason, setRemovalReason] = useState<'successful_swap' | 'item_unavailable' | 'no_match' | null>(null);
  const [showNoMatchFeedback, setShowNoMatchFeedback] = useState(false);
  const [showTestimonial, setShowTestimonial] = useState(false);
  const [showSuccessConfirmation, setShowSuccessConfirmation] = useState(false);
  const [noMatchDetails, setNoMatchDetails] = useState<string>('');
  const [userHasBadge, setUserHasBadge] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (!user || !profile) {
      router.push('/');
      return;
    }
    fetchListings();
    checkForBadge();
  }, [user, profile, router]);

  const fetchListings = async () => {
    if (!profile) return;
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from('listings')
        .select('*')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setListings(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const toggleListingStatus = async (id: string, currentStatus: boolean) => {
    await supabase
      .from('listings')
      .update({ is_active: !currentStatus })
      .eq('id', id);
    fetchListings();
  };

  const checkForBadge = async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('user_badges')
      .select('*')
      .eq('user_id', profile.id)
      .eq('badge_type', 'verified_swapper')
      .maybeSingle();

    setUserHasBadge(!!data);
  };

  const handleRemoveListing = (listing: Listing) => {
    setRemovingListing(listing);
  };

  const handleReasonSelected = (reason: 'successful_swap' | 'item_unavailable' | 'no_match') => {
    setRemovalReason(reason);
    setRemovingListing(null);

    if (reason === 'successful_swap') {
      setShowTestimonial(true);
    } else if (reason === 'no_match') {
      setShowNoMatchFeedback(true);
    } else {
      performListingRemoval(reason, '');
    }
  };

  const handleNoMatchFeedback = (feedback: string) => {
    setNoMatchDetails(feedback);
    setShowNoMatchFeedback(false);
    performListingRemoval('no_match', feedback);
  };

  const handleTestimonialSubmit = async (testimonialData: {
    testimonialText: string;
    rating: number;
    canPublish: boolean;
  }) => {
    setShowTestimonial(false);

    if (!removingListing || !profile) return;

    try {
      const { data: removalData, error: removalError } = await supabase
        .from('listing_removals')
        .insert({
          user_id: profile.id,
          listing_id: removingListing.id,
          listing_title: removingListing.offered_title,
          listing_category: removingListing.offered_category,
          removal_reason: 'successful_swap',
        })
        .select()
        .single();

      if (removalError) throw removalError;

      if (testimonialData.testimonialText.trim()) {
        const { error: testimonialError } = await supabase
          .from('testimonials')
          .insert({
            user_id: profile.id,
            listing_removal_id: removalData.id,
            testimonial_text: testimonialData.testimonialText,
            rating: testimonialData.rating,
            can_publish: testimonialData.canPublish,
            category: removingListing.offered_category,
          });

        if (testimonialError) throw testimonialError;
      }

      await supabase
        .from('listings')
        .delete()
        .eq('id', removingListing.id);

      checkForBadge();
      setShowSuccessConfirmation(true);
      fetchListings();

      toast({
        title: t.common.success,
        description: 'Listing removed and feedback saved',
      });
    } catch (error: any) {
      toast({
        title: t.common.error,
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const performListingRemoval = async (reason: string, details: string) => {
    if (!removingListing || !profile) return;

    try {
      await supabase
        .from('listing_removals')
        .insert({
          user_id: profile.id,
          listing_id: removingListing.id,
          listing_title: removingListing.offered_title,
          listing_category: removingListing.offered_category,
          removal_reason: reason,
          no_match_details: details || null,
        });

      await supabase
        .from('listings')
        .delete()
        .eq('id', removingListing.id);

      fetchListings();

      toast({
        title: t.common.success,
        description: 'Listing removed',
      });

      setRemovalReason(null);
    } catch (error: any) {
      toast({
        title: t.common.error,
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex justify-center items-center py-12">
          <RefreshCw className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <Card className="mb-8">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <Avatar className="h-24 w-24">
                <AvatarImage src={profile?.profile_image_url || undefined} />
                <AvatarFallback className="text-2xl">{profile?.full_name[0] || 'U'}</AvatarFallback>
              </Avatar>
              <div className="flex-1 text-center sm:text-left">
                <h1 className="text-2xl font-bold mb-2">{profile?.full_name}</h1>
                <div className="space-y-1 text-gray-600">
                  <p className="flex items-center justify-center sm:justify-start gap-2">
                    <MapPin className="h-4 w-4" />
                    {profile?.city}
                  </p>
                  <p className="flex items-center justify-center sm:justify-start gap-2">
                    <Mail className="h-4 w-4" />
                    {profile?.email}
                  </p>
                  {profile?.phone && (
                    <p className="flex items-center justify-center sm:justify-start gap-2">
                      <Phone className="h-4 w-4" />
                      {profile.phone}
                    </p>
                  )}
                </div>
                <div className="mt-3">
                  <UserBadges userId={profile?.id || ''} />
                </div>
              </div>
              <div className="flex gap-2">
                {(profile as any)?.is_admin && (
                  <Button
                    variant="default"
                    onClick={() => router.push('/admin')}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                  >
                    <Shield className="h-4 w-4 mr-2" />
                    Admin Panel
                  </Button>
                )}
                <Button variant="outline" onClick={() => router.push('/profile-setup')}>
                  <Edit className="h-4 w-4 mr-2" />
                  {t.profile.edit_profile}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>{t.profile.my_listings}</CardTitle>
              <Button
                onClick={() => router.push('/listings/new')}
                className="bg-[#0C032B] hover:bg-[#0C032B]/90 text-[#00B2BF]"
              >
                {t.listing.add_listing}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {listings.length === 0 ? (
              <p className="text-center py-8 text-gray-500">No listings yet</p>
            ) : (
              <div className="space-y-4">
                {listings.map((listing) => (
                  <Card key={listing.id}>
                    <CardContent className="p-4">
                      <div className="flex gap-4">
                        {listing.offered_photos.length > 0 ? (
                          <img
                            src={listing.offered_photos[0]}
                            alt={listing.offered_title}
                            className="w-24 h-24 object-cover rounded"
                          />
                        ) : (
                          <div className="w-24 h-24 bg-gradient-to-br from-[#CCF3F5] to-[#CCF3F5] rounded flex items-center justify-center">
                            <span className="text-3xl">📦</span>
                          </div>
                        )}
                        <div className="flex-1">
                          <div className="flex items-start justify-between mb-2">
                            <h3 className="font-semibold text-lg">{listing.offered_title}</h3>
                            <Badge variant={listing.is_active ? 'default' : 'secondary'}>
                              {listing.is_active ? t.listing.active : t.listing.inactive}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                            {listing.offered_description}
                          </p>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => router.push(`/listings/new?edit=${listing.id}`)}
                            >
                              <Edit className="h-4 w-4 mr-1" />
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => toggleListingStatus(listing.id, listing.is_active)}
                            >
                              {listing.is_active ? t.listing.inactive : t.listing.active}
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleRemoveListing(listing)}
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Remove
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {removingListing && (
        <ListingRemovalDialog
          open={!!removingListing}
          onClose={() => setRemovingListing(null)}
          listingId={removingListing.id}
          listingTitle={removingListing.offered_title}
          listingCategory={removingListing.offered_category}
          onReasonSelected={handleReasonSelected}
        />
      )}

      <NoMatchFeedbackDialog
        open={showNoMatchFeedback}
        onClose={() => setShowNoMatchFeedback(false)}
        onFeedbackSubmit={handleNoMatchFeedback}
      />

      <TestimonialDialog
        open={showTestimonial}
        onClose={() => setShowTestimonial(false)}
        onSubmit={handleTestimonialSubmit}
        showBadgeAward={!userHasBadge}
      />

      <SuccessConfirmationDialog
        open={showSuccessConfirmation}
        onClose={() => setShowSuccessConfirmation(false)}
        onGoHome={() => router.push('/explore')}
      />
    </div>
  );
}
