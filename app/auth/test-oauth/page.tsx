'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function TestOAuthPage() {
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const testOAuth = async () => {
    setLogs([]);
    addLog('Starting OAuth test...');

    try {
      const redirectUrl = `${window.location.origin}/auth/callback`;
      addLog(`Redirect URL: ${redirectUrl}`);
      addLog(`Current origin: ${window.location.origin}`);

      addLog('Calling Supabase signInWithOAuth...');

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });

      if (error) {
        addLog(`ERROR: ${error.message}`);
        addLog(`Error details: ${JSON.stringify(error, null, 2)}`);
      } else {
        addLog(`Success! Data: ${JSON.stringify(data, null, 2)}`);
        addLog('Browser should redirect to Google...');
      }
    } catch (err: any) {
      addLog(`EXCEPTION: ${err.message}`);
      addLog(`Exception details: ${JSON.stringify(err, null, 2)}`);
    }
  };

  const checkSupabaseConfig = async () => {
    setLogs([]);
    addLog('Checking Supabase configuration...');

    try {
      addLog(`Supabase URL: ${process.env.NEXT_PUBLIC_SUPABASE_URL}`);
      addLog(`Using Anon Key: ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? 'Yes (hidden)' : 'No'}`);

      const { data, error } = await supabase.auth.getSession();

      if (error) {
        addLog(`Session check error: ${error.message}`);
      } else {
        addLog(`Current session: ${data.session ? 'Active' : 'None'}`);
      }

      addLog('Attempting to fetch settings (checking DB connection)...');
      const { data: settings, error: settingsError } = await supabase
        .from('app_settings')
        .select('setting_key')
        .limit(1);

      if (settingsError) {
        addLog(`DB connection error: ${settingsError.message}`);
      } else {
        addLog('DB connection: OK');
      }
    } catch (err: any) {
      addLog(`Exception: ${err.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#E6F9FA] to-[#E6F9FA] p-4">
      <Card className="max-w-4xl mx-auto mt-8">
        <CardHeader>
          <CardTitle>OAuth Diagnostics</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button onClick={testOAuth}>Test Google OAuth</Button>
            <Button onClick={checkSupabaseConfig} variant="outline">Check Config</Button>
          </div>

          <div className="bg-black text-green-400 p-4 rounded-lg font-mono text-sm max-h-96 overflow-y-auto">
            {logs.length === 0 ? (
              <div className="text-gray-500">Click a button to start testing...</div>
            ) : (
              logs.map((log, i) => (
                <div key={i}>{log}</div>
              ))
            )}
          </div>

          <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg text-sm">
            <h3 className="font-bold mb-2">Required Supabase Configuration:</h3>
            <ol className="list-decimal list-inside space-y-2">
              <li>
                <strong>Site URL:</strong> https://netbadel.net
              </li>
              <li>
                <strong>Redirect URLs (add all):</strong>
                <ul className="ml-6 mt-1 space-y-1">
                  <li>• https://netbadel.net/auth/callback</li>
                  <li>• https://netbadel.net/**</li>
                  <li>• http://localhost:3000/auth/callback</li>
                </ul>
              </li>
              <li>
                <strong>Google Provider:</strong> Must be enabled with Client ID and Secret
              </li>
            </ol>
            <p className="mt-2 text-xs text-gray-600">
              Configure at: <a href="https://supabase.com/dashboard/project/moasihybyfcnfshfokfw/auth/url-configuration" target="_blank" className="text-blue-600 underline">Supabase Dashboard</a>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
