import React, { useEffect, useMemo, useState } from 'react';
import {
  FileBarChart2,
  Printer,
  Search,
  Calendar,
  ArrowUpDown,
  GitCompare,
  Eye,
  AlertTriangle,
  Wrench,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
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
  StatusBadge,
} from '../components/UI';
import { trafficApi } from '../services/api';
import {
  REPORT_RECORDS,
  BEFORE_AFTER_REPORT_COMPARISON,
  OBSERVATION_REPORTS,
} from '../data/mockData';

const CATEGORIES = [
  'All',
  'Traffic History',
  'Congestion History',
  'Junction Performance',
  'Environmental Impact',
];

const CATEGORY_COLORS = {
  'Traffic History': '#00D5FF',
  'Congestion History': '#F59E0B',
  'Junction Performance': '#8B5CF6',
  'Environmental Impact': '#22C55E',
};

const TOOLTIP_STYLE = {
  backgroundColor: '#0D1422',
  border: '1px solid rgba(148,163,184,0.22)',
  borderRadius: '12px',
  color: '#EAF2FF',
  fontSize: '12px',
};

function normalizeReportRow(rec) {
  if (rec.category && rec.metricLabel) return rec;
  const cong = Number(rec.congestionScore || 0);
  const category =
    cong >= 75
      ? 'Congestion History'
      : Number(rec.co2KgHr || 0) >= 2000
      ? 'Environmental Impact'
      : 'Traffic History';
  return {
    id: String(rec.id || '').toUpperCase(),
    date: rec.date || '2026-11-29',
    category,
    corridor: `${rec.code ? `${rec.code} ` : ''}(${rec.corridor || 'Corridor'})`,
    metricLabel: 'Avg Speed / Volume',
    metricValue: `${rec.avgSpeed ?? 0} km/h · ${(rec.volume ?? 0).toLocaleString()} veh/hr`,
    congestionScore: Math.round(cong),
    co2Estimate: `${Math.round(Number(rec.co2KgHr || 0)).toLocaleString()} kg/hr`,
    status: rec.status || 'Moderate',
  };
}

