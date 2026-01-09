'use client';

import { useSimulation } from '@/contexts/SimulationContext';
import { Eye } from 'lucide-react';

interface ViewingIndicatorProps {
  listingId: string;
}

export function ViewingIndicator({ listingId }: ViewingIndicatorProps) {
  const { viewingUsers, isActive } = useSimulation();

  if (!isActive || !viewingUsers[listingId]) return null;

  const count = viewingUsers[listingId];

  return (
    <div className="flex items-center gap-1 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full">
      <Eye className="h-3 w-3" />
      <span className="font-medium">{count}</span>
      <span>viewing now</span>
    </div>
  );
}
