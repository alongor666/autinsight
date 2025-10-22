// src/app/targets/forecast/forecast-section.tsx
"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import ForecastAssumptions from './forecast-assumptions';
import ForecastResultTable from './forecast-result-table';

export default function ForecastSection() {
    return (
        <Card className="max-w-7xl mx-auto">
            <CardHeader>
                <CardTitle>经营预演沙盘</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-1">
                    <ForecastAssumptions />
                </div>
                <div className="md:col-span-2">
                    <ForecastResultTable />
                </div>
            </CardContent>
        </Card>
    );
}
