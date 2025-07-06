// src/components/dashboard/kpi-grid.tsx
"use client";

import { useDashboard } from '@/hooks/use-dashboard';
import KpiCard from './kpi-card';
import { KPI_GRID_LAYOUT, KPIS } from '@/lib/kpi-config';

export default function KpiCardGrid() {
  const { processedData } = useDashboard();
  
  if (!processedData) {
    return <div>Loading KPIs...</div>;
  }

  return (
    <div>
      <h2 className="text-xl font-bold tracking-tight mb-4">核心指标看板</h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4">
        {KPI_GRID_LAYOUT.map(kpiId => {
          const kpiDef = KPIS[kpiId];
          const currentValue = processedData.summary.kpis[kpiId];
          const compareValue = processedData.compareSummary.kpis[kpiId];

          return (
            <KpiCard 
              key={kpiId}
              kpiId={kpiId}
              value={currentValue}
              previousValue={compareValue}
            />
          );
        })}
      </div>
    </div>
  );
}
