// src/app/page.tsx
"use client";

import dynamic from 'next/dynamic';
import PageLoading from '@/components/dashboard/page-loading';

const DashboardClient = dynamic(
  () => import('@/components/dashboard/dashboard-client'),
  { 
    ssr: false,
    loading: () => <PageLoading /> 
  }
);

export default function Home() {
  return <DashboardClient />;
}
