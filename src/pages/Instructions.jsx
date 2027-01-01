import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/UI';

const USAGE_STEPS = [
  {
    step: '1',
    title: 'Open the live traffic window',
    detail: 'Click "Open Live App" from the top navigation bar to view the live city overview. The connection badge at the top confirms real-time telemetry is active.',
  },
  {
    step: '2',
    title: 'Choose a time window and inspect alerts',
    detail: 'Switch between 1 Hour, 6 Hours, 24 Hours, and 7 Days on the Overview window to update citywide metrics, or click Refresh for the latest snapshot.',
  },
  {
    step: '3',
    title: 'Check live roads, bottlenecks, and cameras',
    detail: 'Open Live Traffic to filter roads by Smooth, Moderate, Heavy, or Severe status, click any road for speed and vehicle counts, and review bottlenecks near malls, schools, and shops.',
  },
  {
    step: '4',
    title: 'Find optimal routes with A* and Dijkstra',
    detail: 'Open RouteShield, choose your Origin and Destination junctions, and click Optimize Route to compare the Cyan (A*) and Purple (Dijkstra) paths directly on the map.',
  },
  {
    step: '5',
    title: 'Forecast, simulate scenarios, and print reports',
    detail: 'Review 5 to 30-minute forecasts in Predictions, test road closures or accidents in Digital Twin, check emissions in EcoFlow, and print clean summaries from Reports.',
  },
];

const APP_WINDOWS = [
  { name: 'Overview', purpose: 'Citywide KPIs, live traffic map, alerts, and key trends' },
  { name: 'Live Traffic', purpose: 'Interactive road status, bottlenecks, and camera vehicle counts' },
  { name: 'Traffic Prediction', purpose: 'AI/ML short-term congestion forecasts and high-risk corridors' },
  { name: 'JunctionIQ', purpose: 'Intersection queue times, inflow/outflow balance, and signal timing' },
  { name: 'RouteShield', purpose: 'A* and Dijkstra route optimization on the live city map' },
  { name: 'Digital Twin', purpose: 'Interactive traffic stress-testing for accidents and closures' },
  { name: 'EcoFlow', purpose: 'Estimated fuel consumption, idle minutes, and CO2 emissions' },
  { name: 'Reports', purpose: 'Before-and-after benchmarks, observations, and printable reports' },
];

export default function Instructions() {
  return (
    <div className="max-w-[960px] mx-auto px-6 py-16 space-y-14">
      <section className="space-y-4">
        <p className="text-xs font-medium uppercase tracking-wider text-[#22D3EE]">User Guide</p>
        <h1 className="text-[32px] sm:text-[42px] leading-[1.12] font-medium text-[#EDEDED]">
          How to use FlowNex AI
        </h1>
        <p className="text-base leading-[1.65] text-[#A1A1A6] max-w-2xl">
          A quick, step-by-step guide to monitoring live traffic, inspecting bottlenecks, and planning optimal routes across the city.
        </p>
      </section>

      <section className="space-y-5">
        <h2 className="text-xl font-medium text-[#EDEDED]">Getting started in 5 steps</h2>
        <div className="divide-y divide-[#EDEDED]/[0.08] rounded-xl border border-[#EDEDED]/[0.08] overflow-hidden">
          {USAGE_STEPS.map((item) => (
            <div key={item.step} className="p-5 bg-[#19191B] flex gap-4">
              <span className="font-mono text-xs text-[#22D3EE] tabular-nums w-6 shrink-0 pt-0.5">
                0{item.step}
              </span>
              <div className="space-y-1">
                <h3 className="text-sm font-medium text-[#EDEDED]">{item.title}</h3>
                <p className="text-sm text-[#A1A1A6] leading-relaxed">{item.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="text-xl font-medium text-[#EDEDED]">Application windows</h2>
        <div className="rounded-xl border border-[#EDEDED]/[0.08] overflow-hidden divide-y divide-[#EDEDED]/[0.08]">
          {APP_WINDOWS.map((win) => (
            <div
              key={win.name}
              className="px-5 py-3.5 bg-[#19191B] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <span className="text-sm font-medium text-[#EDEDED]">{win.name}</span>
              <span className="text-xs text-[#A1A1A6]">{win.purpose}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl bg-[#19191B] border border-[#EDEDED]/[0.08] p-5 space-y-2">
        <h3 className="text-sm font-medium text-[#EDEDED]">Tip: Switching Map Views &amp; Printing Reports</h3>
        <p className="text-xs text-[#A1A1A6] leading-relaxed">
          Use the <strong>Street Map / Dark Map</strong> toggle at the top of any map to choose the clearest view for your screen. On the Reports window, click <strong>Print Report</strong> or press{' '}
          <kbd className="px-1.5 py-0.5 rounded bg-[#232325] border border-[#EDEDED]/[0.12] font-mono text-[11px] text-[#EDEDED]">
            Ctrl
          </kbd>{' '}
          +{' '}
          <kbd className="px-1.5 py-0.5 rounded bg-[#232325] border border-[#EDEDED]/[0.12] font-mono text-[11px] text-[#EDEDED]">
            P
          </kbd>{' '}
          for a clean print-ready layout.
        </p>
      </section>

      <section className="pt-4 border-t border-[#EDEDED]/[0.08] flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-[#A1A1A6]">
          Ready to open the live traffic application?
        </p>
        <Link to="/dashboard">
          <Button variant="primary" size="md">
            Open Live App
          </Button>
        </Link>
      </section>
    </div>
  );
}
