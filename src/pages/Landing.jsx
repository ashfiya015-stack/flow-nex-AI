import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button, StatusBadge } from '../components/UI';
import { trafficApi } from '../services/api';
import { TRAFFIC_ROADS, JUNCTIONS } from '../data/mockData';

const CAPABILITIES = [
  {
    code: '01',
    title: 'Live corridor monitoring',
    description: 'Track speeds, congestion scores, vehicle counts, and active incidents across 18 monitored road segments.',
    path: '/live-traffic',
  },
  {
    code: '02',
    title: 'Short-term congestion forecast',
    description: 'Estimate road load 5, 10, 15, and 30 minutes ahead to spot spillbacks before intersections lock up.',
    path: '/prediction',
  },
  {
    code: '03',
    title: 'Junction signal diagnostics',
    description: 'Compare inflow against outflow, inspect queue lengths, and review recommended phase timing offsets.',
    path: '/junction-iq',
  },
  {
    code: '04',
    title: 'Alternative routing',
    description: 'Compare A* and Dijkstra corridors by travel time, distance, congestion score, and estimated emissions.',
    path: '/route-shield',
  },
  {
    code: '05',
    title: 'Incident digital twin',
    description: 'Test normal, heavy, accident, and road-closure scenarios before applying changes on the live grid.',
    path: '/digital-twin',
  },
  {
    code: '06',
    title: 'Emissions and reports',
    description: 'Estimate fuel burn, idle minutes, and CO2 output per corridor with print-ready summary tables.',
    path: '/ecoflow',
  },
];

