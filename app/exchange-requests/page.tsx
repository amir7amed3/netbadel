'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Navbar } from '@/components/Navbar';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { supabase, Database } from '@/lib/supabase';
import { ArrowLeftRight, RefreshCw, Clock } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

type Request = Database['public']['Tables']['netbadel_requests']['Row'] & {
  from_user: Database['public']['Tables']['users']['Row'];
  to_user: Database['public']['Tables']['users']['Row'];
  from_listing: Database['public']['Tables']['listings']['Row'];
  to_listing: Database['public']['Tables']['listings']['Row'];
};

export default function ExchangeRequestsPage() {
  const { profile, loading: authLoading } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [sentRequests, setSentRequests] = useState<Request[]>([]);
  const [receivedRequests, setReceivedRequests] = useState<Request[]>([]);

  useEffect(() => {
    if (!authLoading && !profile) {
      router.push('/');
    }
  }, [profile, authLoading, router]);

  useEffect(() => {
    if (profile) {
      fetchRequests();
    }
  }, [profile]);

  const fetchRequests = async () => {
    if (!profile) return;

    setLoading(true);
    try {
      const { data: sent } = await supabase
        .from('netbadel_requests')
        .select(`
          *,
          from_user:users!netbadel_requests_from_user_id_fkey(*),
          to_user:users!netbadel_requests_to_user_id_fkey(*),
          from_listing:listings!netbadel_requests_from_listing_id_fkey(*),
          to_listing:listings!netbadel_requests_to_listing_id_fkey(*)
        `)
        .eq('from_user_id', profile.id)
        .order('created_at', { ascending: false });

      const { data: received } = await supabase
        .from('netbadel_requests')
        .select(`
          *,
          from_user:users!netbadel_requests_from_user_id_fkey(*),
          to_user:users!netbadel_requests_to_user_id_fkey(*),
          from_listing:listings!netbadel_requests_from_listing_id_fkey(*),
          to_listing:listings!netbadel_requests_to_listing_id_fkey(*)
        `)
        .eq('to_user_id', profile.id)
        .order('created_at', { ascending: false });

      setSentRequests(sent as any || []);
      setReceivedRequests(received as any || []);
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

  const RequestCard = ({ request, isSent }: { request: Request; isSent: boolean }) => {
    const otherUser = isSent ? request.to_user : request.from_user;
    const myListing = isSent ? request.from_listing : request.to_listing;
    const theirListing = isSent ? request.to_listing : request.from_listing;

    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar>
                <AvatarImage src={otherUser.profile_image_url || undefined} />
                <AvatarFallback>{otherUser.full_name[0]}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-semibold">{otherUser.full_name}</p>
                <p className="text-sm text-gray-500">{otherUser.city}</p>
              </div>
            </div>
            <Badge variant="outline" className="gap-1">
              <Clock className="h-3 w-3" />
              {t.exchange_requests.pending}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-500">
                {isSent ? t.exchange_requests.your_offering : t.exchange_requests.they_want}
              </p>
              <div className="flex items-start gap-3">
                {myListing.offered_photos.length > 0 ? (
                  <img
                    src={myListing.offered_photos[0]}
                    alt={myListing.offered_title}
                    className="w-16 h-16 object-cover rounded"
                  />
                ) : (
                  <div className="w-16 h-16 bg-gray-100 rounded flex items-center justify-center">
                    📦
                  </div>
                )}
                <div>
                  <p className="font-medium text-sm">{myListing.offered_title}</p>
                  <p className="text-xs text-gray-500">{myListing.offered_category}</p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-500">
                {isSent ? t.exchange_requests.they_offer : t.exchange_requests.your_offering}
              </p>
              <div className="flex items-start gap-3">
                {theirListing.offered_photos.length > 0 ? (
                  <img
                    src={theirListing.offered_photos[0]}
                    alt={theirListing.offered_title}
                    className="w-16 h-16 object-cover rounded"
                  />
                ) : (
                  <div className="w-16 h-16 bg-gray-100 rounded flex items-center justify-center">
                    📦
                  </div>
                )}
                <div>
                  <p className="font-medium text-sm">{theirListing.offered_title}</p>
                  <p className="text-xs text-gray-500">{theirListing.offered_category}</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  if (authLoading || loading) {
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
        <div className="flex items-center gap-3 mb-8">
          <ArrowLeftRight className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold">{t.exchange_requests.title}</h1>
        </div>

        <Tabs defaultValue="received" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 max-w-md">
            <TabsTrigger value="received" className="gap-2">
              {t.exchange_requests.received}
              {receivedRequests.length > 0 && (
                <Badge className="bg-red-500">
                  {receivedRequests.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="sent">{t.exchange_requests.sent}</TabsTrigger>
          </TabsList>

          <TabsContent value="received" className="space-y-4">
            {receivedRequests.length === 0 ? (
              <div className="text-center py-12">
                <ArrowLeftRight className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500">{t.exchange_requests.no_received}</p>
              </div>
            ) : (
              receivedRequests.map(request => (
                <RequestCard key={request.id} request={request} isSent={false} />
              ))
            )}
          </TabsContent>

          <TabsContent value="sent" className="space-y-4">
            {sentRequests.length === 0 ? (
              <div className="text-center py-12">
                <ArrowLeftRight className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500">{t.exchange_requests.no_sent}</p>
                <Button onClick={() => router.push('/explore')} className="mt-4">
                  {t.exchange_requests.explore_listings}
                </Button>
              </div>
            ) : (
              sentRequests.map(request => (
                <RequestCard key={request.id} request={request} isSent={true} />
              ))
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
