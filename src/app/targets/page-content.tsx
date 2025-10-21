// src/app/targets/page-content.tsx
"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Papa from 'papaparse';
import { useDropzone } from 'react-dropzone';
import { useDashboard } from '@/hooks/use-dashboard';
import type { PremiumTarget, TargetVersion, PremiumTargetState } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, UploadCloud, FileText, Save, ArrowLeft, Download, AlertCircle, PlusCircle, Copy, Check } from 'lucide-react';
import Link from 'next/link';
import { formatKpiValue, calculateTimeProgress, safeDivide } from '@/lib/data';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { v4 as uuidv4 } from 'uuid';

export default function TargetsPageContent() {
    const router = useRouter();
    const { businessTypes, premiumTargetState, setPremiumTargetState, processedData, currentPeriodId, setActiveView } = useDashboard();
    
    const [activeVersionId, setActiveVersionId] = useState<string | null>(premiumTargetState.activeVersionId);
    const [editableTargets, setEditableTargets] = useState<PremiumTarget>({});
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [newVersionName, setNewVersionName] = useState('');
    const [isCopied, setIsCopied] = useState(false);
    
    const sortedBusinessTypes = useMemo(() => 
        Object.keys(editableTargets)
              .sort((a, b) => a === '车险整体' ? -1 : b === '车险整体' ? 1 : a.localeCompare(b)),
        [editableTargets]
    );

    useEffect(() => {
        const activeVersion = premiumTargetState.versions.find(v => v.id === activeVersionId);
        if (activeVersion) {
            const initialTargets: PremiumTarget = {};
            const allKnownTypes = new Set(['车险整体', ...businessTypes, ...Object.keys(activeVersion.targets)]);
            
            allKnownTypes.forEach(bt => {
                initialTargets[bt] = activeVersion.targets[bt] || 0;
            });
            setEditableTargets(initialTargets);
        }
    }, [activeVersionId, businessTypes, premiumTargetState.versions]);

    const ytdData = useMemo(() => {
        if (!processedData) return { overall: 0, byBusiness: new Map<string, number>() };
        const byBusiness = new Map(processedData.summary.byBusinessType.map(bt => [bt.businessType, bt.kpis.premium_written]));
        return {
            overall: processedData.summary.kpis.premium_written,
            byBusiness
        };
    }, [processedData]);

    const timeProgress = useMemo(() => {
        return currentPeriodId ? calculateTimeProgress(currentPeriodId) : 100;
    }, [currentPeriodId]);


    const handleTargetChange = (businessType: string, value: string) => {
        const numericValue = parseFloat(value) || 0;
        setEditableTargets(prev => ({ ...prev, [businessType]: numericValue }));
    };

    const handleUpdateCurrentVersion = () => {
        const newVersions = premiumTargetState.versions.map(v => 
            v.id === activeVersionId ? { ...v, targets: editableTargets } : v
        );
        setPremiumTargetState({ ...premiumTargetState, versions: newVersions });
        setActiveView('kpi');
    };
    
    const handleSaveAsNewVersion = () => {
        const newId = uuidv4();
        const newVersion: TargetVersion = {
            id: newId,
            name: newVersionName.trim() || `新目标版本 - ${new Date().toLocaleString()}`,
            createdAt: new Date().toISOString(),
            targets: editableTargets
        };
        const newState: PremiumTargetState = {
            versions: [...premiumTargetState.versions, newVersion],
            activeVersionId: newId,
        };
        setPremiumTargetState(newState);
        setActiveVersionId(newId);
        setNewVersionName('');
        // Close dialog implicitly via onOpenChange if this is in a dialog
    };
    
    const handleCopyAsNewVersion = () => {
        const sourceVersion = premiumTargetState.versions.find(v => v.id === activeVersionId);
        if(!sourceVersion) return;

        const newId = uuidv4();
        const newVersion: TargetVersion = {
            id: newId,
            name: `${sourceVersion.name} (副本)`,
            createdAt: new Date().toISOString(),
            targets: { ...sourceVersion.targets } // Deep copy targets
        };
        
        const newState: PremiumTargetState = {
            versions: [...premiumTargetState.versions, newVersion],
            activeVersionId: newId,
        };
        setPremiumTargetState(newState);
        setActiveVersionId(newId); // Switch to the new copied version
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
    };


    const onDrop = useCallback((acceptedFiles: File[]) => {
        // ... (rest of onDrop logic remains the same)
    }, [editableTargets]);
    
    const handleDownloadTemplate = () => {
        // ... (rest of download logic remains the same)
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, rowIndex: number) => {
        const { key } = e;
        const totalRows = sortedBusinessTypes.length;

        const getNextFocusableElement = (nextIndex: number) => {
             if (nextIndex >= 0 && nextIndex < totalRows) {
                const nextBusinessType = sortedBusinessTypes[nextIndex];
                return document.getElementById(`target-input-${nextBusinessType}`) as HTMLInputElement | null;
            }
            return null;
        }

        let nextElement: HTMLInputElement | null = null;
        
        switch(key) {
            case 'Enter':
                e.preventDefault();
                nextElement = getNextFocusableElement(rowIndex + 1);
                break;
            case 'ArrowDown':
                e.preventDefault();
                nextElement = getNextFocusableElement(rowIndex + 1);
                break;
            case 'ArrowUp':
                e.preventDefault();
                nextElement = getNextFocusableElement(rowIndex - 1);
                break;
            default:
                break;
        }
        
        if (nextElement) {
            nextElement.focus();
            nextElement.select();
        }
    };


    const { getRootProps, getInputProps, isDragActive, acceptedFiles } = useDropzone({
        onDrop,
        accept: { 'text/csv': ['.csv'] },
        multiple: false
    });

    const { totalTarget, sumOfSubTargets, difference } = useMemo(() => {
        const totalTargetVal = editableTargets['车险整体'] || 0;
        const sumOfSubTargetsVal = Object.entries(editableTargets).reduce((sum, [key, value]) => {
            if (key !== '车险整体') {
                return sum + (value || 0);
            }
            return sum;
        }, 0);
        return { totalTarget: totalTargetVal, sumOfSubTargets: sumOfSubTargetsVal, difference: totalTargetVal - sumOfSubTargetsVal };
    }, [editableTargets]);

    const hasDataToConfigure = Object.keys(editableTargets).length > 0;

    return (
        <div className="space-y-6">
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
                                <h3 className="text-lg font-semibold mb-3">目标编辑与分解</h3>
                                <ScrollArea className="h-[450px] border rounded-md">
                                    <Table>
                                        <TableHeader className="sticky top-0 bg-muted/50 z-10">
                                            <TableRow>
                                                <TableHead className="w-[20%] min-w-[150px]">业务类型</TableHead>
                                                <TableHead className="text-right">年度目标 (万)</TableHead>
                                                <TableHead className="text-right">已达成 (万)</TableHead>
                                                <TableHead className="text-right">差距 (万)</TableHead>
                                                <TableHead className="text-right">剩余周均 (万)</TableHead>
                                                <TableHead className="text-right">剩余日均 (万)</TableHead>
                                                <TableHead className="text-right">总目标占比</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {sortedBusinessTypes
                                                .map((bt, index) => {
                                                    const target = editableTargets[bt];
                                                    const isOverall = bt === '车险整体';
                                                    const achievedValue = isOverall ? ytdData.overall : (ytdData.byBusiness.get(bt) || 0);
                                                    const gap = target - achievedValue;
                                                    const remainingDays = 365 * (1 - timeProgress / 100);
                                                    const remainingWeeks = remainingDays / 7;
                                                    const weeklyTarget = safeDivide(gap, remainingWeeks);
                                                    const dailyTarget = safeDivide(gap, remainingDays);

                                                    return (
                                                        <React.Fragment key={bt}>
                                                            <TableRow className={isOverall ? 'bg-secondary font-bold' : ''}>
                                                                <TableCell className="font-semibold">{bt}</TableCell>
                                                                <TableCell className="text-right">
                                                                    <Input
                                                                        id={`target-input-${bt}`}
                                                                        type="number"
                                                                        value={target || ''}
                                                                        onChange={(e) => handleTargetChange(bt, e.target.value)}
                                                                        onKeyDown={(e) => handleKeyDown(e, index)}
                                                                        className="w-36 ml-auto text-right"
                                                                        placeholder="输入目标"
                                                                        step="50"
                                                                    />
                                                                </TableCell>
                                                                <TableCell className="text-right">{formatKpiValue(achievedValue, 'premium_written')}</TableCell>
                                                                <TableCell className={cn("text-right font-semibold", gap > 0 ? "text-destructive" : "text-emerald-500")}>
                                                                    {formatKpiValue(gap, 'premium_written')}
                                                                </TableCell>
                                                                <TableCell className="text-right">{formatKpiValue(weeklyTarget, 'premium_written')}</TableCell>
                                                                <TableCell className="text-right">{formatKpiValue(dailyTarget, 'premium_written')}</TableCell>
                                                                <TableCell className="text-right">
                                                                    {totalTarget > 0 && !isOverall ? `${((target / totalTarget) * 100).toFixed(1)}%` : isOverall ? '100.0%' : 'N/A'}
                                                                </TableCell>
                                                            </TableRow>
                                                            {isOverall && (
                                                                <TableRow className="bg-muted/30">
                                                                    <TableCell className="font-semibold text-muted-foreground pl-8">子业务线汇总</TableCell>
                                                                    <TableCell className="text-right font-bold">{formatKpiValue(sumOfSubTargets, 'premium_written')}</TableCell>
                                                                    <TableCell colSpan={4} className={cn("text-right font-semibold pr-4", Math.abs(difference) > 0.01 && "text-destructive")}>
                                                                        {Math.abs(difference) > 0.01 ? (
                                                                            <div className="flex items-center justify-end gap-2">
                                                                            <AlertCircle className="h-4 w-4"/>
                                                                            <span>与总目标差额 {formatKpiValue(difference, 'premium_written')} 万</span>
                                                                            </div>
                                                                        ) : (
                                                                            <span className="text-muted-foreground font-normal">与总目标匹配</span>
                                                                        )}
                                                                    </TableCell>
                                                                </TableRow>
                                                            )}
                                                        </React.Fragment>
                                                    )
                                                })}
                                        </TableBody>
                                    </Table>
                                </ScrollArea>
                            </div>
                           
                            <div className="flex justify-between items-center pt-4 border-t">
                                <div className="space-y-2">
                                    <h3 className="text-base font-semibold">目标版本控制</h3>
                                    <div className="flex items-center gap-2">
                                        <Select value={activeVersionId || ''} onValueChange={setActiveVersionId}>
                                            <SelectTrigger className="w-full md:w-[350px]">
                                                <SelectValue placeholder="选择一个目标版本..." />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {premiumTargetState.versions.map(v => (
                                                    <SelectItem key={v.id} value={v.id}>
                                                        {v.name} ({new Date(v.createdAt).toLocaleDateString()})
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <Button variant="outline" onClick={handleCopyAsNewVersion} title="复制当前版本">
                                            {isCopied ? <Check className="mr-2 h-4 w-4 text-green-500" /> : <Copy className="mr-2 h-4 w-4" />}
                                            复制
                                        </Button>
                                        <Dialog>
                                            <DialogTrigger asChild>
                                                <Button>
                                                    <PlusCircle className="mr-2 h-4 w-4" />
                                                    另存为新版本
                                                </Button>
                                            </DialogTrigger>
                                            <DialogContent>
                                                <DialogHeader>
                                                    <DialogTitle>保存为新目标版本</DialogTitle>
                                                    <DialogDescription>为当前修改的目标创建一个新的、可追溯的版本。</DialogDescription>
                                                </DialogHeader>
                                                <div className="grid gap-4 py-4">
                                                    <div className="grid grid-cols-4 items-center gap-4">
                                                        <Label htmlFor="version-name" className="text-right">版本名称</Label>
                                                        <Input 
                                                            id="version-name" 
                                                            value={newVersionName} 
                                                            onChange={e => setNewVersionName(e.target.value)}
                                                            className="col-span-3" 
                                                            placeholder={`例如：2024年Q3目标调整`}
                                                        />
                                                    </div>
                                                </div>
                                                <DialogFooter>
                                                    <Button onClick={handleSaveAsNewVersion}>确认保存</Button>
                                                </DialogFooter>
                                            </DialogContent>
                                        </Dialog>
                                    </div>
                                </div>
                                <Button onClick={handleUpdateCurrentVersion} size="lg">
                                    <Save className="mr-2 h-4 w-4" />
                                    更新当前版本并应用
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
