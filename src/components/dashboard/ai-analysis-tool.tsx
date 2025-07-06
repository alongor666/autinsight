"use client";

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { generateKpiAnalysis, GenerateKpiAnalysisInput } from '@/ai/flows/generate-kpi-analysis';
import type { InsuranceData } from '@/types';
import { convertToCsv } from '@/lib/csv';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '../ui/skeleton';

interface AiAnalysisToolProps {
  allData: InsuranceData[];
  filteredData: InsuranceData[];
  filters: { period: string; businessType: string };
}

export default function AiAnalysisTool({ allData, filteredData, filters }: AiAnalysisToolProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [analysis, setAnalysis] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleGenerateAnalysis = async () => {
    setIsLoading(true);
    setIsOpen(true);
    setError(null);
    setAnalysis('');

    const dataToAnalyze = filters.period === 'all' && filters.businessType === 'all' ? allData : filteredData;

    const input: GenerateKpiAnalysisInput = {
      kpis: ['保费收入', '赔付支出', '新单件数', '客户满意度'],
      dataRange: filters.period,
      businessType: filters.businessType,
      data: convertToCsv(dataToAnalyze),
    };

    try {
      const result = await generateKpiAnalysis(input);
      setAnalysis(result.analysis);
    } catch (err) {
      setError('生成分析时发生错误。请稍后重试。');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setIsOpen(false);
      setAnalysis('');
      setError(null);
    }
    setIsOpen(open);
  }

  return (
    <>
      <Button onClick={handleGenerateAnalysis} variant="default" size="sm">
        <Sparkles className="mr-2 h-4 w-4" />
        AI 分析
      </Button>

      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Sparkles className="mr-2 h-5 w-5 text-primary" />
              AI 生成的经营分析
            </DialogTitle>
            <DialogDescription>
              基于您当前筛选的数据，由AI生成的数据洞察与趋势分析。
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[60vh] p-1">
            <div className="prose prose-sm dark:prose-invert max-w-full pr-4">
              {isLoading ? (
                 <div className="space-y-4">
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                    <br/>
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-full" />
                 </div>
              ) : error ? (
                <p className="text-destructive">{error}</p>
              ) : (
                <pre className="whitespace-pre-wrap font-sans text-sm">{analysis}</pre>
              )}
            </div>
          </ScrollArea>
          <DialogFooter>
            <Button variant="outline" onClick={() => handleOpenChange(false)}>关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
