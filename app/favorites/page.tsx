'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase, Database } from '@/lib/supabase';
import { RefreshCw, MapPin, Heart, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { TrustLevelBadge } from '@/components/TrustLevelBadge';

type Listing = Database['public']['Tables']['listings']['Row'] & {
  users: Database['public']['Tables']['users']['Row'];
};

interface Favorite {
  id: string;
  listing_id: string;
  created_at: string;
  listings: Listing;
}

export default function FavoritesPage() {
  const { user, profile } = useAuth();
  const { t, language } = useLanguage();
  const router = useRouter();
  const { toast } = useToast();
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !profile) {
      router.push('/');
      return;
    }
    fetchFavorites();
  }, [user, profile, router]);

  const fetchFavorites = async () => {
    if (!profile) return;
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from('favorites')
        .select(`
          id,
          listing_id,
          created_at,
          listings:listing_id (
            *,
            users:user_id (*)
          )
        `)
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFavorites((data as any) || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveFavorite = async (favoriteId: string, listingTitle: string) => {
    try {
      const { error } = await supabase
        .from('favorites')
        .delete()
        .eq('id', favoriteId);

      if (error) throw error;

      toast({
        title: t.common.success,
        description: `Removed "${listingTitle}" from favorites`,
      });

      fetchFavorites();
    } catch (error: any) {
      toast({
        title: t.common.error,
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleViewListing = (listingId: string) => {
    router.push(`/explore`);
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

      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <Heart className="h-8 w-8 text-red-500 fill-red-500" />
          <h1 className="text-3xl font-bold">
            {language === 'en' ? 'My Favorites' : 'المفضلة'}
          </h1>
        </div>

        {favorites.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Heart className="h-16 w-16 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-600 text-lg mb-2">
                {language === 'en' ? 'No favorites yet' : 'لا توجد مفضلات بعد'}
              </p>
              <p className="text-gray-500 mb-4">
                {language === 'en'
                  ? 'Start adding items you like to your favorites'
                  : 'ابدأ بإضافة العناصر التي تعجبك إلى المفضلة'}
              </p>
              <Button
                onClick={() => router.push('/explore')}
                className="bg-[#0C032B] hover:bg-[#0C032B]/90 text-[#00B2BF]"
              >
                {language === 'en' ? 'Explore Items' : 'استكشف العناصر'}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {favorites.map((favorite) => {
              const listing = favorite.listings as any;
              return (
                <Card key={favorite.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                  <CardHeader className="p-0 relative">
                    {listing.offered_photos && listing.offered_photos.length > 0 ? (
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
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute top-2 right-2 bg-white/90 hover:bg-white"
                      onClick={() => handleRemoveFavorite(favorite.id, listing.offered_title)}
                    >
                      <Trash2 className="h-5 w-5 text-red-500" />
                    </Button>
                  </CardHeader>

                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <p className="text-xs text-gray-500 flex items-center">
                        <MapPin className="h-3 w-3 mr-1" />
                        {listing.users?.city || 'Unknown'}
                      </p>
                      <TrustLevelBadge trustLevel={listing.users?.trust_level || 1} showLabel={false} />
                    </div>

                    <h3 className="font-semibold text-lg mb-2 line-clamp-1">
                      {listing.offered_title}
                    </h3>

                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                      {listing.offered_description}
                    </p>

                    <div className="space-y-2">
                      <div>
                        <Badge variant="secondary" className="mb-1">
                          {language === 'en' ? 'Offering' : 'يعرض'}
                        </Badge>
                        <p className="text-xs text-gray-500">
                          {t.categories[listing.offered_category as keyof typeof t.categories] || listing.offered_category}
                        </p>
                      </div>
                      <div>
                        <Badge variant="outline" className="mb-1">
                          {language === 'en' ? 'Seeking' : 'يبحث عن'}
                        </Badge>
                        <p className="text-xs text-gray-500">
                          {t.categories[listing.desired_category as keyof typeof t.categories] || listing.desired_category}
                        </p>
                      </div>
                    </div>
                  </CardContent>

                  <CardFooter className="p-4 pt-0">
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => handleViewListing(listing.id)}
                    >
                      {language === 'en' ? 'View in Explore' : 'عرض في الاستكشاف'}
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
