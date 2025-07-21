// src/components/dashboard/ai-analysis-modal.tsx
"use client";

import { useState, useEffect } from 'react';
import { Sparkles, Copy, RefreshCw, Stethoscope } from 'lucide-react';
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
import { useDashboard } from '@/hooks/use-dashboard';
import { generateAiAnalysisText, generateSingleKpiAnalysisText } from '@/lib/ai-text-generator';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '../ui/skeleton';
import type { KpiKey } from '@/lib/types';
import { KPIS } from '@/lib/kpi-config';

interface AiAnalysisModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  kpiForDiagnosis: KpiKey | null; // Can be null for global analysis
}

export default function AiAnalysisModal({ isOpen, onOpenChange, kpiForDiagnosis }: AiAnalysisModalProps) {
  const dashboardState = useDashboard();
  const { toast } = useToast();
  const [analysisText, setAnalysisText] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const generateReport = () => {
    if (dashboardState.status === 'ready') {
      setIsLoading(true);
      // Use setTimeout to allow UI to update to loading state
      setTimeout(() => {
        try {
          let text = '';
          if (kpiForDiagnosis) {
            text = generateSingleKpiAnalysisText(dashboardState, kpiForDiagnosis);
          } else {
            text = generateAiAnalysisText(dashboardState);
          }
          setAnalysisText(text);
        } catch(e) {
            const error = e instanceof Error ? e.message : "未知错误";
            setAnalysisText(`生成分析报告时出错: ${error}\n\n请检查控制台获取更多信息。`);
            console.error(e);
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

  const handleCopy = () => {
    navigator.clipboard.writeText(analysisText);
    toast({
      title: "已复制到剪贴板",
      description: "您可以将内容粘贴到任何大语言模型中进行分析。",
    });
  };

  const isFocusedDiagnosis = kpiForDiagnosis !== null;
  const titleText = isFocusedDiagnosis 
    ? `${KPIS[kpiForDiagnosis as KpiKey]?.name || '指标'}专题诊断` 
    : '全局风险扫描';
  const IconComponent = isFocusedDiagnosis ? Stethoscope : Sparkles;

  return (
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <IconComponent className="mr-2 h-5 w-5 text-accent" />
              {titleText}
            </DialogTitle>
            <DialogDescription>
              已为您生成分析报告，请复制并粘贴到您喜欢的LLM（如Kimi, Gemini, ChatGPT）中获取深度洞察。
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[65vh] p-1 border rounded-md bg-muted/50">
            {isLoading ? (
                <div className="p-4 space-y-4">
                    <Skeleton className="h-6 w-1/3" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-4/5" />
                    <Skeleton className="h-24 w-full mt-4" />
                    <Skeleton className="h-24 w-full" />
                </div>
            ) : (
                <pre className="p-4 whitespace-pre-wrap font-sans text-sm text-foreground">
                    {analysisText}
                </pre>
            )}
          </ScrollArea>
          <DialogFooter className="sm:justify-between">
            <Button variant="ghost" onClick={generateReport} disabled={isLoading}>
                <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}/>
                重新生成
            </Button>
            <div className="flex gap-2">
                <Button variant="outline" onClick={() => onOpenChange(false)}>关闭</Button>
                <Button onClick={handleCopy} disabled={isLoading || analysisText.startsWith('生成分析报告时出错')}>
                    <Copy className="mr-2 h-4 w-4"/>
                    一键复制
                </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
