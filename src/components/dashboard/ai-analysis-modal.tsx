// src/components/dashboard/ai-analysis-modal.tsx
"use client";

import { useState, useEffect } from 'react';
import { Sparkles, RefreshCw, Stethoscope, Lightbulb, ChevronsRight, ChevronDown, TrendingDown, FileText, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useDashboard } from '@/hooks/use-dashboard';
import { generateDiagnosticReport } from '@/lib/ai-text-generator';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '../ui/skeleton';
import type { KpiKey, DiagnosticReport, AnalysisStep, PremiumDriverAnalysis, ContributorDetail } from '@/lib/types';
import { KPIS } from '@/lib/kpi-config';
import { formatKpiValue, getComparisonMetrics } from '@/lib/data';
import { cn } from '@/lib/utils';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"


const PremiumDriverDetails = ({ analysis }: { analysis: PremiumDriverAnalysis }) => {
    return (
         <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>驱动指标</TableHead>
                    <TableHead className="text-right">变化</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {analysis.details.map(detail => {
                    const kpi = KPIS[detail.kpiId];
                    const trendColor = detail.isBetter === null ? 'text-muted-foreground' : detail.isBetter ? 'text-emerald-500' : 'text-red-500';
                    return (
                        <TableRow key={detail.kpiId}>
                            <TableCell className="font-medium text-xs">{kpi.name}</TableCell>
                            <TableCell className={cn("text-right text-xs font-semibold", trendColor)}>{detail.change} {detail.changePerc}</TableCell>
                        </TableRow>
                    )
                })}
            </TableBody>
        </Table>
    )
}


const AnalysisStepView = ({ step, level = 0 }: { step: AnalysisStep; level?: number }) => {
    if (!step) return null;

    const kpi = KPIS[step.kpiId];
    
    const hasContributors = step.contributors && step.contributors.length > 0;
    
    return (
        <div className={cn("space-y-3", level > 0 && "pl-4 border-l-2 ml-4")}>
            <div className="flex items-start gap-2">
                <ChevronDown className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
                <p className="text-sm">
                    <span className="font-semibold">{level > 0 ? "进一步分析" : "根本原因"}:</span>
                    <span className="ml-1">{step.insight}</span>
                </p>
            </div>

            {hasContributors && (
                 <div className="pl-6">
                    <Card>
                        <CardHeader className="p-4">
                             <CardTitle className="flex items-center text-base">
                                <TrendingDown className="mr-2 h-5 w-5 text-destructive" />
                                <span>{`${kpi.name}`} 变化归因</span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="px-4 pb-4">
                             <Accordion type="single" collapsible className="w-full">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-[40%]">业务类型</TableHead>
                                            <TableHead className="text-right">本周</TableHead>
                                            <TableHead className="text-right">上周</TableHead>
                                            <TableHead className="text-right w-[25%]">变化</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {step.contributors!.map(c => (
                                            step.premiumDriverAnalysis ? (
                                                <AccordionItem value={c.businessType} key={c.businessType}>
                                                     <TableRow>
                                                         <TableCell colSpan={4} className="p-0">
                                                             <AccordionTrigger className="w-full text-sm font-normal text-left hover:no-underline">
                                                                <Table className="w-full">
                                                                    <TableBody>
                                                                        <TableRow className="border-none hover:bg-transparent">
                                                                            <TableCell className="w-[40%] font-medium truncate max-w-[150px]">{c.businessType}</TableCell>
                                                                            <TableCell className="text-right">{formatKpiValue(c.currentValue, step.kpiId)}</TableCell>
                                                                            <TableCell className="text-right">{formatKpiValue(c.previousValue, step.kpiId)}</TableCell>
                                                                            <TableCell className="text-right font-semibold w-[25%]">{c.changeDescription}</TableCell>
                                                                        </TableRow>
                                                                    </TableBody>
                                                                </Table>
                                                             </AccordionTrigger>
                                                         </TableCell>
                                                    </TableRow>
                                                    <AccordionContent>
                                                        <tr className="bg-muted/30">
                                                          <TableCell colSpan={4}>
                                                            <div className="p-2">
                                                                <p className="text-xs font-semibold p-2">{c.premiumDriverAnalysis?.insight}</p>
                                                                {c.premiumDriverAnalysis && <PremiumDriverDetails analysis={c.premiumDriverAnalysis} />}
                                                            </div>
                                                          </TableCell>
                                                        </tr>
                                                    </AccordionContent>
                                                </AccordionItem>
                                            ) : (
                                                <TableRow key={c.businessType}>
                                                    <TableCell className="font-medium truncate max-w-[150px]">{c.businessType}</TableCell>
                                                    <TableCell className="text-right">{formatKpiValue(c.currentValue, step.kpiId)}</TableCell>
                                                    <TableCell className="text-right">{formatKpiValue(c.previousValue, step.kpiId)}</TableCell>
                                                    <TableCell className="text-right font-semibold">{c.changeDescription}</TableCell>
                                                </TableRow>
                                            )
                                        ))}
                                    </TableBody>
                                </Table>
                             </Accordion>
                        </CardContent>
                    </Card>
                 </div>
            )}
            {step.subAnalysis && <AnalysisStepView step={step.subAnalysis} level={level + 1} />}
        </div>
    );
};

