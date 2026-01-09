'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Card, CardContent } from '@/components/ui/card';

export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Check both search params and hash (some OAuth flows use hash)
        const searchParams = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.substring(1));

        const code = searchParams.get('code') || hashParams.get('code');
        const errorParam = searchParams.get('error') || hashParams.get('error');
        const errorDescription = searchParams.get('error_description') || hashParams.get('error_description');

        console.log('OAuth Callback - Full URL:', window.location.href);
        console.log('OAuth Callback - Search params:', window.location.search);
        console.log('OAuth Callback - Hash:', window.location.hash);
        console.log('OAuth Callback - Parsed:', {
          code: code ? 'present' : 'missing',
          error: errorParam,
          errorDescription
        });

        if (errorParam) {
          const detailedError = errorDescription || errorParam;
          console.error('OAuth error from provider:', detailedError);

          // Check for specific Google OAuth configuration issues
          if (detailedError.toLowerCase().includes('provider') ||
              detailedError.toLowerCase().includes('not enabled') ||
              detailedError.toLowerCase().includes('not configured')) {
            router.push(`/auth/login?error=${encodeURIComponent('Google sign-in is not configured. Please contact the administrator.')}`);
          } else {
            router.push(`/auth/login?error=${encodeURIComponent(detailedError)}`);
          }
          return;
        }

        if (!code) {
          console.error('No authorization code received from Google');
          router.push('/auth/login?error=No authorization code received from Google. Please try again.');
          return;
        }

        console.log('Exchanging code for session...');
        const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

        if (exchangeError) {
          console.error('Exchange error:', exchangeError);

          // Provide more specific error messages
          let errorMessage = exchangeError.message || 'Failed to complete sign in.';

          if (errorMessage.includes('PKCE') || errorMessage.includes('code_verifier')) {
            errorMessage = 'Authentication session expired. Please try signing in again.';
          } else if (errorMessage.includes('redirect_uri')) {
            errorMessage = 'Redirect URL mismatch. Please contact support.';
          } else if (errorMessage.includes('Invalid authorization code')) {
            errorMessage = 'Invalid or expired authorization code. Please try again.';
          }

          router.push(`/auth/login?error=${encodeURIComponent(errorMessage)}`);
          return;
        }

        if (!data.session) {
          console.error('No session created after exchange');
          router.push('/auth/login?error=Authentication failed. Please try again.');
          return;
        }

        console.log('Session created successfully');

        // Always redirect to profile-setup for new Google sign-ins
        router.replace('/profile-setup');
      } catch (err: any) {
        console.error('Callback error:', err);
        setError(err?.message || 'An unexpected error occurred');
        setTimeout(() => {
          router.push('/auth/login');
        }, 2000);
      }
    };

    handleCallback();
  }, [router]);

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#E6F9FA] to-[#E6F9FA] flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-red-600 mb-4">{error}</p>
            <p className="text-sm text-gray-600">Redirecting to login...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#E6F9FA] to-[#E6F9FA] flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0C032B] mb-4"></div>
          <p className="text-sm text-gray-600">Completing sign in...</p>
        </CardContent>
      </Card>
    </div>
  );
}
