// src/components/dashboard/page-loading.tsx

export default function PageLoading() {
    return (
        <div className="flex flex-col min-h-screen bg-secondary/50 items-center justify-center text-center">
             <div className="flex items-center gap-3 mb-4">
                <span className="text-3xl font-semibold text-primary">V</span>
                <h1 className="text-3xl font-semibold text-primary">InsurDash</h1>
            </div>
            <div className="flex items-center gap-3 text-muted-foreground">
                 <p>正在加载仪表盘...</p>
            </div>
        </div>
    );
}