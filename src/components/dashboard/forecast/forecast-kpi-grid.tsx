// src/components/dashboard/forecast/forecast-kpi-grid.tsx
"use client";

import { useState } from 'react';
import { useDashboard } from '@/hooks/use-dashboard';
import KpiCard from '../kpi-card';
import AiAnalysisModal from '../ai-analysis-modal';
import { KPI_GRID_LAYOUT, KPIS } from '@/lib/kpi-config';
import type { KpiKey } from '@/lib/types';
import PageLoading from '../page-loading';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { format } from 'date-fns';
import { ForecastAssumptions } from '@/lib/types';

const ForecastAssumptionsSummary = ({ assumptions }: { assumptions: ForecastAssumptions }) => {
    const logicMap = {
        premiumForecastLogic: {
            continue_progress: '当前进度延续',
            daily_platform: `近期日平台 (${assumptions.dailyPlatformPremium}万/天)`,
            achieve_initial: '达成年初目标',
            achieve_adjusted: '达成微调目标',
        },
        premiumBreakdownLogic: {
            ytd_share: '按最新YTD保费占比',
            pop_share: '按最新当周保费占比',
            adjusted_target_share: '按微调目标占比',
            initial_target_share: '按年初目标占比',
        },
        earnedPremiumForecastLogic: {
            current_rate: '按当前满期率',
            user_defined: '自定义分业务满期率',
        },
        expenseForecastLogic: {
            current_rate: '按当前费用率',
            user_defined: '自定义分业务费用率',
        },
        lossForecastLogic: {
            current_rate: '按当前赔付率',
            user_defined: '自定义分业务赔付率',
        }
    };

    return (
        <Card className="mb-6 bg-muted/30">
            <CardHeader>
                <CardTitle className="flex items-center">
                    本次预演核心假设
                </CardTitle>
                <CardDescription>
                    基于以下四组核心假设，推演至 {assumptions.targetDate ? format(new Date(assumptions.targetDate), 'yyyy年MM月dd日') : '未知日期'} 的经营结果。
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div className="space-y-1">
                        <p className="font-semibold text-muted-foreground">签单保费预测</p>
                        <p className="font-bold">{logicMap.premiumForecastLogic[assumptions.premiumForecastLogic]}</p>
                        <p className="text-xs text-muted-foreground">{logicMap.premiumBreakdownLogic[assumptions.premiumBreakdownLogic]} 分解</p>
                    </div>
                     <div className="space-y-1">
                        <p className="font-semibold text-muted-foreground">满期保费预测</p>
                        <p className="font-bold">{assumptions.earnedPremiumForecastLogic ? logicMap.earnedPremiumForecastLogic[assumptions.earnedPremiumForecastLogic] : '未设定'}</p>
                    </div>
                     <div className="space-y-1">
                        <p className="font-semibold text-muted-foreground">费用预测</p>
                        <p className="font-bold">{assumptions.expenseForecastLogic ? logicMap.expenseForecastLogic[assumptions.expenseForecastLogic] : '未设定'}</p>
                    </div>
                     <div className="space-y-1">
                        <p className="font-semibold text-muted-foreground">赔付预测</p>
                        <p className="font-bold">{assumptions.lossForecastLogic ? logicMap.lossForecastLogic[assumptions.lossForecastLogic] : '未设定'}</p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};


export default function ForecastKpiGrid() {
  const { forecastResult, processedData, setActiveView, forecastAssumptions } = useDashboard();
  const [isDiagnosisModalOpen, setIsDiagnosisModalOpen] = useState(false);
  const [kpiForDiagnosis, setKpiForDiagnosis] = useState<KpiKey | null>(null);

  const handleDiagnose = (kpiId: KpiKey) => {
    // AI Diagnosis for forecast is a future feature.
    // For now, we can just show a placeholder or disable it.
    console.log("Diagnosis for forecast KPI:", kpiId);
    // setKpiForDiagnosis(kpiId);
    // setIsDiagnosisModalOpen(true);
  };
  
  if (!forecastResult || !processedData || !forecastAssumptions) {
    return (
        <div className="flex flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-lg min-h-[50vh]">
            <h3 className="text-xl font-semibold mb-2">无预测结果</h3>
            <p className="text-muted-foreground mb-4 max-w-md">未能找到有效的预测结果。请返回“经营预演”页面重新生成报告。</p>
            <Button onClick={() => setActiveView('forecast')}>
                返回配置
            </Button>
        </div>
    );
  }
  
  const forecastData = forecastResult.summary;
  const baseData = processedData.summary;

  return (
    <div className="space-y-6">
        <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold tracking-tight">经营预演报告</h2>
            <Button variant="outline" onClick={() => setActiveView('forecast')}>
                返回假设配置
            </Button>
        </div>
        
        <ForecastAssumptionsSummary assumptions={forecastAssumptions} />

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4">
            {KPI_GRID_LAYOUT.map(kpiId => {
                if (!kpiId) return null;
                const kpiDef = KPIS[kpiId];
                if (!kpiDef || kpiId === 'premium_time_progress_achievement_rate' || kpiId === 'premium_share') {
                    // Exclude dynamic KPIs that don't make sense in forecast view for now
                    return null;
                }

                const currentValue = forecastData.kpis[kpiId];
                const compareValue = baseData.kpis[kpiId];

                return (
                <KpiCard 
                    key={kpiId}
                    kpiId={kpiId}
                    value={currentValue}
                    previousValue={compareValue}
                    allKpis={forecastData.kpis}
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
