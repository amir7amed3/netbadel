export type PriceRange = 'less_than_5k' | '5k_to_10k' | '10k_to_100k' | '100k_to_500k' | '500k_to_1m' | '1m_to_5m' | 'above_5m';

export type MatchQuality = 'exact_match' | 'close_match' | 'flexible_deal';

const PRICE_RANGE_ORDER: PriceRange[] = [
  'less_than_5k',
  '5k_to_10k',
  '10k_to_100k',
  '100k_to_500k',
  '500k_to_1m',
  '1m_to_5m',
  'above_5m',
];

export function getPriceRangeIndex(priceRange: PriceRange): number {
  return PRICE_RANGE_ORDER.indexOf(priceRange);
}

export function getAdjacentPriceRanges(priceRange: PriceRange): PriceRange[] {
  const index = getPriceRangeIndex(priceRange);
  const adjacent: PriceRange[] = [];

  if (index > 0) {
    adjacent.push(PRICE_RANGE_ORDER[index - 1]);
  }
  if (index < PRICE_RANGE_ORDER.length - 1) {
    adjacent.push(PRICE_RANGE_ORDER[index + 1]);
  }

  return adjacent;
}

export function getMatchQuality(
  listing1PriceRange: PriceRange | string,
  listing2PriceRange: PriceRange | string,
  listing1Flexible: boolean = false,
  listing2Flexible: boolean = false
): number {
  const range1 = listing1PriceRange as PriceRange;
  const range2 = listing2PriceRange as PriceRange;

  if (range1 === range2) {
    return 1.0;
  }

  if (listing1Flexible || listing2Flexible) {
    return 0.5;
  }

  const adjacentRanges = getAdjacentPriceRanges(range1);
  if (adjacentRanges.includes(range2)) {
    return 0.8;
  }

  return 0.3;
}

export function sortListingsByPriceRangeMatch(
  listings: any[],
  userPriceRange: PriceRange,
  userFlexible: boolean = false
): any[] {
  return [...listings].sort((a, b) => {
    const qualityA = getMatchQuality(userPriceRange, a.price_range, userFlexible, a.flexible_exchange);
    const qualityB = getMatchQuality(userPriceRange, b.price_range, userFlexible, b.flexible_exchange);

    return qualityB - qualityA;
  });
}
