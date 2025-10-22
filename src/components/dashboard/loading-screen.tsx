// src/components/dashboard/loading-screen.tsx
import { Skeleton } from '@/components/ui/skeleton';

export default function LoadingScreen() {
    return (
        <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4">
                {Array.from({ length: 16 }).map((_, i) => (
                    <Skeleton key={i} className="h-28" />
                ))}
            </div>
            <Skeleton className="h-96 w-full" />
        </div>
    )
}
