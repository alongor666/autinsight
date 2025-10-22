// src/app/targets/forecast/forecast-section.tsx
"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import ForecastAssumptions from './forecast-assumptions';
import ForecastResultTable from './forecast-result-table';

export default function ForecastSection() {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
                <ForecastAssumptions />
            </div>
            <div className="lg:col-span-2">
                <ForecastResultTable />
            </div>
        </div>
    );
}
