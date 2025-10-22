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
import ForecastResultPage from './forecast/forecast-result-page';
import DataUpload from './data-upload';
import DashboardProvider from './dashboard-provider';
import DashboardInitializer from './dashboard-initializer';
import PageLoading from './page-loading';
import InitialScreen from './initial-screen';
import ErrorScreen from './error-screen';
import LoadingScreen from './loading-screen';

function DashboardContent() {
  const { status, error, activeView } = useDashboard();
  
  const renderContent = () => {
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
                case 'targets':
                    return <TargetsPageContent />;
                case 'forecast':
                    return <ForecastResultPage />;
                case 'upload':
                    return <DataUpload />;
                default:
                    return <KpiCardGrid />;
            }
        case 'initial':
             // Allow access to these pages even with no data.
             if (activeView === 'targets') return <TargetsPageContent />;
             if (activeView === 'forecast') return <ForecastResultPage />;
             if (activeView === 'upload') return <DataUpload />;
            return <InitialScreen />;
        case 'error':
            return <ErrorScreen error={error} />;
        default:
             return <PageLoading />;
    }
  }

  const isDashboardReady = status === 'ready';
  const showFilters = isDashboardReady && !['targets', 'forecast', 'upload'].includes(activeView);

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
