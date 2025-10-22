// src/hooks/use-dashboard.ts
import { createContext, useContext } from 'react';
import type { DashboardState, DashboardActions, RawBusinessData } from '@/lib/types';

type ExtendedActions = DashboardActions & {
  setRawData: (data: RawBusinessData[], fileName: string) => void;
}

export const DashboardContext = createContext<(DashboardState & ExtendedActions) | null>(null);

export const useDashboard = () => {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error('useDashboard must be used within a DashboardProvider');
  }
  return context;
};
