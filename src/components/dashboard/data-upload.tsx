// src/components/dashboard/data-upload.tsx
"use client";

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import Papa from 'papaparse';
import { UploadCloud, FileText, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { RawBusinessData } from '@/lib/types';
import { useDashboard } from '@/hooks/use-dashboard';

export default function DataUpload() {
  const { setRawData, setActiveView } = useDashboard();
  const [fileName, setFileName] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      setIsLoading(true);
      setError(null);
      setFileName(file.name);
      
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: true,
        complete: (results) => {
          setIsLoading(false);
          const { data, errors, meta } = results;

          if (errors.length > 0) {
            setError(`文件解析出错: ${errors[0].message} (行号: ${errors[0].row})`);
            return;
          }

          const requiredFields = [
            'period_id', 'period_label', 'business_type', 'premium_written', 
            'avg_premium_per_policy', 'premium_earned', 'claim_count', 
            'total_loss_amount', 'expense_ratio', 'avg_commercial_index', 
            'expense_amount_raw'
          ];
          
          if (!meta.fields || !requiredFields.every(field => meta.fields!.includes(field))) {
            const missingFields = requiredFields.filter(f => !meta.fields?.includes(f));
            setError(`CSV文件缺少必要列。需要包含: ${requiredFields.join(', ')}。缺失: ${missingFields.join(', ')}`);
            return;
          }
          
          const validData = (data as RawBusinessData[]).filter(d => {
            const isMeaningfulRow = d.period_id != null && d.period_id !== "";
            const isNotSummaryRow = d.business_type !== '保单年' && d.business_type;
            return isMeaningfulRow && isNotSummaryRow;
          });
          
          setRawData(validData, file.name);
          setActiveView('kpi'); // Navigate to dashboard view on successful upload
        },
        error: (err) => {
          setIsLoading(false);
          setError(`文件读取失败: ${err.message}`);
        }
      });
    }
  }, [setRawData, setActiveView]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    multiple: false,
    disabled: isLoading,
  });

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] p-4 bg-background">
        <div className="w-full max-w-3xl text-center">
            <h1 className="text-3xl font-bold text-primary mb-2">上传您的业务数据</h1>
            <p className="text-muted-foreground mb-8">纯前端、用户数据驱动的革新性车险经营分析仪表盘</p>
            
            <div
                {...getRootProps()}
                className={`relative w-full p-10 border-2 border-dashed rounded-lg cursor-pointer transition-colors duration-300
                ${isDragActive ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'}
                ${isLoading ? 'cursor-wait bg-muted/50' : ''}`}
            >
                <input {...getInputProps()} />
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center space-y-4 text-muted-foreground">
                        <Loader2 className="w-16 h-16 animate-spin text-primary/80" />
                        <p className="text-lg font-semibold">正在解析数据...</p>
                        <p>{fileName}</p>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center space-y-4">
                        <UploadCloud className="w-16 h-16 text-primary/80" />
                        {fileName && !error ? (
                            <div className="flex items-center space-x-2 text-foreground">
                                <FileText className="w-5 h-5" />
                                <span>{fileName}</span>
                            </div>
                        ) : (
                            <div>
                                <p className="text-lg font-semibold text-foreground">拖放CSV文件到此处</p>
                                <p className="text-muted-foreground">或</p>
                                <Button type="button" variant="ghost" className="text-primary">点击选择文件</Button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {error && (
                <p className="mt-4 text-sm text-destructive text-left p-4 bg-destructive/10 border border-destructive/20 rounded-md">{error}</p>
            )}

            <div className="mt-8 text-left p-6 bg-card rounded-lg border">
                <h3 className="font-semibold mb-2 text-card-foreground">数据格式要求</h3>
                <p className="text-sm text-muted-foreground mb-4">请确保您的CSV文件为UTF-8编码，并包含以下必需的列标题(其中`expense_amount_raw`单位为**万元**)：</p>
                <code className="block text-xs bg-muted p-3 rounded-md whitespace-pre-wrap overflow-x-auto text-muted-foreground">
                    period_id, period_label, business_type, premium_written, avg_premium_per_policy, premium_earned, claim_count, total_loss_amount, expense_ratio, avg_commercial_index, expense_amount_raw
                </code>
                 <p className="text-sm text-muted-foreground mt-4">`period_id` 示例: `2024-W26` (年-W周)</p>
            </div>
             <Button variant="link" asChild className="mt-8" onClick={() => setActiveView('kpi')}>
                <span className="cursor-pointer">返回仪表盘</span>
            </Button>
        </div>
    </div>
  );
}
