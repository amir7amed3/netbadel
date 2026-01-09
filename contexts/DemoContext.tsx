'use client';

import React, { createContext, useContext, useState } from 'react';
import { DEMO_MATCHES, DEMO_NOTIFICATIONS, DEMO_CHAT_MESSAGES, DEMO_USERS, DEMO_ADS } from '@/lib/demoData';

interface DemoContextType {
  isDemoMode: boolean;
  toggleDemoMode: () => void;
  demoUser: any;
  addListing: (listing: any) => void;
  updateListing: (listingId: string, updates: any) => void;
  listings: any[];
  demoListings: any[];
  demoMatches: any[];
  demoNotifications: any[];
  demoAds: any[];
  getDemoChatMessages: (matchId: string) => any[];
  addDemoMessage: (matchId: string, message: any) => void;
  markNotificationAsRead: (notificationId: string) => void;
}

const DemoContext = createContext<DemoContextType | undefined>(undefined);

const DEMO_USER = {
  id: 'demo-user-001',
  email: 'demo@netbadel.com',
  full_name: 'Demo User',
  city: 'Cairo',
  phone: '+20 123 456 7890',
  profile_image_url: null,
  is_admin: true,
  created_at: new Date().toISOString(),
};

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [isDemoMode, setIsDemoMode] = useState(false);

  const toggleDemoMode = () => {
    setIsDemoMode(prev => !prev);
    if (typeof window !== 'undefined') {
      localStorage.setItem('netbadel_demo_mode', (!isDemoMode).toString());
    }
  };

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedMode = localStorage.getItem('netbadel_demo_mode');
      if (savedMode !== null) {
        setIsDemoMode(savedMode === 'true');
      }
    }
  }, []);
  const [demoListings, setDemoListings] = useState<any[]>([]);
  const [demoNotifications, setDemoNotifications] = useState<any[]>(DEMO_NOTIFICATIONS);
  const [demoChatMessages, setDemoChatMessages] = useState<{[key: string]: any[]}>(DEMO_CHAT_MESSAGES);

  const addListing = (listing: any) => {
    setDemoListings(prev => [...prev, listing]);
  };

  const updateListing = (listingId: string, updates: any) => {
    setDemoListings(prev =>
      prev.map(listing =>
        listing.id === listingId
          ? { ...listing, ...updates, updated_at: new Date().toISOString() }
          : listing
      )
    );
  };

  const getDemoChatMessages = (matchId: string) => {
    return demoChatMessages[matchId] || [];
  };

  const addDemoMessage = (matchId: string, message: any) => {
    setDemoChatMessages(prev => ({
      ...prev,
      [matchId]: [...(prev[matchId] || []), message]
    }));
  };

  const markNotificationAsRead = (notificationId: string) => {
    setDemoNotifications(prev =>
      prev.map(notif =>
        notif.id === notificationId ? { ...notif, is_read: true } : notif
      )
    );
  };

  const demoMatchesWithUsers = DEMO_MATCHES.map(match => {
    const otherUserId = match.user1_id === DEMO_USER.id ? match.user2_id : match.user1_id;
    const otherUser = DEMO_USERS.find(u => u.id === otherUserId);
    return {
      ...match,
      other_user: otherUser ? {
        id: otherUser.id,
        full_name: otherUser.full_name,
        profile_image_url: otherUser.profile_image_url
      } : null
    };
  });

  return (
    <DemoContext.Provider
      value={{
        isDemoMode,
        toggleDemoMode,
        demoUser: DEMO_USER,
        addListing,
        updateListing,
        listings: demoListings,
        demoListings,
        demoMatches: demoMatchesWithUsers,
        demoNotifications,
        demoAds: DEMO_ADS,
        getDemoChatMessages,
        addDemoMessage,
        markNotificationAsRead,
      }}
    >
      {children}
    </DemoContext.Provider>
  );
}

export function useDemo() {
  const context = useContext(DemoContext);
  if (!context) {
    throw new Error('useDemo must be used within DemoProvider');
  }
  return context;
}
