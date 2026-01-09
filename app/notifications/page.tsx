'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useDemo } from '@/contexts/DemoContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Navbar } from '@/components/Navbar';
import { Card, CardContent } from '@/components/ui/card';
import { supabase, Database } from '@/lib/supabase';
import { RefreshCw } from 'lucide-react';

type Notification = Database['public']['Tables']['notifications']['Row'];

export default function NotificationsPage() {
  const { user, profile } = useAuth();
  const { isDemoMode, demoNotifications, markNotificationAsRead } = useDemo();
  const { t } = useLanguage();
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !profile) {
      router.push('/');
      return;
    }
    if (isDemoMode) {
      setNotifications(demoNotifications as any);
      setLoading(false);
    } else {
      fetchNotifications();
    }
  }, [user, profile, router, isDemoMode, demoNotifications]);

  const fetchNotifications = async () => {
    if (!profile) return;
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNotifications(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id: string) => {
    if (isDemoMode) {
      markNotificationAsRead(id);
    } else {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', id);
      fetchNotifications();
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
        <h1 className="text-2xl font-bold mb-6">{t.notifications.notifications}</h1>

        {notifications.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-gray-500">
              {t.notifications.no_notifications}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {notifications.map((notification) => (
              <Card
                key={notification.id}
                className={`cursor-pointer hover:shadow-md transition-shadow ${
                  !notification.is_read ? 'bg-[#E6F9FA] border-[#99E6EB]' : ''
                }`}
                onClick={() => {
                  markAsRead(notification.id);
                  if (notification.link_url) {
                    router.push(notification.link_url);
                  }
                }}
              >
                <CardContent className="p-4">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="font-semibold mb-1">{notification.title}</h3>
                      <p className="text-sm text-gray-600">{notification.message}</p>
                      <p className="text-xs text-gray-400 mt-2">
                        {new Date(notification.created_at).toLocaleString()}
                      </p>
                    </div>
                    {!notification.is_read && (
                      <div className="h-2 w-2 rounded-full bg-[#E6F9FA]0 ml-2" />
                    )}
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
