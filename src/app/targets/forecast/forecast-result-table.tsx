// src/app/targets/forecast/forecast-result-table.tsx
"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export default function ForecastResultTable() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>经营预演结果</CardTitle>
        <CardDescription>基于您的假设，预测的经营结果如下</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">预演结果将在此处显示...</p>
      </CardContent>
    </Card>
  );
}
