export function isRealEstateCategory(category: string, translations: any): boolean {
  const realEstateKeys = ['store', 'apartment', 'house', 'land', 'business'];
  return realEstateKeys.some(key => translations.categories[key] === category);
}

export function shouldShowCondition(category: string, translations: any): boolean {
  return !isRealEstateCategory(category, translations);
}

export function shouldShowUsageLevel(category: string, translations: any): boolean {
  return !isRealEstateCategory(category, translations);
}

export function shouldShowSwapPreference(category: string, translations: any): boolean {
  return true;
}

export function shouldShowFinishingLevel(category: string, translations: any): boolean {
  return isRealEstateCategory(category, translations);
}
