'use client';

import { useDemo } from '@/contexts/DemoContext';
import { Button } from '@/components/ui/button';
import { TestTube2, User } from 'lucide-react';

export function DemoModeToggle() {
  const { isDemoMode, toggleDemoMode } = useDemo();

  return (
    <Button
      onClick={toggleDemoMode}
      variant={isDemoMode ? "default" : "outline"}
      size="sm"
      className="gap-2"
    >
      {isDemoMode ? (
        <>
          <TestTube2 className="h-4 w-4" />
          Demo Mode
        </>
      ) : (
        <>
          <User className="h-4 w-4" />
          Real Account
        </>
      )}
    </Button>
  );
}
