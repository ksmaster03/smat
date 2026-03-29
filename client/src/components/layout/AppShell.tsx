import type { ReactNode } from 'react';
import { Topbar } from './Topbar.js';
import { useUiStore } from '../../stores/ui.js';

export function AppShell({ children }: { children: ReactNode }) {
  const sidebarOpen  = useUiStore((s) => s.sidebarOpen);
  const closeSidebar = useUiStore((s) => s.closeSidebar);

  return (
    <div className="min-h-screen bg-smat-bg">
      <Topbar />
      {/* Mobile backdrop — closes sidebar on tap outside */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={closeSidebar}
        />
      )}
      <div className="pt-[54px] min-h-screen flex">
        {children}
      </div>
    </div>
  );
}
