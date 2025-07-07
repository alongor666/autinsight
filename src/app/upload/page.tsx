// src/app/upload/page.tsx
"use client";

import { useRouter } from 'next/navigation';
import DataUpload from '@/components/dashboard/data-upload';
import type { RawBusinessData } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

export default function UploadPage() {
    const router = useRouter();
    const { toast } = useToast();

    const handleUpload = (data: RawBusinessData[], fileName: string) => {
        try {
            const dataToStore = { data, fileName, uploadedAt: new Date().toISOString() };
            localStorage.setItem('insurDashData', JSON.stringify(dataToStore));
            toast({
                title: "数据已保存",
                description: `${fileName} 已成功保存到浏览器中。`,
            });
            router.push('/');
        } catch (error) {
            console.error("Failed to save to localStorage", error);
            let description = '无法将数据保存到浏览器。';
            if (error instanceof DOMException && error.name === 'QuotaExceededError') {
                description = '存储空间已满。您的CSV文件可能太大了。';
            }
            toast({
                variant: "destructive",
                title: "保存失败",
                description,
            });
        }
    };

    return <DataUpload onUpload={handleUpload} />;
}
