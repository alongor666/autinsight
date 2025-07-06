"use client";

import type { InsuranceData } from '@/types';
import KpiCard from './kpi-card';
import { calculateKpis, formatCurrency, formatPercentage, formatNumber } from '@/lib/data-utils';
import { DollarSign, BarChart, Percent, Smile, FileText, Landmark } from 'lucide-react';

interface KpiGridProps {
  data: InsuranceData[];
}

export default function KpiGrid({ data }: KpiGridProps) {
  const kpis = calculateKpis(data);

  const kpiItems = [
    { title: "总保费收入", value: formatCurrency(kpis.totalPremium), icon: DollarSign, tooltip: "所有业务线的总保费收入" },
    { title: "总赔付支出", value: formatCurrency(kpis.totalClaims), icon: Landmark, tooltip: "所有业务线的总赔付支出" },
    { title: "总新单件数", value: formatNumber(kpis.totalPolicies), icon: FileText, tooltip: "售出的新保单总数" },
    { title: "赔付率", value: formatPercentage(kpis.claimRatio), icon: Percent, tooltip: "赔付支出占保费收入的百分比" },
    { title: "平均客户满意度", value: formatNumber(kpis.avgSatisfaction, 2), icon: Smile, tooltip: "客户满意度评分的平均值（1-5）" },
    { title: "件均保费", value: formatCurrency(kpis.avgPremiumPerPolicy), icon: BarChart, tooltip: "每份新保单的平均保费收入" },
  ];

  return (
    <div>
      <h2 className="text-2xl font-bold tracking-tight mb-4">核心指标</h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpiItems.map(item => (
          <KpiCard key={item.title} {...item} />
        ))}
      </div>
    </div>
  );
}
