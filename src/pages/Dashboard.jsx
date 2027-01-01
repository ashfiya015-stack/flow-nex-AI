import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Car,
  Gauge,
  AlertOctagon,
  GitFork,
  ShieldAlert,
  Leaf,
  RefreshCw,
  Calendar,
  ArrowRight,
  Activity,
  CheckCircle2,
  Clock,
  Store,
  Camera,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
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
import TrafficMap from '../components/TrafficMap';
import AlertCard from '../components/AlertCard';
import {
  Button,
  Card,
  ChartContainer,
  DemoBanner,
  ProgressBar,
  StatusBadge,
} from '../components/UI';
import { useSimulatedClock } from '../hooks/useSimulatedClock';
import { useWebSocket } from '../hooks/useWebSocket';
import { trafficApi } from '../services/api';
import {
  DASHBOARD_KPIS_BY_RANGE,
  DATE_RANGE_OPTIONS,
  TRAFFIC_ROADS,
  JUNCTIONS,
  TRAFFIC_EVENTS,
  INITIAL_VEHICLES,
  TRAFFIC_VOLUME_TRENDS,
  CONGESTION_TRENDS,
  CORRIDOR_SPEED_DATA,
  VEHICLE_DISTRIBUTION,
  JUNCTION_PERFORMANCE_CHART,
  EMISSIONS_TREND_DATA,
  PREDICTION_HORIZONS,
  BOTTLENECK_INTELLIGENCE,
  TRAFFIC_CAMERAS,
} from '../data/mockData';

const KPI_ICONS = {
  vehicles: Car,
  speed: Gauge,
  'congested-roads': AlertOctagon,
  'critical-junctions': GitFork,
  'gridlock-risk': ShieldAlert,
  co2: Leaf,
};

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#0D1422',
  border: '1px solid rgba(148, 163, 184, 0.22)',
  borderRadius: '12px',
  color: '#EAF2FF',
  fontSize: '12px',
};

