// src/components/dashboard/initial-screen.tsx
"use client";

import { Button } from "@/components/ui/button";
import { UploadCloud } from "lucide-react";
import { useDashboard } from '@/hooks/use-dashboard';

export default function InitialScreen() {
    const { setActiveView } = useDashboard();
    return (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
            <UploadCloud className="w-24 h-24 text-muted-foreground/50 mb-4" />
            <h2 className="text-2xl font-bold mb-2">欢迎来到 车险25保单成本概况</h2>
            <p className="text-muted-foreground mb-6 max-w-md">
                您的仪表盘是空的。请上传一份CSV文件来开始您的数据分析之旅。
            </p>
            <Button size="lg" onClick={() => setActiveView('upload')}>
                <UploadCloud className="mr-2 h-5 w-5" />
                立即上传数据
            </Button>
        </div>
    )
}
