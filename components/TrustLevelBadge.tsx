'use client';

import { Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/contexts/LanguageContext';

interface TrustLevelBadgeProps {
  trustLevel: number;
  showLabel?: boolean;
}

export function TrustLevelBadge({ trustLevel = 1, showLabel = true }: TrustLevelBadgeProps) {
  const { t } = useLanguage();

  const level = Math.max(1, Math.min(5, trustLevel));

  return (
    <Badge variant="outline" className="gap-1 border-yellow-500 text-yellow-700">
      {showLabel && <span className="text-xs">{t.safety.trust_level}:</span>}
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-3 w-3 ${
            i < level
              ? 'fill-yellow-500 text-yellow-500'
              : 'fill-none text-yellow-500'
          }`}
        />
      ))}
    </Badge>
  );
}