export default function Dashboard() {
  const { greeting, formattedDate, formattedTime } = useSimulatedClock();
  const [dateRange, setDateRange] = useState('1H');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(() => new Date().toLocaleTimeString());
  const [dataSource, setDataSource] = useState('simulated');
  const [kpis, setKpis] = useState(
    () => DASHBOARD_KPIS_BY_RANGE['1H']
  );
  const [roads, setRoads] = useState(TRAFFIC_ROADS);
  const [junctions, setJunctions] = useState(JUNCTIONS);
  const [events, setEvents] = useState(TRAFFIC_EVENTS);
  const [vehicles, setVehicles] = useState(INITIAL_VEHICLES);
  const [analytics, setAnalytics] = useState({
    volumeTrends: TRAFFIC_VOLUME_TRENDS,
    congestionTrends: CONGESTION_TRENDS,
    corridorSpeeds: CORRIDOR_SPEED_DATA,
    junctionPerformance: JUNCTION_PERFORMANCE_CHART,
    emissionsTrend: EMISSIONS_TREND_DATA,
  });
  const [predictions, setPredictions] = useState(PREDICTION_HORIZONS);
  const [bottlenecks, setBottlenecks] = useState(BOTTLENECK_INTELLIGENCE);
  const [cameras, setCameras] = useState(TRAFFIC_CAMERAS);

  useWebSocket({
    enabled: !trafficApi.isDemoMode(),
    onMessage: (msg) => {
      if (msg?.type !== 'traffic_snapshot') return;
      if (Array.isArray(msg.roads) && msg.roads.length) {
        const map = {};
        msg.roads.forEach((u) => {
          map[u.id] = u;
        });
        setRoads((prev) => prev.map((r) => (map[r.id] ? { ...r, ...map[r.id] } : r)));
      }
      if (Array.isArray(msg.vehicles) && msg.vehicles.length) {
        const vmap = {};
        msg.vehicles.forEach((u) => {
          vmap[u.id] = u;
        });
        setVehicles((prev) => prev.map((v) => (vmap[v.id] ? { ...v, ...vmap[v.id] } : v)));
      }
      setLastUpdated(new Date().toLocaleTimeString());
    },
  });

  const loadDashboardData = useCallback(async (selectedRange) => {
    setIsRefreshing(true);
    const [kpiRes, roadRes, jncRes, evtRes, vehRes, anaRes, predRes, bnRes, camRes] =
      await Promise.all([
        trafficApi.getDashboardSummary(selectedRange),
        trafficApi.getLiveRoads(),
        trafficApi.getJunctions(),
        trafficApi.getTrafficEvents(),
        trafficApi.getVehicles(),
        trafficApi.getTrafficAnalytics(),
        trafficApi.getPredictionsFull(),
        trafficApi.getBottlenecks(),
        trafficApi.getCameras(),
      ]);
    if (Array.isArray(kpiRes.data) && kpiRes.data.length) setKpis(kpiRes.data);
    if (Array.isArray(roadRes.data) && roadRes.data.length) setRoads(roadRes.data);
    if (Array.isArray(jncRes.data) && jncRes.data.length) setJunctions(jncRes.data);
    if (Array.isArray(evtRes.data) && evtRes.data.length) setEvents(evtRes.data);
    if (Array.isArray(vehRes.data) && vehRes.data.length) setVehicles(vehRes.data);
    if (anaRes.data?.volumeTrends?.length) setAnalytics(anaRes.data);
    if (Array.isArray(predRes.data?.horizons) && predRes.data.horizons.length) {
      setPredictions(predRes.data.horizons);
    }
    if (Array.isArray(bnRes.data) && bnRes.data.length) setBottlenecks(bnRes.data);
    if (Array.isArray(camRes.data) && camRes.data.length) setCameras(camRes.data);
    setDataSource(kpiRes.source);
    setLastUpdated(new Date().toLocaleTimeString());
    setIsRefreshing(false);
  }, []);

  useEffect(() => {
    loadDashboardData(dateRange);
  }, [dateRange, loadDashboardData]);

  const handleRefresh = () => {
    loadDashboardData(dateRange);
  };

  const criticalRoads = useMemo(
    () =>
      [...roads]
        .sort((a, b) => b.congestionScore - a.congestionScore)
        .slice(0, 4),
    [roads]
  );

  const topJunctions = useMemo(
    () =>
      [...junctions]
        .sort((a, b) => b.congestionScore - a.congestionScore)
        .slice(0, 4),
    [junctions]
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
            <span className="text-xs font-medium text-[#00D5FF]">
              {greeting}, Operator
            </span>
            <DemoBanner
              label={dataSource === 'api' ? 'Live Operations' : 'Standby Mode'}
              description={
                dataSource === 'api'
                  ? 'Real-time corridor telemetry, AI/ML forecasts & alerts'
                  : 'Local grid telemetry active'
              }
            />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#EAF2FF] font-display">
            Urban Traffic Overview
          </h2>
          <p className="text-xs sm:text-sm text-[#94A3B8] mt-1">
            Unified command view across city corridors, junction bottlenecks, simulated forecasts, and emissions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl bg-[#121D2D] border border-slate-400/15 text-xs text-[#94A3B8]">
            <Clock className="w-3.5 h-3.5 text-[#00D5FF]" />
            <span>
              {formattedDate} • <strong className="text-[#EAF2FF]">{formattedTime}</strong>
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#121D2D] border border-slate-400/15">
            <Calendar className="w-3.5 h-3.5 text-[#00D5FF]" />
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              aria-label="Select date range"
              className="bg-transparent text-xs font-medium text-[#EAF2FF] focus:outline-none cursor-pointer"
            >
              {DATE_RANGE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-[#0D1422]">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleRefresh}
            icon={RefreshCw}
            className={isRefreshing ? '[&>svg]:animate-spin' : ''}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-4">
        {kpis.map((item) => (
          <StatCard
            key={item.id}
            title={item.title}
            value={item.value}
            unit={item.unit}
            subtitle={item.subtitle}
            trend={item.trend}
            trendDirection={item.trendDirection}
            comparison={item.comparison}
            status={item.status}
            icon={KPI_ICONS[item.id]}
            to={item.route}
          />
        ))}
      </section>

      {/* Central Map + Side Operational Panels */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8">
          <TrafficMap
            roads={roads}
            junctions={junctions}
            events={events}
            vehicles={vehicles}
            heightClass="h-[360px] sm:h-[440px] lg:h-[470px]"
            title="FlowNex AI – Nexora City Live Traffic Map"
            subtitle="Live road speeds, hotspots, vehicle flow, junctions & active incidents"
          />
        </div>

        <div className="xl:col-span-4 flex flex-col gap-4">
          {/* Recent Traffic Alerts */}
          <Card className="p-4 sm:p-5 flex-1 flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-semibold text-[#EAF2FF]">Recent Traffic Alerts</h3>
                <p className="text-[11px] text-[#94A3B8]">Simulated incidents &amp; phantom jams</p>
              </div>
              <Link
                to="/live-traffic"
                className="text-xs font-medium text-[#00D5FF] hover:underline inline-flex items-center gap-1"
              >
                Live Map <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="space-y-2.5 overflow-y-auto max-h-[360px] pr-1">
              {events.slice(0, 4).map((evt) => (
                <AlertCard key={evt.id} event={evt} compact />
              ))}
            </div>
          </Card>

          {/* Network Health & Last Updated */}
          <Card className="p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#22C55E]" />
                <h3 className="text-sm font-semibold text-[#EAF2FF]">Network Health</h3>
              </div>
              <StatusBadge status="Simulated">DEMO OK</StatusBadge>
            </div>
            <div className="space-y-3">
              <ProgressBar label="Simulated Corridor Sensor Coverage" value={94} color="#00D5FF" />
              <ProgressBar label="Adaptive Signal Sync Rate" value={78} color="#22C55E" />
              <div className="pt-2 border-t border-slate-400/10 flex items-center justify-between text-[11px] text-[#94A3B8]">
                <span className="inline-flex items-center gap-1 text-[#22C55E]">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Client simulation active
                </span>
                <span>Last updated: {lastUpdated}</span>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* 6 Recharts Analytics Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {/* 1. Traffic Volume Trends — Line Chart */}
        <ChartContainer
          title="Hourly Traffic Volume"
          subtitle="Vehicles passing across city corridors per hour (veh/hr)"
          badge={<StatusBadge status="Simulated" />}
        >
          <ResponsiveContainer width="100%" height={255}>
            <LineChart
              data={analytics.volumeTrends}
              margin={{ top: 10, right: 16, left: 10, bottom: 20 }}
            >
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
                  value: 'Vehicles / Hour',
                  angle: -90,
                  position: 'insideLeft',
                  fill: '#94A3B8',
                  fontSize: 10,
                }}
              />
              <RechartsTooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: '11px' }} />
              <Line
                type="monotone"
                dataKey="volume"
                name="Current Flow (veh/hr)"
                stroke="#00D5FF"
                strokeWidth={2.5}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="baseline"
                name="Typical Day Baseline (veh/hr)"
                stroke="#4388FF"
                strokeDasharray="4 4"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>

        {/* 2. Congestion Trends — Area Chart */}
        <ChartContainer
          title="Congestion & Sudden Slowdown Risk"
          subtitle="Citywide congestion level and sudden brake-wave risk (0–100%)"
        >
          <ResponsiveContainer width="100%" height={255}>
            <AreaChart
              data={analytics.congestionTrends}
              margin={{ top: 10, right: 16, left: 10, bottom: 20 }}
            >
              <defs>
                <linearGradient id="congGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="phantomGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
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
                domain={[0, 100]}
                label={{
                  value: 'Severity (%)',
                  angle: -90,
                  position: 'insideLeft',
                  fill: '#94A3B8',
                  fontSize: 10,
                }}
              />
              <RechartsTooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: '11px' }} />
              <Area
                type="monotone"
                dataKey="index"
                name="Congestion Level (%)"
                stroke="#F59E0B"
                fill="url(#congGrad)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="phantomRisk"
                name="Sudden Jam Risk (%)"
                stroke="#8B5CF6"
                fill="url(#phantomGrad)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartContainer>

        {/* 3. Average Vehicle Speed — Bar Chart */}
        <ChartContainer
          title="Average Speed by Road Corridor"
          subtitle="Current vehicle speed vs smooth target speed (km/h)"
        >
          <ResponsiveContainer width="100%" height={255}>
            <BarChart
              data={analytics.corridorSpeeds}
              margin={{ top: 10, right: 16, left: 10, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis
                dataKey="corridor"
                stroke="#94A3B8"
                fontSize={10}
                label={{
                  value: 'Corridor Code',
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
                  value: 'Speed (km/h)',
                  angle: -90,
                  position: 'insideLeft',
                  fill: '#94A3B8',
                  fontSize: 10,
                }}
              />
              <RechartsTooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="current" name="Current Speed (km/h)" fill="#00D5FF" radius={[4, 4, 0, 0]} />
              <Bar dataKey="target" name="Target Speed (km/h)" fill="#1E2F49" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>

        {/* 4. Traffic Distribution — Pie/Donut Chart */}
        <ChartContainer
          title="Vehicle Mix Breakdown"
          subtitle="Percentage share by vehicle type (%)"
        >
          <ResponsiveContainer width="100%" height={255}>
            <PieChart>
              <Pie
                data={VEHICLE_DISTRIBUTION}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="48%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={3}
              >
                {VEHICLE_DISTRIBUTION.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <RechartsTooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(v) => `${v}%`} />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartContainer>

        {/* 5. Junction Performance — Bar Chart */}
        <ChartContainer
          title="Intersection Delay & Load"
          subtitle="Average signal wait time (sec) and congestion score (0–100)"
          action={
            <Link to="/junction-iq" className="text-xs text-[#00D5FF] hover:underline">
              JunctionIQ
            </Link>
          }
        >
          <ResponsiveContainer width="100%" height={255}>
            <BarChart
              data={analytics.junctionPerformance}
              margin={{ top: 10, right: 16, left: 10, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis
                dataKey="name"
                stroke="#94A3B8"
                fontSize={11}
                label={{
                  value: 'Intersection ID',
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
                  value: 'Wait (sec) / Score',
                  angle: -90,
                  position: 'insideLeft',
                  fill: '#94A3B8',
                  fontSize: 10,
                }}
              />
              <RechartsTooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="waitSec" name="Avg Wait (sec)" fill="#EF4444" radius={[4, 4, 0, 0]} />
              <Bar dataKey="score" name="Load Score (0–100)" fill="#4388FF" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>

        {/* 6. Environmental Emissions — Area Chart */}
        <ChartContainer
          title="Estimated CO2 Emissions"
          subtitle="Current hourly emissions vs adaptive signal target (tonnes/hr)"
          action={
            <Link to="/ecoflow" className="text-xs text-[#22C55E] hover:underline">
              EcoFlow
            </Link>
          }
        >
          <ResponsiveContainer width="100%" height={255}>
            <AreaChart
              data={analytics.emissionsTrend}
              margin={{ top: 10, right: 16, left: 10, bottom: 20 }}
            >
              <defs>
                <linearGradient id="co2Grad" x1="0" y1="0" x2="0" y2="1">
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
                  value: 'CO2 (tonnes / hr)',
                  angle: -90,
                  position: 'insideLeft',
                  fill: '#94A3B8',
                  fontSize: 10,
                }}
              />
              <RechartsTooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: '11px' }} />
              <Area
                type="monotone"
                dataKey="co2Tons"
                name="Current Estimate (t/hr)"
                stroke="#F59E0B"
                fill="rgba(245, 158, 11, 0.14)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="optimizedTons"
                name="EcoFlow Target (t/hr)"
                stroke="#22C55E"
                fill="url(#co2Grad)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartContainer>
      </section>

      {/* Additional Dashboard Panels: Critical Roads, Top Junctions, Prediction Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Critical Road Segments */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#EAF2FF]">Critical Road Segments</h3>
              <p className="text-xs text-[#94A3B8]">Highest simulated density corridors</p>
            </div>
            <Link to="/live-traffic" className="text-xs text-[#00D5FF] hover:underline">
              Inspect
            </Link>
          </div>
          <div className="space-y-3">
            {criticalRoads.map((road) => (
              <div
                key={road.id}
                className="p-3 rounded-xl bg-[#172438]/75 border border-slate-400/10 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#EAF2FF] truncate">{road.name}</p>
                  <p className="text-[11px] text-[#94A3B8] mt-0.5">
                    {road.avgSpeed} km/h • {road.vehicleCount} veh/hr
                  </p>
                </div>
                <StatusBadge status={road.status}>{road.congestionScore}%</StatusBadge>
              </div>
            ))}
          </div>
        </Card>

        {/* Top Congested Intersections */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#EAF2FF]">Top Congested Intersections</h3>
              <p className="text-xs text-[#94A3B8]">Bottleneck nodes ranked by wait time</p>
            </div>
            <Link to="/junction-iq" className="text-xs text-[#00D5FF] hover:underline">
              Analyze
            </Link>
          </div>
          <div className="space-y-3">
            {topJunctions.map((jnc) => (
              <div
                key={jnc.id}
                className="p-3 rounded-xl bg-[#172438]/75 border border-slate-400/10 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#EAF2FF] truncate">{jnc.name}</p>
                  <p className="text-[11px] text-[#94A3B8] mt-0.5">
                    Wait: {jnc.avgWaitSec}s • Queue: {jnc.queueLengthM}m
                  </p>
                </div>
                <StatusBadge status={jnc.status}>{jnc.congestionScore}</StatusBadge>
              </div>
            ))}
          </div>
        </Card>

        {/* Traffic Prediction Summary */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#EAF2FF]">Traffic Prediction Summary</h3>
              <p className="text-xs text-[#94A3B8]">Simulated short-horizon outlook</p>
            </div>
            <Link to="/prediction" className="text-xs text-[#00D5FF] hover:underline">
              Full Forecast
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {predictions.map((item) => (
              <div
                key={item.horizon}
                className="p-3 rounded-xl bg-[#172438]/75 border border-slate-400/10"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#00D5FF]">{item.horizon}</span>
                  <StatusBadge status={item.surgeLevel} />
                </div>
                <p className="text-lg font-bold text-[#EAF2FF] mt-2 font-display">
                  {item.networkCongestion}%
                </p>
                <p className="text-[11px] text-[#94A3B8]">
                  Est. {item.avgSpeed} km/h ({item.delta})
                </p>
              </div>
            ))}
          </div>
          <div className="mt-3 pt-3 border-t border-slate-400/10 flex items-center justify-between text-[11px] text-[#94A3B8]">
            <span>Simulated client-side estimates</span>
            <Link to="/digital-twin" className="text-[#00D5FF] hover:underline font-medium">
              Test in Digital Twin →
            </Link>
          </div>
        </Card>
      </section>

      {/* Bottleneck Intelligence & Camera Monitoring Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#EAF2FF] flex items-center gap-2">
                <Store className="w-4 h-4 text-[#F59E0B]" />
                Bottleneck Intelligence (D-Mart, Shops, Schools &amp; Malls)
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Everyday retail and public-venue congestion hotspots
              </p>
            </div>
            <Link to="/live-traffic" className="text-xs text-[#00D5FF] hover:underline">
              View All
            </Link>
          </div>
          <div className="space-y-2.5">
            {bottlenecks.slice(0, 3).map((bn) => (
              <div
                key={bn.id}
                className="p-3 rounded-xl bg-[#172438]/75 border border-slate-400/10 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#EAF2FF] truncate">{bn.venue}</p>
                  <p className="text-[11px] text-[#94A3B8] mt-0.5">
                    {bn.category} • Peak {bn.peakWindow} • +{bn.avgDelayMin} min delay
                  </p>
                </div>
                <StatusBadge status={bn.severity} />
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#EAF2FF] flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#00D5FF]" />
                Camera Monitoring System
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Live roadside camera vehicle counts (simulated)
              </p>
            </div>
            <Link to="/live-traffic" className="text-xs text-[#00D5FF] hover:underline">
              Open Feeds
            </Link>
          </div>
          <div className="space-y-2.5">
            {cameras.slice(0, 3).map((cam) => (
              <div
                key={cam.id}
                className="p-3 rounded-xl bg-[#172438]/75 border border-slate-400/10 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#EAF2FF] truncate">
                    <span className="font-mono text-[#00D5FF] mr-1.5">{cam.id}</span>
                    {cam.location}
                  </p>
                  <p className="text-[11px] text-[#94A3B8] mt-0.5">
                    {cam.vehicleCount.toLocaleString()} vehicles/hr • {cam.lastPing}
                  </p>
                </div>
                <StatusBadge
                  status={
                    cam.status === 'Online'
                      ? 'Smooth'
                      : cam.status === 'High Load'
                      ? 'Severe'
                      : 'Moderate'
                  }
                >
                  {cam.status}
                </StatusBadge>
              </div>
            ))}
          </div>
        </Card>
      </section>
    </motion.div>
  );
}
