// src/components/dashboard/forecast/forecast-kpi-grid.tsx
"use client";

import React, { useState, useMemo } from 'react';
import { useDashboard } from '@/hooks/use-dashboard';
import KpiCard from '../kpi-card';
import AiAnalysisModal from '../ai-analysis-modal';
import { KPI_GRID_LAYOUT, KPIS } from '@/lib/kpi-config';
import type { KpiKey, KpiValues, ProcessedBusinessData, RawBusinessData } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { format } from 'date-fns';
import { ForecastAssumptions } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ChartTableView from '../charts/chart-table-view';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import RadarChartCard from '../charts/radar-chart';
import { aggregateRawData, calculateKpis, recalculateAllKpisFromPopTotals } from '@/lib/data';

const ForecastAssumptionsSummary = ({ assumptions }: { assumptions: ForecastAssumptions }) => {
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


export default function ForecastKpiGrid() {
  const { forecastResult, processedData, setActiveView, forecastAssumptions, premiumTargetState } = useDashboard();
  const [isDiagnosisModalOpen, setIsDiagnosisModalOpen] = useState(false);
  const [kpiForDiagnosis, setKpiForDiagnosis] = useState<KpiKey | null>(null);
  const [selectedBusinessTypes, setSelectedBusinessTypes] = useState<string[]>([]);
  
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [tempSelection, setTempSelection] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const allBusinessTypes = useMemo(() => 
    forecastResult ? forecastResult.byBusinessType.map(bt => bt.businessType).sort() : [],
  [forecastResult]);

  React.useEffect(() => {
    if (isPopoverOpen) {
      setTempSelection(selectedBusinessTypes);
      setSearchQuery("");
    }
  }, [isPopoverOpen, selectedBusinessTypes]);
  
  const filteredPopoverBusinessTypes = useMemo(() => 
    allBusinessTypes.filter(bt => bt.toLowerCase().includes(searchQuery.toLowerCase())),
    [allBusinessTypes, searchQuery]
  );
  
  const handleSelectAll = () => setTempSelection(allBusinessTypes);
  const handleDeselectAll = () => setTempSelection([]);
  const handleInvertSelection = () => {
    const newSelectionSet = new Set(tempSelection);
    for (const item of filteredPopoverBusinessTypes) {
        if (newSelectionSet.has(item)) {
            newSelectionSet.delete(item);
        } else {
            newSelectionSet.add(item);
        }
    }
    setTempSelection(Array.from(newSelectionSet));
  };
  
  const handleConfirmFilter = () => {
    setSelectedBusinessTypes(tempSelection);
    setIsPopoverOpen(false);
  };
  const handleCancelFilter = () => {
    setIsPopoverOpen(false);
  };


  const handleDiagnose = (kpiId: KpiKey) => {
    console.log("Diagnosis for forecast KPI:", kpiId);
  };
  
  const filteredForecastData = useMemo(() => {
    if (!forecastResult) return null;
    if (selectedBusinessTypes.length === 0 || selectedBusinessTypes.length === allBusinessTypes.length) return forecastResult;

    const filteredByBiz = forecastResult.byBusinessType.filter(bt => selectedBusinessTypes.includes(bt.businessType));
    
    if (filteredByBiz.length === 0) {
        const emptyKpis = Object.fromEntries(Object.keys(KPIS).map(k => [k, 0])) as KpiValues;
        const emptySummary = { ...forecastResult.summary, kpis: emptyKpis, byBusinessType: [] };
        return { ...forecastResult, summary: emptySummary, byBusinessType: [] };
    }

    const rawDataForAggregation: RawBusinessData[] = filteredByBiz.map(fbt => ({
        period_id: `FORECAST-${forecastResult.assumptions.targetDate?.toISOString().split('T')[0]}`,
        period_label: `预演至 ${forecastResult.assumptions.targetDate?.toLocaleDateString()}`,
        business_type: fbt.businessType,
        premium_written: fbt.kpis.premium_written,
        avg_premium_per_policy: fbt.kpis.avg_premium_per_policy,
        premium_earned: fbt.kpis.premium_earned,
        claim_count: fbt.kpis.claim_count,
        total_loss_amount: fbt.kpis.total_loss_amount,
        expense_ratio: 0,
        avg_commercial_index: fbt.kpis.avg_commercial_index,
        expense_amount_raw: fbt.kpis.expense_amount_raw,
    }));
    
    const aggregatedForecastRaw = aggregateRawData(rawDataForAggregation);

    // Get the TOTAL premium written from the UNSCOPED forecast for premium_share calculation
    const totalForecastPremiumInScope = forecastResult.summary.kpis.premium_written;

    const forecastSummaryKpis = calculateKpis(
        aggregatedForecastRaw,
        totalForecastPremiumInScope,
        premiumTargetState.versions.find(v => v.id === premiumTargetState.activeVersionId)?.targets,
        premiumTargetState.versions.find(v => v.id === premiumTargetState.initialVersionId)?.targets
    );

    return {
        ...forecastResult,
        byBusinessType: filteredByBiz,
        summary: { ...forecastResult.summary, kpis: forecastSummaryKpis }
    };
  }, [forecastResult, selectedBusinessTypes, allBusinessTypes.length, premiumTargetState]);


  if (!forecastResult || !processedData || !forecastAssumptions) {
    return (
        <div className="flex flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-lg min-h-[50vh]">
            <h3 className="text-xl font-semibold mb-2">无预测结果</h3>
            <p className="text-muted-foreground mb-4 max-w-md">未能找到有效的预测结果。请返回“经营预演”页面重新生成报告。</p>
            <Button onClick={() => setActiveView('forecast')}>
                返回配置
            </Button>
        </div>
    );
  }
  
  const dataForDisplay = filteredForecastData || forecastResult;
  const forecastSummary = dataForDisplay.summary;
  const baseSummary = processedData.summary;

  const layout = useMemo(() => {
    const layoutCopy = [...KPI_GRID_LAYOUT];
    const placeholderIndex = layoutCopy.findIndex(id => id === 'premium_time_progress_achievement_rate' || id === 'premium_share');
    if (placeholderIndex !== -1) {
        layoutCopy[placeholderIndex] = 'premium_achievement_rate_ytd';
    }
    return layoutCopy;
  }, []);

  const tableColumns = useMemo(() => {
    const headerSet = new Set<KpiKey | 'businessType'>(['businessType']);
    layout.forEach(key => { if (key) headerSet.add(key) });
    headerSet.delete('premium_time_progress_achievement_rate');
    headerSet.add('premium_achievement_rate_ytd');
    return Array.from(headerSet);
  }, [layout]);
  
  const radarKpiMapping = {
      'premium_time_progress_achievement_rate': 'premium_achievement_rate_ytd'
  } as Record<KpiKey, KpiKey>;


  return (
    <div className="space-y-6">
        <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold tracking-tight">经营预演报告</h2>
            <Button variant="outline" onClick={() => setActiveView('forecast')}>
                返回假设配置
            </Button>
        </div>
        
        <ForecastAssumptionsSummary assumptions={forecastAssumptions} />

         <Tabs defaultValue="card" className="w-full">
             <div className="flex items-center justify-between mb-4">
                <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" role="combobox" className="w-[250px] justify-between h-9">
                      <span className="truncate">
                        {selectedBusinessTypes.length === 0 ? "所有业务类型" : 
                        selectedBusinessTypes.length === allBusinessTypes.length ? "所有业务类型" : 
                        `${selectedBusinessTypes.length} 个已选`}
                      </span>
                       <span className="ml-2 h-4 w-4 shrink-0 opacity-50">▼</span>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                     <div className="p-2 border-b">
                      <Input placeholder="搜索..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                    </div>
                    <div className="p-2 border-b flex justify-between">
                        <Button variant="link" size="sm" className="h-auto p-0" onClick={handleSelectAll}>全选</Button>
                        <Button variant="link" size="sm" className="h-auto p-0" onClick={handleInvertSelection}>反选</Button>
                        <Button variant="link" size="sm" className="h-auto p-0" onClick={handleDeselectAll}>清空</Button>
                    </div>
                    <ScrollArea className="h-64">
                        <div className="p-2 space-y-1">
                        {filteredPopoverBusinessTypes.map((line) => (
                            <div key={line} className="flex items-center space-x-2 p-1 rounded-md hover:bg-muted">
                            <Checkbox id={`temp-forecast-${line}`} checked={tempSelection.includes(line)} onCheckedChange={(checked) => setTempSelection(current => checked ? [...current, line] : current.filter(id => id !== line))} />
                            <Label htmlFor={`temp-forecast-${line}`} className="text-sm font-normal flex-1 cursor-pointer">{line}</Label>
                            </div>
                        ))}
                        </div>
                    </ScrollArea>
                     <div className="p-2 border-t flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={handleCancelFilter}>取消</Button>
                        <Button size="sm" onClick={handleConfirmFilter}>确认</Button>
                    </div>
                  </PopoverContent>
                </Popover>

                <TabsList>
                    <TabsTrigger value="card">卡片视图</TabsTrigger>
                    <TabsTrigger value="table">数据表</TabsTrigger>
                </TabsList>
            </div>
             <TabsContent value="card">
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4">
                    {layout.map(kpiId => {
                        if (!kpiId) return null;
                        
                        const kpiToRender = kpiId === 'premium_time_progress_achievement_rate' ? 'premium_achievement_rate_ytd' : kpiId;
                        const kpiDef = KPIS[kpiToRender];
                        if (!kpiDef) return null;

                        const titleOverride = kpiToRender === 'premium_achievement_rate_ytd' ? '年计划达成率' : kpiDef.name;
                        
                        const currentValue = forecastSummary.kpis[kpiToRender];
                        const compareValue = baseSummary.kpis[kpiToRender];

                        return (
                        <KpiCard 
                            key={kpiId}
                            kpiId={kpiToRender}
                            value={currentValue}
                            previousValue={compareValue}
                            allKpis={forecastSummary.kpis}
                            onDiagnose={handleDiagnose}
                            titleOverride={titleOverride}
                        />
                        );
                    })}
                </div>
                 <RadarChartCard 
                    title="预测结果健康度雷达图"
                    description="将预测结果与当前YTD数据进行形态对比"
                    currentData={forecastSummary.kpis}
                    baselineData={baseSummary.kpis}
                    benchmarkDataset={processedData.summary.byBusinessType}
                    kpiIdMapping={radarKpiMapping}
                />
            </TabsContent>
            <TabsContent value="table">
                 <Card>
                    <CardContent className="p-2">
                         <ChartTableView 
                            data={dataForDisplay.byBusinessType}
                            columns={tableColumns}
                            defaultSortKey={'premium_written'}
                        />
                    </CardContent>
                </Card>
            </TabsContent>
        </Tabs>

       <AiAnalysisModal 
          isOpen={isDiagnosisModalOpen}
          onOpenChange={setIsDiagnosisModalOpen}
          kpiForDiagnosis={kpiForDiagnosis}
      />
    </div>
  );
}
