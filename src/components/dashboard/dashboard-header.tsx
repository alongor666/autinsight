// src/components/dashboard/dashboard-header.tsx
"use client";

import { useDashboard } from '@/hooks/use-dashboard';
import { Button } from '@/components/ui/button';
import { Car, FileUp, RotateCcw } from 'lucide-react';

export default function DashboardHeader() {
  const { reset } = useDashboard();

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between h-16 px-4 md:px-6 bg-background/80 backdrop-blur-sm border-b">
      <div className="flex items-center gap-2">
        <Car className="h-6 w-6 text-primary" />
        <h1 className="text-xl font-semibold text-primary">InsurDash</h1>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={reset}>
          <FileUp className="mr-2 h-4 w-4" />
          上传新文件
        </Button>
      </div>
    </header>
  );
}
