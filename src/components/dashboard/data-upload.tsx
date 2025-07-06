"use client";

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AlertCircle } from "lucide-react"

interface DataUploadProps {
  onUpload: (csvText: string) => void;
  error: string | null;
}

export default function DataUpload({ onUpload, error }: DataUploadProps) {
  const [fileName, setFileName] = useState<string | null>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        onUpload(text);
      };
      reader.readAsText(file);
    }
  }, [onUpload]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    multiple: false,
  });

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-background">
        <div className="w-full max-w-2xl text-center">
            <h1 className="text-4xl font-bold text-primary mb-2">车险经营数据周趋势</h1>
            <p className="text-muted-foreground mb-8">上传您的CSV文件以开始分析您的保险业务数据</p>
            
            <div
                {...getRootProps()}
                className={`w-full p-10 border-2 border-dashed rounded-lg cursor-pointer transition-colors duration-300
                ${isDragActive ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'}`}
            >
                <input {...getInputProps()} />
                <div className="flex flex-col items-center justify-center space-y-4">
                    <UploadCloud className="w-16 h-16 text-primary/80" />
                    {fileName ? (
                        <div className="flex items-center space-x-2 text-foreground">
                            <FileText className="w-5 h-5" />
                            <span>{fileName}</span>
                        </div>
                    ) : (
                        <div>
                            <p className="text-lg font-semibold text-foreground">拖放您的CSV文件到此处</p>
                            <p className="text-muted-foreground">或</p>
                            <Button type="button" variant="ghost" className="text-primary">点击选择文件</Button>
                        </div>
                    )}
                </div>
            </div>

            {error && (
                <Alert variant="destructive" className="mt-6 text-left">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>上传错误</AlertTitle>
                    <AlertDescription>
                        {error}
                    </AlertDescription>
                </Alert>
            )}

            <div className="mt-8 text-left p-6 bg-card rounded-lg border">
                <h3 className="font-semibold mb-2">CSV文件格式要求:</h3>
                <p className="text-sm text-muted-foreground mb-4">请确保您的CSV文件包含以下列标题（顺序不限）：</p>
                <code className="block text-sm bg-muted p-4 rounded-md whitespace-pre">
                    期间,业务类型,保费收入,赔付支出,新单件数,客户满意度
                </code>
                 <p className="text-sm text-muted-foreground mt-4">示例数据行:</p>
                <code className="block text-sm bg-muted p-4 rounded-md whitespace-pre">
                    2023-W40,车险,150000,65000,150,4.6
                </code>
            </div>
        </div>
    </div>
  );
}
