// src/components/dashboard/kpi-grid.tsx
"use client";

import { useState, useMemo } from 'react';
import { useDashboard } from '@/hooks/use-dashboard';
import KpiCard from './kpi-card';
import AiAnalysisModal from './ai-analysis-modal';
import { KPI_GRID_LAYOUT, KPIS } from '@/lib/kpi-config';
import type { KpiKey } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ChartTableView from './charts/chart-table-view';
import { Card, CardContent } from '../ui/card';
import RadarChartCard from './charts/radar-chart';

export default function KpiCardGrid() {
  const { processedData, analysisMode } = useDashboard();
  const [isDiagnosisModalOpen, setIsDiagnosisModalOpen] = useState(false);
  const [kpiForDiagnosis, setKpiForDiagnosis] = useState<KpiKey | null>(null);

  const handleDiagnose = (kpiId: KpiKey) => {
    setKpiForDiagnosis(kpiId);
    setIsDiagnosisModalOpen(true);
  };
  
  if (!processedData) {
    return <div>Loading KPIs...</div>;
  }
  
  // Create a mutable copy of the layout to allow dynamic changes
  const layout = useMemo(() => {
      const layoutCopy = [...KPI_GRID_LAYOUT];
      const dynamicKpiId = processedData.summary.dynamicKpiId;

      // Find the placeholder KPI and replace it with the dynamic one
      const placeholderIndex = layoutCopy.findIndex(id => id === 'premium_time_progress_achievement_rate' || id === 'premium_share');
      if (placeholderIndex !== -1 && dynamicKpiId) {
          layoutCopy[placeholderIndex] = dynamicKpiId;
      }
      return layoutCopy;
  }, [processedData.summary.dynamicKpiId]);
  
  const data = analysisMode === 'pop' && processedData.popSummary ? processedData.popSummary : processedData.summary;
  const compareData = processedData.compareSummary;

  const tableData = useMemo(() => {
      return analysisMode === 'pop' && processedData.popSummary 
             ? processedData.popSummary.byBusinessType
             : processedData.summary.byBusinessType;
  }, [analysisMode, processedData.popSummary, processedData.summary.byBusinessType]);

  const overallBaselineData = useMemo(() => {
      // Find the "车险整体" summary from the full dataset to use as a baseline
      const overall = processedData.summary.byBusinessType.find(bt => bt.businessType === '车险整体');
      return overall ? overall.kpis : processedData.summary.kpis;
  }, [processedData.summary]);


  return (
    <div>
       <Tabs defaultValue="card" className="w-full">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold tracking-tight">核心指标看板</h2>
                <TabsList>
                    <TabsTrigger value="card">卡片视图</TabsTrigger>
                    <TabsTrigger value="table">数据表</TabsTrigger>
                </TabsList>
            </div>
            <TabsContent value="card">
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4">
                {layout.map(kpiId => {
                    if (!kpiId) return null;
                    const kpiDef = KPIS[kpiId];
                    if (!kpiDef) return null;

                    const currentValue = data.kpis[kpiId];
                    const compareValue = compareData.kpis[kpiId];

                    return (
                    <KpiCard 
                        key={kpiId}
                        kpiId={kpiId}
                        value={currentValue}
                        previousValue={compareValue}
                        allKpis={data.kpis}
                        onDiagnose={handleDiagnose}
                    />
                    );
                })}
                </div>
                <RadarChartCard 
                    title="业务健康度雷达图"
                    description="将当前筛选范围的数据与车险整体数据进行对比"
                    currentData={data.kpis}
                    baselineData={overallBaselineData}
                    benchmarkDataset={processedData.summary.byBusinessType}
                />
            </TabsContent>
            <TabsContent value="table">
                <Card>
                    <CardContent className="p-2">
                         <ChartTableView 
                            data={tableData}
                            columns={['businessType', ...layout].filter(Boolean) as KpiKey[]}
                            defaultSortKey={'premium_written'}
                        />
                    </CardContent>
                </Card>
            </TabsContent>
        </Tabs>
       <AiAnalysisModal 
          isOpen={isDiagnosisModalOpen}
          onOpenChange={setIsDiagnosisModalOpen}
          kpiForDiagnosis={kpiForDiagnosis}
      />
    </div>
  );
}
