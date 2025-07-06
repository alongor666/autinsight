// src/components/dashboard/ai-analysis-modal.tsx
"use client";

import { useState, useEffect } from 'react';
import { Sparkles, Copy } from 'lucide-react';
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
import { generateAiAnalysisText } from '@/lib/ai-text-generator';
import { useToast } from '@/hooks/use-toast';

interface AiAnalysisModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  activeChart: string;
}

export default function AiAnalysisModal({ isOpen, onOpenChange, activeChart }: AiAnalysisModalProps) {
  const dashboardState = useDashboard();
  const { toast } = useToast();
  const [analysisText, setAnalysisText] = useState('');

  useEffect(() => {
    if (isOpen && dashboardState.status === 'ready') {
      const text = generateAiAnalysisText({
        ...dashboardState,
        // This is a placeholder for chart-specific state if needed in the future
        chartSpecificState: {},
        activeChart
      });
      setAnalysisText(text);
    }
  }, [isOpen, dashboardState, activeChart]);

  const handleCopy = () => {
    navigator.clipboard.writeText(analysisText);
    toast({
      title: "已复制到剪贴板",
      description: "您可以将内容粘贴到任何大语言模型中进行分析。",
    });
  };

  return (
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Sparkles className="mr-2 h-5 w-5 text-primary" />
              AI 辅助分析
            </DialogTitle>
            <DialogDescription>
              已为您生成结构化的分析材料，请复制并粘贴到您喜欢的LLM（如Kimi, Gemini, ChatGPT）中获取深度洞察。
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[60vh] p-1 border rounded-md bg-muted/50">
            <pre className="p-4 whitespace-pre-wrap font-sans text-sm text-foreground">
              {analysisText}
            </pre>
          </ScrollArea>
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>关闭</Button>
            <Button onClick={handleCopy}>
                <Copy className="mr-2 h-4 w-4"/>
                一键复制
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