const ReportView = ({ report }: { report: DiagnosticReport }) => {
    return (
        <div className="p-1 space-y-6">
            {/* Primary Finding */}
            <Card className="bg-destructive/5 border-destructive/20">
                <CardHeader>
                    <CardTitle className="flex items-center gap-3">
                         <div className="p-2 bg-destructive/10 rounded-lg">
                            <Stethoscope className="h-6 w-6 text-destructive" />
                         </div>
                         <div>
                            {report.primaryFinding.finding}
                            <p className="text-2xl font-bold text-destructive">{report.primaryFinding.changeDescription}</p>
                         </div>
                    </CardTitle>
                </CardHeader>
            </Card>

            {/* Root Cause Analysis */}
            <Card>
                <CardHeader>
                     <CardTitle className="flex items-center text-lg">
                        <FileText className="mr-2 h-5 w-5 text-accent" />
                        根本原因分析 (5-Why)
                    </CardTitle>
                </CardHeader>
                 <CardContent>
                    <AnalysisStepView step={report.rootCauseAnalysis} />
                 </CardContent>
            </Card>

            {/* Next Steps */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center text-lg">
                        <Lightbulb className="mr-2 h-5 w-5 text-accent" />
                        {report.nextSteps.title}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                        {report.nextSteps.suggestions.map((s, i) => (
                            <li key={i} className="flex items-start gap-2">
                                <ChevronsRight className="h-4 w-4 mt-0.5 flex-shrink-0" />
                                <span>{s}</span>
                            </li>
                        ))}
                    </ul>
                </CardContent>
            </Card>
        </div>
    )
};


export default function AiAnalysisModal({ isOpen, onOpenChange, kpiForDiagnosis }: AiAnalysisModalProps) {
  const dashboardState = useDashboard();
  const [report, setReport] = useState<DiagnosticReport | {error: string} | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const generateReport = () => {
    if (dashboardState.status === 'ready' && kpiForDiagnosis) {
      setIsLoading(true);
      setTimeout(() => {
        try {
          const generatedReport = generateDiagnosticReport(dashboardState, kpiForDiagnosis);
          setReport(generatedReport);
        } catch(e) {
            const error = e instanceof Error ? e.message : "未知错误";
            setReport({error: `生成诊断报告时出错: ${error}`});
            console.error(e);
            toast({
                variant: 'destructive',
                title: '诊断报告生成失败',
                description: error,
            })
        } finally {
            setIsLoading(false);
        }
      }, 50);
    }
  };
  
  useEffect(() => {
    if (isOpen) {
        generateReport();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, kpiForDiagnosis, dashboardState.status]);

  const titleText = kpiForDiagnosis 
    ? `${KPIS[kpiForDiagnosis as KpiKey]?.name || '指标'}专题诊断` 
    : '全局风险扫描';
  const IconComponent = kpiForDiagnosis ? Stethoscope : Sparkles;

  return (
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <IconComponent className="mr-2 h-5 w-5 text-accent" />
              {titleText}
            </DialogTitle>
            <DialogDescription>
              AI已为您生成结构化诊断报告，以辅助您进行决策。
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[65vh] border rounded-md bg-muted/30">
            {isLoading ? (
                <div className="p-4 space-y-4">
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-48 w-full" />
                    <Skeleton className="h-32 w-full" />
                </div>
            ) : report && 'error' in report ? (
                <div className="p-6 text-destructive flex items-center gap-4 bg-destructive/10 rounded-md">
                    <Info className="h-8 w-8"/>
                    <div>
                        <p className="font-semibold">无法生成诊断报告</p>
                        <p className="text-sm">{report.error}</p>
                    </div>
                </div>
            ) : report ? (
                <ReportView report={report} />
            ) : null}
          </ScrollArea>
          <DialogFooter className="sm:justify-between">
            <Button variant="ghost" onClick={generateReport} disabled={isLoading}>
                <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}/>
                重新生成
            </Button>
            <div className="flex gap-2">
                <Button variant="outline" onClick={() => onOpenChange(false)}>关闭</Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}

interface AiAnalysisModalProps {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    kpiForDiagnosis: KpiKey | null;
}
