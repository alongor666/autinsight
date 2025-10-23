// src/components/dashboard/targets/targets-page-content.tsx
"use client";

import React from 'react';
import { useDashboard } from '@/hooks/use-dashboard';
import { Card } from '@/components/ui/card';
import { UploadCloud, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import TargetSettingContent from './target-setting-content';
import ForecastSection from '../forecast/forecast-section';

export default function TargetsPageContent() {
    const { status, setActiveView, activeSubView, setActiveSubView } = useDashboard();
    
    const handleTabChange = (value: string) => {
        if (value === 'settings' || value === 'forecast') {
            setActiveSubView(value);
        }
    }

    return (
        <Card className="max-w-7xl mx-auto p-0 border-0 shadow-none bg-transparent">
            <Tabs value={activeSubView} onValueChange={handleTabChange} className="w-full">
                <div className="flex justify-center mb-6">
                    <TabsList className="grid w-full grid-cols-2 max-w-md">
                        <TabsTrigger value="settings">目标设定</TabsTrigger>
                        <TabsTrigger value="forecast">经营预演</TabsTrigger>
                    </TabsList>
                </div>
                <TabsContent value="settings" className="p-0">
                    <TargetSettingContent />
                </TabsContent>
                <TabsContent value="forecast" className="p-0">
                     {status === 'ready' ? (
                        <ForecastSection />
                    ) : (
                         <div className="flex flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-lg min-h-[50vh]">
                            <Info className="w-16 h-16 text-muted-foreground/50 mb-4" />
                            <h3 className="text-xl font-semibold mb-2">无法进行预演</h3>
                            <p className="text-muted-foreground mb-4 max-w-md">经营预演功能需要有效的业务数据作为推算基础。请先上传您的主数据文件。</p>
                            <Button onClick={() => setActiveView('upload')}>
                                <UploadCloud className="mr-2 h-4 w-4" /> 上传主数据
                            </Button>
                        </div>
                    )}
                </TabsContent>
            </Tabs>
        </Card>
    );
}
