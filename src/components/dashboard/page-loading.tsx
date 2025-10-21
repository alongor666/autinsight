// src/components/dashboard/page-loading.tsx
import { Car, Loader2 } from 'lucide-react';

export default function PageLoading() {
    return (
        <div className="flex flex-col min-h-screen bg-secondary/50 items-center justify-center text-center">
             <div className="flex items-center gap-3 mb-4">
                <Car className="h-8 w-8 text-primary" />
                <h1 className="text-3xl font-semibold text-primary">InsurDash</h1>
            </div>
            <div className="flex items-center gap-3 text-muted-foreground">
                 <Loader2 className="h-5 w-5 animate-spin" />
                 <p>正在加载仪表盘...</p>
            </div>
        </div>
    );
}
