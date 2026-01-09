'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/lib/supabase';

interface SimulationActivity {
  id: string;
  type: 'view' | 'netbadel' | 'match' | 'message' | 'new_listing';
  userName: string;
  listingTitle?: string;
  timestamp: Date;
}

interface SimulationStats {
  usersOnline: number;
  activeExchanges: number;
  recentActivity: number;
}

interface SimulationContextType {
  isActive: boolean;
  activities: SimulationActivity[];
  stats: SimulationStats;
  viewingUsers: { [listingId: string]: number };
  startSimulation: () => void;
  stopSimulation: () => void;
}

const SimulationContext = createContext<SimulationContextType | undefined>(undefined);

export function SimulationProvider({ children }: { children: ReactNode }) {
  const [isActive, setIsActive] = useState(false);
  const [activities, setActivities] = useState<SimulationActivity[]>([]);
  const [stats, setStats] = useState<SimulationStats>({
    usersOnline: 0,
    activeExchanges: 0,
    recentActivity: 0,
  });
  const [viewingUsers, setViewingUsers] = useState<{ [listingId: string]: number }>({});
  const [sampleUsers, setSampleUsers] = useState<any[]>([]);
  const [sampleListings, setSampleListings] = useState<any[]>([]);

  useEffect(() => {
    fetchSampleData();
  }, []);

  const fetchSampleData = async () => {
    const { data: users } = await supabase
      .from('users')
      .select('id, full_name')
      .limit(20);

    const { data: listings } = await supabase
      .from('listings')
      .select('id, offered_title')
      .eq('is_active', true)
      .limit(20);

    if (users) setSampleUsers(users);
    if (listings) setSampleListings(listings);
  };

  useEffect(() => {
    if (!isActive || sampleUsers.length === 0 || sampleListings.length === 0) return;

    const activityInterval = setInterval(() => {
      generateActivity();
    }, 3000);

    const statsInterval = setInterval(() => {
      updateStats();
    }, 5000);

    const viewersInterval = setInterval(() => {
      updateViewingUsers();
    }, 4000);

    return () => {
      clearInterval(activityInterval);
      clearInterval(statsInterval);
      clearInterval(viewersInterval);
    };
  }, [isActive, sampleUsers, sampleListings]);

  const generateActivity = () => {
    const activityTypes: SimulationActivity['type'][] = ['view', 'netbadel', 'match', 'message', 'new_listing'];
    const randomType = activityTypes[Math.floor(Math.random() * activityTypes.length)];
    const randomUser = sampleUsers[Math.floor(Math.random() * sampleUsers.length)];
    const randomListing = sampleListings[Math.floor(Math.random() * sampleListings.length)];

    const newActivity: SimulationActivity = {
      id: `${Date.now()}-${Math.random()}`,
      type: randomType,
      userName: randomUser?.full_name || 'Unknown User',
      listingTitle: randomListing?.offered_title,
      timestamp: new Date(),
    };

    setActivities(prev => [newActivity, ...prev].slice(0, 20));
  };

  const updateStats = () => {
    setStats({
      usersOnline: Math.floor(Math.random() * 25) + 15,
      activeExchanges: Math.floor(Math.random() * 10) + 5,
      recentActivity: Math.floor(Math.random() * 50) + 20,
    });
  };

  const updateViewingUsers = () => {
    const newViewers: { [key: string]: number } = {};
    const numListingsToShow = Math.floor(Math.random() * 5) + 3;

    for (let i = 0; i < numListingsToShow; i++) {
      const randomListing = sampleListings[Math.floor(Math.random() * sampleListings.length)];
      if (randomListing) {
        newViewers[randomListing.id] = Math.floor(Math.random() * 5) + 1;
      }
    }

    setViewingUsers(newViewers);
  };

  const startSimulation = () => {
    setIsActive(true);
    updateStats();
  };

  const stopSimulation = () => {
    setIsActive(false);
    setActivities([]);
    setViewingUsers({});
    setStats({
      usersOnline: 0,
      activeExchanges: 0,
      recentActivity: 0,
    });
  };

  return (
    <SimulationContext.Provider
      value={{
        isActive,
        activities,
        stats,
        viewingUsers,
        startSimulation,
        stopSimulation,
      }}
    >
      {children}
    </SimulationContext.Provider>
  );
}

export function useSimulation() {
  const context = useContext(SimulationContext);
  if (context === undefined) {
    throw new Error('useSimulation must be used within a SimulationProvider');
  }
  return context;
}
