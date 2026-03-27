import type { ReactNode } from 'react';
import { Topbar } from './Topbar.js';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-smat-bg">
      <Topbar />
      <div className="pt-[54px] min-h-screen flex">
        {children}
      </div>
    </div>
  );
}
