'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useDemo } from '@/contexts/DemoContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Navbar } from '@/components/Navbar';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { supabase } from '@/lib/supabase';
import { MessageSquare, RefreshCw } from 'lucide-react';

type Match = {
  id: string;
  user1_id: string;
  user2_id: string;
  matched_at: string;
  other_user: {
    id: string;
    full_name: string;
    profile_image_url: string | null;
  };
};

export default function MatchesPage() {
  const { user, profile } = useAuth();
  const { isDemoMode, demoMatches } = useDemo();
  const { t, language } = useLanguage();
  const router = useRouter();
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !profile) {
      router.push('/');
      return;
    }
    if (isDemoMode) {
      setMatches(demoMatches as any);
      setLoading(false);
    } else {
      fetchMatches();
    }
  }, [user, profile, router, isDemoMode, demoMatches]);

  const fetchMatches = async () => {
    if (!profile) return;
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from('matches')
        .select('*')
        .or(`user1_id.eq.${profile.id},user2_id.eq.${profile.id}`)
        .order('matched_at', { ascending: false });

      if (error) throw error;

      const matchesWithUsers = await Promise.all(
        data.map(async (match) => {
          const otherUserId = match.user1_id === profile.id ? match.user2_id : match.user1_id;
          const { data: userData } = await supabase
            .from('users')
            .select('id, full_name, profile_image_url')
            .eq('id', otherUserId)
            .single();

          return {
            ...match,
            other_user: userData,
          };
        })
      );

      const { data: systemMessages } = await supabase
        .from('system_messages')
        .select('id, created_at')
        .eq('recipient_user_id', profile.id)
        .limit(1);

      if (systemMessages && systemMessages.length > 0) {
        const netbadelTeamMatch = {
          id: 'system-messages',
          user1_id: profile.id,
          user2_id: 'system',
          matched_at: systemMessages[0].created_at,
          other_user: {
            id: 'system',
            full_name: language === 'ar' ? 'فريق نتبادل' : 'Netbadel Team',
            profile_image_url: null,
          },
        };
        matchesWithUsers.unshift(netbadelTeamMatch as any);
      }

      setMatches(matchesWithUsers as Match[]);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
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

      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <h1 className="text-2xl font-bold mb-6">{t.profile.my_matches}</h1>

        {matches.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-gray-500">
              {t.match.no_matches}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {matches.map((match) => (
              <Card key={match.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={match.other_user.profile_image_url || undefined} />
                        <AvatarFallback>{match.other_user.full_name[0]}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold">{match.other_user.full_name}</p>
                        <p className="text-sm text-gray-500">
                          {new Date(match.matched_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <Button
                      onClick={() => router.push(`/chat/${match.id}`)}
                      className="bg-[#0C032B] hover:bg-[#0C032B]/90 text-[#00B2BF]"
                    >
                      <MessageSquare className="h-4 w-4 mr-2" />
                      {t.match.start_chat}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
