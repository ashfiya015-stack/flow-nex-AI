import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Radio,
  TrendingUp,
  GitFork,
  Route,
  Cpu,
  Leaf,
  FileBarChart2,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  X,
} from 'lucide-react';
import { Tooltip, FlowNexLogo } from './UI';

export const NAV_ITEMS = [
  { label: 'Overview', path: '/dashboard', icon: LayoutDashboard, meta: null, roles: ['manager', 'user'] },
  { label: 'Live traffic', path: '/live-traffic', icon: Radio, meta: 'Live', roles: ['manager', 'user'] },
  { label: 'RouteShield', path: '/route-shield', icon: Route, meta: null, roles: ['manager', 'user'] },
  { label: 'Predictions', path: '/prediction', icon: TrendingUp, meta: null, roles: ['manager', 'user'] },
  { label: 'JunctionIQ', path: '/junction-iq', icon: GitFork, meta: '4', roles: ['manager'] },
  { label: 'Digital twin', path: '/digital-twin', icon: Cpu, meta: null, roles: ['manager'] },
  { label: 'EcoFlow', path: '/ecoflow', icon: Leaf, meta: null, roles: ['manager'] },
  { label: 'Reports', path: '/reports', icon: FileBarChart2, meta: null, roles: ['manager'] },
];

const SITE_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'About', path: '/about' },
  { label: 'Uses', path: '/uses' },
  { label: 'User Guide', path: '/instructions' },
];

function BrandLogo({ collapsed }) {
  return (
    <Link to="/" className="flex items-center gap-2.5 min-w-0">
      <FlowNexLogo className="w-7 h-7 shrink-0" />
      {!collapsed && (
        <span className="text-sm font-semibold tracking-tight text-[#EDEDED] truncate">
          FlowNex AI
        </span>
      )}
    </Link>
  );
}

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  appMode = 'manager',
  onChangeAppMode,
}) {
  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(appMode));

  const renderLinks = (isCollapsed) => (
    <nav className="flex-1 px-3 py-4 overflow-y-auto" aria-label="Dashboard navigation">
      {!isCollapsed && (
        <div className="px-2 pb-2 flex items-center justify-between text-xs text-[#85858B]">
          <span>{appMode === 'manager' ? 'Manager Windows' : 'Traveler Windows'}</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#232325] text-[#22D3EE]">
            {appMode === 'manager' ? 'Admin' : 'User'}
          </span>
        </div>
      )}
      <div className="space-y-1">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const linkEl = (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `group flex items-center h-9 ${
                  isCollapsed ? 'justify-center px-2' : 'justify-between px-2.5'
                } rounded-lg text-sm transition-colors duration-150 ${
                  isActive
                    ? 'bg-[#232325] text-[#EDEDED] font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                    : 'text-[#A1A1A6] hover:text-[#EDEDED] hover:bg-[#19191B]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      strokeWidth={1.5}
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#22D3EE]' : 'text-[#85858B] group-hover:text-[#A1A1A6]'
                      }`}
                    />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </div>
                  {!isCollapsed && item.meta && (
                    <span className="font-mono text-[11px] text-[#85858B] tabular-nums">
                      {item.meta}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );

          return isCollapsed ? (
            <Tooltip key={item.path} text={item.label}>
              {linkEl}
            </Tooltip>
          ) : (
            linkEl
          );
        })}
      </div>

      {!isCollapsed && (
        <div className="mt-6 pt-4 border-t border-[#EDEDED]/[0.08]">
          <div className="px-2 pb-2 text-xs text-[#85858B]">Website</div>
          <div className="space-y-1">
            {SITE_LINKS.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={onCloseMobile}
                className="flex items-center h-8 px-2.5 rounded-lg text-xs text-[#A1A1A6] hover:text-[#EDEDED] hover:bg-[#19191B] transition-colors duration-150"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </nav>
  );

  return (
    <>
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-[#0F0F10] border-r border-[#EDEDED]/[0.08] transition-[width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sticky top-0 h-screen z-30 ${
          collapsed ? 'w-[64px]' : 'w-[240px]'
        }`}
      >
        <div className="h-14 px-4 flex items-center justify-between border-b border-[#EDEDED]/[0.08]">
          <BrandLogo collapsed={collapsed} />
          <button
            onClick={onToggleCollapse}
            className="p-1.5 rounded-md text-[#85858B] hover:text-[#EDEDED] hover:bg-[#232325] transition-colors cursor-pointer"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
            )}
          </button>
        </div>

        {renderLinks(collapsed)}

        <div className="p-3 border-t border-[#EDEDED]/[0.08]">
          <Link
            to="/"
            className={`flex items-center h-8 ${
              collapsed ? 'justify-center px-1' : 'gap-2 px-2.5'
            } rounded-lg text-xs text-[#85858B] hover:text-[#EDEDED] hover:bg-[#19191B] transition-colors`}
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
            {!collapsed && <span>Back to home</span>}
          </Link>
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-64 max-w-[85vw] h-full bg-[#0F0F10] border-r border-[#EDEDED]/[0.08] flex flex-col">
            <div className="h-14 px-4 flex items-center justify-between border-b border-[#EDEDED]/[0.08]">
              <BrandLogo collapsed={false} />
              <button
                onClick={onCloseMobile}
                className="p-1.5 rounded-md text-[#85858B] hover:text-[#EDEDED] hover:bg-[#232325] cursor-pointer"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
            <div className="p-3 border-b border-[#EDEDED]/[0.08] flex gap-1.5">
              <button
                onClick={() => onChangeAppMode && onChangeAppMode('manager')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  appMode === 'manager'
                    ? 'bg-[#22D3EE] text-[#0F0F10]'
                    : 'bg-[#19191B] text-[#A1A1A6]'
                }`}
              >
                Traffic Manager
              </button>
              <button
                onClick={() => onChangeAppMode && onChangeAppMode('user')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  appMode === 'user'
                    ? 'bg-[#22D3EE] text-[#0F0F10]'
                    : 'bg-[#19191B] text-[#A1A1A6]'
                }`}
              >
                User Mode
              </button>
            </div>
            {renderLinks(false)}
          </aside>
        </div>
      )}
    </>
  );
}