export default function Reports() {
  const [category, setCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('2026-11-20');
  const [endDate, setEndDate] = useState('2026-12-31');
  const [sortField, setSortField] = useState('date');
  const [sortAsc, setSortAsc] = useState(false);
  const [records, setRecords] = useState(() => REPORT_RECORDS);
  const [apiConnected, setApiConnected] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const res = await trafficApi.getReports();
      if (!active) return;
      if (Array.isArray(res.data) && res.data.length) {
        setRecords(res.data.map(normalizeReportRow));
      }
      setApiConnected(res.source === 'api');
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...records]
      .filter((rec) => {
        const matchesCat = category === 'All' || rec.category === category;
        const matchesDate =
          (!startDate || rec.date >= startDate) &&
          (!endDate || rec.date <= endDate);
        const matchesSearch =
          !q ||
          rec.corridor.toLowerCase().includes(q) ||
          rec.id.toLowerCase().includes(q) ||
          rec.metricLabel.toLowerCase().includes(q);
        return matchesCat && matchesDate && matchesSearch;
      })
      .sort((a, b) => {
        const va = a[sortField];
        const vb = b[sortField];
        if (typeof va === 'number' && typeof vb === 'number') {
          return sortAsc ? va - vb : vb - va;
        }
        return sortAsc
          ? String(va).localeCompare(String(vb))
          : String(vb).localeCompare(String(va));
      });
  }, [records, category, searchQuery, startDate, endDate, sortField, sortAsc]);

  const categorySummaryData = useMemo(() => {
    const counts = {};
    filteredReports.forEach((r) => {
      counts[r.category] = (counts[r.category] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({
      name,
      value,
      color: CATEGORY_COLORS[name] || '#4388FF',
    }));
  }, [filteredReports]);

  const toggleSort = (field) => {
    if (sortField === field) setSortAsc((v) => !v);
    else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const avgCongestion = useMemo(() => {
    if (filteredReports.length === 0) return 0;
    const sum = filteredReports.reduce((acc, r) => acc + r.congestionScore, 0);
    return Math.round(sum / filteredReports.length);
  }, [filteredReports]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="mb-1">
            <DemoBanner
              label={apiConnected ? 'Live Operations Reports' : 'Report Archive'}
              description={
                apiConnected
                  ? 'Before-and-after benchmarks, observations & print-ready logs'
                  : 'Observation-based insights & print-ready summary'
              }
            />
          </div>
          <h2 className="text-2xl font-bold text-[#EAF2FF] font-display">
            Traffic Reports &amp; Field Observations
          </h2>
          <p className="text-xs sm:text-sm text-[#94A3B8] mt-0.5">
            Review before-and-after performance gains, field observations, problem causes, recommended changes, and expected outcomes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <Button variant="primary" size="sm" icon={Printer} onClick={handlePrint}>
            Print Report
          </Button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Matching Corridor Reports"
          value={filteredReports.length}
          unit="reports"
          subtitle={`Category: ${category}`}
          status="info"
          icon={FileBarChart2}
        />
        <StatCard
          title="Average Congestion Level"
          value={`${avgCongestion}/100`}
          unit="score"
          subtitle="Across selected dates"
          status={avgCongestion > 70 ? 'critical' : 'warning'}
          icon={FileBarChart2}
        />
        <StatCard
          title="Before → After Speed Gain"
          value="+46.8%"
          unit="24.8 → 36.4 km/h"
          subtitle="Simulated corridor improvement"
          status="success"
          icon={TrendingUp}
        />
        <StatCard
          title="Reporting Period"
          value={`${startDate.slice(5)} → ${endDate.slice(5)}`}
          unit=""
          subtitle="Selected filter range"
          status="info"
          icon={Calendar}
        />
      </div>

      {/* Before-and-After Traffic Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 print-card">
          <ChartContainer
            title="Before-and-After Traffic Comparison"
            subtitle="Comparison of city traffic performance before vs after FlowNex optimization"
            badge={<StatusBadge status="Simulated" />}
          >
            <ResponsiveContainer width="100%" height={270}>
              <BarChart
                data={BEFORE_AFTER_REPORT_COMPARISON}
                margin={{ top: 10, right: 16, left: 8, bottom: 22 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis
                  dataKey="metric"
                  stroke="#94A3B8"
                  fontSize={10}
                  label={{
                    value: 'Traffic Performance Metric',
                    position: 'insideBottom',
                    offset: -14,
                    fill: '#94A3B8',
                    fontSize: 11,
                  }}
                />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={11}
                  label={{
                    value: 'Measured Value (km/h, sec, index, t/hr)',
                    angle: -90,
                    position: 'insideLeft',
                    fill: '#94A3B8',
                    fontSize: 10,
                  }}
                />
                <RechartsTooltip contentStyle={TOOLTIP_STYLE} />
                <Legend verticalAlign="top" height={32} wrapperStyle={{ fontSize: '11px' }} />
                <Bar
                  dataKey="before"
                  name="Before Optimization"
                  fill="#F59E0B"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="after"
                  name="After FlowNex Sync"
                  fill="#22C55E"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>

        <Card className="lg:col-span-5 p-5 print-card flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-[#EAF2FF] flex items-center gap-2">
              <GitCompare className="w-4 h-4 text-[#00D5FF]" />
              Before vs After Summary
            </h3>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Key improvements measured across Nexora City corridors (simulated)
            </p>
          </div>

          <div className="space-y-3 my-4">
            {BEFORE_AFTER_REPORT_COMPARISON.map((row) => (
              <div
                key={row.metric}
                className="p-3 rounded-xl bg-[#172438]/75 border border-slate-400/12 flex items-center justify-between gap-3 text-xs"
              >
                <span className="font-medium text-[#EAF2FF]">{row.metric}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[#F59E0B] font-semibold">{row.before}</span>
                  <span className="text-[#94A3B8]">→</span>
                  <span className="text-[#22C55E] font-bold">{row.after}</span>
                </div>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-[#94A3B8]">
            Adaptive signal coordination and RouteShield detours reduce queue wait time by 41.9% and CO2 emissions by 30.1%.
          </p>
        </Card>
      </div>

      {/* Observation-Based Reports: Observations, Problems, Recommended Changes, Expected Outcomes */}
      <Card className="p-5 print-card">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#EAF2FF]">
              Observation-Based Action Reports
            </h3>
            <p className="text-xs text-[#94A3B8]">
              Structured into Observations, Problems, Recommended Changes, and Expected Outcomes
            </p>
          </div>
          <StatusBadge status="Simulated" />
        </div>

        <div className="space-y-4">
          {OBSERVATION_REPORTS.map((obs) => (
            <div
              key={obs.id}
              className="rounded-2xl bg-[#172438]/65 border border-slate-400/15 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#00D5FF]">
                    {obs.id}
                  </span>
                  <h4 className="text-sm font-bold text-[#EAF2FF]">{obs.area}</h4>
                  <span className="px-2 py-0.5 rounded-md bg-[#0D1422] text-[11px] text-[#94A3B8] border border-slate-400/15">
                    {obs.category}
                  </span>
                </div>
                <StatusBadge status={obs.status} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#0D1422] border border-slate-400/12">
                  <p className="font-semibold text-[#00D5FF] flex items-center gap-1.5 mb-1">
                    <Eye className="w-3.5 h-3.5" /> Observations
                  </p>
                  <p className="text-[#EAF2FF]/85 leading-relaxed">{obs.observations}</p>
                </div>

                <div className="p-3 rounded-xl bg-[#0D1422] border border-slate-400/12">
                  <p className="font-semibold text-[#EF4444] flex items-center gap-1.5 mb-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> Problems
                  </p>
                  <p className="text-[#EAF2FF]/85 leading-relaxed">{obs.problems}</p>
                </div>

                <div className="p-3 rounded-xl bg-[#0D1422] border border-slate-400/12">
                  <p className="font-semibold text-[#F59E0B] flex items-center gap-1.5 mb-1">
                    <Wrench className="w-3.5 h-3.5" /> Recommended Changes
                  </p>
                  <p className="text-[#EAF2FF]/85 leading-relaxed">
                    {obs.recommendedChanges}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-[#0D1422] border border-slate-400/12">
                  <p className="font-semibold text-[#22C55E] flex items-center gap-1.5 mb-1">
                    <TrendingUp className="w-3.5 h-3.5" /> Expected Outcomes
                  </p>
                  <p className="text-[#EAF2FF]/85 leading-relaxed">
                    {obs.expectedOutcomes}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Filters Toolbar */}
      <Card className="p-4 no-print">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-[11px] font-semibold text-[#94A3B8] mb-1">
              Search Road or Report ID
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g. ORR-S1, RPT-2026-01..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#080D18] border border-slate-400/15 text-xs text-[#EAF2FF] placeholder-[#94A3B8] focus:outline-none focus:border-[#00D5FF]/50"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label className="block text-[11px] font-semibold text-[#94A3B8] mb-1">
              Report Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#080D18] border border-slate-400/15 text-xs text-[#EAF2FF] cursor-pointer"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold text-[#94A3B8] mb-1">
              From Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#080D18] border border-slate-400/15 text-xs text-[#EAF2FF]"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold text-[#94A3B8] mb-1">
              To Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#080D18] border border-slate-400/15 text-xs text-[#EAF2FF]"
            />
          </div>

          <div className="md:col-span-1">
            <Button
              variant="secondary"
              size="sm"
              className="w-full py-2"
              onClick={() => {
                setCategory('All');
                setSearchQuery('');
                setStartDate('2026-11-20');
                setEndDate('2026-12-31');
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      </Card>

      {/* Chart Summaries */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 print-card">
          <ChartContainer
            title="Corridor Congestion Score by Report"
            subtitle="Congestion severity (0–100 scale) across filtered corridor logs"
          >
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={filteredReports}
                margin={{ top: 10, right: 16, left: 8, bottom: 22 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis
                  dataKey="id"
                  stroke="#94A3B8"
                  fontSize={10}
                  label={{
                    value: 'Report ID',
                    position: 'insideBottom',
                    offset: -14,
                    fill: '#94A3B8',
                    fontSize: 11,
                  }}
                />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={11}
                  domain={[0, 100]}
                  label={{
                    value: 'Congestion Score (0–100)',
                    angle: -90,
                    position: 'insideLeft',
                    fill: '#94A3B8',
                    fontSize: 10,
                  }}
                />
                <RechartsTooltip contentStyle={TOOLTIP_STYLE} />
                <Legend verticalAlign="top" height={30} wrapperStyle={{ fontSize: '11px' }} />
                <Bar
                  dataKey="congestionScore"
                  name="Congestion Score (0–100)"
                  fill="#00D5FF"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>

        <div className="lg:col-span-5 print-card">
          <ChartContainer
            title="Report Category Breakdown"
            subtitle="Share of filtered records by report type (count)"
          >
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={categorySummaryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="48%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={4}
                >
                  {categorySummaryData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <RechartsTooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>
      </div>

      {/* Report Data Table */}
      <Card className="p-5 print-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#EAF2FF]">
              Historical Corridor Log ({filteredReports.length})
            </h3>
            <p className="text-xs text-[#94A3B8]">
              Click column headers to sort • Use Print Report for PDF or paper copies
            </p>
          </div>
          <StatusBadge status="Simulated" />
        </div>

        {filteredReports.length === 0 ? (
          <EmptyState
            title="No report entries found"
            message="Adjust the date range, category, or search term to view matching simulated reports."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-400/15 text-[11px] uppercase tracking-wider text-[#94A3B8]">
                  <th className="py-3 pr-3">
                    <button
                      onClick={() => toggleSort('id')}
                      className="inline-flex items-center gap-1 hover:text-[#EAF2FF] cursor-pointer"
                    >
                      Report ID <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3">
                    <button
                      onClick={() => toggleSort('date')}
                      className="inline-flex items-center gap-1 hover:text-[#EAF2FF] cursor-pointer"
                    >
                      Date <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Corridor / Junction</th>
                  <th className="py-3 px-3">Key Observation</th>
                  <th className="py-3 px-3">
                    <button
                      onClick={() => toggleSort('congestionScore')}
                      className="inline-flex items-center gap-1 hover:text-[#EAF2FF] cursor-pointer"
                    >
                      Score <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3">Est. CO2</th>
                  <th className="py-3 pl-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-400/10 text-xs">
                {filteredReports.map((row) => (
                  <tr key={row.id} className="hover:bg-[#172438]/50 transition-colors">
                    <td className="py-3 pr-3 font-mono text-[#00D5FF]">{row.id}</td>
                    <td className="py-3 px-3 text-[#94A3B8]">{row.date}</td>
                    <td className="py-3 px-3 text-[#EAF2FF]">{row.category}</td>
                    <td className="py-3 px-3 font-semibold text-[#EAF2FF]">
                      {row.corridor}
                    </td>
                    <td className="py-3 px-3 text-[#94A3B8]">
                      {row.metricLabel}:{' '}
                      <strong className="text-[#EAF2FF]">{row.metricValue}</strong>
                    </td>
                    <td className="py-3 px-3 font-bold text-[#EAF2FF]">
                      {row.congestionScore}
                    </td>
                    <td className="py-3 px-3 text-[#94A3B8]">{row.co2Estimate}</td>
                    <td className="py-3 pl-3">
                      <StatusBadge status={row.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </motion.div>
  );
}
