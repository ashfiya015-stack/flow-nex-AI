import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/UI';

const CAPABILITIES = [
  { layer: 'Live Telemetry', summary: 'Continuous corridor speeds, vehicle counts, active incidents, and roadside camera monitoring' },
  { layer: 'AI/ML Forecasting', summary: 'Short-term 5 to 30-minute congestion forecasts and anomaly risk detection' },
  { layer: 'Graph Routing', summary: 'Live Dijkstra shortest-distance and A* congestion-aware route optimization' },
  { layer: 'Digital Twin', summary: 'Interactive scenario testing for peak rush, accidents, and road closures' },
];

const MODULES = [
  { name: 'Overview', route: '/dashboard', summary: 'Citywide KPIs, live traffic map, active alerts, and performance trends' },
  { name: 'Live Traffic', route: '/live-traffic', summary: 'Interactive map, commercial bottlenecks, and camera vehicle counts' },
  { name: 'Traffic Prediction', route: '/prediction', summary: '5 to 30-minute congestion forecasts and cascade impact chains' },
  { name: 'JunctionIQ', route: '/junction-iq', summary: 'Intersection queue waits, inflow/outflow balance, and signal timing' },
  { name: 'RouteShield', route: '/route-shield', summary: 'A* and Dijkstra route comparison directly on the live city map' },
  { name: 'Digital Twin', route: '/digital-twin', summary: 'Test normal, heavy, accident, and road-closure scenarios live' },
  { name: 'EcoFlow', route: '/ecoflow', summary: 'Estimated fuel burn, idle minutes, and CO2 emissions per corridor' },
  { name: 'Reports', route: '/reports', summary: 'Before-and-after comparisons, field observations, and printable summaries' },
];

export default function About() {
  return (
    <div className="max-w-[960px] mx-auto px-6 py-16 space-y-14">
      <section className="space-y-4">
        <p className="text-xs font-medium uppercase tracking-wider text-[#22D3EE]">About FlowNex AI</p>
        <h1 className="text-[32px] sm:text-[42px] leading-[1.12] font-medium text-[#EDEDED]">
          Built to make urban traffic intelligence clear and actionable
        </h1>
        <p className="text-base leading-[1.7] text-[#A1A1A6] max-w-2xl">
          FlowNex AI is a live urban traffic intelligence application created by Route Rebels. It unifies real-time road monitoring, AI/ML congestion forecasting, intersection signal diagnostics, Dijkstra and A* route optimization, and environmental impact tracking into one clear interface.
        </p>
      </section>

      <section className="space-y-5">
        <h2 className="text-xl font-medium text-[#EDEDED]">Core intelligence engines</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {CAPABILITIES.map((row) => (
            <div
              key={row.layer}
              className="rounded-xl border border-[#EDEDED]/[0.08] p-5 bg-[#19191B] space-y-1.5"
            >
              <h3 className="text-sm font-medium text-[#EDEDED]">{row.layer}</h3>
              <p className="text-xs text-[#A1A1A6] leading-relaxed">{row.summary}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="text-xl font-medium text-[#EDEDED]">Application modules</h2>
        <div className="rounded-xl border border-[#EDEDED]/[0.08] overflow-hidden divide-y divide-[#EDEDED]/[0.08]">
          {MODULES.map((mod) => (
            <div
              key={mod.route}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-3.5 bg-[#19191B]"
            >
              <div className="min-w-0">
                <Link
                  to={mod.route}
                  className="text-sm font-medium text-[#EDEDED] hover:text-[#22D3EE] transition-colors"
                >
                  {mod.name}
                </Link>
                <p className="text-xs text-[#85858B] mt-0.5">{mod.summary}</p>
              </div>
              <Link
                to={mod.route}
                className="text-xs font-medium text-[#22D3EE] hover:underline shrink-0"
              >
                Open →
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="pt-4 border-t border-[#EDEDED]/[0.08] flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-[#A1A1A6]">
          Ready to explore live city traffic?
        </p>
        <div className="flex gap-3">
          <Link to="/instructions">
            <Button variant="secondary" size="md">
              User Guide
            </Button>
          </Link>
          <Link to="/dashboard">
            <Button variant="primary" size="md">
              Open Live App
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
