import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Cpu,
  Clock,
  Car,
  AlertTriangle,
  Gauge,
  ArrowRight,
  GitCompare,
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
import TrafficMap from '../components/TrafficMap';
import {
  Button,
  Card,
  ChartContainer,
  DemoBanner,
  StatusBadge,
} from '../components/UI';
import { trafficApi } from '../services/api';
import {
  DIGITAL_TWIN_SCENARIOS,
  TRAFFIC_ROADS,
  JUNCTIONS,
  TRAFFIC_EVENTS,
  INITIAL_VEHICLES,
} from '../data/mockData';

const SPEED_OPTIONS = [0.5, 1, 2, 4];

const TOOLTIP_STYLE = {
  backgroundColor: '#0D1422',
  border: '1px solid rgba(148,163,184,0.22)',
  borderRadius: '12px',
  color: '#EAF2FF',
  fontSize: '12px',
};

export default function DigitalTwin() {
  const [scenarioId, setScenarioId] = useState('normal');
  const [isPlaying, setIsPlaying] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);
  const [simSeconds, setSimSeconds] = useState(0);
  const [baseRoads, setBaseRoads] = useState(TRAFFIC_ROADS);
  const [junctions, setJunctions] = useState(JUNCTIONS);
  const [events, setEvents] = useState(TRAFFIC_EVENTS);
  const [initialVehicles, setInitialVehicles] = useState(INITIAL_VEHICLES);
  const [vehicles, setVehicles] = useState(INITIAL_VEHICLES);
  const [apiConnected, setApiConnected] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const [simRes, roadRes, jncRes, evtRes, vehRes] = await Promise.all([
        trafficApi.getSimulationState(),
        trafficApi.getLiveRoads(),
        trafficApi.getJunctions(),
        trafficApi.getTrafficEvents(),
        trafficApi.getVehicles(),
      ]);
      if (!active) return;
      if (simRes.data) {
        if (simRes.data.scenarioId) setScenarioId(simRes.data.scenarioId);
        if (simRes.data.speedMultiplier) setSimSpeed(Number(simRes.data.speedMultiplier) || 1);
        if (typeof simRes.data.tickCount === 'number') setSimSeconds(simRes.data.tickCount);
        if (simRes.data.status) setIsPlaying(simRes.data.status === 'running');
      }
      if (Array.isArray(roadRes.data) && roadRes.data.length) setBaseRoads(roadRes.data);
      if (Array.isArray(jncRes.data) && jncRes.data.length) setJunctions(jncRes.data);
      if (Array.isArray(evtRes.data) && evtRes.data.length) setEvents(evtRes.data);
      if (Array.isArray(vehRes.data) && vehRes.data.length) {
        setInitialVehicles(vehRes.data);
        setVehicles(vehRes.data);
      }
      setApiConnected(roadRes.source === 'api');
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const syncControl = (payload) => {
    trafficApi.controlSimulation(payload);
  };

  const scenario = useMemo(
    () =>
      DIGITAL_TWIN_SCENARIOS.find((s) => s.id === scenarioId) ||
      DIGITAL_TWIN_SCENARIOS[0],
    [scenarioId]
  );

  // Build dynamic simulated vehicle fleet based on scenario multiplier
  const scenarioVehicles = useMemo(() => {
    if (scenario.vehicleMultiplier <= 1) return vehicles;
    const extraCount = Math.round(vehicles.length * (scenario.vehicleMultiplier - 1));
    const extras = vehicles.slice(0, extraCount).map((v, idx) => ({
      ...v,
      id: `${v.id}-X${idx}`,
      progress: (v.progress + 0.45) % 1,
    }));
    return [...vehicles, ...extras];
  }, [vehicles, scenario.vehicleMultiplier]);

  // Apply scenario road overrides + slight time-step oscillation
  const simulatedRoads = useMemo(() => {
    const wave = Math.round(Math.sin(simSeconds / 6) * 3);
    return baseRoads.map((r) => {
      const override = scenario.roadOverrides[r.id];
      const baseScore = override ? override.congestionScore : r.congestionScore;
      const score = Math.max(12, Math.min(98, baseScore + wave));
      const speed = override
        ? Math.max(5, override.avgSpeed - Math.round(wave / 2))
        : Math.max(8, Math.round(r.avgSpeed * scenario.speedFactor));
      const status =
        override?.status ||
        (score >= 78
          ? 'Severe'
          : score >= 58
          ? 'Heavy'
          : score >= 35
          ? 'Moderate'
          : 'Smooth');
      return {
        ...r,
        congestionScore: score,
        avgSpeed: speed,
        status,
        density: Math.min(98, score + 2),
      };
    });
  }, [scenario, simSeconds]);

  // Client-side JS simulation tick
  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = Math.max(150, Math.round(500 / simSpeed));
    const timer = setInterval(() => {
      setSimSeconds((s) => s + 1);
      setVehicles((prev) =>
        prev.map((v) => {
          const roadOverride = scenario.roadOverrides[v.roadId];
          const effectiveSpeed = roadOverride
            ? roadOverride.avgSpeed
            : v.speed * scenario.speedFactor;
          const delta = (effectiveSpeed / 1200) * simSpeed;
          const next = v.progress + delta;
          return { ...v, progress: next > 1 ? next - 1 : next };
        })
      );
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isPlaying, simSpeed, scenario]);

  const handleReset = () => {
    setSimSeconds(0);
    setVehicles(initialVehicles);
    setSimSpeed(1);
    setIsPlaying(true);
    syncControl({ scenario_id: scenarioId, status: 'running', speed_multiplier: 1.0, reset: true });
  };

  const formattedSimTime = useMemo(() => {
    const mins = String(Math.floor(simSeconds / 60)).padStart(2, '0');
    const secs = String(simSeconds % 60).padStart(2, '0');
    return `T+ ${mins}:${secs}`;
  }, [simSeconds]);

  const activeCongestionCount = useMemo(
    () =>
      simulatedRoads.filter((r) => r.status === 'Severe' || r.status === 'Heavy').length,
    [simulatedRoads]
  );

  const beforeAfterChartData = useMemo(
    () => [
      {
        metric: 'Avg Speed (km/h)',
        Before: scenario.beforeMetrics.avgSpeed,
        After: scenario.afterMetrics.avgSpeed,
      },
      {
        metric: 'Avg Wait (sec)',
        Before: scenario.beforeMetrics.waitSec,
        After: scenario.afterMetrics.waitSec,
      },
      {
        metric: 'Gridlock Risk (%)',
        Before: scenario.beforeMetrics.gridlockRisk,
        After: scenario.afterMetrics.gridlockRisk,
      },
      {
        metric: 'CO2 (t/hr)',
        Before: scenario.beforeMetrics.co2TonsHr,
        After: scenario.afterMetrics.co2TonsHr,
      },
    ],
    [scenario]
  );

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
              label={apiConnected ? 'Live Digital Twin' : 'Interactive Digital Twin'}
              description={
                apiConnected
                  ? 'Live scenario testing with synchronized network state'
                  : 'Interactive traffic flow & cascade testing'
              }
            />
          </div>
          <h2 className="text-2xl font-bold text-[#EAF2FF] font-display">
            Urban Digital Twin Simulation
          </h2>
          <p className="text-xs sm:text-sm text-[#94A3B8] mt-0.5">
            Test stress scenarios, control simulation speed, and inspect before-and-after network cascade effects.
          </p>
        </div>

        {/* Simulation Playback Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={isPlaying ? 'secondary' : 'primary'}
            size="sm"
            icon={isPlaying ? Pause : Play}
            onClick={() => {
              const next = !isPlaying;
              setIsPlaying(next);
              syncControl({ status: next ? 'running' : 'paused' });
            }}
          >
            {isPlaying ? 'Pause' : 'Play'}
          </Button>
          <Button variant="secondary" size="sm" icon={RotateCcw} onClick={handleReset}>
            Reset
          </Button>
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#121D2D] border border-slate-400/15">
            <span className="text-[11px] text-[#94A3B8] px-2">Speed:</span>
            {SPEED_OPTIONS.map((spd) => (
              <button
                key={spd}
                onClick={() => {
                  setSimSpeed(spd);
                  syncControl({ speed_multiplier: spd });
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  simSpeed === spd
                    ? 'bg-[#00D5FF] text-[#080D18]'
                    : 'text-[#94A3B8] hover:text-[#EAF2FF]'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Simulation Telemetry Bar + Scenario Selector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <Card className="xl:col-span-5 p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <label
              htmlFor="scenario-select"
              className="text-xs font-semibold uppercase tracking-wider text-[#00D5FF] flex items-center gap-1.5"
            >
              <Cpu className="w-4 h-4" /> Simulation Scenario
            </label>
            <StatusBadge status={isPlaying ? 'Smooth' : 'Watch'}>
              {isPlaying ? 'RUNNING' : 'PAUSED'}
            </StatusBadge>
          </div>

          <select
            id="scenario-select"
            value={scenarioId}
            onChange={(e) => {
              const nextId = e.target.value;
              setScenarioId(nextId);
              setSimSeconds(0);
              syncControl({ scenario_id: nextId, reset: true });
            }}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D18] border border-slate-400/20 text-sm font-medium text-[#EAF2FF] focus:outline-none focus:border-[#00D5FF]/50 cursor-pointer"
          >
            {DIGITAL_TWIN_SCENARIOS.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.name}
              </option>
            ))}
          </select>

          <p className="text-xs text-[#94A3B8]">{scenario.description}</p>
        </Card>

        <div className="xl:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card className="p-4 flex flex-col justify-between">
            <span className="text-[11px] text-[#94A3B8] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#00D5FF]" /> Sim Time
            </span>
            <p className="text-xl font-bold text-[#EAF2FF] font-display tabular-nums mt-2">
              {formattedSimTime}
            </p>
            <span className="text-[11px] text-[#94A3B8]">Speed {simSpeed}x</span>
          </Card>

          <Card className="p-4 flex flex-col justify-between">
            <span className="text-[11px] text-[#94A3B8] flex items-center gap-1.5">
              <Car className="w-3.5 h-3.5 text-[#4388FF]" /> Active Vehicles
            </span>
            <p className="text-xl font-bold text-[#EAF2FF] font-display mt-2">
              {scenarioVehicles.length}
            </p>
            <span className="text-[11px] text-[#94A3B8]">Simulated agents</span>
          </Card>

          <Card className="p-4 flex flex-col justify-between">
            <span className="text-[11px] text-[#94A3B8] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-[#F59E0B]" /> Congested Roads
            </span>
            <p className="text-xl font-bold text-[#EAF2FF] font-display mt-2">
              {activeCongestionCount} / {simulatedRoads.length}
            </p>
            <span className="text-[11px] text-[#94A3B8]">Heavy or Severe</span>
          </Card>

          <Card className="p-4 flex flex-col justify-between">
            <span className="text-[11px] text-[#94A3B8] flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-[#22C55E]" /> Est. Speed
            </span>
            <p className="text-xl font-bold text-[#EAF2FF] font-display mt-2">
              {scenario.afterMetrics.avgSpeed} km/h
            </p>
            <span className="text-[11px] text-[#94A3B8]">Scenario steady-state</span>
          </Card>
        </div>
      </div>

      {/* Interactive Digital Twin Map */}
      <TrafficMap
        roads={simulatedRoads}
        junctions={junctions}
        events={events}
        vehicles={scenarioVehicles}
        heightClass="h-[420px] sm:h-[500px]"
        title={`Digital Twin Canvas — ${scenario.name}`}
        subtitle="Animated simulated vehicles moving across dynamically updated road states"
      />

      {/* Before-and-After Scenario Comparison + Cascade Propagation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <ChartContainer
            title="Before-and-After Scenario Comparison"
            subtitle={`Comparing normal state vs "${scenario.name}" simulated impact`}
            badge={<StatusBadge status="Simulated" />}
          >
            <ResponsiveContainer width="100%" height={270}>
              <BarChart
                data={beforeAfterChartData}
                margin={{ top: 10, right: 16, left: 10, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis
                  dataKey="metric"
                  stroke="#94A3B8"
                  fontSize={11}
                  label={{
                    value: 'Traffic Metric & Unit',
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
                    value: 'Measured Value',
                    angle: -90,
                    position: 'insideLeft',
                    fill: '#94A3B8',
                    fontSize: 10,
                  }}
                />
                <RechartsTooltip contentStyle={TOOLTIP_STYLE} />
                <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="Before" name="Before Scenario" fill="#4388FF" radius={[4, 4, 0, 0]} />
                <Bar dataKey="After" name="After Scenario" fill="#00D5FF" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>

        <Card className="lg:col-span-5 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-[#EAF2FF] flex items-center gap-2">
                <GitCompare className="w-4 h-4 text-[#8B5CF6]" />
                Cross-Road Cascade Impact
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Connected corridor spillback for {scenario.name}
              </p>
            </div>
            <StatusBadge status="Simulated" />
          </div>

          <div className="space-y-3">
            {scenario.cascadeLinks.map((link) => (
              <div
                key={`${link.from}-${link.to}`}
                className="p-3.5 rounded-xl bg-[#172438]/75 border border-slate-400/12"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#EAF2FF]">
                  <span>{link.from}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#00D5FF]" />
                  <span className="text-[#00D5FF]">{link.to}</span>
                </div>
                <p className="text-xs text-[#94A3B8] mt-1">{link.effect}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-400/10 text-xs">
            <div className="p-3 rounded-xl bg-[#0D1422]">
              <span className="text-[#94A3B8]">Before Wait Time</span>
              <p className="text-base font-bold text-[#EAF2FF] mt-0.5">
                {scenario.beforeMetrics.waitSec}s
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#0D1422]">
              <span className="text-[#94A3B8]">After Wait Time</span>
              <p className="text-base font-bold text-[#00D5FF] mt-0.5">
                {scenario.afterMetrics.waitSec}s
              </p>
            </div>
          </div>
        </Card>
      </div>
    </motion.div>
  );
}
