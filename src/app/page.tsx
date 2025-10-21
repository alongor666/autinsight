// src/app/page.tsx
import DashboardClient from '@/components/dashboard/dashboard-client';

export default function Home() {
  // This page is now just a server-side entry point
  // to the main client component.
  return <DashboardClient />;
}
