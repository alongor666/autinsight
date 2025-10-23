// src/hooks/use-dashboard.ts
import { createContext, useContext } from 'react';
import type { DashboardState, DashboardActions } from '@/lib/types';

// The context now has a simpler shape, initialize is gone.
export const DashboardContext = createContext<(DashboardState & DashboardActions) | null>(null);

export const useDashboard = () => {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error('useDashboard must be used within a DashboardProvider');
  }
  return context;
};
