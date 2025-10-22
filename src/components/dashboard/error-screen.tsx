// src/components/dashboard/error-screen.tsx
"use client";

import { Button } from "@/components/ui/button";
import { UploadCloud, AlertCircle } from "lucide-react";
import { useDashboard } from '@/hooks/use-dashboard';

interface ErrorScreenProps {
    error: string | null;
}

export default function ErrorScreen({ error }: ErrorScreenProps) {
    const { setActiveView } = useDashboard();
    return (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
            <AlertCircle className="w-24 h-24 text-destructive/50 mb-4" />
            <h2 className="text-2xl font-bold mb-2 text-destructive">发生错误</h2>
            <p className="text-muted-foreground mb-6 max-w-lg">
                {error || "抱歉，加载仪表盘时出现问题。"}
            </p>
            <Button size="lg" variant="destructive" onClick={() => setActiveView('upload')}>
                <UploadCloud className="mr-2 h-5 w-5" />
                尝试上传新文件
            </Button>
        </div>
    )
}
