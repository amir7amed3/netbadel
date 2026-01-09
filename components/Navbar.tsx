'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Bell, Plus, User, LogOut, Home, MessageSquare, Heart, Menu, X, ArrowLeftRight, Megaphone } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export function Navbar() {
  const { profile, signOut } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const router = useRouter();
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!profile) return;

    const fetchUnreadCount = async () => {
      const { count } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', profile.id)
        .eq('is_read', false);

      setUnreadCount(count || 0);
    };

    const fetchUnreadMessages = async () => {
      const { data: matches } = await supabase
        .from('matches')
        .select('id')
        .or(`user1_id.eq.${profile.id},user2_id.eq.${profile.id}`);

      if (!matches || matches.length === 0) {
        setUnreadMessages(0);
        return;
      }

      let totalUnread = 0;
      for (const match of matches) {
        const { count } = await supabase
          .from('messages')
          .select('*', { count: 'exact', head: true })
          .eq('match_id', match.id)
          .neq('sender_id', profile.id)
          .eq('is_read', false);

        totalUnread += count || 0;
      }

      setUnreadMessages(totalUnread);
    };

    fetchUnreadCount();
    fetchUnreadMessages();

    const notificationChannel = supabase
      .channel('notifications')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${profile.id}`,
      }, () => {
        fetchUnreadCount();
      })
      .subscribe();

    const messagesChannel = supabase
      .channel('messages')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'messages',
      }, () => {
        fetchUnreadMessages();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(notificationChannel);
      supabase.removeChannel(messagesChannel);
    };
  }, [profile]);

  const handleLogout = async () => {
    try {
      await signOut();
      setIsOpen(false);
      router.push('/');
    } catch (error) {
      console.error('Logout error:', error);
      setIsOpen(false);
      router.push('/');
    }
  };

  const handleNavigation = (path: string) => {
    router.push(path);
    setIsOpen(false);
  };

  const hasNotifications = unreadCount > 0 || unreadMessages > 0;

  return (
    <nav className="border-b sticky top-0 z-40 shadow-sm" style={{ backgroundColor: '#0C032B' }}>
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <button
            onClick={() => router.push('/explore')}
            className="flex items-center shrink-0"
          >
            <img
              src="/type_face_logo.png"
              alt={t.app_name}
              className="h-7 sm:h-9 w-auto"
            />
          </button>

          <div className="flex items-center gap-2">
            <Button
              onClick={() => router.push('/listings/new')}
              size="sm"
              className="bg-[#00B2BF] hover:bg-[#F6EB0F] text-[#0C032B] text-xs sm:text-sm px-2 sm:px-3 border border-[#00B2BF]"
            >
              <Plus className="h-4 w-4 sm:mr-1" />
              <span className="hidden sm:inline">{t.listing.add_listing}</span>
            </Button>

            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="hover:bg-white/10 relative"
                  style={{ color: '#00B2BF' }}
                >
                  <Menu className="h-6 w-6" />
                  {hasNotifications && (
                    <span className="absolute top-1 right-1 h-2.5 w-2.5 bg-red-500 rounded-full ring-2 ring-[#0C032B]" />
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[280px] sm:w-[350px]" style={{ backgroundColor: '#0C032B' }}>
                <div className="flex flex-col h-full pt-8">
                  <div className="flex items-center gap-3 mb-8 pb-6 border-b border-white/10">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={profile?.profile_image_url || undefined} />
                      <AvatarFallback>{profile?.full_name[0] || 'U'}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-white">{profile?.full_name}</p>
                      <p className="text-sm text-gray-400">{profile?.email}</p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 flex-1">
                    <Button
                      variant="ghost"
                      onClick={() => handleNavigation('/explore')}
                      className="justify-start hover:bg-white/10 text-white"
                    >
                      <Home className="mr-3 h-5 w-5" style={{ color: '#00B2BF' }} />
                      {language === 'en' ? 'Home' : 'الرئيسية'}
                    </Button>

                    <Button
                      variant="ghost"
                      onClick={() => handleNavigation('/favorites')}
                      className="justify-start hover:bg-white/10 text-white"
                    >
                      <Heart className="mr-3 h-5 w-5" style={{ color: '#00B2BF' }} />
                      {language === 'en' ? 'Favorites' : 'المفضلة'}
                    </Button>

                    <Button
                      variant="ghost"
                      onClick={() => handleNavigation('/exchange-requests')}
                      className="justify-start hover:bg-white/10 text-white"
                    >
                      <ArrowLeftRight className="mr-3 h-5 w-5" style={{ color: '#00B2BF' }} />
                      {language === 'en' ? 'Exchange Requests' : 'طلبات المبادلة'}
                    </Button>

                    <Button
                      variant="ghost"
                      onClick={() => handleNavigation('/matches')}
                      className="justify-start hover:bg-white/10 text-white relative"
                    >
                      <div className="relative">
                        <MessageSquare className="mr-3 h-5 w-5" style={{ color: '#00B2BF' }} />
                        {unreadMessages > 0 && (
                          <span className="absolute -top-1 -right-1 h-2 w-2 bg-red-500 rounded-full ring-2 ring-[#0C032B]" />
                        )}
                      </div>
                      {language === 'en' ? 'Messages' : 'الرسائل'}
                      {unreadMessages > 0 && (
                        <Badge className="ml-auto h-5 px-2 bg-red-500">
                          {unreadMessages}
                        </Badge>
                      )}
                    </Button>

                    <Button
                      variant="ghost"
                      onClick={() => handleNavigation('/notifications')}
                      className="justify-start hover:bg-white/10 text-white relative"
                    >
                      <div className="relative">
                        <Bell className="mr-3 h-5 w-5" style={{ color: '#00B2BF' }} />
                        {unreadCount > 0 && (
                          <span className="absolute -top-1 -right-1 h-2 w-2 bg-red-500 rounded-full ring-2 ring-[#0C032B]" />
                        )}
                      </div>
                      {language === 'en' ? 'Notifications' : 'الإشعارات'}
                      {unreadCount > 0 && (
                        <Badge className="ml-auto h-5 px-2 bg-red-500">
                          {unreadCount}
                        </Badge>
                      )}
                    </Button>

                    <Button
                      variant="ghost"
                      onClick={() => handleNavigation('/profile')}
                      className="justify-start hover:bg-white/10 text-white"
                    >
                      <User className="mr-3 h-5 w-5" style={{ color: '#00B2BF' }} />
                      {t.profile.my_profile}
                    </Button>

                    {profile?.is_admin && (
                      <Button
                        variant="ghost"
                        onClick={() => handleNavigation('/admin')}
                        className="justify-start hover:bg-white/10 text-white"
                      >
                        <svg className="mr-3 h-5 w-5" style={{ color: '#00B2BF' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                        </svg>
                        {language === 'en' ? 'Admin Dashboard' : 'لوحة الإدارة'}
                      </Button>
                    )}

                    <div className="border-t border-white/10 my-4"></div>

                    <Button
                      variant="ghost"
                      onClick={() => handleNavigation('/advertise')}
                      className="justify-start hover:bg-white/10 text-white"
                    >
                      <Megaphone className="mr-3 h-5 w-5" style={{ color: '#00B2BF' }} />
                      {language === 'en' ? 'Advertise with Us' : 'أعلن معانا'}
                    </Button>

                    <div className="border-t border-white/10 my-4"></div>

                    <Button
                      variant="ghost"
                      onClick={() => {
                        setLanguage(language === 'en' ? 'ar' : 'en');
                        setIsOpen(false);
                      }}
                      className="justify-start hover:bg-white/10 text-white"
                    >
                      {language === 'en' ? 'عربي' : 'English'}
                    </Button>

                    <Button
                      variant="ghost"
                      onClick={handleLogout}
                      className="justify-start hover:bg-white/10 text-white"
                    >
                      <LogOut className="mr-3 h-5 w-5" style={{ color: '#00B2BF' }} />
                      {t.auth.logout}
                    </Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </nav>
  );
}
