// src/app/targets/page.tsx
"use client";

import dynamic from 'next/dynamic';
import PageLoading from '@/components/dashboard/page-loading';

// Correct Usage: Call dynamic() at the top level of the module.
const DashboardClient = dynamic(
  () => import('@/components/dashboard/dashboard-client'),
  { 
    ssr: false, // This remains critical
    loading: () => <PageLoading />
  }
);

export default function TargetsPage() {
    // Render the dynamically imported component and pass the initialView prop.
    return <DashboardClient initialView="targets" />;
}
