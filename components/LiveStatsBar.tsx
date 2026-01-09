'use client';

import { useSimulation } from '@/contexts/SimulationContext';
import { Badge } from '@/components/ui/badge';
import { Users, TrendingUp, Activity } from 'lucide-react';

export function LiveStatsBar() {
  const { stats, isActive } = useSimulation();

  if (!isActive) return null;

  return (
    <div className="fixed top-20 right-4 bg-white rounded-lg shadow-lg p-3 z-40 border border-[#99E6EB]">
      <div className="flex items-center gap-4 text-xs">
        <div className="flex items-center gap-1.5">
          <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse" />
          <Users className="h-3.5 w-3.5 text-gray-600" />
          <span className="font-semibold text-gray-700">{stats.usersOnline}</span>
          <span className="text-gray-500">online</span>
        </div>

        <div className="h-4 w-px bg-gray-300" />

        <div className="flex items-center gap-1.5">
          <TrendingUp className="h-3.5 w-3.5 text-green-600" />
          <span className="font-semibold text-gray-700">{stats.activeExchanges}</span>
          <span className="text-gray-500">active</span>
        </div>

        <div className="h-4 w-px bg-gray-300" />

        <div className="flex items-center gap-1.5">
          <Activity className="h-3.5 w-3.5 text-[#00B2BF]" />
          <span className="font-semibold text-gray-700">{stats.recentActivity}</span>
          <span className="text-gray-500">today</span>
        </div>
      </div>
    </div>
  );
}
