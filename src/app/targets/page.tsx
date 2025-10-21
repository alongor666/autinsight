// src/app/targets/page.tsx
import dynamic from 'next/dynamic';
import PageLoading from '@/components/dashboard/page-loading';

const DashboardClientWithInitialView = () => {
  const DashboardClient = dynamic(
    () => import('@/components/dashboard/dashboard-client'),
    { 
      ssr: false,
      loading: () => <PageLoading />
    }
  );
  return <DashboardClient initialView="targets" />;
};


export default function TargetsPage() {
    return <DashboardClientWithInitialView />;
}
