// src/components/dashboard/kpi-grid.tsx
"use client";

import { useState } from 'react';
import { useDashboard } from '@/hooks/use-dashboard';
import KpiCard from './kpi-card';
import AiAnalysisModal from './ai-analysis-modal';
import { KPI_GRID_LAYOUT, KPIS } from '@/lib/kpi-config';
import type { KpiKey } from '@/lib/types';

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
  const layout = [...KPI_GRID_LAYOUT];
  const dynamicKpiId = processedData.summary.dynamicKpiId;

  // Find the placeholder KPI and replace it with the dynamic one
  const placeholderIndex = layout.findIndex(id => id === 'premium_time_progress_achievement_rate' || id === 'premium_share');
  if (placeholderIndex !== -1 && dynamicKpiId) {
    layout[placeholderIndex] = dynamicKpiId;
  }
  
  const data = analysisMode === 'pop' && processedData.popSummary ? processedData.popSummary : processedData.summary;
  const compareData = processedData.compareSummary;


  return (
    <div>
      <h2 className="text-xl font-bold tracking-tight mb-4">核心指标看板</h2>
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
       <AiAnalysisModal 
          isOpen={isDiagnosisModalOpen}
          onOpenChange={setIsDiagnosisModalOpen}
          kpiForDiagnosis={kpiForDiagnosis}
      />
    </div>
  );
}
