// src/app/targets/page.tsx
import DashboardClient from '@/components/dashboard/dashboard-client';

export default function TargetsPage() {
    // This page is now just an entry point to the main client component,
    // which handles the routing to show the targets content.
    return <DashboardClient />;
}
