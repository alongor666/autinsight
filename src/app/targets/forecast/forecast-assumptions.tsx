// src/app/targets/forecast/forecast-assumptions.tsx
"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default function ForecastAssumptions() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>预演假设配置</CardTitle>
        <CardDescription>配置您的预测模型参数</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <p className="text-muted-foreground">配置选项将在此处实现...</p>
      </CardContent>
    </Card>
  );
}
