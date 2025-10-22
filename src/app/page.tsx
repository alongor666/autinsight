// src/app/page.tsx
"use client";

import dynamic from 'next/dynamic';
import PageLoading from '@/components/dashboard/page-loading';

// This is now the one and only entry point for the entire application.
const DashboardClient = dynamic(
  () => import('@/components/dashboard/dashboard-client'),
  { 
    ssr: false, // This is critical to prevent hydration errors
    loading: () => <PageLoading />
  }
);

export default function Home() {
  // All dashboard views are now rendered through this single client entrypoint.
  // The specific view is determined by the URL, which is read by DashboardInitializer.
  return <DashboardClient />;
}
