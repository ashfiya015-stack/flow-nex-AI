import React, { useEffect, useMemo, useState } from 'react';
import { Leaf, Fuel, Clock, Gauge, Info, ArrowUpDown, Search } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
} from 'recharts';
import { motion } from 'framer-motion';
import StatCard from '../components/StatCard';
import {
  Card,
  ChartContainer,
  DemoBanner,
  StatusBadge,
} from '../components/UI';
import { trafficApi } from '../services/api';
import {
  ECOFLOW_ASSUMPTIONS,
  ECOFLOW_ROAD_EMISSIONS,
  ECOFLOW_COMPARISON_DATA,
  EMISSIONS_TREND_DATA,
} from '../data/mockData';

const TOOLTIP_STYLE = {
  backgroundColor: '#0D1422',
  border: '1px solid rgba(148,163,184,0.22)',
  borderRadius: '12px',
  color: '#EAF2FF',
  fontSize: '12px',
};

function normalizeEmissionRow(r) {
  const co2KgPerHr = r.co2KgPerHr ?? r.co2KgHr ?? 0;
  const fuelLitersPerHr = r.fuelLitersPerHr ?? r.fuelLitersHr ?? Math.round(co2KgPerHr * 0.43);
  const idleHoursPerHr =
    r.idleHoursPerHr ?? Math.round((r.avgIdleMin ?? (r.congestionScore || 40) * 0.45) * 1.8);
  const avgSpeed =
    r.avgSpeed ?? Math.max(10, Math.round(55 * (1 - (r.congestionScore || 45) / 115)));
  return {
    id: r.id,
    name: r.name || r.road,
    code: r.code,
    status: r.status || 'Moderate',
    avgSpeed,
    co2KgPerHr,
    fuelLitersPerHr,
    idleHoursPerHr,
    potentialSavingsPct: r.potentialSavingsPct ?? r.reductionPotentialPct ?? 12,
  };
}

