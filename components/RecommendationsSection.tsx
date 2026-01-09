'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Sparkles, MapPin, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { getMatchQuality } from '@/lib/priceRangeMatching';

interface Listing {
  id: string;
  offered_title: string;
  offered_description: string;
  offered_category: string;
  offered_location: string;
  desired_category: string;
  price_range?: string;
  users: {
    id: string;
    full_name: string;
    profile_image_url: string | null;
    city: string;
  };
}

interface RecommendationsSectionProps {
  userListings?: Listing[];
  onListingClick: (listing: Listing) => void;
}

export function RecommendationsSection({ userListings = [], onListingClick }: RecommendationsSectionProps) {
  const { profile } = useAuth();
  const { language } = useLanguage();
  const [recommendations, setRecommendations] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile) {
      fetchRecommendations();
    }
  }, [profile, userListings]);

  const fetchRecommendations = async () => {
    if (!profile) return;

    setLoading(true);
    try {
      const { data: allListings, error } = await supabase
        .from('listings')
        .select(`
          *,
          users:user_id (
            id,
            full_name,
            profile_image_url,
            city
          )
        `)
        .eq('is_active', true)
        .neq('user_id', profile.id)
        .limit(50);

      if (error) throw error;

      if (!allListings || allListings.length === 0) {
        setRecommendations([]);
        setLoading(false);
        return;
      }

      const scoredListings = allListings.map((listing: any) => {
        let score = 0;

        if (userListings.length > 0) {
          userListings.forEach(userListing => {
            if (listing.offered_category === userListing.desired_category) {
              score += 30;
            }
            if (userListing.price_range && listing.price_range) {
              const matchQuality = getMatchQuality(userListing.price_range, listing.price_range);
              score += matchQuality * 20;
            }
          });
        }

        if (listing.users && listing.users.city === profile.city) {
          score += 15;
        }

        score += Math.random() * 10;

        return {
          ...listing,
          score
        };
      });

      scoredListings.sort((a, b) => b.score - a.score);

      setRecommendations(scoredListings.slice(0, 6));
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="py-8">
        <div className="flex items-center gap-2 mb-6">
          <Sparkles className="h-5 w-5 text-purple-500" />
          <h2 className="text-2xl font-bold">
            {language === 'en' ? 'You Might Like' : 'قد يعجبك'}
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-48 bg-gray-200 animate-pulse rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  if (recommendations.length === 0) {
    return null;
  }

  return (
    <div className="py-8">
      <div className="flex items-center gap-2 mb-6">
        <Sparkles className="h-5 w-5 text-purple-500" />
        <h2 className="text-2xl font-bold">
          {language === 'en' ? 'You Might Like' : 'قد يعجبك'}
        </h2>
        <Badge variant="secondary" className="ml-2">
          {language === 'en' ? 'Personalized' : 'مخصص لك'}
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {recommendations.map((listing: any) => (
          <Card
            key={listing.id}
            className="hover:shadow-lg transition-shadow cursor-pointer group"
            onClick={() => onListingClick(listing)}
          >
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={listing.users?.profile_image_url || undefined} />
                    <AvatarFallback>
                      {listing.users?.full_name?.charAt(0) || '?'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-semibold">{listing.users?.full_name || 'Unknown'}</p>
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <MapPin className="h-3 w-3" />
                      <span>{listing.offered_location}</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-2">
              <CardTitle className="text-lg line-clamp-1">{listing.offered_title}</CardTitle>
              <p className="text-sm text-gray-600 line-clamp-2">{listing.offered_description}</p>

              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="text-xs">
                  {listing.offered_category}
                </Badge>
                {listing.price_range && (
                  <Badge variant="outline" className="text-xs">
                    {listing.price_range}
                  </Badge>
                )}
              </div>

              <Button
                variant="ghost"
                size="sm"
                className="w-full mt-2 group-hover:bg-purple-50"
              >
                {language === 'en' ? 'View Details' : 'عرض التفاصيل'}
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
