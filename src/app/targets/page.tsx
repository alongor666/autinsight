// src/app/targets/page.tsx
"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Papa from 'papaparse';
import { useDropzone } from 'react-dropzone';
import { useDashboard } from '@/hooks/use-dashboard';
import type { PremiumTarget } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, UploadCloud, FileText, Save, ArrowLeft, Download, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { formatKpiValue } from '@/lib/data';
import { cn } from '@/lib/utils';
import DashboardProvider from '@/components/dashboard/dashboard-provider';

function TargetsPageContent() {
    const router = useRouter();
    const { businessTypes, premiumTargets, setPremiumTargets } = useDashboard();
    const [targets, setTargets] = useState<PremiumTarget>({});
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (businessTypes.length > 0 || Object.keys(premiumTargets).length > 0) {
            const initialTargets: PremiumTarget = {};
            const allKnownTypes = new Set(['车险整体', ...businessTypes, ...Object.keys(premiumTargets)]);
            
            allKnownTypes.forEach(bt => {
                initialTargets[bt] = premiumTargets[bt] || 0;
            });
            setTargets(initialTargets);
        }
    }, [businessTypes, premiumTargets]);

    const handleTargetChange = (businessType: string, value: string) => {
        const numericValue = parseFloat(value) || 0;
        setTargets(prev => ({ ...prev, [businessType]: numericValue }));
    };

    const handleSave = () => {
        setPremiumTargets(targets);
        router.push('/');
    };

    const onDrop = useCallback((acceptedFiles: File[]) => {
        const file = acceptedFiles[0];
        if (file) {
            setIsLoading(true);
            setError(null);
            Papa.parse(file, {
                header: true,
                skipEmptyLines: true,
                dynamicTyping: true,
                complete: (results) => {
                    setIsLoading(false);
                    const { data, meta } = results;
                    if (!meta.fields?.includes('business_type') || !meta.fields?.includes('premium_target')) {
                        setError("CSV文件必须包含 'business_type' 和 'premium_target' 列。");
                        return;
                    }
                    
                    const newTargets: PremiumTarget = { ...targets };
                    (data as { business_type: string, premium_target: number }[]).forEach(row => {
                        if (row.business_type && typeof row.premium_target === 'number') {
                            newTargets[row.business_type] = row.premium_target;
                        }
                    });
                    setTargets(newTargets);
                    setError(null);
                },
                error: (err) => {
                    setIsLoading(false);
                    setError(`文件解析失败: ${err.message}`);
                }
            });
        }
    }, [targets]);
    
    const handleDownloadTemplate = () => {
        const fields = ['business_type', 'premium_target'];
        const data = Object.keys(targets).map(bt => ({ business_type: bt, premium_target: '' }));
        const csv = Papa.unparse({ fields, data });
        const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', 'premium_targets_template.csv');
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const { getRootProps, getInputProps, isDragActive, acceptedFiles } = useDropzone({
        onDrop,
        accept: { 'text/csv': ['.csv'] },
        multiple: false
    });

    const { totalTarget, sumOfSubTargets, difference } = useMemo(() => {
        const totalTargetVal = targets['车险整体'] || 0;
        const sumOfSubTargetsVal = Object.entries(targets).reduce((sum, [key, value]) => {
            if (key !== '车险整体') {
                return sum + (value || 0);
            }
            return sum;
        }, 0);
        return { totalTarget: totalTargetVal, sumOfSubTargets: sumOfSubTargetsVal, difference: totalTargetVal - sumOfSubTargetsVal };
    }, [targets]);

    const hasDataToConfigure = Object.keys(targets).length > 0;

    return (
        <div className="container mx-auto p-4 md:p-8">
            <Card className="max-w-5xl mx-auto">
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle>年度保费目标管理</CardTitle>
                        <Button variant="ghost" asChild>
                            <Link href="/">
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                返回仪表盘
                            </Link>
                        </Button>
                    </div>
                    <CardDescription>
                        在此处设置或更新各业务类型的年度保费目标。这些目标将用于计算“保费时间进度达成率”。
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {!hasDataToConfigure ? (
                        <div className="text-center p-8 border-2 border-dashed rounded-lg">
                            <h3 className="text-lg font-semibold mb-2">未发现业务类型</h3>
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
                                                <TableHead className="w-[30%] min-w-[200px]">业务类型</TableHead>
                                                <TableHead className="text-right">年度保费目标 (万)</TableHead>
                                                <TableHead className="text-right">周均目标 (万)</TableHead>
                                                <TableHead className="text-right">日均目标 (万)</TableHead>
                                                <TableHead className="text-right">在总目标中占比</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {Object.entries(targets)
                                                .sort(([a], [b]) => a === '车险整体' ? -1 : b === '车险整体' ? 1 : a.localeCompare(b))
                                                .map(([bt, target]) => {
                                                    const isOverall = bt === '车险整体';
                                                    return (
                                                        <React.Fragment key={bt}>
                                                            <TableRow className={isOverall ? 'bg-secondary font-bold' : ''}>
                                                                <TableCell className="font-semibold">{bt}</TableCell>
                                                                <TableCell className="text-right">
                                                                    <Input
                                                                        type="number"
                                                                        value={target || ''}
                                                                        onChange={(e) => handleTargetChange(bt, e.target.value)}
                                                                        className="w-36 ml-auto text-right"
                                                                        placeholder="输入目标值"
                                                                    />
                                                                </TableCell>
                                                                <TableCell className="text-right">
                                                                    {formatKpiValue(target / 52.14, 'premium_written')}
                                                                </TableCell>
                                                                <TableCell className="text-right">
                                                                    {formatKpiValue(target / 365, 'premium_written')}
                                                                </TableCell>
                                                                <TableCell className="text-right">
                                                                    {totalTarget > 0 && !isOverall ? `${((target / totalTarget) * 100).toFixed(1)}%` : isOverall ? '100.0%' : 'N/A'}
                                                                </TableCell>
                                                            </TableRow>
                                                            {isOverall && (
                                                                <TableRow className="bg-muted/30">
                                                                    <TableCell className="font-semibold text-muted-foreground pl-8">子业务线汇总</TableCell>
                                                                    <TableCell className="text-right font-bold">{formatKpiValue(sumOfSubTargets, 'premium_written')}</TableCell>
                                                                    <TableCell className="text-right">{formatKpiValue(sumOfSubTargets / 52.14, 'premium_written')}</TableCell>
                                                                    <TableCell className="text-right">{formatKpiValue(sumOfSubTargets / 365, 'premium_written')}</TableCell>
                                                                    <TableCell className={cn("text-right font-semibold", Math.abs(difference) > 0.01 && "text-destructive")}>
                                                                        {Math.abs(difference) > 0.01 ? (
                                                                            <div className="flex items-center justify-end gap-2">
                                                                            <AlertCircle className="h-4 w-4"/>
                                                                            <span>差额 {formatKpiValue(difference, 'premium_written')} 万</span>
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

                           <div className="relative">
                               <div className="absolute inset-0 flex items-center">
                                   <span className="w-full border-t" />
                               </div>
                               <div className="relative flex justify-center text-xs uppercase">
                                   <span className="bg-background px-2 text-muted-foreground">或</span>
                               </div>
                           </div>

                            <div>
                                <h3 className="text-lg font-semibold mb-3">批量导入目标</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                                    <div {...getRootProps()} className={`p-6 border-2 border-dashed rounded-lg cursor-pointer transition-colors h-full flex flex-col justify-center ${isDragActive ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'}`}>
                                        <input {...getInputProps()} />
                                        {isLoading ? (
                                            <div className="flex items-center justify-center gap-2 text-muted-foreground">
                                                <Loader2 className="h-5 w-5 animate-spin" />
                                                <span>正在解析...</span>
                                            </div>
                                        ) : acceptedFiles.length > 0 ? (
                                            <div className="flex items-center justify-center gap-2 text-primary">
                                                <FileText className="h-5 w-5" />
                                                <span>{acceptedFiles[0].name}</span>
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center justify-center gap-1 text-center text-muted-foreground">
                                                <UploadCloud className="h-8 w-8 mb-2"/>
                                                <p className="font-semibold text-foreground">拖放或点击选择CSV文件</p>
                                                <p className="text-xs">需要包含 'business_type' 和 'premium_target' 两列</p>
                                            </div>
                                        )}
                                    </div>
                                    <div className="bg-muted/50 p-4 rounded-lg h-full flex flex-col justify-center">
                                        <p className="text-sm text-muted-foreground mb-3">为确保上传成功，请下载并使用我们的标准模板。您可以预先填入业务类型，方便填写。 </p>
                                        <Button variant="secondary" onClick={handleDownloadTemplate}>
                                            <Download className="mr-2 h-4 w-4" />
                                            下载CSV模板
                                        </Button>
                                    </div>
                                </div>
                                {error && <p className="text-sm text-destructive mt-2">{error}</p>}
                            </div>

                            <div className="flex justify-end pt-4 border-t">
                                <Button onClick={handleSave} size="lg">
                                    <Save className="mr-2 h-4 w-4" />
                                    保存目标并返回
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}


export default function TargetsPage() {
    return (
        <DashboardProvider>
            <TargetsPageContent />
        </DashboardProvider>
    );
}
