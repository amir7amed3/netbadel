'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { CheckCircle2, XCircle, AlertCircle } from 'lucide-react';

export default function AuthDiagnosticsPage() {
  const [googleAuthStatus, setGoogleAuthStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [googleAuthMessage, setGoogleAuthMessage] = useState('');

  const [emailResetStatus, setEmailResetStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [emailResetMessage, setEmailResetMessage] = useState('');
  const [testEmail, setTestEmail] = useState('');

  const testGoogleAuth = async () => {
    setGoogleAuthStatus('testing');
    setGoogleAuthMessage('Testing Google OAuth configuration...');

    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          skipBrowserRedirect: true,
        },
      });

      if (error) {
        setGoogleAuthStatus('error');
        setGoogleAuthMessage(`Error: ${error.message}\n\nDetails: ${JSON.stringify(error, null, 2)}`);
      } else if (data) {
        setGoogleAuthStatus('success');
        setGoogleAuthMessage('Google OAuth is configured correctly! The provider returned a valid response.');
      }
    } catch (err: any) {
      setGoogleAuthStatus('error');
      setGoogleAuthMessage(`Unexpected error: ${err.message}\n\nStack: ${err.stack}`);
    }
  };

  const testEmailReset = async () => {
    if (!testEmail) {
      setEmailResetMessage('Please enter an email address to test');
      setEmailResetStatus('error');
      return;
    }

    setEmailResetStatus('testing');
    setEmailResetMessage('Testing password reset email...');

    try {
      const { data, error } = await supabase.auth.resetPasswordForEmail(testEmail, {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });

      if (error) {
        setEmailResetStatus('error');

        if (error.message.includes('SMTP') || error.message.includes('email')) {
          setEmailResetMessage(
            `SMTP Configuration Error:\n\n${error.message}\n\n` +
            'This means Supabase email service is not configured properly.\n\n' +
            'To fix this:\n' +
            '1. Go to Supabase Dashboard → Project Settings → Auth\n' +
            '2. Scroll to "SMTP Settings"\n' +
            '3. Enable "Custom SMTP" and enter your SMTP details\n' +
            '4. OR use a service like SendGrid, Mailgun, or Gmail\n\n' +
            'See AUTH_CONFIGURATION_GUIDE.md for detailed steps.'
          );
        } else {
          setEmailResetMessage(`Error: ${error.message}\n\nDetails: ${JSON.stringify(error, null, 2)}`);
        }
      } else {
        setEmailResetStatus('success');
        setEmailResetMessage(
          'Email service is configured correctly!\n\n' +
          'A password reset email should have been sent to the provided email address.\n' +
          'Check your inbox and spam folder.'
        );
      }
    } catch (err: any) {
      setEmailResetStatus('error');
      setEmailResetMessage(`Unexpected error: ${err.message}\n\nStack: ${err.stack}`);
    }
  };

  const checkProviders = async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`,
        {
          headers: {
            'apikey': process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
          },
        }
      );

      if (response.ok) {
        const settings = await response.json();
        console.log('Auth settings:', settings);
        return settings;
      }
    } catch (err) {
      console.error('Failed to fetch auth settings:', err);
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-12 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Authentication Diagnostics</h1>
          <p className="text-gray-600">Test your authentication configuration</p>
        </div>

        {/* Google OAuth Test */}
        <Card>
          <CardHeader>
            <CardTitle>Google OAuth Configuration</CardTitle>
            <CardDescription>
              Test if Google authentication is properly configured
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button onClick={testGoogleAuth} disabled={googleAuthStatus === 'testing'}>
              {googleAuthStatus === 'testing' ? 'Testing...' : 'Test Google OAuth'}
            </Button>

            {googleAuthStatus !== 'idle' && (
              <Alert variant={googleAuthStatus === 'error' ? 'destructive' : 'default'}>
                {googleAuthStatus === 'success' && <CheckCircle2 className="h-4 w-4" />}
                {googleAuthStatus === 'error' && <XCircle className="h-4 w-4" />}
                {googleAuthStatus === 'testing' && <AlertCircle className="h-4 w-4" />}
                <AlertTitle>
                  {googleAuthStatus === 'success' && 'Success'}
                  {googleAuthStatus === 'error' && 'Configuration Error'}
                  {googleAuthStatus === 'testing' && 'Testing...'}
                </AlertTitle>
                <AlertDescription className="whitespace-pre-wrap font-mono text-xs mt-2">
                  {googleAuthMessage}
                </AlertDescription>
              </Alert>
            )}

            <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded">
              <h4 className="font-semibold mb-2">How to Fix Google OAuth:</h4>
              <ol className="list-decimal list-inside space-y-1 text-sm">
                <li>Go to <a href="https://console.cloud.google.com/" target="_blank" className="text-blue-600 underline">Google Cloud Console</a></li>
                <li>Create OAuth 2.0 credentials</li>
                <li>Add redirect URI: <code className="bg-white px-1">https://moasihybyfcnfshfokfw.supabase.co/auth/v1/callback</code></li>
                <li>Copy Client ID and Secret</li>
                <li>Go to <a href="https://supabase.com/dashboard/project/moasihybyfcnfshfokfw/auth/providers" target="_blank" className="text-blue-600 underline">Supabase Dashboard → Auth → Providers</a></li>
                <li>Enable Google provider and paste credentials</li>
                <li>Click Save</li>
              </ol>
            </div>
          </CardContent>
        </Card>

        {/* Email Reset Test */}
        <Card>
          <CardHeader>
            <CardTitle>Password Reset Email Configuration</CardTitle>
            <CardDescription>
              Test if SMTP/email service is properly configured
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="testEmail">Test Email Address</Label>
              <Input
                id="testEmail"
                type="email"
                placeholder="your-email@example.com"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
              />
            </div>

            <Button onClick={testEmailReset} disabled={emailResetStatus === 'testing'}>
              {emailResetStatus === 'testing' ? 'Testing...' : 'Test Password Reset Email'}
            </Button>

            {emailResetStatus !== 'idle' && (
              <Alert variant={emailResetStatus === 'error' ? 'destructive' : 'default'}>
                {emailResetStatus === 'success' && <CheckCircle2 className="h-4 w-4" />}
                {emailResetStatus === 'error' && <XCircle className="h-4 w-4" />}
                {emailResetStatus === 'testing' && <AlertCircle className="h-4 w-4" />}
                <AlertTitle>
                  {emailResetStatus === 'success' && 'Success'}
                  {emailResetStatus === 'error' && 'Configuration Error'}
                  {emailResetStatus === 'testing' && 'Testing...'}
                </AlertTitle>
                <AlertDescription className="whitespace-pre-wrap font-mono text-xs mt-2">
                  {emailResetMessage}
                </AlertDescription>
              </Alert>
            )}

            <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded">
              <h4 className="font-semibold mb-2">How to Fix Email Service:</h4>
              <ol className="list-decimal list-inside space-y-1 text-sm">
                <li>Get SMTP credentials from a provider (SendGrid, Mailgun, Gmail, etc.)</li>
                <li>Go to <a href="https://supabase.com/dashboard/project/moasihybyfcnfshfokfw/settings/auth" target="_blank" className="text-blue-600 underline">Supabase Dashboard → Settings → Auth</a></li>
                <li>Scroll to "SMTP Settings"</li>
                <li>Enable "Custom SMTP"</li>
                <li>Enter SMTP host, port, username, password</li>
                <li>Set sender email and name</li>
                <li>Click Save</li>
              </ol>
              <div className="mt-3 p-3 bg-white rounded border border-blue-300">
                <p className="font-semibold text-sm mb-1">Example (SendGrid):</p>
                <pre className="text-xs">
Host: smtp.sendgrid.net
Port: 587
Username: apikey
Password: YOUR_SENDGRID_API_KEY
Sender: noreply@netbadel.net
                </pre>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Links */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Links</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <a
              href="https://supabase.com/dashboard/project/moasihybyfcnfshfokfw"
              target="_blank"
              className="block p-3 border rounded hover:bg-gray-50"
            >
              Supabase Dashboard
            </a>
            <a
              href="https://console.cloud.google.com/"
              target="_blank"
              className="block p-3 border rounded hover:bg-gray-50"
            >
              Google Cloud Console
            </a>
            <a
              href="/AUTH_CONFIGURATION_GUIDE.md"
              className="block p-3 border rounded hover:bg-gray-50"
            >
              View Configuration Guide
            </a>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
