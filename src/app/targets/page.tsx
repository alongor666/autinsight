// src/app/targets/page.tsx
"use client";

import { useState, useEffect, useCallback } from 'react';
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
import { Loader2, UploadCloud, FileText, Save, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function TargetsPage() {
    const router = useRouter();
    const { businessTypes, premiumTargets, setPremiumTargets } = useDashboard();
    const [targets, setTargets] = useState<PremiumTarget>({});
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        // Initialize local state with either existing targets or a new structure
        if (businessTypes.length > 0) {
            const initialTargets: PremiumTarget = {};
            // Ensure '车险整体' is always present
            initialTargets['车险整体'] = premiumTargets['车险整体'] || 0;
            businessTypes.forEach(bt => {
                if(bt !== '车险整体') {
                   initialTargets[bt] = premiumTargets[bt] || 0;
                }
            });
            setTargets(initialTargets);
        } else {
            setTargets(premiumTargets);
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
                    
                    const newTargets: PremiumTarget = { ...targets }; // Start with existing targets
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

    const { getRootProps, getInputProps, isDragActive, acceptedFiles } = useDropzone({
        onDrop,
        accept: { 'text/csv': ['.csv'] },
        multiple: false
    });

    const hasDataToConfigure = businessTypes.length > 0;

    return (
        <div className="container mx-auto p-4 md:p-8">
            <Card className="max-w-4xl mx-auto">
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
                            <p className="text-muted-foreground mb-4">请先上传您的主业务数据，系统将自动识别所有业务类型，然后您才能在此处为其设置目标。</p>
                            <Button asChild>
                                <Link href="/upload">
                                    <UploadCloud className="mr-2 h-4 w-4" />
                                    上传主数据
                                </Link>
                            </Button>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            <div>
                                <h3 className="text-md font-semibold mb-2">手动编辑目标</h3>
                                <ScrollArea className="h-[400px] border rounded-md">
                                    <Table>
                                        <TableHeader className="sticky top-0 bg-muted/50">
                                            <TableRow>
                                                <TableHead className="w-[60%]">业务类型</TableHead>
                                                <TableHead className="text-right">年度保费目标 (万元)</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {Object.entries(targets)
                                                .sort(([a], [b]) => a === '车险整体' ? -1 : b === '车险整体' ? 1 : a.localeCompare(b))
                                                .map(([bt, target]) => (
                                                <TableRow key={bt} className={bt === '车险整体' ? 'bg-secondary' : ''}>
                                                    <TableCell className="font-semibold">{bt}</TableCell>
                                                    <TableCell className="text-right">
                                                        <Input
                                                            type="number"
                                                            value={target || ''}
                                                            onChange={(e) => handleTargetChange(bt, e.target.value)}
                                                            className="w-40 ml-auto text-right"
                                                            placeholder="输入目标值"
                                                        />
                                                    </TableCell>
                                                </TableRow>
                                            ))}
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
                                <h3 className="text-md font-semibold mb-2">通过CSV批量导入</h3>
                                <div {...getRootProps()} className={`p-6 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${isDragActive ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'}`}>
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
                                {error && <p className="text-sm text-destructive mt-2">{error}</p>}
                            </div>

                            <div className="flex justify-end">
                                <Button onClick={handleSave}>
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
