import type { ReactNode } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export interface NavItem {
  id: string;
  icon: string;
  label: string;
  path: string;
  badge?: number;
}

interface SidebarProps {
  title: string;
  subtitle?: string;
  markText: string;
  markClass: string;
  navItems: NavItem[];
  activeClass: string;
}

export function Sidebar({ title, subtitle, markText, markClass, navItems, activeClass }: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <aside className="w-[230px] bg-white border-r border-smat-border flex-shrink-0 sticky top-[54px] h-[calc(100vh-54px)] overflow-y-auto p-5 scrollbar-hide">
      {/* Logo */}
      <div className="flex items-center gap-2 px-2 mb-5">
        <div className={`w-8 h-8 rounded-[9px] flex items-center justify-center text-[12px] font-extrabold font-display ${markClass}`}>
          {markText}
        </div>
        <div>
          <p className="font-display text-[13px] font-bold text-smat-text leading-none">{title}</p>
          {subtitle && <p className="text-[10px] text-smat-text3">{subtitle}</p>}
        </div>
      </div>

      {/* Nav items */}
      <nav className="space-y-0.5">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-[12px] font-semibold transition-all ${
                isActive ? activeClass : 'text-smat-text2 hover:bg-smat-bg hover:text-smat-text'
              }`}
            >
              <span className="text-[15px] w-5 text-center">{item.icon}</span>
              <span className="flex-1 text-left">{item.label}</span>
              {item.badge != null && item.badge > 0 && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-smat-red text-white">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
