// src/components/dashboard/targets/targets-page-content.tsx
"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import TargetSettingContent from './target-setting-content';

export default function TargetsPageContent() {
    return (
        <Card className="max-w-7xl mx-auto p-0 border-0 shadow-none bg-transparent">
            <CardHeader className="text-center">
                <CardTitle>目标管理</CardTitle>
                <CardDescription>在此设定、管理和对比不同版本的年度保费目标。</CardDescription>
            </CardHeader>
            <CardContent>
                <TargetSettingContent />
            </CardContent>
        </Card>
    );
}
