// src/components/dashboard/dashboard-header.tsx
"use client";

import Link from 'next/link';
import { useDashboard } from '@/hooks/use-dashboard';
import { Button } from '@/components/ui/button';
import { Car, FileUp, RotateCcw } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"


export default function DashboardHeader() {
  const { reset, status } = useDashboard();

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between h-16 px-4 md:px-6 bg-background/80 backdrop-blur-sm border-b">
      <Link href="/" className="flex items-center gap-2">
        <Car className="h-6 w-6 text-primary" />
        <h1 className="text-xl font-semibold text-primary">车险25保单成本概况</h1>
      </Link>
      <div className="flex items-center gap-2">
        {status !== 'initial' && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="sm">
                <RotateCcw className="mr-2 h-4 w-4" />
                清除数据
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>确认清除数据？</AlertDialogTitle>
                <AlertDialogDescription>
                  此操作将从您的浏览器中永久删除已上传的数据。您之后将需要重新上传文件才能继续使用仪表盘。
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>取消</AlertDialogCancel>
                <AlertDialogAction onClick={reset} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  确认清除
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
        <Button variant="outline" size="sm" asChild>
          <Link href="/upload">
            <FileUp className="mr-2 h-4 w-4" />
            上传新文件
          </Link>
        </Button>
      </div>
    </header>
  );
}
