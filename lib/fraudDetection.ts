export interface FraudCheckResult {
  isSuspicious: boolean;
  reasons: string[];
  confidenceScore: number;
}

export async function detectFraudulentImage(imageUrl: string): Promise<FraudCheckResult> {
  const reasons: string[] = [];
  let suspiciousCount = 0;

  try {
    if (!imageUrl || imageUrl.trim() === '') {
      reasons.push('No image provided');
      return { isSuspicious: true, reasons, confidenceScore: 1.0 };
    }

    if (imageUrl.includes('placeholder') || imageUrl.includes('example.com')) {
      reasons.push('Placeholder or example image detected');
      suspiciousCount++;
    }

    const duplicateScore = await checkImageDuplication(imageUrl);
    if (duplicateScore > 0.5) {
      reasons.push(`Image appears to be duplicated (${Math.round(duplicateScore * 100)}% match)`);
      suspiciousCount++;
    }

    const isSuspicious = suspiciousCount > 0;
    const confidenceScore = suspiciousCount > 0 ? suspiciousCount / 2 : 0;

    return {
      isSuspicious,
      reasons,
      confidenceScore: Math.min(confidenceScore, 1.0),
    };
  } catch (error) {
    console.error('Error in fraud detection:', error);
    return {
      isSuspicious: false,
      reasons: ['Error during fraud detection'],
      confidenceScore: 0,
    };
  }
}

async function checkImageDuplication(imageUrl: string): Promise<number> {
  try {
    const urlHash = simpleHash(imageUrl);

    const response = await fetch('/api/check-image-duplication', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageUrl, urlHash }),
    });

    if (!response.ok) {
      return 0;
    }

    const data = await response.json();
    return data.duplicateScore || 0;
  } catch (error) {
    console.error('Error checking image duplication:', error);
    return 0;
  }
}

function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
}

export async function flagSuspiciousListing(listingId: string, reasons: string[]): Promise<void> {
  try {
    const { supabase } = await import('./supabase');

    await supabase.from('listing_flags').insert({
      listing_id: listingId,
      flag_type: 'suspicious_image',
      flag_reason: reasons.join('; '),
      auto_flagged: true,
    });
  } catch (error) {
    console.error('Error flagging listing:', error);
  }
}
