'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Star, MapPin, ArrowRight, Zap } from 'lucide-react';
import { findPerfectMatchesForUser } from '@/lib/perfectMatchDetection';

interface PerfectMatchSectionProps {
  onListingClick: (listing: any) => void;
}

export function PerfectMatchSection({ onListingClick }: PerfectMatchSectionProps) {
  const { profile } = useAuth();
  const { language } = useLanguage();
  const [perfectMatches, setPerfectMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile) {
      loadPerfectMatches();
    }
  }, [profile]);

  const loadPerfectMatches = async () => {
    if (!profile) return;

    setLoading(true);
    try {
      const matches = await findPerfectMatchesForUser(profile.id);
      setPerfectMatches(matches.slice(0, 3));
    } catch (error) {
      console.error('Error loading perfect matches:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return null;
  }

  if (perfectMatches.length === 0) {
    return null;
  }

  return (
    <div className="py-8">
      <div className="flex items-center gap-2 mb-6">
        <div className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-r from-yellow-400 to-[#00B2BF]">
          <Star className="h-5 w-5 text-white" />
        </div>
        <h2 className="text-2xl font-bold">
          {language === 'en' ? 'Perfect Swap Matches' : 'تطابقات مثالية للتبادل'}
        </h2>
        <Badge className="ml-2 bg-gradient-to-r from-yellow-400 to-[#00B2BF]">
          <Zap className="h-3 w-3 mr-1" />
          {perfectMatches.length}
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {perfectMatches.map((listing: any) => (
          <Card
            key={listing.id}
            className="hover:shadow-xl transition-all cursor-pointer border-2 border-yellow-200 bg-gradient-to-br from-[#E6F9FA] to-[#E6F9FA]"
            onClick={() => onListingClick(listing)}
          >
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between mb-2">
                <Badge className="bg-gradient-to-r from-yellow-400 to-[#00B2BF] text-white">
                  <Star className="h-3 w-3 mr-1" />
                  {language === 'en' ? 'Perfect Match' : 'تطابق مثالي'}
                </Badge>
              </div>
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

              <div className="bg-yellow-100 border border-yellow-300 rounded-md p-2 text-xs text-yellow-800">
                {language === 'en'
                  ? '✨ This listing perfectly matches what you want!'
                  : '✨ هذا العرض يتطابق تمامًا مع ما تريد!'}
              </div>

              <Button
                className="w-full mt-2 bg-gradient-to-r from-yellow-400 to-[#00B2BF] hover:from-yellow-500 hover:to-[#00B2BF]"
              >
                {language === 'en' ? 'View Match' : 'عرض التطابق'}
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
