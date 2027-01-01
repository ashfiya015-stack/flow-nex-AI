import React, { useEffect, useMemo, useState } from 'react';
import {
  GitFork,
  AlertOctagon,
  Clock,
  Gauge,
  Search,
  ArrowUpDown,
  Sliders,
  CheckCircle2,
  Waves,
} from 'lucide-react';
import {
  ResponsiveContainer,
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
  Button,
  Card,
  ChartContainer,
  DemoBanner,
  EmptyState,
  ProgressBar,
  StatusBadge,
} from '../components/UI';
import { trafficApi } from '../services/api';
import { JUNCTIONS, TRAFFIC_ROADS } from '../data/mockData';

const TOOLTIP_STYLE = {
  backgroundColor: '#0D1422',
  border: '1px solid rgba(148,163,184,0.22)',
  borderRadius: '12px',
  color: '#EAF2FF',
  fontSize: '12px',
};

export default function JunctionIQ() {
  const [junctions, setJunctions] = useState(JUNCTIONS);
  const [roads, setRoads] = useState(TRAFFIC_ROADS);
  const [apiConnected, setApiConnected] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('congestionScore');
  const [sortAsc, setSortAsc] = useState(false);
  const [selectedJunction, setSelectedJunction] = useState(JUNCTIONS[0]);
  const [appliedRecIds, setAppliedRecIds] = useState({});

  useEffect(() => {
    let active = true;
    async function load() {
      const [jncRes, roadRes] = await Promise.all([
        trafficApi.getJunctions(),
        trafficApi.getLiveRoads(),
      ]);
      if (!active) return;
      if (Array.isArray(jncRes.data) && jncRes.data.length) {
        setJunctions(jncRes.data);
        setSelectedJunction(jncRes.data[0]);
      }
      if (Array.isArray(roadRes.data) && roadRes.data.length) {
        setRoads(roadRes.data);
      }
      setApiConnected(jncRes.source === 'api');
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const criticalCount = useMemo(
    () => junctions.filter((j) => j.status === 'Critical').length,
    [junctions]
  );

  const avgWait = useMemo(() => {
    if (!junctions.length) return 0;
    const total = junctions.reduce((acc, j) => acc + j.avgWaitSec, 0);
    return Math.round(total / junctions.length);
  }, [junctions]);

  const avgScore = useMemo(() => {
    if (!junctions.length) return 0;
    const total = junctions.reduce((acc, j) => acc + j.congestionScore, 0);
    return Math.round(total / junctions.length);
  }, [junctions]);

  const filteredJunctions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...junctions]
      .filter((j) => {
        const matchesQ =
          !q ||
          j.name.toLowerCase().includes(q) ||
          j.code.toLowerCase().includes(q) ||
          j.zone.toLowerCase().includes(q);
        const matchesStatus = statusFilter === 'All' || j.status === statusFilter;
        return matchesQ && matchesStatus;
      })
      .sort((a, b) => {
        const diff = (a[sortBy] ?? 0) - (b[sortBy] ?? 0);
        return sortAsc ? diff : -diff;
      });
  }, [junctions, searchQuery, statusFilter, sortBy, sortAsc]);

  const flowChartData = useMemo(
    () =>
      junctions.map((j) => ({
        name: j.code,
        inflow: j.inflowPerHr,
        outflow: j.outflowPerHr,
      })),
    [junctions]
  );

  const toggleSort = (col) => {
    if (sortBy === col) {
      setSortAsc((v) => !v);
    } else {
      setSortBy(col);
      setSortAsc(false);
    }
  };

  const connectedRoadDetails = useMemo(() => {
    if (!selectedJunction) return [];
    const connected = selectedJunction.connectedRoads || [];
    return roads.filter((r) => connected.includes(r.id));
  }, [selectedJunction, roads]);

  const isRecApplied = Boolean(appliedRecIds[selectedJunction?.id]);
  const previewWait = isRecApplied
    ? Math.round(selectedJunction.avgWaitSec * 0.78)
    : selectedJunction.avgWaitSec;
  const previewScore = isRecApplied
    ? Math.max(20, selectedJunction.congestionScore - 14)
    : selectedJunction.congestionScore;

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
              label={apiConnected ? 'Live Signal Diagnostics' : 'Standby Mode'}
              description={
                apiConnected
                  ? 'Real-time intersection queues & phase timing recommendations'
                  : 'Signal recommendations & bottleneck scores'
              }
            />
          </div>
          <h2 className="text-2xl font-bold text-[#EAF2FF] font-display">
            JunctionIQ — Intersection Intelligence
          </h2>
          <p className="text-xs sm:text-sm text-[#94A3B8] mt-0.5">
            Monitor intersection inflow/outflow imbalance, queue lengths, phantom jam risk, and signal timing proposals.
          </p>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Monitored Junctions"
          value={junctions.length}
          unit="intersections"
          subtitle={apiConnected ? 'Live Nexora City SQLite nodes' : 'Demo Nexora City primary nodes'}
          status="info"
          icon={GitFork}
        />
        <StatCard
          title="Critical Junction Count"
          value={criticalCount}
          unit="bottlenecks"
          subtitle="Wait time exceeding 90 seconds"
          status="critical"
          icon={AlertOctagon}
        />
        <StatCard
          title="Average Waiting Time"
          value={avgWait}
          unit="sec"
          subtitle="Mean across monitored nodes (Sim)"
          status="warning"
          icon={Clock}
        />
        <StatCard
          title="Junction Congestion Score"
          value={`${avgScore}/100`}
          unit="composite"
          subtitle="Simulated queue saturation index"
          status={avgScore > 65 ? 'warning' : 'success'}
          icon={Gauge}
        />
      </div>

      {/* Inflow vs Outflow Chart */}
      <ChartContainer
        title="Intersection Vehicle Inflow vs Outflow"
        subtitle="Vehicles entering vs exiting each intersection per hour (veh/hr)"
        badge={<StatusBadge status="Simulated" />}
      >
        <ResponsiveContainer width="100%" height={265}>
          <BarChart
            data={flowChartData}
            margin={{ top: 10, right: 16, left: 10, bottom: 20 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
            <XAxis
              dataKey="name"
              stroke="#94A3B8"
              fontSize={11}
              label={{
                value: 'Junction Code',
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
                value: 'Vehicles / Hour',
                angle: -90,
                position: 'insideLeft',
                fill: '#94A3B8',
                fontSize: 10,
              }}
            />
            <RechartsTooltip contentStyle={TOOLTIP_STYLE} />
            <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: '11px' }} />
            <Bar dataKey="inflow" name="Incoming Flow (veh/hr)" fill="#4388FF" radius={[4, 4, 0, 0]} />
            <Bar dataKey="outflow" name="Outgoing Flow (veh/hr)" fill="#00D5FF" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartContainer>

      {/* Ranking Table + Detailed Junction Side Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Table Column */}
        <Card className="xl:col-span-7 p-5 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-semibold text-[#EAF2FF]">
                Junction Ranking &amp; Bottleneck Table
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Click any row to inspect signal timing &amp; connected roads
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search junction..."
                  className="pl-8 pr-3 py-1.5 rounded-lg bg-[#080D18] border border-slate-400/15 text-xs text-[#EAF2FF] placeholder-[#94A3B8] focus:outline-none focus:border-[#00D5FF]/40"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter junctions by status"
                className="px-2.5 py-1.5 rounded-lg bg-[#080D18] border border-slate-400/15 text-xs text-[#EAF2FF] cursor-pointer"
              >
                <option value="All">All Statuses</option>
                <option value="Critical">Critical</option>
                <option value="Watch">Watch</option>
                <option value="Optimal">Optimal</option>
              </select>
            </div>
          </div>

          {filteredJunctions.length === 0 ? (
            <EmptyState
              title="No junctions matched"
              message="Clear your search or status filter to view all monitored intersections."
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('All');
                  }}
                >
                  Reset Filter
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-400/15 text-[11px] uppercase tracking-wider text-[#94A3B8]">
                    <th className="py-3 pr-3">Junction</th>
                    <th className="py-3 px-3">
                      <button
                        onClick={() => toggleSort('avgWaitSec')}
                        className="inline-flex items-center gap-1 hover:text-[#EAF2FF] cursor-pointer"
                      >
                        Wait <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-3">
                      <button
                        onClick={() => toggleSort('queueLengthM')}
                        className="inline-flex items-center gap-1 hover:text-[#EAF2FF] cursor-pointer"
                      >
                        Queue <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-3">
                      <button
                        onClick={() => toggleSort('congestionScore')}
                        className="inline-flex items-center gap-1 hover:text-[#EAF2FF] cursor-pointer"
                      >
                        Score <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 pl-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-400/10 text-xs">
                  {filteredJunctions.map((jnc) => {
                    const isSelected = selectedJunction?.id === jnc.id;
                    return (
                      <tr
                        key={jnc.id}
                        onClick={() => setSelectedJunction(jnc)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[#172438] border-l-2 border-[#00D5FF]'
                            : 'hover:bg-[#172438]/50'
                        }`}
                      >
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-[#EAF2FF]">{jnc.name}</p>
                          <p className="text-[11px] text-[#94A3B8]">
                            {jnc.code} • {jnc.zone}
                          </p>
                        </td>
                        <td className="py-3 px-3 font-medium text-[#EAF2FF]">
                          {jnc.avgWaitSec}s
                        </td>
                        <td className="py-3 px-3 text-[#94A3B8]">{jnc.queueLengthM}m</td>
                        <td className="py-3 px-3 font-bold text-[#00D5FF]">
                          {jnc.congestionScore}
                        </td>
                        <td className="py-3 pl-3">
                          <StatusBadge status={jnc.status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Detailed Side Panel */}
        <Card className="xl:col-span-5 p-5 space-y-5">
          {selectedJunction && (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#00D5FF]">
                    {selectedJunction.code} • {selectedJunction.zone}
                  </span>
                  <h3 className="text-lg font-bold text-[#EAF2FF] mt-0.5">
                    {selectedJunction.name}
                  </h3>
                </div>
                <StatusBadge status={selectedJunction.status} />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[#080D18] border border-slate-400/12">
                  <p className="text-[11px] text-[#94A3B8]">Avg Wait Time</p>
                  <p className="text-lg font-bold text-[#EAF2FF] mt-0.5">
                    {previewWait}s
                    {isRecApplied && (
                      <span className="text-xs text-[#22C55E] ml-1.5">(-22%)</span>
                    )}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#080D18] border border-slate-400/12">
                  <p className="text-[11px] text-[#94A3B8]">Inflow / Outflow</p>
                  <p className="text-sm font-bold text-[#EAF2FF] mt-1">
                    {selectedJunction.inflowPerHr} / {selectedJunction.outflowPerHr}{' '}
                    <span className="text-[10px] font-normal text-[#94A3B8]">/hr</span>
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#080D18] border border-slate-400/12">
                  <p className="text-[11px] text-[#94A3B8]">Queue Length</p>
                  <p className="text-base font-bold text-[#EAF2FF] mt-0.5">
                    {selectedJunction.queueLengthM} meters
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#080D18] border border-slate-400/12">
                  <p className="text-[11px] text-[#94A3B8] flex items-center gap-1">
                    <Waves className="w-3 h-3 text-[#8B5CF6]" /> Phantom Jam Risk
                  </p>
                  <p className="text-sm font-bold text-[#EAF2FF] mt-1">
                    {selectedJunction.phantomJamRisk}
                  </p>
                </div>
              </div>

              <ProgressBar
                label="Junction Congestion Score (Simulated)"
                value={previewScore}
                color={
                  previewScore >= 75
                    ? '#EF4444'
                    : previewScore >= 50
                    ? '#F59E0B'
                    : '#22C55E'
                }
              />

              <div className="p-3.5 rounded-xl bg-[#172438]/75 border border-slate-400/12 space-y-1.5">
                <p className="text-xs font-semibold text-[#EAF2FF]">
                  Bottleneck Identification
                </p>
                <p className="text-xs text-[#94A3B8]">{selectedJunction.bottleneckCause}</p>
              </div>

              {/* Signal Timing Recommendations (Demo Content) */}
              <div className="p-4 rounded-xl bg-[#0D1422] border border-[#00D5FF]/25 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#00D5FF] inline-flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5" />
                    Signal Timing Proposal (Demo)
                  </span>
                  <span className="text-[11px] text-[#94A3B8]">
                    Cycle: {selectedJunction.signalCycleSec}s
                  </span>
                </div>
                <p className="text-xs text-[#EAF2FF]">{selectedJunction.recommendedTiming}</p>

                <div className="space-y-2">
                  {selectedJunction.phases.map((ph) => (
                    <div
                      key={ph.phase}
                      className="flex items-center justify-between text-[11px] py-1.5 px-2.5 rounded-lg bg-[#121D2D]"
                    >
                      <span className="text-[#94A3B8]">{ph.phase}</span>
                      <span className="text-[#EAF2FF] font-medium">
                        {ph.currentSec}s →{' '}
                        <strong className="text-[#22C55E]">{ph.recommendedSec}s</strong>
                      </span>
                    </div>
                  ))}
                </div>

                <Button
                  size="sm"
                  variant={isRecApplied ? 'secondary' : 'primary'}
                  className="w-full"
                  icon={isRecApplied ? CheckCircle2 : Sliders}
                  onClick={() =>
                    setAppliedRecIds((prev) => ({
                      ...prev,
                      [selectedJunction.id]: !prev[selectedJunction.id],
                    }))
                  }
                >
                  {isRecApplied
                    ? 'Timing Preview Active (Click to Revert)'
                    : 'Preview Recommended Timing (Simulated)'}
                </Button>
              </div>

              {/* Connected Roads */}
              <div>
                <h4 className="text-xs font-semibold text-[#94A3B8] uppercase tracking-wider mb-2.5">
                  Connected Corridors ({connectedRoadDetails.length})
                </h4>
                <div className="space-y-2">
                  {connectedRoadDetails.map((road) => (
                    <div
                      key={road.id}
                      className="p-2.5 rounded-xl bg-[#172438]/60 border border-slate-400/10 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#EAF2FF] truncate">{road.name}</p>
                        <p className="text-[11px] text-[#94A3B8]">
                          {road.avgSpeed} km/h • {road.vehicleCount} veh/hr
                        </p>
                      </div>
                      <StatusBadge status={road.status} />
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </Card>
      </div>
    </motion.div>
  );
}
