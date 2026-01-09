'use client';

import { useSimulation } from '@/contexts/SimulationContext';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

export function SimulationBanner() {
  const { isActive } = useSimulation();

  if (!isActive) return null;

  return (
    <Alert className="fixed top-16 left-1/2 transform -translate-x-1/2 w-auto z-50 bg-blue-50 border-blue-300">
      <AlertCircle className="h-4 w-4 text-blue-600" />
      <AlertDescription className="text-blue-800 font-medium">
        Live Preview Mode Active - Simulated user activity is running
      </AlertDescription>
    </Alert>
  );
}
