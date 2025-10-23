// src/components/dashboard/forecast/forecast-result-components.tsx
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import KpiCard from '@/components/dashboard/kpi-card';
import type { ForecastAssumptions, KpiKey, KpiValues } from '@/lib/types';
import { SlidersHorizontal, BarChart } from 'lucide-react';
import { format } from 'date-fns';

export const ForecastAssumptionsSummary = ({ assumptions }: { assumptions: ForecastAssumptions }) => {
    
    const logicMap = {
        premiumForecastLogic: {
            continue_progress: '当前进度延续',
            daily_platform: `近期日平台 (${assumptions.dailyPlatformPremium}万/天)`,
            achieve_initial: '达成年初目标',
            achieve_adjusted: '达成微调目标',
        },
        premiumBreakdownLogic: {
            ytd_share: '按最新YTD保费占比',
            pop_share: '按最新当周保费占比',
            adjusted_target_share: '按微调目标占比',
            initial_target_share: '按年初目标占比',
        },
        earnedPremiumForecastLogic: {
            current_rate: '按当前满期率',
            user_defined: '自定义分业务满期率',
        },
        expenseForecastLogic: {
            current_rate: '按当前费用率',
            user_defined: '自定义分业务费用率',
        },
        lossForecastLogic: {
            current_rate: '按当前赔付率',
            user_defined: '自定义分业务赔付率',
        }
    };

    return (
        <Card className="mb-6 bg-muted/30">
            <CardHeader>
                <CardTitle className="flex items-center">
                    <SlidersHorizontal className="mr-2 h-5 w-5 text-primary" />
                    本次预演核心假设
                </CardTitle>
                <CardDescription>
                    基于以下四组核心假设，推演至 {assumptions.targetDate ? format(new Date(assumptions.targetDate), 'yyyy年MM月dd日') : '未知日期'} 的经营结果。
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div className="space-y-1">
                        <p className="font-semibold text-muted-foreground">签单保费预测</p>
                        <p className="font-bold">{logicMap.premiumForecastLogic[assumptions.premiumForecastLogic]}</p>
                        <p className="text-xs text-muted-foreground">{logicMap.premiumBreakdownLogic[assumptions.premiumBreakdownLogic]} 分解</p>
                    </div>
                     <div className="space-y-1">
                        <p className="font-semibold text-muted-foreground">满期保费预测</p>
                        <p className="font-bold">{assumptions.earnedPremiumForecastLogic ? logicMap.earnedPremiumForecastLogic[assumptions.earnedPremiumForecastLogic] : '未设定'}</p>
                    </div>
                     <div className="space-y-1">
                        <p className="font-semibold text-muted-foreground">费用预测</p>
                        <p className="font-bold">{assumptions.expenseForecastLogic ? logicMap.expenseForecastLogic[assumptions.expenseForecastLogic] : '未设定'}</p>
                    </div>
                     <div className="space-y-1">
                        <p className="font-semibold text-muted-foreground">赔付预测</p>
                        <p className="font-bold">{assumptions.lossForecastLogic ? logicMap.lossForecastLogic[assumptions.lossForecastLogic] : '未设定'}</p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

export const ForecastSummaryKpis = ({ summaryKpis, baseKpis, onDiagnose }: { summaryKpis: KpiValues, baseKpis: KpiValues, onDiagnose: (kpiId: KpiKey) => void }) => {
    const kpiIds: (keyof KpiValues)[] = [
        'initial_premium_achievement_rate_ytd', 'marginal_contribution_ratio', 'expense_ratio', 'loss_ratio',
        'premium_written', 'marginal_contribution_amount', 'expense_amount_display', 'total_loss_amount'
    ];

    return (
        <div className="mb-6">
            <h3 className="text-xl font-bold tracking-tight mb-4 flex items-center">
                <BarChart className="mr-2 h-5 w-5 text-primary"/>
                车险核心指标预测
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {kpiIds.map(kpiId => (
                    <KpiCard
                        key={kpiId}
                        kpiId={kpiId}
                        value={summaryKpis[kpiId]}
                        previousValue={baseKpis[kpiId]} // Compare with YTD base value
                        allKpis={summaryKpis}
                        onDiagnose={onDiagnose}
                    />
                ))}
            </div>
        </div>
    );
};
