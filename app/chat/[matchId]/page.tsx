'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useDemo } from '@/contexts/DemoContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Navbar } from '@/components/Navbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { supabase, Database } from '@/lib/supabase';
import { Send, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { DEMO_USERS, DEMO_MATCHES } from '@/lib/demoData';

type Message = Database['public']['Tables']['messages']['Row'];

export default function ChatPage() {
  const { user, profile } = useAuth();
  const { isDemoMode, getDemoChatMessages, addDemoMessage, demoUser } = useDemo();
  const { t, language } = useLanguage();
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const matchId = params.matchId as string;
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [otherUser, setOtherUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user || !profile) {
      router.push('/');
      return;
    }

    if (isDemoMode) {
      const match = DEMO_MATCHES.find(m => m.id === matchId);
      if (match) {
        const otherUserId = match.user1_id === demoUser.id ? match.user2_id : match.user1_id;
        const otherUserData = DEMO_USERS.find(u => u.id === otherUserId);
        setOtherUser(otherUserData);
        setMessages(getDemoChatMessages(matchId) as any);
      }
      setLoading(false);
    } else {
      fetchMatchAndMessages();

      const channel = supabase
        .channel(`chat:${matchId}`)
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `match_id=eq.${matchId}`,
        }, (payload) => {
          setMessages((prev) => [...prev, payload.new as Message]);
        })
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user, profile, matchId, router, isDemoMode]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchMatchAndMessages = async () => {
    if (!profile) return;
    setLoading(true);

    try {
      if (matchId === 'system-messages') {
        setOtherUser({
          id: 'system',
          full_name: language === 'ar' ? 'فريق نتبادل' : 'Netbadel Team',
          profile_image_url: null,
        });

        const { data: systemMessagesData, error: systemMessagesError } = await supabase
          .from('system_messages')
          .select('*')
          .eq('recipient_user_id', profile.id)
          .order('created_at', { ascending: true });

        if (systemMessagesError) throw systemMessagesError;

        const formattedMessages = systemMessagesData.map(msg => ({
          id: msg.id,
          match_id: 'system-messages',
          sender_id: 'system',
          content: language === 'ar' ? msg.body_ar : msg.body_en,
          created_at: msg.created_at,
          is_read: msg.is_read,
        }));

        setMessages(formattedMessages as any);
      } else {
        const { data: matchData, error: matchError } = await supabase
          .from('matches')
          .select('*')
          .eq('id', matchId)
          .single();

        if (matchError) throw matchError;

        const otherUserId = matchData.user1_id === profile.id ? matchData.user2_id : matchData.user1_id;
        const { data: userData } = await supabase
          .from('users')
          .select('*')
          .eq('id', otherUserId)
          .single();

        setOtherUser(userData);

        const { data: messagesData, error: messagesError } = await supabase
          .from('messages')
          .select('*')
          .eq('match_id', matchId)
          .order('created_at', { ascending: true });

        if (messagesError) throw messagesError;
        setMessages(messagesData);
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

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !profile) return;

    if (matchId === 'system-messages') {
      try {
        await supabase.from('support_tickets').insert({
          user_id: profile.id,
          user_message: newMessage.trim(),
          status: 'open',
        });

        toast({
          title: t.common.success,
          description: t.system_messages.message_received,
        });
        setNewMessage('');
      } catch (error: any) {
        toast({
          title: t.common.error,
          description: error.message,
          variant: 'destructive',
        });
      }
      return;
    }

    if (isDemoMode) {
      const newMsg = {
        id: `msg-${Date.now()}`,
        match_id: matchId,
        sender_id: demoUser.id,
        content: newMessage.trim(),
        image_url: null,
        created_at: new Date().toISOString(),
      };
      addDemoMessage(matchId, newMsg);
      setMessages(prev => [...prev, newMsg as any]);
      setNewMessage('');
    } else {
      try {
        const { error } = await supabase.from('messages').insert({
          match_id: matchId,
          sender_id: profile.id,
          content: newMessage.trim(),
        });

        if (error) throw error;
        setNewMessage('');
      } catch (error: any) {
        toast({
          title: t.common.error,
          description: error.message,
          variant: 'destructive',
        });
      }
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
        <Card className="h-[calc(100vh-200px)] flex flex-col">
          <CardHeader className="border-b">
            <div className="flex items-center gap-3">
              <Avatar>
                <AvatarImage src={otherUser?.profile_image_url || undefined} />
                <AvatarFallback>{otherUser?.full_name[0] || 'U'}</AvatarFallback>
              </Avatar>
              <CardTitle>{otherUser?.full_name}</CardTitle>
            </div>
          </CardHeader>

          <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.sender_id === profile?.id ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[70%] rounded-lg p-3 ${
                    message.sender_id === profile?.id
                      ? 'bg-gradient-to-r from-[#00B2BF] to-[#00B2BF] text-white'
                      : 'bg-gray-200 text-gray-900'
                  }`}
                >
                  {message.image_url && (
                    <img src={message.image_url} alt="Attachment" className="rounded mb-2 max-w-full" />
                  )}
                  {message.content && <p className="text-sm">{message.content}</p>}
                  <p className={`text-xs mt-1 ${message.sender_id === profile?.id ? 'text-[#E6F9FA]' : 'text-gray-500'}`}>
                    {new Date(message.created_at).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </CardContent>

          <div className="border-t p-4">
            <form onSubmit={sendMessage} className="flex gap-2">
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder={t.chat.type_message}
                className="flex-1"
              />
              <Button
                type="submit"
                className="bg-[#0C032B] hover:bg-[#0C032B]/90 text-[#00B2BF]"
                disabled={!newMessage.trim()}
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
}
