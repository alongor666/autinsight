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
import { Button } from '../ui/button';
import { UploadCloud, Info } from 'lucide-react';

function DashboardContent() {
  const { status, error, activeView, setActiveView } = useDashboard();
  
  const renderContent = () => {
    switch (activeView) {
      case 'targets':
        // Targets page can be viewed without data, but forecast section inside needs data.
        return <TargetsPageContent />;

      case 'forecast':
        // Forecast page always needs data to calculate results.
        if (status !== 'ready') {
          return (
            <div className="flex flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-lg min-h-[50vh]">
              <Info className="w-16 h-16 text-muted-foreground/50 mb-4" />
              <h3 className="text-xl font-semibold mb-2">无法进行预演</h3>
              <p className="text-muted-foreground mb-4 max-w-md">经营预演功能需要有效的业务数据作为推算基础。请先上传您的主数据文件。</p>
              <Button onClick={() => setActiveView('upload')}>
                  <UploadCloud className="mr-2 h-4 w-4" /> 上传主数据
              </Button>
            </div>
          );
        }
        return <ForecastResultPage />;

      case 'upload':
        return <DataUpload />;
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
                    return <KpiCardGrid />;
            }
        case 'initial':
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
