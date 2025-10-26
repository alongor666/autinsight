// src/components/dashboard/dashboard-client.tsx
"use client";

import { Suspense } from 'react';
import { useDashboard } from '@/hooks/use-dashboard';
import DashboardHeader from './dashboard-header';
import GlobalFilters from './global-filters';
import KpiCardGrid from './kpi-grid';
import ThematicAnalysis from './thematic-analysis';
import ChartsSection from './charts/charts-section';
import TargetsPageContent from './targets/targets-page-content';
import ForecastPageContent from './forecast/forecast-page-content';
import DataUpload from './data-upload';
import DashboardProvider from './dashboard-provider';
import DashboardInitializer from './dashboard-initializer';
import PageLoading from './page-loading';
import InitialScreen from './initial-screen';
import ErrorScreen from './error-screen';
import LoadingScreen from './loading-screen';
import { Button } from '../ui/button';
import ForecastKpiGrid from './forecast/forecast-kpi-grid';


function DashboardContent() {
  const { status, error, activeView } = useDashboard();
  
  const renderContent = () => {
    // These views can be rendered regardless of the main data status
    switch (activeView) {
      case 'targets':
        return <TargetsPageContent />;
      case 'forecast':
        return <ForecastPageContent />;
      case 'upload':
        return <DataUpload />;
      case 'forecast_result':
        return <ForecastKpiGrid />;
    }

    // All other views depend on the main data status
    switch (status) {
        case 'loading':
            return <LoadingScreen />;
        case 'ready':
            switch (activeView) {
                case 'kpi':
                    return <KpiCardGrid />;
                case 'thematic':
                    return <ThematicAnalysis />;
                case 'multi-dimensional':
                    return <ChartsSection />;
                default:
                    // Fallback to KPI grid if view is unknown but data is ready
                    return <KpiCardGrid />;
            }
        case 'initial':
             // If data is not loaded, but the view is not upload/targets/forecast, show initial screen
            return <InitialScreen />;
        case 'error':
            return <ErrorScreen error={error} />;
        default:
             return <PageLoading />;
    }
  }

  const isDashboardReady = status === 'ready';
  const showFilters = isDashboardReady && !['targets', 'forecast', 'upload', 'forecast_result'].includes(activeView);

  return (
    <div className="flex flex-col min-h-screen bg-secondary/50">
      <DashboardHeader />
      <main className="flex-1 flex flex-col">
        <div className="w-full max-w-7xl mx-auto flex-1 flex flex-col">
          {showFilters && <GlobalFilters />}
          <div className="p-4 md:p-6 lg:p-8 flex-1 flex flex-col">
            {renderContent()}
          </div>
        </div>
      </main>
    </div>
  );
}

// This is the single entry point for client-side rendering
export default function DashboardClient() {
    return (
        <DashboardProvider>
            <Suspense fallback={<PageLoading />}>
                <DashboardInitializer />
            </Suspense>
            <DashboardContent />
        </DashboardProvider>
    );
}
