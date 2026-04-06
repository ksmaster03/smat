import { useNavigate, useLocation } from 'react-router-dom';
import { useUiStore } from '../../stores/ui.js';
import { Icon } from '../ui/Icon.js';

export interface NavItem {
  id: string;
  icon: string;      // Material Symbol name e.g. "notifications"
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
  const navigate     = useNavigate();
  const location     = useLocation();
  const sidebarOpen  = useUiStore((s) => s.sidebarOpen);
  const closeSidebar = useUiStore((s) => s.closeSidebar);

  const handleNav = (path: string) => {
    navigate(path);
    closeSidebar();
  };

  return (
    <aside className={`
      fixed md:sticky top-[54px] left-0 z-50 md:z-auto
      w-[260px] md:w-[230px] bg-white border-r border-smat-border flex-shrink-0
      h-[calc(100vh-54px)] overflow-y-auto p-4 scrollbar-hide
      transition-transform duration-300 ease-in-out
      ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
    `}>
      {/* Module identity */}
      <div className="flex items-center gap-2.5 px-2 mb-5">
        <div className={`w-8 h-8 rounded-[9px] flex items-center justify-center text-[12px] font-extrabold font-display ${markClass}`}>
          {markText}
        </div>
        <div>
          <p className="font-display text-[13px] font-bold text-smat-text leading-tight">{title}</p>
          {subtitle && <p className="text-[10px] text-smat-text3 leading-tight">{subtitle}</p>}
        </div>
      </div>

      {/* Nav items */}
      <nav className="space-y-0.5">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
          return (
            <button
              key={item.id}
              onClick={() => handleNav(item.path)}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-[13px] font-medium transition-all ${
                isActive ? activeClass : 'text-smat-text2 hover:bg-smat-bg hover:text-smat-text'
              }`}
            >
              <Icon
                name={item.icon}
                size={18}
                fill={isActive ? 1 : 0}
                weight={isActive ? 500 : 400}
                className="flex-shrink-0 w-5"
              />
              <span className="flex-1 text-left leading-tight">{item.label}</span>
              {item.badge != null && item.badge > 0 && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-smat-red text-white min-w-[18px] text-center">
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
