import { supabase } from './supabase';
import { getMatchQuality } from './priceRangeMatching';

interface Listing {
  id: string;
  user_id: string;
  offered_category: string;
  desired_category: string;
  price_range?: string;
  offered_title: string;
}

export async function detectPerfectMatches(newListingId: string): Promise<void> {
  try {
    const { data: newListing, error: listingError } = await supabase
      .from('listings')
      .select('*')
      .eq('id', newListingId)
      .single();

    if (listingError || !newListing) {
      console.error('Error fetching new listing:', listingError);
      return;
    }

    const { data: potentialMatches, error: matchError } = await supabase
      .from('listings')
      .select('*')
      .eq('is_active', true)
      .neq('user_id', newListing.user_id);

    if (matchError || !potentialMatches) {
      console.error('Error fetching potential matches:', matchError);
      return;
    }

    for (const listing of potentialMatches) {
      const isPerfectMatch = checkIfPerfectMatch(newListing, listing);

      if (isPerfectMatch) {
        await createPerfectMatchNotification(newListing, listing);
      }
    }
  } catch (error) {
    console.error('Error in perfect match detection:', error);
  }
}

function checkIfPerfectMatch(listing1: Listing, listing2: Listing): boolean {
  const categoryMatch =
    listing1.offered_category === listing2.desired_category &&
    listing2.offered_category === listing1.desired_category;

  if (!categoryMatch) {
    return false;
  }

  if (listing1.price_range && listing2.price_range) {
    const priceMatchQuality = getMatchQuality(listing1.price_range, listing2.price_range);
    return priceMatchQuality >= 0.7;
  }

  return true;
}

async function createPerfectMatchNotification(listing1: Listing, listing2: Listing): Promise<void> {
  try {
    await supabase.from('notifications').insert([
      {
        user_id: listing1.user_id,
        type: 'perfect_match',
        title: 'Perfect Swap Match Found!',
        message: `Your listing "${listing1.offered_title}" has a perfect match!`,
        related_listing_id: listing2.id,
      },
      {
        user_id: listing2.user_id,
        type: 'perfect_match',
        title: 'Perfect Swap Match Found!',
        message: `Your listing "${listing2.offered_title}" has a perfect match!`,
        related_listing_id: listing1.id,
      },
    ]);
  } catch (error) {
    console.error('Error creating perfect match notification:', error);
  }
}

export async function findPerfectMatchesForUser(userId: string): Promise<any[]> {
  try {
    const { data: userListings } = await supabase
      .from('listings')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true);

    if (!userListings || userListings.length === 0) {
      return [];
    }

    const { data: allListings } = await supabase
      .from('listings')
      .select(`
        *,
        users:user_id (
          id,
          full_name,
          profile_image_url,
          city
        )
      `)
      .eq('is_active', true)
      .neq('user_id', userId);

    if (!allListings) {
      return [];
    }

    const perfectMatches: any[] = [];

    for (const userListing of userListings) {
      for (const listing of allListings) {
        if (checkIfPerfectMatch(userListing, listing)) {
          perfectMatches.push({
            ...listing,
            matchedWithListingId: userListing.id,
            matchQuality: 'perfect',
          });
        }
      }
    }

    return perfectMatches;
  } catch (error) {
    console.error('Error finding perfect matches:', error);
    return [];
  }
}
