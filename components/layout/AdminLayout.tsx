'use client';

import { Toaster } from 'sonner';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

interface AdminLayoutProps {
  children: React.ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <Header />
        <main className="flex-1 p-6 lg:p-8 bg-app-glow">{children}</main>
      </div>
      <Toaster position="top-right" richColors theme="system" />
    </div>
  );
}

