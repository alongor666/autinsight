
// src/app/forecast/page.tsx
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import useForecast from '@/hooks/use-forecast';
import type { ForecastAssumptions, ForecastResult } from '@/lib/types';
import ForecastResultTable from './forecast-result-table';
import { Button } from '@/components/ui/button';
import { ArrowLeft, FileWarning, BarChart } from 'lucide-react';
import PageLoading from '@/components/dashboard/page-loading';
import { ForecastAssumptionsSummary, ForecastSummaryKpis } from './forecast-result-components';


export default function ForecastResultPage() {
    const [assumptions, setAssumptions] = useState<ForecastAssumptions | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        try {
            const storedAssumptions = localStorage.getItem('forecastAssumptions');
            if (storedAssumptions) {
                const parsedAssumptions = JSON.parse(storedAssumptions);
                // Ensure date is parsed correctly
                if (parsedAssumptions.targetDate) {
                    parsedAssumptions.targetDate = new Date(parsedAssumptions.targetDate);
                }
                setAssumptions(parsedAssumptions);
            }
        } catch (e) {
            console.error("Failed to load forecast assumptions", e);
        } finally {
            setIsLoading(false);
        }
    }, []);

    const forecastResult = useForecast(assumptions);

    if (isLoading) {
        return <PageLoading />;
    }

    if (!assumptions || !forecastResult) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen text-center p-4">
                <FileWarning className="w-24 h-24 text-destructive/50 mb-4" />
                <h2 className="text-2xl font-bold mb-2 text-destructive">无法生成预演结果</h2>
                <p className="text-muted-foreground mb-6 max-w-lg">
                    未能获取到有效的预演假设配置。请返回目标管理页面重新配置。
                </p>
                <Button onClick={() => router.push('/?view=targets')}>
                    <ArrowLeft className="mr-2 h-5 w-5" />
                    返回配置页面
                </Button>
            </div>
        );
    }
    
    return (
        <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
            <Button variant="outline" onClick={() => router.push('/?view=targets')} className="mb-4">
                <ArrowLeft className="mr-2 h-4 w-4" />
                返回修改配置
            </Button>
            
            <ForecastAssumptionsSummary assumptions={assumptions} />

            <ForecastSummaryKpis summaryKpis={forecastResult.summary.kpis} />
            
            <ForecastResultTable result={forecastResult} />
        </div>
    );
}
