// src/components/dashboard/forecast/forecast-page-content.tsx
"use client";

import React from 'react';
import { useDashboard } from '@/hooks/use-dashboard';
import { Button } from '@/components/ui/button';
import ForecastSection from './forecast-section';
import PageLoading from '../page-loading';
import ForecastKpiGrid from './forecast-kpi-grid';

export default function ForecastPageContent() {
    const { status, activeView, setActiveView } = useDashboard();
    
    if (status !== 'ready' && activeView === 'forecast') {
        return (
            <div className="flex flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-lg min-h-[50vh]">
                <h3 className="text-xl font-semibold mb-2">无法进行预演</h3>
                <p className="text-muted-foreground mb-4 max-w-md">经营预演功能需要有效的业务数据作为推算基础。请先上传您的主数据文件。</p>
                <Button onClick={() => setActiveView('upload')}>
                    上传主数据
                </Button>
            </div>
        );
    }
    
    return <ForecastSection />;
}
