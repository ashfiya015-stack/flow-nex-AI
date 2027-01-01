import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Sidebar, { NAV_ITEMS } from '../components/Sidebar';
import Navbar from '../components/Navbar';
import { useWebSocket } from '../hooks/useWebSocket';
import { trafficApi } from '../services/api';
import { TRAFFIC_ROADS, JUNCTIONS, TRAFFIC_EVENTS } from '../data/mockData';

export default function DashboardLayout({
  children,
  globalSearch,
  onGlobalSearchChange,
  appMode = 'manager',
  onChangeAppMode,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roads, setRoads] = useState(TRAFFIC_ROADS);
  const [junctions, setJunctions] = useState(JUNCTIONS);
  const [events, setEvents] = useState(TRAFFIC_EVENTS);

  const { status: wsStatus } = useWebSocket({ enabled: !trafficApi.isDemoMode() });

  const handleModeChange = (nextMode) => {
    if (onChangeAppMode) onChangeAppMode(nextMode);
    if (nextMode === 'user') {
      const currentItem = NAV_ITEMS.find((i) => i.path === location.pathname);
      if (currentItem && !currentItem.roles.includes('user')) {
        navigate('/route-shield');
      }
    }
  };

  useEffect(() => {
    let active = true;
    async function loadNavData() {
      const [roadRes, jncRes, evtRes] = await Promise.all([
        trafficApi.getLiveRoads(),
        trafficApi.getJunctions(),
        trafficApi.getTrafficEvents(),
      ]);
      if (!active) return;
      if (Array.isArray(roadRes.data) && roadRes.data.length) setRoads(roadRes.data);
      if (Array.isArray(jncRes.data) && jncRes.data.length) setJunctions(jncRes.data);
      if (Array.isArray(evtRes.data) && evtRes.data.length) setEvents(evtRes.data);
    }
    loadNavData();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#141415] text-[#EDEDED] flex">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        appMode={appMode}
        onChangeAppMode={handleModeChange}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Navbar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          globalSearch={globalSearch}
          onGlobalSearchChange={onGlobalSearchChange}
          wsStatus={wsStatus}
          roads={roads}
          junctions={junctions}
          events={events}
          appMode={appMode}
          onChangeAppMode={handleModeChange}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1480px] w-full mx-auto">
          {children}
        </main>

        <footer className="border-t border-[#EDEDED]/[0.08] px-4 sm:px-6 py-4 text-xs text-[#85858B] flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>FlowNex AI</span>
          <span>Built by Route Rebels</span>
        </footer>
      </div>
    </div>
  );
}
