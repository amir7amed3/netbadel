'use client';

import { useSimulation } from '@/contexts/SimulationContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Eye, Heart, MessageCircle, Plus, TrendingUp } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

export function LiveActivityFeed() {
  const { activities, isActive } = useSimulation();

  if (!isActive) return null;

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'view':
        return <Eye className="h-4 w-4 text-blue-500" />;
      case 'netbadel':
        return <Heart className="h-4 w-4 text-red-500" />;
      case 'match':
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'message':
        return <MessageCircle className="h-4 w-4 text-purple-500" />;
      case 'new_listing':
        return <Plus className="h-4 w-4 text-[#00B2BF]" />;
      default:
        return null;
    }
  };

  const getActivityText = (activity: any) => {
    switch (activity.type) {
      case 'view':
        return `viewed "${activity.listingTitle}"`;
      case 'netbadel':
        return `pressed Netbadel on "${activity.listingTitle}"`;
      case 'match':
        return `matched with another user`;
      case 'message':
        return `sent a message`;
      case 'new_listing':
        return `added a new listing`;
      default:
        return 'did something';
    }
  };

  const getTimeAgo = (timestamp: Date) => {
    const seconds = Math.floor((new Date().getTime() - timestamp.getTime()) / 1000);
    if (seconds < 60) return 'Just now';
    if (seconds < 120) return '1 min ago';
    if (seconds < 3600) return `${Math.floor(seconds / 60)} mins ago`;
    return `${Math.floor(seconds / 3600)} hours ago`;
  };

  return (
    <Card className="fixed bottom-4 right-4 w-80 shadow-lg border-[#99E6EB] z-50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse" />
            Live Activity
          </CardTitle>
          <Badge variant="secondary" className="text-xs">
            {activities.length} updates
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-64">
          <div className="space-y-3">
            {activities.map((activity) => (
              <div
                key={activity.id}
                className="flex items-start gap-2 text-xs animate-fade-in"
              >
                {getActivityIcon(activity.type)}
                <div className="flex-1">
                  <p className="text-gray-700">
                    <span className="font-semibold">{activity.userName}</span>{' '}
                    {getActivityText(activity)}
                  </p>
                  <p className="text-gray-400 text-xs mt-0.5">
                    {getTimeAgo(activity.timestamp)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
