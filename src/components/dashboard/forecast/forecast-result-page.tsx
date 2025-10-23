// src/components/dashboard/forecast/forecast-result-page.tsx
"use client";

import React, { useState } from 'react';
import { useDashboard } from '@/hooks/use-dashboard';
import useForecast from '@/hooks/use-forecast';
import type { ForecastAssumptions, KpiKey } from '@/lib/types';
import ForecastResultTable from './forecast-result-table';
import { ForecastAssumptionsSummary, ForecastSummaryKpis } from './forecast-result-components';
import { Button } from '@/components/ui/button';
import { ArrowLeft, FileWarning } from 'lucide-react';
import PageLoading from '@/components/dashboard/page-loading';
import AiAnalysisModal from '../ai-analysis-modal';

export default function ForecastResultPage() {
    const { forecastAssumptions, setActiveView, processedData } = useDashboard();
    const forecastResult = useForecast(forecastAssumptions || null);
    const [isDiagnosisModalOpen, setIsDiagnosisModalOpen] = useState(false);
    const [kpiForDiagnosis, setKpiForDiagnosis] = useState<KpiKey | null>(null);

    const handleDiagnose = (kpiId: KpiKey) => {
        setKpiForDiagnosis(kpiId);
        setIsDiagnosisModalOpen(true);
    };

    if (!forecastAssumptions) {
        return (
            <div className="flex flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-lg min-h-[50vh]">
                <FileWarning className="w-16 h-16 text-muted-foreground/50 mb-4" />
                <h3 className="text-xl font-semibold mb-2">无预演假设</h3>
                <p className="text-muted-foreground mb-4 max-w-md">未能找到有效的预演假设配置。请返回目标管理页面进行配置。</p>
                <Button onClick={() => setActiveView('targets', { subView: 'forecast' })}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> 返回配置
                </Button>
            </div>
        );
    }
    
    if (!forecastResult || !processedData) {
        return <PageLoading />;
    }

    const baseKpis = processedData.summary.kpis;

    return (
        <div className="space-y-6">
            <Button variant="outline" onClick={() => setActiveView('targets', { subView: 'forecast' })} className="mb-4">
                <ArrowLeft className="mr-2 h-4 w-4" /> 返回配置
            </Button>
            <ForecastAssumptionsSummary assumptions={forecastAssumptions} />
            <ForecastSummaryKpis 
                summaryKpis={forecastResult.summary.kpis} 
                baseKpis={baseKpis}
                onDiagnose={handleDiagnose}
            />
            <ForecastResultTable result={forecastResult} />

            <AiAnalysisModal 
                isOpen={isDiagnosisModalOpen}
                onOpenChange={setIsDiagnosisModalOpen}
                kpiForDiagnosis={kpiForDiagnosis}
            />
        </div>
    );
}
