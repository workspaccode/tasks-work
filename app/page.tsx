/**
 * @fileoverview Landing page that routes to onboarding or dashboard.
 * Checks if user has completed onboarding (profile + workspace setup).
 */

'use client';

import { useEffect, useState } from 'react';
import { useUserStore, useWorkspaceStore } from '@/lib/store';
import { OnboardingFlow } from '@/components/onboarding/onboarding-flow';
import { AppShell } from '@/components/layout/app-shell';

/** Root page — redirects to onboarding or shows the main app */
export default function HomePage() {
  const [mounted, setMounted] = useState(false);
  const isOnboarded = useUserStore(s => s.isOnboarded);
  const workspaces = useWorkspaceStore(s => s.workspaces);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent hydration mismatch (localStorage only available client-side)
  if (!mounted) {
    return (
      <div className="onboarding-container">
        <div style={{ width: 48, height: 48 }} className="skeleton" />
      </div>
    );
  }

  // Show onboarding if not set up yet
  if (!isOnboarded || workspaces.length === 0) {
    return <OnboardingFlow />;
  }

  // Show main app
  return <AppShell />;
}
