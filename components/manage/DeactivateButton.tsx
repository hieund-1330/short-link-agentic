'use client';

import { Button } from '@/components/ui/button';
import type { LinkSummary } from '@/lib/db/links-queries';
import { Power, PowerOff } from 'lucide-react';
import { useState } from 'react';

interface DeactivateButtonProps {
  link: LinkSummary;
  onToggle: (linkId: string, isActive: boolean) => Promise<void>;
}

export function DeactivateButton({ link, onToggle }: DeactivateButtonProps) {
  const [isToggling, setIsToggling] = useState(false);

  const handleToggle = async () => {
    setIsToggling(true);
    try {
      await onToggle(link.id, !link.isActive);
    } catch (error) {
      console.error('Failed to toggle link status:', error);
    } finally {
      setIsToggling(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleToggle}
      disabled={isToggling}
      className={
        link.isActive
          ? 'text-orange-600 hover:text-orange-700 hover:bg-orange-50'
          : 'text-green-600 hover:text-green-700 hover:bg-green-50'
      }
    >
      {isToggling ? (
        <>
          <div className="h-4 w-4 mr-1 animate-spin rounded-full border-2 border-gray-300 border-t-current" />
          {link.isActive ? 'Deactivating...' : 'Activating...'}
        </>
      ) : (
        <>
          {link.isActive ? (
            <>
              <PowerOff className="h-4 w-4 mr-1" />
              Deactivate
            </>
          ) : (
            <>
              <Power className="h-4 w-4 mr-1" />
              Activate
            </>
          )}
        </>
      )}
    </Button>
  );
}