export default function Landing({ onSelectMode }) {
  const [roads, setRoads] = useState(TRAFFIC_ROADS);
  const [junctionCount, setJunctionCount] = useState(JUNCTIONS.length);
  const [apiConnected, setApiConnected] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const [roadRes, jncRes] = await Promise.all([
        trafficApi.getLiveRoads(),
        trafficApi.getJunctions(),
      ]);
      if (!active) return;
      if (Array.isArray(roadRes.data) && roadRes.data.length) setRoads(roadRes.data);
      if (Array.isArray(jncRes.data) && jncRes.data.length) setJunctionCount(jncRes.data.length);
      setApiConnected(roadRes.source === 'api');
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const topCorridors = [...roads]
    .sort((a, b) => b.congestionScore - a.congestionScore)
    .slice(0, 5);

  const avgSpeed = roads.length
    ? (roads.reduce((sum, r) => sum + Number(r.avgSpeed || 0), 0) / roads.length).toFixed(1)
    : '0.0';
  const totalVehicles = roads.reduce((sum, r) => sum + Number(r.vehicleCount || 0), 0);

  return (
    <div>
      {/* Hero — Asymmetric Split */}
      <section className="max-w-[1200px] mx-auto px-6 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 space-y-6"
          >
            <h1 className="text-[36px] sm:text-[48px] lg:text-[56px] leading-[1.06] tracking-[-0.03em] font-medium text-[#EDEDED]">
              Monitor city corridors before jams cascade
            </h1>
            <p className="text-[17px] leading-[1.6] text-[#A1A1A6] max-w-[34rem]">
              FlowNex AI brings live traffic monitoring, AI/ML congestion forecasting, Dijkstra &amp; A* route optimization, and incident simulation into one clear, easy-to-use window application.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link to="/dashboard" onClick={() => onSelectMode && onSelectMode('manager')}>
                <Button variant="primary" size="lg" icon={ArrowRight}>
                  Traffic Manager Mode
                </Button>
              </Link>
              <Link to="/route-shield" onClick={() => onSelectMode && onSelectMode('user')}>
                <Button variant="secondary" size="lg">
                  User Mode (Routes &amp; Map)
                </Button>
              </Link>
            </div>
          </motion.div>

          {/* Product Preview Moment */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <div className="rounded-2xl bg-[#19191B] border border-[#EDEDED]/[0.08] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#EDEDED]/[0.08] flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-[#A1A1A6]">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      apiConnected ? 'bg-[#4CC38A]' : 'bg-[#85858B]'
                    }`}
                  />
                  <span className="font-medium text-[#EDEDED]">
                    {apiConnected ? 'Live Network Active' : 'Local Grid Active'}
                  </span>
                </div>
                <span className="text-xs text-[#85858B] font-mono tabular-nums">
                  {roads.length} corridors · {junctionCount} nodes
                </span>
              </div>

              <div className="grid grid-cols-3 divide-x divide-[#EDEDED]/[0.08] border-b border-[#EDEDED]/[0.08] bg-[#141415]/50">
                <div className="p-4">
                  <p className="text-xs text-[#85858B]">Vehicles</p>
                  <p className="text-xl font-medium text-[#EDEDED] font-mono tabular-nums mt-1">
                    {totalVehicles.toLocaleString()}
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-xs text-[#85858B]">Avg speed</p>
                  <p className="text-xl font-medium text-[#EDEDED] font-mono tabular-nums mt-1">
                    {avgSpeed} <span className="text-xs text-[#85858B] font-sans">km/h</span>
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-xs text-[#85858B]">Peak load</p>
                  <p className="text-xl font-medium text-[#22D3EE] font-mono tabular-nums mt-1">
                    {topCorridors[0] ? Math.round(topCorridors[0].congestionScore) : 0}%
                  </p>
                </div>
              </div>

              <div className="divide-y divide-[#EDEDED]/[0.06]">
                {topCorridors.map((road) => (
                  <div
                    key={road.id}
                    className="px-5 py-3 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-[#85858B] shrink-0">
                          {road.code}
                        </span>
                        <span className="text-sm text-[#EDEDED] truncate">
                          {road.name}
                        </span>
                      </div>
                      <p className="text-xs text-[#85858B] mt-0.5 font-mono tabular-nums">
                        {Math.round(road.avgSpeed)} km/h · {Math.round(road.congestionScore)}% load
                      </p>
                    </div>
                    <StatusBadge status={road.status} className="shrink-0" />
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section className="border-t border-[#EDEDED]/[0.08]">
        <div className="max-w-[1200px] mx-auto px-6 py-20">
          <div className="max-w-xl mb-12">
            <h2 className="text-[28px] sm:text-[32px] leading-[1.15] font-medium text-[#EDEDED]">
              Six live intelligence modules
            </h2>
            <p className="text-sm text-[#A1A1A6] mt-2 leading-relaxed">
              Every window stays synchronized with real-time traffic metrics, AI/ML forecasts, and route optimization.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
            {CAPABILITIES.map((item) => (
              <Link
                key={item.code}
                to={item.path}
                className="group block border-t border-[#EDEDED]/[0.08] pt-5 hover:border-[#EDEDED]/25 transition-colors"
              >
                <span className="font-mono text-xs text-[#85858B] tabular-nums">
                  {item.code}
                </span>
                <h3 className="text-base font-medium text-[#EDEDED] mt-2 group-hover:text-[#22D3EE] transition-colors">
                  {item.title}
                </h3>
                <p className="text-sm text-[#A1A1A6] mt-2 leading-relaxed">
                  {item.description}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Quick Start Band */}
      <section className="border-t border-[#EDEDED]/[0.08] bg-[#0F0F10]">
        <div className="max-w-[1200px] mx-auto px-6 py-16 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-medium text-[#EDEDED]">
              Start with the live application
            </h2>
            <p className="text-sm text-[#A1A1A6] mt-1">
              Explore project overview in About, real scenarios in Uses, or step-by-step tips in the User Guide.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/uses">
              <Button variant="secondary" size="md">
                View Uses
              </Button>
            </Link>
            <Link to="/about">
              <Button variant="secondary" size="md">
                About FlowNex AI
              </Button>
            </Link>
            <Link to="/dashboard">
              <Button variant="primary" size="md">
                Open Live App
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
