// src/app/targets/page-content.tsx
"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Papa from 'papaparse';
import { useDropzone } from 'react-dropzone';
import { useDashboard } from '@/hooks/use-dashboard';
import type { PremiumTarget, TargetVersion, PremiumTargetState, KpiValues } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Loader2, UploadCloud, FileText, Save, ArrowLeft, Download, AlertCircle, PlusCircle, Copy, Check, Lock, BarChart2, List } from 'lucide-react';
import Link from 'next/link';
import { formatKpiValue, calculateTimeProgress, safeDivide, calculateKpis } from '@/lib/data';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { v4 as uuidv4 } from 'uuid';
import { useToast } from '@/hooks/use-toast';
import { getDynamicColorByPremiumProgress } from '@/lib/colors';
import { Bar, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

const TargetChart = ({ data }: { data: any[] }) => {
    const [sortBy, setSortBy] = useState<'target' | 'rate'>('target');
    const [seriesVisibility, setSeriesVisibility] = useState({
        initialTarget: true,
        adjustedTarget: true,
        achievedValue: true,
        initialAchievementRate: true,
        adjustedAchievementRate: true,
    });

    const sortedData = useMemo(() => {
        const dataCopy = [...data];
        if (sortBy === 'target') {
            dataCopy.sort((a, b) => b.adjustedTarget - a.adjustedTarget);
        } else {
            dataCopy.sort((a, b) => b.adjustedAchievementRate - a.adjustedAchievementRate);
        }
        return dataCopy;
    }, [data, sortBy]);

    const handleLegendClick = (dataKey: string) => {
        setSeriesVisibility(prev => ({
            ...prev,
            [dataKey]: !prev[dataKey as keyof typeof seriesVisibility]
        }));
    };
    
    const chartHeight = sortedData.length * 40 + 100;

    return (
        <div className="w-full space-y-4">
             <div className="flex justify-end">
                <RadioGroup defaultValue="target" onValueChange={(value) => setSortBy(value as any)} className="flex items-center">
                    <Label className="mr-2 text-sm">排序:</Label>
                    <div className="flex items-center space-x-1">
                        <RadioGroupItem value="target" id="sort-target" />
                        <Label htmlFor="sort-target" className="font-normal text-sm">按规模</Label>
                    </div>
                    <div className="flex items-center space-x-1">
                        <RadioGroupItem value="rate" id="sort-rate" />
                        <Label htmlFor="sort-rate" className="font-normal text-sm">按达成率</Label>
                    </div>
                </RadioGroup>
            </div>
            <div style={{ height: `${chartHeight}px` }}>
                <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                        layout="vertical"
                        data={sortedData}
                        margin={{ top: 20, right: 30, left: 20, bottom: 30 }}
                    >
                        <XAxis type="number" yAxisId="left" orientation="bottom" stroke="hsl(var(--foreground))" label={{ value: '金额 (万元)', position: 'insideBottom', offset: -10 }} tickFormatter={(v) => formatKpiValue(v, 'annual_premium_target', true)} />
                        <XAxis type="number" yAxisId="right" orientation="top" stroke="hsl(var(--foreground))" label={{ value: '达成率 (%)', position: 'insideTop', offset: -5 }} tickFormatter={(v) => `${v.toFixed(0)}%`} />
                        <YAxis dataKey="businessType" type="category" width={150} tick={{ fontSize: 12 }} />
                        <Tooltip
                            contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}
                            formatter={(value: number, name: string) => {
                                if (name.includes('达成率')) {
                                    return `${value.toFixed(1)}%`;
                                }
                                return formatKpiValue(value, 'annual_premium_target');
                            }}
                        />
                        <Legend onClick={(e) => handleLegendClick(e.dataKey as string)} />
                        {seriesVisibility.initialTarget && <Bar xAxisId="left" dataKey="initialTarget" name="年初目标" fill="hsl(var(--chart-3))" />}
                        {seriesVisibility.adjustedTarget && <Bar xAxisId="left" dataKey="adjustedTarget" name="微调目标" fill="hsl(var(--chart-2))" />}
                        {seriesVisibility.achievedValue && <Bar xAxisId="left" dataKey="achievedValue" name="已达成" fill="hsl(var(--chart-1))" />}
                        {seriesVisibility.initialAchievementRate && <Line xAxisId="right" type="monotone" dataKey="initialAchievementRate" name="年初目标达成率" stroke="hsl(var(--chart-4))" strokeWidth={2} />}
                        {seriesVisibility.adjustedAchievementRate && <Line xAxisId="right" type="monotone" dataKey="adjustedAchievementRate" name="微调目标达成率" stroke="hsl(var(--chart-5))" strokeWidth={2} />}
                    </ComposedChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

const getRowData = (bt: string, editableTargets: PremiumTarget, initialVersion: TargetVersion | undefined, ytdData: { overall: number, byBusiness: Map<string, number> }, sumOfSubTargets: number) => {
    const isOverall = bt === '车险整体';
    const isSubTotal = bt === '子业务线汇总';

    const adjustedTarget = isSubTotal ? sumOfSubTargets : (editableTargets[bt] || 0);
    const initialTarget = isSubTotal ? sumOfSubTargets : (initialVersion?.targets[bt] || 0);
    const achievedValue = isOverall ? ytdData.overall : (ytdData.byBusiness.get(bt) || 0);

    const adjustedGap = adjustedTarget - achievedValue;
    const initialGap = initialTarget - achievedValue;

    const adjustedAchievementRate = safeDivide(achievedValue, adjustedTarget) * 100;
    const initialAchievementRate = safeDivide(achievedValue, initialTarget) * 100;
    
    return { adjustedTarget, initialTarget, achievedValue, adjustedGap, initialGap, adjustedAchievementRate, initialAchievementRate };
};

const StickyCell = ({ className, children }: { className?: string, children: React.ReactNode }) => (
    <TableCell className={cn("sticky bg-background", className)}>{children}</TableCell>
);

const FixedHeaderTable = ({ 
    sortedBusinessTypes, 
    editableTargets, 
    initialVersion, 
    ytdData, 
    sumOfSubTargets, 
    totalTarget,
    difference,
    handleTargetChange, 
    handleKeyDown 
}: any) => {
    const overallData = getRowData('车险整体', editableTargets, initialVersion, ytdData, sumOfSubTargets);
    
    return (
        <Table className="min-w-full border-b">
            <TableHeader className="sticky top-0 bg-background z-30">
                <TableRow>
                    <TableHead className="sticky left-0 bg-inherit z-40 w-[200px]">业务类型</TableHead>
                    <TableHead className="sticky left-[200px] bg-inherit z-40 w-[150px] text-right">微调目标 (万)</TableHead>
                    <TableHead className="sticky left-[350px] bg-inherit z-40 w-[150px] text-right">年初目标 (万)</TableHead>
                    <TableHead className="text-right w-[150px]">已达成 (万)</TableHead>
                    <TableHead className="text-right w-[150px]">微调缺口 (万)</TableHead>
                    <TableHead className="text-right w-[150px]">年初缺口 (万)</TableHead>
                    <TableHead className="text-right w-[150px]">微调达成率</TableHead>
                    <TableHead className="text-right w-[150px]">年初达成率</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                <TableRow className='bg-secondary font-bold sticky top-[49px] z-20'>
                    <TableCell className="sticky left-0 bg-inherit z-10 font-semibold">车险整体</TableCell>
                    <TableCell className="sticky left-[200px] bg-inherit z-10 text-right">
                        <Input
                            id="target-input-车险整体" type="number" value={overallData.adjustedTarget || ''}
                            onChange={(e) => handleTargetChange('车险整体', e.target.value)}
                            onKeyDown={(e) => handleKeyDown(e, -1)}
                            className="w-36 ml-auto text-right" placeholder="输入目标" step="50"
                        />
                    </TableCell>
                    <TableCell className="sticky left-[350px] bg-inherit z-10 text-right">{formatKpiValue(overallData.initialTarget, 'annual_premium_target')}</TableCell>
                    <TableCell className="text-right">{formatKpiValue(overallData.achievedValue, 'premium_written')}</TableCell>
                    <TableCell className={cn("text-right font-semibold", overallData.adjustedGap > 0 ? "text-destructive" : "text-emerald-500")}>
                        {formatKpiValue(overallData.adjustedGap, 'premium_gap')}
                    </TableCell>
                    <TableCell className={cn("text-right font-semibold", overallData.initialGap > 0 ? "text-destructive" : "text-emerald-500")}>
                        {formatKpiValue(overallData.initialGap, 'initial_premium_gap')}
                    </TableCell>
                    <TableCell className="text-right font-semibold" style={{color: getDynamicColorByPremiumProgress(overallData.adjustedAchievementRate)}}>
                        {formatKpiValue(overallData.adjustedAchievementRate, 'premium_achievement_rate_ytd')}
                    </TableCell>
                    <TableCell className="text-right font-semibold" style={{color: getDynamicColorByPremiumProgress(overallData.initialAchievementRate)}}>
                        {formatKpiValue(overallData.initialAchievementRate, 'initial_premium_achievement_rate_ytd')}
                    </TableCell>
                </TableRow>
                 <TableRow className="bg-muted/50 sticky top-[106px] z-20">
                    <TableCell className="sticky left-0 bg-inherit z-10 font-semibold text-muted-foreground pl-8">子业务线汇总</TableCell>
                    <TableCell className="sticky left-[200px] bg-inherit z-10 text-right font-bold">{formatKpiValue(sumOfSubTargets, 'annual_premium_target')}</TableCell>
                    <TableCell colSpan={6} className={cn("sticky left-[350px] bg-inherit text-right font-semibold pr-4", Math.abs(difference) > 0.01 && "text-destructive")}>
                        {Math.abs(difference) > 0.01 ? (
                            <div className="flex items-center justify-end gap-2">
                                <AlertCircle className="h-4 w-4"/>
                                <span>与总目标差额 {formatKpiValue(difference, 'premium_gap')} 万</span>
                            </div>
                        ) : (
                            <span className="text-muted-foreground font-normal">与总目标匹配</span>
                        )}
                    </TableCell>
                </TableRow>
            </TableBody>
        </Table>
    );
};


export default function TargetsPageContent() {
    const { businessTypes, premiumTargetState, setPremiumTargetState, processedData, currentPeriodId, setActiveView } = useDashboard();
    const { toast } = useToast();

    const [activeVersionId, setActiveVersionId] = useState<string | null>(premiumTargetState.activeVersionId);
    const [editableTargets, setEditableTargets] = useState<PremiumTarget>({});
    const [newVersionName, setNewVersionName] = useState('');
    const [isCopied, setIsCopied] = useState(false);
    
    const { initialVersionId, versions } = premiumTargetState;

    const activeVersion = useMemo(() => versions.find(v => v.id === activeVersionId), [versions, activeVersionId]);
    const initialVersion = useMemo(() => versions.find(v => v.id === initialVersionId), [versions, initialVersionId]);

    const sortedBusinessTypes = useMemo(() => {
        const allKeys = new Set<string>();
        businessTypes.forEach(key => allKeys.add(key));
        if (activeVersion) {
            Object.keys(activeVersion.targets).forEach(key => allKeys.add(key));
        }
        if (initialVersion) {
            Object.keys(initialVersion.targets).forEach(key => allKeys.add(key));
        }
        
        const sortedArray = Array.from(allKeys).filter(bt => bt !== '车险整体');

        return sortedArray.sort((a, b) => a.localeCompare(b));
    }, [businessTypes, activeVersion, initialVersion]);

    useEffect(() => {
        if (activeVersion) {
            const newEditableTargets: PremiumTarget = {};
            newEditableTargets['车险整体'] = activeVersion.targets['车险整体'] || 0;
            sortedBusinessTypes.forEach(bt => {
                newEditableTargets[bt] = activeVersion.targets[bt] || 0;
            });
            setEditableTargets(newEditableTargets);
        }
    }, [activeVersion, sortedBusinessTypes]);

    const ytdData = useMemo(() => {
        if (!processedData) return { overall: 0, byBusiness: new Map<string, number>() };
        const byBusiness = new Map(processedData.summary.byBusinessType.map(bt => [bt.businessType, bt.kpis.premium_written]));
        return {
            overall: processedData.summary.kpis.premium_written,
            byBusiness
        };
    }, [processedData]);

    const handleTargetChange = (businessType: string, value: string) => {
        const numericValue = parseFloat(value) || 0;
        setEditableTargets(prev => ({ ...prev, [businessType]: numericValue }));
    };

    const handleUpdateCurrentVersion = () => {
        const newVersions = versions.map(v => 
            v.id === activeVersionId ? { ...v, name: v.name.replace(/ \(未保存\)$/, ''), targets: editableTargets } : v
        );
        setPremiumTargetState({ ...premiumTargetState, versions: newVersions });
        toast({ title: "目标已更新", description: `版本 "${versions.find(v=>v.id === activeVersionId)?.name?.replace(/ \(未保存\)$/, '')}" 已被更新。`});
        setActiveView('kpi');
    };
    
    const handleSaveAsNewVersion = () => {
        if (!newVersionName.trim()) {
            toast({ variant: 'destructive', title: "版本名称不能为空" });
            return;
        }

        const newId = uuidv4();
        const newVersion: TargetVersion = {
            id: newId,
            name: newVersionName.trim(),
            createdAt: new Date().toISOString(),
            targets: editableTargets
        };
        const newState: PremiumTargetState = {
            ...premiumTargetState,
            versions: [...versions, newVersion],
            activeVersionId: newId,
        };
        setPremiumTargetState(newState);
        setActiveVersionId(newId);
        setNewVersionName('');
        toast({ title: "新版本已创建", description: `版本 "${newVersion.name}" 已保存。`});
    };

    const handleCopyAsNewVersion = () => {
        const sourceVersion = versions.find(v => v.id === activeVersionId);
        if(!sourceVersion) return;

        const newId = uuidv4();
        const newVersion: TargetVersion = {
            id: newId,
            name: `${sourceVersion.name.replace(/ \(未保存\)$/, '')} (副本)`,
            createdAt: new Date().toISOString(),
            targets: { ...sourceVersion.targets }
        };
        
        const newState: PremiumTargetState = {
            ...premiumTargetState,
            versions: [...versions, newVersion],
            activeVersionId: newId,
        };
        setPremiumTargetState(newState);
        setActiveVersionId(newId);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
    };

    const handleSetAsInitial = () => {
        setPremiumTargetState({ ...premiumTargetState, initialVersionId: activeVersionId });
        toast({ title: "年初目标已锁定", description: `版本 "${versions.find(v=>v.id === activeVersionId)?.name}" 已被设为不可变的年初目标。`});
    };

    const onDrop = useCallback((acceptedFiles: File[]) => {
        const file = acceptedFiles[0];
        if (file) {
            Papa.parse(file, {
                header: true,
                skipEmptyLines: true,
                complete: (results) => {
                    const { data, meta } = results;
                    if (!meta.fields || !meta.fields.includes('business_type') || !meta.fields.includes('target')) {
                        toast({ variant: 'destructive', title: "导入失败", description: "CSV文件必须包含 'business_type' 和 'target' 两列。" });
                        return;
                    }
                    const importedTargets: PremiumTarget = {};
                    (data as { business_type: string, target: string }[]).forEach(row => {
                        if (row.business_type) {
                            importedTargets[row.business_type] = parseFloat(row.target) || 0;
                        }
                    });
                    
                    const newId = uuidv4();
                    const newVersion: TargetVersion = {
                        id: newId,
                        name: `导入自 ${file.name} - ${new Date().toLocaleDateString()}`,
                        createdAt: new Date().toISOString(),
                        targets: importedTargets
                    };
                     const newState: PremiumTargetState = {
                        ...premiumTargetState,
                        versions: [...premiumTargetState.versions, newVersion],
                        activeVersionId: newId,
                    };
                    setPremiumTargetState(newState);
                    setActiveVersionId(newId);
                    toast({ title: "导入成功", description: `已从 ${file.name} 创建新目标版本。`});
                },
                 error: (err) => {
                    toast({ variant: 'destructive', title: "文件解析失败", description: err.message });
                }
            });
        }
    }, [premiumTargetState, setPremiumTargetState, toast]);

    const handleDownloadTemplate = () => {
        const dataForExport = versions.find(v => v.id === activeVersionId);
        if (!dataForExport) {
            toast({ variant: 'destructive', title: "无数据可导出" });
            return;
        }
        
        const csvContent = Papa.unparse(
            Object.entries(dataForExport.targets).map(([business_type, target]) => ({
                business_type,
                target
            }))
        );

        const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.setAttribute('download', `target_export_${dataForExport.name}_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, rowIndex: number) => {
        const { key } = e;
        const allTargetRows = ['车险整体', ...sortedBusinessTypes];
        if (key !== 'Enter' && key !== 'ArrowDown' && key !== 'ArrowUp') return;

        e.preventDefault();
        const totalRows = allTargetRows.length;
        let nextIndex = -1;

        if (key === 'Enter' || key === 'ArrowDown') {
            nextIndex = (rowIndex + 1 + totalRows) % totalRows;
        } else if (key === 'ArrowUp') {
            nextIndex = (rowIndex - 1 + totalRows) % totalRows;
        }

        if (nextIndex !== -1) {
            const nextBusinessType = allTargetRows[nextIndex];
            const nextElement = document.getElementById(`target-input-${nextBusinessType}`);
            nextElement?.focus();
            (nextElement as HTMLInputElement)?.select();
        }
    };
    
    const { getRootProps, getInputProps } = useDropzone({ onDrop, accept: { 'text/csv': ['.csv'] }, noClick: true, noKeyboard: true });

    const { totalTarget, sumOfSubTargets, difference } = useMemo(() => {
        const totalTargetVal = editableTargets['车险整体'] || 0;
        const sumOfSubTargetsVal = Object.entries(editableTargets).reduce((sum, [key, value]) => {
            if (key !== '车险整体') return sum + (value || 0);
            return sum;
        }, 0);
        return { totalTarget: totalTargetVal, sumOfSubTargets: sumOfSubTargetsVal, difference: totalTargetVal - sumOfSubTargetsVal };
    }, [editableTargets]);

    const chartData = useMemo(() => {
        return sortedBusinessTypes.map(bt => {
            const adjustedTarget = editableTargets[bt] || 0;
            const initialTarget = initialVersion?.targets[bt] || 0;
            const achievedValue = ytdData.byBusiness.get(bt) || 0;
            const adjustedAchievementRate = safeDivide(achievedValue, adjustedTarget) * 100;
            const initialAchievementRate = safeDivide(achievedValue, initialTarget) * 100;

            return {
                businessType: bt,
                adjustedTarget,
                initialTarget,
                achievedValue,
                adjustedAchievementRate,
                initialAchievementRate,
            };
        });
    }, [sortedBusinessTypes, editableTargets, initialVersion, ytdData]);


    const hasDataToConfigure = sortedBusinessTypes.length > 0;

    return (
        <div {...getRootProps({ className: 'space-y-6 outline-none' })}>
            <input {...getInputProps()} />
            <Card className="max-w-7xl mx-auto">
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle>年度保费目标管理</CardTitle>
                    </div>
                    <CardDescription>
                        在此处设置、切换和版本化管理各业务类型的年度保费目标。这些目标将用于计算“保费时间进度达成率”。
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {!hasDataToConfigure ? (
                         <div className="text-center p-8 border-2 border-dashed rounded-lg">
                             <h3 className="text-lg font-semibold mb-2">未发现业务类型或目标</h3>
                             <p className="text-muted-foreground mb-4">请先上传您的主业务数据，或通过CSV文件导入保费目标。</p>
                             <Button asChild>
                                 <Link href="/upload">
                                     <UploadCloud className="mr-2 h-4 w-4" />
                                     上传主数据
                                 </Link>
                             </Button>
                         </div>
                    ) : (
                        <div className="space-y-8">
                            <div>
                                <Tabs defaultValue="table" className="w-full">
                                    <div className="flex justify-between items-center mb-4">
                                        <h3 className="text-lg font-semibold">目标编辑与分解</h3>
                                        <TabsList>
                                            <TabsTrigger value="table"><List className="mr-2 h-4 w-4" />数据表</TabsTrigger>
                                            <TabsTrigger value="chart"><BarChart2 className="mr-2 h-4 w-4" />动态图</TabsTrigger>
                                        </TabsList>
                                    </div>
                                    <TabsContent value="table" className="relative border rounded-md">
                                        <div className="w-full">
                                            <FixedHeaderTable 
                                                sortedBusinessTypes={sortedBusinessTypes}
                                                editableTargets={editableTargets}
                                                initialVersion={initialVersion}
                                                ytdData={ytdData}
                                                sumOfSubTargets={sumOfSubTargets}
                                                totalTarget={totalTarget}
                                                difference={difference}
                                                handleTargetChange={handleTargetChange}
                                                handleKeyDown={handleKeyDown}
                                            />
                                            <ScrollArea className="h-[450px] w-full whitespace-nowrap">
                                                <Table className="min-w-full">
                                                    <TableBody>
                                                        {sortedBusinessTypes.map((bt, index) => {
                                                            const rowData = getRowData(bt, editableTargets, initialVersion, ytdData, sumOfSubTargets);
                                                            return (
                                                                <TableRow key={bt}>
                                                                    <TableCell className="sticky left-0 bg-background z-10 font-semibold w-[200px]">{bt}</TableCell>
                                                                    <TableCell className="sticky left-[200px] bg-background z-10 text-right w-[150px]">
                                                                        <Input
                                                                            id={`target-input-${bt}`} type="number" value={rowData.adjustedTarget || ''}
                                                                            onChange={(e) => handleTargetChange(bt, e.target.value)}
                                                                            onKeyDown={(e) => handleKeyDown(e, index)}
                                                                            className="w-36 ml-auto text-right" placeholder="输入目标" step="50"
                                                                        />
                                                                    </TableCell>
                                                                    <TableCell className="sticky left-[350px] bg-background z-10 text-right w-[150px]">{formatKpiValue(rowData.initialTarget, 'annual_premium_target')}</TableCell>
                                                                    <TableCell className="text-right w-[150px]">{formatKpiValue(rowData.achievedValue, 'premium_written')}</TableCell>
                                                                    <TableCell className={cn("text-right font-semibold w-[150px]", rowData.adjustedGap > 0 ? "text-destructive" : "text-emerald-500")}>
                                                                        {formatKpiValue(rowData.adjustedGap, 'premium_gap')}
                                                                    </TableCell>
                                                                    <TableCell className={cn("text-right font-semibold w-[150px]", rowData.initialGap > 0 ? "text-destructive" : "text-emerald-500")}>
                                                                        {formatKpiValue(rowData.initialGap, 'initial_premium_gap')}
                                                                    </TableCell>
                                                                    <TableCell className="text-right font-semibold w-[150px]" style={{color: getDynamicColorByPremiumProgress(rowData.adjustedAchievementRate)}}>
                                                                        {formatKpiValue(rowData.adjustedAchievementRate, 'premium_achievement_rate_ytd')}
                                                                    </TableCell>
                                                                    <TableCell className="text-right font-semibold w-[150px]" style={{color: getDynamicColorByPremiumProgress(rowData.initialAchievementRate)}}>
                                                                        {formatKpiValue(rowData.initialAchievementRate, 'initial_premium_achievement_rate_ytd')}
                                                                    </TableCell>
                                                                </TableRow>
                                                            )
                                                        })}
                                                    </TableBody>
                                                </Table>
                                                <ScrollBar orientation="horizontal" />
                                            </ScrollArea>
                                        </div>
                                    </TabsContent>
                                    <TabsContent value="chart">
                                         <TargetChart data={chartData} />
                                    </TabsContent>
                                </Tabs>
                            </div>
                           
                            <div className="flex justify-between items-center pt-4 border-t gap-4">
                                <div className="space-y-2">
                                    <h3 className="text-base font-semibold">目标版本控制</h3>
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <Select value={activeVersionId || ''} onValueChange={(id) => {
                                            setActiveVersionId(id);
                                            const newName = versions.find(v => v.id === activeVersionId)?.name?.replace(/ \(未保存\)$/, '');
                                            const activeV = versions.find(v => v.id === id);
                                            if(activeV) {
                                                const updatedVersions = versions.map(v => v.id === activeVersionId ? {...v, name: `${newName}`} : v);
                                                setPremiumTargetState({...premiumTargetState, versions: updatedVersions});
                                            }
                                        }}>
                                            <SelectTrigger className="w-full md:w-[300px]">
                                                <SelectValue placeholder="选择一个目标版本..." />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {versions.map(v => (
                                                    <SelectItem key={v.id} value={v.id}>
                                                        <div className="flex items-center gap-2">
                                                            {v.id === initialVersionId && <Lock className="h-3 w-3 text-muted-foreground" />}
                                                            <span>{v.name} ({new Date(v.createdAt).toLocaleDateString()})</span>
                                                        </div>
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <Dialog>
                                            <DialogTrigger asChild>
                                                <Button variant="outline"><UploadCloud /> 导入</Button>
                                            </DialogTrigger>
                                            <DialogContent>
                                                <DialogHeader>
                                                    <DialogTitle>导入新目标版本</DialogTitle>
                                                    <DialogDescription>从CSV文件导入目标，将创建一个新的目标版本。文件需包含 'business_type' 和 'target' 两列。</DialogDescription>
                                                </DialogHeader>
                                                <div {...getRootProps({className: 'p-10 border-2 border-dashed rounded-lg text-center cursor-pointer hover:border-primary'})}>
                                                    <input {...getInputProps()} />
                                                    <p>拖放CSV文件到此处，或点击选择文件</p>
                                                </div>
                                            </DialogContent>
                                        </Dialog>
                                        <Button variant="outline" onClick={handleDownloadTemplate}><Download/> 导出</Button>
                                        <Button variant="outline" onClick={handleCopyAsNewVersion} title="复制当前版本">
                                            {isCopied ? <Check className="text-green-500" /> : <Copy />} 复制
                                        </Button>
                                         <Dialog>
                                            <DialogTrigger asChild>
                                                <Button variant="outline"><PlusCircle/> 另存为...</Button>
                                            </DialogTrigger>
                                            <DialogContent>
                                                <DialogHeader><DialogTitle>保存为新目标版本</DialogTitle></DialogHeader>
                                                <Input value={newVersionName} onChange={e => setNewVersionName(e.target.value)} placeholder="新版本名称，例如：2025年Q1冲刺版" />
                                                <DialogFooter>
                                                    <Button onClick={handleSaveAsNewVersion} disabled={!newVersionName.trim()}>确认保存</Button>
                                                </DialogFooter>
                                            </DialogContent>
                                        </Dialog>
                                        <Button variant="outline" onClick={handleSetAsInitial} disabled={!!initialVersionId && activeVersionId === initialVersionId}>
                                            <Lock /> 设为年初目标
                                        </Button>
                                    </div>
                                </div>
                                <Button onClick={handleUpdateCurrentVersion} size="lg">
                                    <Save />
                                    应用当前目标
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
