import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/UI';

const USE_CASES = [
  {
    number: '01',
    audience: 'Traffic control operators',
    title: 'Spot bottlenecks and respond early',
    description: 'Watch live corridor load, filter by severe congestion, and inspect active incident alerts alongside camera counts to prioritize clearance teams.',
    module: 'Live traffic',
    path: '/live-traffic',
  },
  {
    number: '02',
    audience: 'Signal timing engineers',
    title: 'Tune intersection green phases',
    description: 'Review inflow-to-outflow imbalance, queue lengths, and recommended cycle offsets at high-delay nodes like Silk Board and Marathahalli.',
    module: 'JunctionIQ',
    path: '/junction-iq',
  },
  {
    number: '03',
    audience: 'Commuters and fleet dispatch',
    title: 'Choose lower-delay routes',
    description: 'Compare A* and Dijkstra paths between metro hubs by travel time, distance, congestion score, and estimated CO2 before departing.',
    module: 'RouteShield',
    path: '/route-shield',
  },
  {
    number: '04',
    audience: 'Urban planners',
    title: 'Rehearse incidents before they happen',
    description: 'Run normal, heavy, accident, road-closure, and network-congestion scenarios in the digital twin to measure downstream cascade effects.',
    module: 'Digital twin',
    path: '/digital-twin',
  },
  {
    number: '05',
    audience: 'Sustainability analysts',
    title: 'Measure idling and emission hotspots',
    description: 'Quantify estimated fuel use, idle minutes, and CO2 output per corridor to target reductions where stop-and-go queues waste the most energy.',
    module: 'EcoFlow',
    path: '/ecoflow',
  },
  {
    number: '06',
    audience: 'Municipal reporting teams',
    title: 'Export before-and-after summaries',
    description: 'Document observed problems, recommended actions, and expected outcomes in a filterable, print-friendly report layout.',
    module: 'Reports',
    path: '/reports',
  },
];

export default function Uses() {
  return (
    <div className="max-w-[1100px] mx-auto px-6 py-16 space-y-14">
      <section className="max-w-2xl space-y-4">
        <p className="font-mono text-xs text-[#85858B]">Uses</p>
        <h1 className="text-[32px] sm:text-[42px] leading-[1.12] font-medium text-[#EDEDED]">
          Where FlowNex AI fits in daily operations
        </h1>
        <p className="text-base leading-[1.65] text-[#A1A1A6]">
          Each module addresses one practical workflow, from real-time monitoring to post-incident reporting.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {USE_CASES.map((item) => (
          <div
            key={item.number}
            className="rounded-xl bg-[#19191B] border border-[#EDEDED]/[0.08] p-6 flex flex-col justify-between gap-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-[#85858B]">
                <span className="font-mono tabular-nums">{item.number}</span>
                <span>{item.audience}</span>
              </div>
              <h2 className="text-lg font-medium text-[#EDEDED] mt-3">
                {item.title}
              </h2>
              <p className="text-sm text-[#A1A1A6] mt-2 leading-relaxed">
                {item.description}
              </p>
            </div>

            <div className="pt-4 border-t border-[#EDEDED]/[0.06] flex items-center justify-between">
              <span className="text-xs text-[#85858B]">Module: {item.module}</span>
              <Link
                to={item.path}
                className="text-xs font-medium text-[#EDEDED] hover:text-[#22D3EE] transition-colors"
              >
                Open {item.module}
              </Link>
            </div>
          </div>
        ))}
      </section>

      <section className="pt-4 border-t border-[#EDEDED]/[0.08] flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-[#A1A1A6]">
          Follow the user guide to explore every FlowNex AI window.
        </p>
        <Link to="/instructions">
          <Button variant="primary" size="md">
            Read User Guide
          </Button>
        </Link>
      </section>
    </div>
  );
}
