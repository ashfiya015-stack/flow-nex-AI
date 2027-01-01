import React, { useMemo, useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  Bell,
  Clock,
  Wifi,
  WifiOff,
  Server,
  ExternalLink,
  ChevronRight,
  Shield,
  User,
} from 'lucide-react';
import { NAV_ITEMS } from './Sidebar';
import { useSimulatedClock } from '../hooks/useSimulatedClock';
import {
  TRAFFIC_ROADS,
  JUNCTIONS,
  TRAFFIC_EVENTS,
  STREAM_PIPELINE_PREVIEW,
} from '../data/mockData';
import { Modal, StatusBadge } from './UI';
import AlertCard from './AlertCard';

export default function Navbar({
  onOpenMobileMenu,
  globalSearch,
  onGlobalSearchChange,
  wsStatus = 'DISCONNECTED',
  roads = TRAFFIC_ROADS,
  junctions = JUNCTIONS,
  events = TRAFFIC_EVENTS,
  appMode = 'manager',
  onChangeAppMode,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { formattedTime } = useSimulatedClock();

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [pipelineModalOpen, setPipelineModalOpen] = useState(false);

  const notifRef = useRef(null);
  const searchRef = useRef(null);

  const currentNav =
    NAV_ITEMS.find((item) => item.path === location.pathname) || NAV_ITEMS[0];

  const isConnected = wsStatus === 'CONNECTED';

  useEffect(() => {
    function handleOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotificationsOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    const roadHits = roads.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        r.zone.toLowerCase().includes(q)
    ).map((r) => ({
      id: r.id,
      title: r.name,
      sub: `${r.code} · ${r.status} (${r.avgSpeed} km/h)`,
      route: '/live-traffic',
      kind: 'Corridor',
    }));

    const jncHits = junctions.filter(
      (j) =>
        j.name.toLowerCase().includes(q) ||
        j.code.toLowerCase().includes(q) ||
        j.zone.toLowerCase().includes(q)
    ).map((j) => ({
      id: j.id,
      title: j.name,
      sub: `${j.code} · ${j.avgWaitSec}s wait`,
      route: '/junction-iq',
      kind: 'Junction',
    }));

    const pageHits = NAV_ITEMS.filter(
      (n) => n.roles.includes(appMode) && n.label.toLowerCase().includes(q)
    ).map((n) => ({
      id: n.path,
      title: n.label,
      sub: 'Open window',
      route: n.path,
      kind: 'Window',
    }));

    return [...pageHits, ...roadHits, ...jncHits].slice(0, 6);
  }, [globalSearch, roads, junctions, appMode]);

  return (
    <>
      <header className="sticky top-0 z-20 h-14 bg-[#141415]/95 backdrop-blur-sm border-b border-[#EDEDED]/[0.08] px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 rounded-lg bg-[#19191B] border border-[#EDEDED]/[0.08] text-[#EDEDED] cursor-pointer"
            aria-label="Open menu"
          >
            <Menu className="w-4 h-4" strokeWidth={1.5} />
          </button>

          <div className="flex items-center gap-1.5 text-sm min-w-0">
            <span className="text-[#85858B] hidden sm:inline">FlowNex App</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#85858B] hidden sm:inline" strokeWidth={1.5} />
            <span className="font-medium text-[#EDEDED] truncate">
              {currentNav.label}
            </span>
          </div>
        </div>

        <div ref={searchRef} className="relative hidden md:block flex-1 max-w-sm">
          <Search
            className="w-4 h-4 text-[#85858B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={globalSearch}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => onGlobalSearchChange(e.target.value)}
            placeholder="Search"
            className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#19191B] border border-[#EDEDED]/[0.08] text-xs text-[#EDEDED] placeholder-[#85858B] focus:outline-none focus:border-[#EDEDED]/20 transition-colors"
          />

          {searchFocused && globalSearch.trim().length > 0 && (
            <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-[#19191B] border border-[#EDEDED]/[0.1] shadow-[0_12px_32px_rgba(0,0,0,0.45)] overflow-hidden z-40">
              {searchResults.length > 0 ? (
                <div className="divide-y divide-[#EDEDED]/[0.06]">
                  {searchResults.map((hit) => (
                    <button
                      key={hit.id}
                      onClick={() => {
                        navigate(hit.route);
                        setSearchFocused(false);
                      }}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-[#232325] flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#EDEDED] truncate">
                          {hit.title}
                        </p>
                        <p className="text-[11px] text-[#85858B] truncate">{hit.sub}</p>
                      </div>
                      <span className="font-mono text-[11px] text-[#85858B] shrink-0">
                        {hit.kind}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-4 text-xs text-[#85858B] text-center">
                  No matches for &ldquo;{globalSearch}&rdquo;
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Traffic Manager / User Mode Switch */}
          <div
            className="hidden sm:inline-flex items-center rounded-lg bg-[#19191B] border border-[#EDEDED]/[0.08] p-0.5"
            role="group"
            aria-label="Application mode"
          >
            <button
              onClick={() => onChangeAppMode && onChangeAppMode('manager')}
              className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                appMode === 'manager'
                  ? 'bg-[#22D3EE] text-[#0F0F10]'
                  : 'text-[#A1A1A6] hover:text-[#EDEDED]'
              }`}
              title="Full operations access for Traffic Managers"
            >
              <Shield className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Traffic Manager</span>
            </button>
            <button
              onClick={() => onChangeAppMode && onChangeAppMode('user')}
              className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                appMode === 'user'
                  ? 'bg-[#22D3EE] text-[#0F0F10]'
                  : 'text-[#A1A1A6] hover:text-[#EDEDED]'
              }`}
              title="Simple commuter and route view for everyday users"
            >
              <User className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>User Mode</span>
            </button>
          </div>

          <button
            onClick={() => setPipelineModalOpen(true)}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-[#19191B] border border-[#EDEDED]/[0.08] text-xs text-[#A1A1A6] hover:text-[#EDEDED] transition-colors cursor-pointer"
            title="Backend connection status"
          >
            {isConnected ? (
              <Wifi className="w-3.5 h-3.5 text-[#4CC38A]" strokeWidth={1.5} />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-[#E5A93C]" strokeWidth={1.5} />
            )}
            <span className="hidden sm:inline font-medium text-[11px]">
              {isConnected ? 'Live' : 'Standby'}
            </span>
          </button>

          <div className="hidden md:flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-[#19191B] border border-[#EDEDED]/[0.08] text-xs text-[#A1A1A6]">
            <Clock className="w-3.5 h-3.5 text-[#85858B]" strokeWidth={1.5} />
            <span className="font-mono tabular-nums">{formattedTime}</span>
          </div>

          <div ref={notifRef} className="relative">
            <button
              onClick={() => setNotificationsOpen((v) => !v)}
              className="relative h-8 w-8 rounded-lg bg-[#19191B] border border-[#EDEDED]/[0.08] text-[#A1A1A6] hover:text-[#EDEDED] flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Alerts"
            >
              <Bell className="w-4 h-4" strokeWidth={1.5} />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E5484D]" />
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 mt-1.5 w-80 rounded-xl bg-[#19191B] border border-[#EDEDED]/[0.1] shadow-[0_12px_32px_rgba(0,0,0,0.45)] p-4 z-50">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-medium text-[#EDEDED]">Alerts</h4>
                  <StatusBadge status="Simulated">Feed</StatusBadge>
                </div>
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {events.slice(0, 4).map((evt) => (
                    <AlertCard
                      key={evt.id}
                      event={evt}
                      compact
                      onSelect={() => {
                        setNotificationsOpen(false);
                        navigate('/live-traffic');
                      }}
                    />
                  ))}
                </div>
                <button
                  onClick={() => {
                    setNotificationsOpen(false);
                    navigate('/live-traffic');
                  }}
                  className="mt-3 w-full h-8 rounded-lg bg-[#232325] hover:bg-[#2C2C2F] text-xs font-medium text-[#EDEDED] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  Open live traffic
                  <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <Modal
        isOpen={pipelineModalOpen}
        onClose={() => setPipelineModalOpen(false)}
        title="Live System Status"
        subtitle={
          isConnected
            ? 'All traffic monitoring, AI/ML forecasting, and route optimization services are live.'
            : 'Running in local standby mode.'
        }
      >
        <div className="space-y-3">
          <div className="p-3 rounded-lg bg-[#232325] border border-[#EDEDED]/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Server className="w-4 h-4 text-[#A1A1A6]" strokeWidth={1.5} />
              <div>
                <p className="text-xs font-medium text-[#EDEDED]">Live Traffic Engine</p>
                <p className="text-[11px] text-[#85858B]">
                  Real-time corridor &amp; database synchronization
                </p>
              </div>
            </div>
            <StatusBadge status={isConnected ? 'Optimal' : 'Moderate'}>
              {isConnected ? 'Live' : 'Standby'}
            </StatusBadge>
          </div>

          <div className="space-y-1.5 pt-1">
            {[
              { name: 'AI/ML Congestion Forecasting', desc: '5 to 30-minute regression & anomaly trends', status: isConnected ? 'Active' : 'Standby' },
              { name: 'Dijkstra & A* Route Engine', desc: 'Shortest-distance & low-congestion pathfinding', status: isConnected ? 'Active' : 'Standby' },
              { name: 'Live Telemetry Stream', desc: 'Continuous speed & vehicle position updates', status: isConnected ? 'Streaming' : 'Standby' },
            ].map((item) => (
              <div
                key={item.name}
                className="px-3 py-2.5 rounded-lg bg-[#141415] border border-[#EDEDED]/[0.06] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#EDEDED]">{item.name}</p>
                  <p className="text-[11px] text-[#85858B] truncate">{item.desc}</p>
                </div>
                <span className="text-[11px] font-medium text-[#22D3EE] shrink-0">
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </>
  );
}