export default function EcoFlow() {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState('co2KgPerHr');
  const [sortAsc, setSortAsc] = useState(false);
  const [roadEmissions, setRoadEmissions] = useState(() =>
    ECOFLOW_ROAD_EMISSIONS.map(normalizeEmissionRow)
  );
  const [emissionsTrend, setEmissionsTrend] = useState(EMISSIONS_TREND_DATA);
  const [apiConnected, setApiConnected] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const [emRes, anaRes] = await Promise.all([
        trafficApi.getEmissions(),
        trafficApi.getTrafficAnalytics(),
      ]);
      if (!active) return;
      if (Array.isArray(emRes.data) && emRes.data.length) {
        setRoadEmissions(emRes.data.map(normalizeEmissionRow));
      }
      if (Array.isArray(anaRes.data?.emissionsTrend) && anaRes.data.emissionsTrend.length) {
        setEmissionsTrend(anaRes.data.emissionsTrend);
      }
      setApiConnected(emRes.source === 'api');
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const totals = useMemo(() => {
    const co2Kg = roadEmissions.reduce((s, r) => s + r.co2KgPerHr, 0);
    const fuelL = roadEmissions.reduce((s, r) => s + r.fuelLitersPerHr, 0);
    const idleHrs = roadEmissions.reduce((s, r) => s + r.idleHoursPerHr, 0);
    const avgSpd =
      roadEmissions.length > 0
        ? roadEmissions.reduce((s, r) => s + r.avgSpeed, 0) / roadEmissions.length
        : 0;
    return {
      co2TonsHr: (co2Kg / 1000).toFixed(1),
      fuelL: Math.round(fuelL).toLocaleString(),
      idleHrs: Math.round(idleHrs).toLocaleString(),
      avgSpeed: avgSpd.toFixed(1),
    };
  }, [roadEmissions]);

  const filteredRoads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...roadEmissions]
      .filter(
        (r) =>
          !q ||
          r.name.toLowerCase().includes(q) ||
          r.code.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const diff = (a[sortKey] ?? 0) - (b[sortKey] ?? 0);
        return sortAsc ? diff : -diff;
      });
  }, [roadEmissions, searchQuery, sortKey, sortAsc]);

  const toggleSort = (key) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="mb-1">
            <DemoBanner
              label={apiConnected ? 'Live EcoFlow Analytics' : 'Environmental Standby'}
              description={
                apiConnected
                  ? 'Real-time corridor fuel burn & CO2 estimation'
                  : 'Modeled emission & fuel metrics'
              }
            />
          </div>
          <h2 className="text-2xl font-bold text-[#EAF2FF] font-display">
            EcoFlow — Environmental Impact Analytics
          </h2>
          <p className="text-xs sm:text-sm text-[#94A3B8] mt-0.5">
            Track estimated CO2 emissions, idle fuel burn, and projected reductions under adaptive routing.
          </p>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Estimated CO2 Emissions"
          value={totals.co2TonsHr}
          unit="t/hr (Est.)"
          subtitle={`Across ${roadEmissions.length} monitored corridors`}
          trend="-7.4%"
          trendDirection="down"
          comparison="vs static signals"
          status="success"
          icon={Leaf}
        />
        <StatCard
          title="Estimated Fuel Burn"
          value={totals.fuelL}
          unit="L/hr (Est.)"
          subtitle="Includes stop-and-go idle penalty"
          trend="-6.2%"
          trendDirection="down"
          comparison="vs baseline"
          status="info"
          icon={Fuel}
        />
        <StatCard
          title="Estimated Idle Time"
          value={totals.idleHrs}
          unit="veh-hrs/hr"
          subtitle="Simulated queue dwell duration"
          trend="-11.5%"
          trendDirection="down"
          comparison="with green-wave sync"
          status="warning"
          icon={Clock}
        />
        <StatCard
          title="Average Vehicle Speed"
          value={totals.avgSpeed}
          unit="km/h (Est.)"
          subtitle="Optimal eco-cruise band: 40–50 km/h"
          trend="+3.1%"
          trendDirection="up"
          comparison="corridor mean"
          status="info"
          icon={Gauge}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <ChartContainer
            title="Traffic-Related CO2 Emission Trends (Estimated)"
            subtitle="Hourly simulated output vs EcoFlow adaptive signal benchmark"
            badge={<StatusBadge status="Simulated" />}
          >
            <ResponsiveContainer width="100%" height={270}>
              <AreaChart
                data={emissionsTrend}
                margin={{ top: 10, right: 16, left: 10, bottom: 20 }}
              >
                <defs>
                  <linearGradient id="ecoOptGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22C55E" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#22C55E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis
                  dataKey="time"
                  stroke="#94A3B8"
                  fontSize={11}
                  label={{
                    value: 'Time of Day (24h)',
                    position: 'insideBottom',
                    offset: -12,
                    fill: '#94A3B8',
                    fontSize: 10,
                  }}
                />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={11}
                  label={{
                    value: 'CO2 Emissions (tonnes / hr)',
                    angle: -90,
                    position: 'insideLeft',
                    fill: '#94A3B8',
                    fontSize: 10,
                  }}
                />
                <RechartsTooltip contentStyle={TOOLTIP_STYLE} />
                <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: '11px' }} />
                <Area
                  type="monotone"
                  dataKey="co2Tons"
                  name="Current Estimate (t/hr)"
                  stroke="#F59E0B"
                  fill="rgba(245,158,11,0.15)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="optimizedTons"
                  name="Adaptive Target (t/hr)"
                  stroke="#22C55E"
                  fill="url(#ecoOptGrad)"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>

        <div className="lg:col-span-5">
          <ChartContainer
            title="Daily Emissions & Fuel Comparison"
            subtitle="Estimated daily CO2 (tonnes/day) and fuel use (kL/day)"
          >
            <ResponsiveContainer width="100%" height={270}>
              <BarChart
                data={ECOFLOW_COMPARISON_DATA}
                margin={{ top: 10, right: 16, left: 10, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis
                  dataKey="scenario"
                  stroke="#94A3B8"
                  fontSize={10}
                  label={{
                    value: 'Traffic Management Mode',
                    position: 'insideBottom',
                    offset: -12,
                    fill: '#94A3B8',
                    fontSize: 10,
                  }}
                />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={11}
                  label={{
                    value: 'CO2 (t/day) / Fuel (kL/day)',
                    angle: -90,
                    position: 'insideLeft',
                    fill: '#94A3B8',
                    fontSize: 10,
                  }}
                />
                <RechartsTooltip contentStyle={TOOLTIP_STYLE} />
                <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="co2TonsDay" name="Est. CO2 (t/day)" fill="#22C55E" radius={[4, 4, 0, 0]} />
                <Bar
                  dataKey="fuelThousandL"
                  name="Est. Fuel (kL/day)"
                  fill="#00D5FF"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>
      </div>

      {/* Assumptions Box */}
      <Card className="p-5 border-[#22C55E]/25 bg-[#121D2D]">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 flex items-center justify-center text-[#22C55E] shrink-0">
            <Info className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#EAF2FF]">
              Sample Calculation Assumptions (Simulated Model)
            </h3>
            <ul className="mt-2 space-y-1 text-xs text-[#94A3B8] list-disc list-inside">
              {ECOFLOW_ASSUMPTIONS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </Card>

      {/* Road-wise Emission Estimates Table */}
      <Card className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#EAF2FF]">
              Road-Wise Emission Estimates
            </h3>
            <p className="text-xs text-[#94A3B8]">
              Estimated hourly CO2, fuel burn, and idle time by corridor
            </p>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter corridor..."
              className="pl-8 pr-3 py-1.5 rounded-lg bg-[#080D18] border border-slate-400/15 text-xs text-[#EAF2FF] placeholder-[#94A3B8] focus:outline-none focus:border-[#00D5FF]/40"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-400/15 text-[11px] uppercase tracking-wider text-[#94A3B8]">
                <th className="py-3 pr-4">Corridor</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">
                  <button
                    onClick={() => toggleSort('avgSpeed')}
                    className="inline-flex items-center gap-1 hover:text-[#EAF2FF] cursor-pointer"
                  >
                    Avg Speed <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3">
                  <button
                    onClick={() => toggleSort('co2KgPerHr')}
                    className="inline-flex items-center gap-1 hover:text-[#EAF2FF] cursor-pointer"
                  >
                    Est. CO2 (kg/hr) <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3">
                  <button
                    onClick={() => toggleSort('fuelLitersPerHr')}
                    className="inline-flex items-center gap-1 hover:text-[#EAF2FF] cursor-pointer"
                  >
                    Est. Fuel (L/hr) <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3">Est. Idle (veh-hr)</th>
                <th className="py-3 pl-3">Savings Potential</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-400/10 text-xs">
              {filteredRoads.map((row) => (
                <tr key={row.id} className="hover:bg-[#172438]/50 transition-colors">
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-[#EAF2FF]">{row.name}</p>
                    <p className="text-[11px] text-[#94A3B8]">{row.code}</p>
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="py-3 px-3 text-[#EAF2FF]">{row.avgSpeed} km/h</td>
                  <td className="py-3 px-3 font-semibold text-[#F59E0B]">
                    {row.co2KgPerHr.toLocaleString()} kg
                  </td>
                  <td className="py-3 px-3 text-[#EAF2FF]">
                    {row.fuelLitersPerHr.toLocaleString()} L
                  </td>
                  <td className="py-3 px-3 text-[#94A3B8]">{row.idleHoursPerHr} hrs</td>
                  <td className="py-3 pl-3 font-semibold text-[#22C55E]">
                    -{row.potentialSavingsPct}% Est.
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </motion.div>
  );
}
