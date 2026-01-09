'use client';

import { useLanguage } from '@/contexts/LanguageContext';
import { Badge } from '@/components/ui/badge';
import { shouldShowCondition, shouldShowUsageLevel, shouldShowSwapPreference, shouldShowFinishingLevel } from '@/lib/tagVisibility';

interface ListingTagsProps {
  condition?: string | null;
  usageLevel?: string | null;
  swapPreference?: string | null;
  finishingLevel?: string | null;
  category?: string;
}

export function ListingTags({
  condition,
  usageLevel,
  swapPreference,
  finishingLevel,
  category,
}: ListingTagsProps) {
  const { t } = useLanguage();

  if (!category) return null;

  const showCondition = shouldShowCondition(category, t);
  const showUsageLevel = shouldShowUsageLevel(category, t);
  const showSwapPreference = shouldShowSwapPreference(category, t);
  const showFinishing = shouldShowFinishingLevel(category, t);

  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {showCondition && condition && (
        <Badge variant="secondary" className="text-xs">
          {t.conditions[condition as keyof typeof t.conditions] || condition}
        </Badge>
      )}

      {showUsageLevel && usageLevel && (
        <Badge variant="secondary" className="text-xs">
          {t.usage_levels[usageLevel as keyof typeof t.usage_levels] || usageLevel}
        </Badge>
      )}

      {showSwapPreference && swapPreference && (
        <Badge variant="secondary" className="text-xs bg-[#00B2BF] text-white hover:bg-[#00B2BF]/90">
          {t.swap_preferences[swapPreference as keyof typeof t.swap_preferences] || swapPreference}
        </Badge>
      )}

      {showFinishing && finishingLevel && (
        <Badge variant="secondary" className="text-xs bg-purple-100 text-purple-800">
          {t.finishing_levels[finishingLevel as keyof typeof t.finishing_levels] || finishingLevel}
        </Badge>
      )}
    </div>
  );
}
