
// src/app/forecast/page.tsx
"use client";

import { useEffect } from 'react';
import { useDashboard } from '@/hooks/use-dashboard';
import useForecast from '@/hooks/use-forecast';
import type { ForecastResult } from '@/lib/types';
import ForecastResultTable from './forecast-result-table';
import { Button } from '@/components/ui/button';
import { ArrowLeft, FileWarning, BarChart } from 'lucide-react';
import PageLoading from '@/components/dashboard/page-loading';
import { ForecastAssumptionsSummary, ForecastSummaryKpis } from './forecast-result-components';


export default function ForecastResultPage() {
    const { status, forecastAssumptions, setActiveView } = useDashboard();

    const forecastResult = useForecast(forecastAssumptions || null);

    useEffect(() => {
        // If assumptions are missing, try to load from localStorage.
        // This handles the case where the user directly navigates to the forecast page.
        if (!forecastAssumptions) {
             try {
                const storedAssumptions = localStorage.getItem('forecastAssumptions');
                if (storedAssumptions) {
                    const parsed = JSON.parse(storedAssumptions);
                     if (parsed.targetDate) {
                        parsed.targetDate = new Date(parsed.targetDate);
                    }
                    // This will trigger a re-render and re-calculation in useForecast
                    // but it happens quickly.
                    setActiveView('forecast'); 
                }
            } catch (e) {
                console.error("Failed to load forecast assumptions from localStorage", e);
            }
        }
    }, [forecastAssumptions, setActiveView]);
    
    if (status === 'loading') {
        return <PageLoading />;
    }

    if (!forecastAssumptions || !forecastResult) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-4">
                <FileWarning className="w-24 h-24 text-destructive/50 mb-4" />
                <h2 className="text-2xl font-bold mb-2 text-destructive">无法生成预演结果</h2>
                <p className="text-muted-foreground mb-6 max-w-lg">
                    未能获取到有效的预演假设配置。请返回目标管理页面重新配置。
                </p>
                <Button onClick={() => setActiveView('targets')}>
                    <ArrowLeft className="mr-2 h-5 w-5" />
                    返回配置页面
                </Button>
            </div>
        );
    }
    
    return (
        <div className="space-y-6">
            <Button variant="outline" onClick={() => setActiveView('targets')} className="mb-4">
                <ArrowLeft className="mr-2 h-4 w-4" />
                返回修改配置
            </Button>
            
            <ForecastAssumptionsSummary assumptions={forecastAssumptions} />

            <ForecastSummaryKpis summaryKpis={forecastResult.summary.kpis} />
            
            <ForecastResultTable result={forecastResult} />
        </div>
    );
}
