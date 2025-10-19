import type {Metadata} from 'next';
import { Inter } from 'next/font/google'
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import DashboardProvider from '@/components/dashboard/dashboard-provider';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: '车险25保单成本概况 - 纯前端车险经营分析',
  description: '纯前端、用户数据驱动的革新性车险经营分析仪表盘',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className={inter.variable} suppressHydrationWarning>
      <body className="font-sans antialiased">
        <DashboardProvider>
            {children}
        </DashboardProvider>
        <Toaster />
      </body>
    </html>
  );
}
