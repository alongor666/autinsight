
// src/components/dashboard/charts/charts-section.tsx
"use client";

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles } from 'lucide-react';
import { useDashboard } from '@/hooks/use-dashboard';
import { KPIS, DONUT_PARETO_KPI_IDS } from '@/lib/kpi-config';
import type { KpiKey } from '@/lib/types';

import TrendChart from './trend-chart';
import ContributionChart from './contribution-chart';
import RatioChart from './ratio-chart';
import RankingChart from './ranking-chart';
import BubbleChart from './bubble-chart';
import ParetoChart from './pareto-chart';
import AiAnalysisModal from '../ai-analysis-modal';

type ChartTab = "trend" | "contribution" | "ratio" | "ranking" | "bubble" | "pareto";

export default function ChartsSection() {
    const { processedData, trendData } = useDashboard();
    const [activeTab, setActiveTab] = useState<ChartTab>("trend");
    const [isAiModalOpen, setIsAiModalOpen] = useState(false);

    // Lifted state from child chart components
    const [trendKpi, setTrendKpi] = useState<KpiKey>('premium_written');
    const [contributionKpi1, setContributionKpi1] = useState<KpiKey>('premium_written');
    const [contributionKpi2, setContributionKpi2] = useState<KpiKey>('total_loss_amount');
    const [rankingKpi, setRankingKpi] = useState<KpiKey>('premium_written');
    const [paretoKpi, setParetoKpi] = useState<KpiKey>('premium_written');
    const [outerMetric, setOuterMetric] = useState<KpiKey | 'none'>('premium_written');
    const [innerMetric, setInnerMetric] = useState<KpiKey | 'none'>('total_loss_amount');

    if (!processedData || !trendData) return null;

    const chartComponents: Record<ChartTab, React.ReactNode> = {
        trend: <TrendChart selectedKpi={trendKpi} setSelectedKpi={setTrendKpi} />,
        contribution: <ContributionChart kpi1={contributionKpi1} setKpi1={setContributionKpi1} kpi2={contributionKpi2} setKpi2={setContributionKpi2} />,
        ratio: <RatioChart outerMetric={outerMetric} innerMetric={innerMetric} />,
        ranking: <RankingChart selectedKpi={rankingKpi} setSelectedKpi={setRankingKpi} />,
        bubble: <BubbleChart />,
        pareto: <ParetoChart selectedKpi={paretoKpi} setSelectedKpi={setParetoKpi} />,
    };

    const renderChartControls = () => {
        switch(activeTab) {
            case 'trend':
                return (
                     <Select value={trendKpi} onValueChange={(v) => setTrendKpi(v as KpiKey)}>
                        <SelectTrigger className="w-48"><SelectValue placeholder="选择指标" /></SelectTrigger>
                        <SelectContent>{Object.values(KPIS).filter(k => k.type === 'amount' || k.type === 'count' || k.type === 'average').map(k => <SelectItem key={k.id} value={k.id}>{k.name}</SelectItem>)}</SelectContent>
                    </Select>
                );
            case 'contribution':
                return (
                    <div className="flex gap-2">
                        <Select value={contributionKpi1} onValueChange={(v) => setContributionKpi1(v as KpiKey)}>
                            <SelectTrigger className="w-36"><SelectValue placeholder="指标1" /></SelectTrigger>
                            <SelectContent>{DONUT_PARETO_KPI_IDS.map(id => <SelectItem key={id} value={id}>{KPIS[id].name}</SelectItem>)}</SelectContent>
                        </Select>
                        <Select value={contributionKpi2} onValueChange={(v) => setContributionKpi2(v as KpiKey)}>
                            <SelectTrigger className="w-36"><SelectValue placeholder="指标2" /></SelectTrigger>
                            <SelectContent>{DONUT_PARETO_KPI_IDS.map(id => <SelectItem key={id} value={id}>{KPIS[id].name}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                );
            case 'ratio':
                 return (
                     <div className="flex gap-2">
                        <Select value={outerMetric} onValueChange={(v) => setOuterMetric(v as KpiKey | 'none')}>
                            <SelectTrigger className="w-40 text-sm" aria-label="外环指标">
                                <span className="truncate">外: {outerMetric === 'none' ? '无' : KPIS[outerMetric].name}</span>
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">无</SelectItem>
                                {DONUT_PARETO_KPI_IDS.map(id => <SelectItem key={id} value={id}>{KPIS[id].name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <Select value={innerMetric} onValueChange={(v) => setInnerMetric(v as KpiKey | 'none')}>
                             <SelectTrigger className="w-40 text-sm" aria-label="内环指标">
                                 <span className="truncate">内: {innerMetric === 'none' ? '无' : KPIS[innerMetric].name}</span>
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">无</SelectItem>
                                {DONUT_PARETO_KPI_IDS.map(id => <SelectItem key={id} value={id}>{KPIS[id].name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                );
            case 'ranking':
                 return (
                     <Select value={rankingKpi} onValueChange={(v) => setRankingKpi(v as KpiKey)}>
                        <SelectTrigger className="w-48"><SelectValue placeholder="选择指标" /></SelectTrigger>
                        <SelectContent>{Object.values(KPIS).filter(k => k.id !== 'avg_commercial_index').map(k => <SelectItem key={k.id} value={k.id}>{k.name}</SelectItem>)}</SelectContent>
                    </Select>
                 );
            case 'pareto':
                return (
                     <Select value={paretoKpi} onValueChange={(v) => setParetoKpi(v as KpiKey)}>
                        <SelectTrigger className="w-48"><SelectValue placeholder="选择指标" /></SelectTrigger>
                        <SelectContent>{DONUT_PARETO_KPI_IDS.map(id => <SelectItem key={id} value={id}>{KPIS[id].name}</SelectItem>)}</SelectContent>
                    </Select>
                );
            default:
                return null;
        }
    }


    return (
        <>
            <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as ChartTab)}>
                <div className="flex items-center justify-between mb-4">
                    <TabsList>
                        <TabsTrigger value="trend">趋势分析</TabsTrigger>
                        <TabsTrigger value="contribution">贡献度分析</TabsTrigger>
                        <TabsTrigger value="ratio">占比分析</TabsTrigger>
                        <TabsTrigger value="ranking">业务分布</TabsTrigger>
                        <TabsTrigger value="bubble">多维气泡</TabsTrigger>
                        <TabsTrigger value="pareto">帕累托分析</TabsTrigger>
                    </TabsList>
                     <div className="flex items-center gap-4">
                        {renderChartControls()}
                        <Button variant="outline" size="sm" onClick={() => setIsAiModalOpen(true)}>
                            <Sparkles className="mr-2 h-4 w-4" />
                            全局扫描
                        </Button>
                    </div>
                </div>
                {Object.entries(chartComponents).map(([tab, component]) => (
                     <TabsContent key={tab} value={tab} className="mt-0">
                        <Card>
                            {component}
                        </Card>
                     </TabsContent>
                ))}
            </Tabs>
            <AiAnalysisModal 
                isOpen={isAiModalOpen}
                onOpenChange={setIsAiModalOpen}
                kpiForDiagnosis={null}
            />
        </>
    );
}
