'use client';

import { useEffect, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/lib/supabase';
import { Badge } from '@/components/ui/badge';
import { Award, CheckCircle } from 'lucide-react';

interface UserBadge {
  id: string;
  user_id: string;
  badge_type: string;
  earned_at: string;
}

interface UserBadgesProps {
  userId: string;
}

export function UserBadges({ userId }: UserBadgesProps) {
  const { language } = useLanguage();
  const [badges, setBadges] = useState<UserBadge[]>([]);

  useEffect(() => {
    fetchBadges();
  }, [userId]);

  const fetchBadges = async () => {
    const { data } = await supabase
      .from('user_badges')
      .select('*')
      .eq('user_id', userId)
      .order('earned_at', { ascending: false });

    if (data) {
      setBadges(data);
    }
  };

  if (badges.length === 0) return null;

  const getBadgeInfo = (badgeType: string) => {
    switch (badgeType) {
      case 'verified_swapper':
        return {
          icon: <CheckCircle className="h-4 w-4" />,
          label: language === 'en' ? 'Verified Swapper' : 'مبادل موثق',
          color: 'bg-green-500',
        };
      default:
        return {
          icon: <Award className="h-4 w-4" />,
          label: badgeType,
          color: 'bg-blue-500',
        };
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      {badges.map((badge) => {
        const info = getBadgeInfo(badge.badge_type);
        return (
          <Badge
            key={badge.id}
            className={`${info.color} text-white flex items-center gap-1`}
          >
            {info.icon}
            {info.label}
          </Badge>
        );
      })}
    </div>
  );
}
