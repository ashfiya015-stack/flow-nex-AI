import React, { useEffect, useState } from 'react';
import {
  TrendingUp,
  Clock,
  ShieldAlert,
  Waves,
  ArrowRight,
  Gauge,
  AlertTriangle,
} from 'lucide-react';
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
import {
  Card,
  ChartContainer,
  DemoBanner,
  ProgressBar,
  StatusBadge,
  Tabs,
} from '../components/UI';
import { trafficApi } from '../services/api';
import {
  PREDICTION_HORIZONS,
  FORECAST_TIMELINE_SERIES,
  PREDICTED_HIGH_RISK_ROADS,
  CONGESTION_PROPAGATION_CHAINS,
} from '../data/mockData';

const TOOLTIP_STYLE = {
  backgroundColor: '#0D1422',
  border: '1px solid rgba(148,163,184,0.22)',
  borderRadius: '12px',
  color: '#EAF2FF',
  fontSize: '12px',
};

export default function TrafficPrediction() {
  const [selectedHorizon, setSelectedHorizon] = useState('15-Min');
  const [modeTab, setModeTab] = useState('all');
  const [horizons, setHorizons] = useState(PREDICTION_HORIZONS);
  const [timeline, setTimeline] = useState(FORECAST_TIMELINE_SERIES);
  const [highRiskRoads, setHighRiskRoads] = useState(PREDICTED_HIGH_RISK_ROADS);
  const [propagationChains, setPropagationChains] = useState(CONGESTION_PROPAGATION_CHAINS);
  const [apiConnected, setApiConnected] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const res = await trafficApi.getPredictionsFull();
      if (!active) return;
      if (res.data?.horizons?.length) setHorizons(res.data.horizons);
      if (res.data?.timeline?.length) setTimeline(res.data.timeline);
      if (res.data?.highRiskRoads?.length) setHighRiskRoads(res.data.highRiskRoads);
      if (res.data?.propagationChains?.length) setPropagationChains(res.data.propagationChains);
      setApiConnected(res.source === 'api');
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const activeForecast =
    horizons.find((h) => h.horizon === selectedHorizon) ||
    horizons[2] ||
    horizons[0];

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
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <DemoBanner
              label={apiConnected ? 'Live AI/ML Forecast' : 'Forecast Standby'}
              description={
                apiConnected
                  ? 'Linear regression + EWMA congestion & anomaly forecast'
                  : 'Pre-calculated demonstration forecasts'
              }
            />
          </div>
          <h2 className="text-2xl font-bold text-[#EAF2FF] font-display">
            Traffic Prediction &amp; Surge Forecasting
          </h2>
          <p className="text-xs sm:text-sm text-[#94A3B8] mt-0.5">
            Simulated 5 to 30-minute corridor congestion outlooks, surge indicators, and cascade propagation paths.
          </p>
        </div>

        <Tabs
          activeTab={modeTab}
          onChange={setModeTab}
          tabs={[
            { id: 'all', label: 'Combined View' },
            { id: 'unmitigated', label: 'Baseline Risk' },
            { id: 'adaptive', label: 'With Signal Sync' },
          ]}
        />
      </div>

      {/* 4 Horizon Forecast Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {horizons.map((item) => {
          const isSelected = item.horizon === selectedHorizon;
          return (
            <button
              key={item.horizon}
              onClick={() => setSelectedHorizon(item.horizon)}
              className={`text-left rounded-2xl p-5 border transition-all cursor-pointer ${
                isSelected
                  ? 'bg-[#172438] border-[#00D5FF]/50 shadow-[0_0_24px_rgba(0,213,255,0.12)]'
                  : 'bg-[#121D2D] border-slate-400/12 hover:border-slate-400/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00D5FF]">
                  <Clock className="w-3.5 h-3.5" />
                  {item.horizon} Forecast
                </span>
                <StatusBadge status={item.surgeLevel} />
              </div>

              <div className="mt-3 flex items-baseline justify-between">
                <div>
                  <span className="text-2xl font-bold text-[#EAF2FF] font-display">
                    {item.networkCongestion}%
                  </span>
                  <span className="text-xs text-[#94A3B8] ml-1.5">congestion</span>
                </div>
                <span className="text-xs font-semibold text-[#F59E0B]">{item.delta}</span>
              </div>

              <div className="mt-3 space-y-1.5 text-xs text-[#94A3B8]">
                <div className="flex justify-between">
                  <span>Est. Network Speed:</span>
                  <strong className="text-[#EAF2FF]">{item.avgSpeed} km/h</strong>
                </div>
                <div className="flex justify-between">
                  <span>Gridlock Risk (Sim):</span>
                  <strong className="text-[#EAF2FF]">{item.gridlockProbability}%</strong>
                </div>
              </div>

              <p className="mt-3 pt-2.5 border-t border-slate-400/10 text-[11px] text-[#94A3B8]">
                {item.note}
              </p>
            </button>
          );
        })}
      </div>

      {/* Forecast Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7">
          <ChartContainer
            title="30-Minute Congestion Forecast Timeline"
            subtitle="Simulated unmitigated surge vs adaptive signal coordination estimate"
            badge={<StatusBadge status="Simulated" />}
          >
            <ResponsiveContainer width="100%" height={270}>
              <AreaChart
                data={timeline}
                margin={{ top: 10, right: 16, left: 10, bottom: 20 }}
              >
                <defs>
                  <linearGradient id="projGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EF4444" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="optGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00D5FF" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#00D5FF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis
                  dataKey="step"
                  stroke="#94A3B8"
                  fontSize={11}
                  label={{
                    value: 'Forecast Horizon (minutes)',
                    position: 'insideBottom',
                    offset: -12,
                    fill: '#94A3B8',
                    fontSize: 10,
                  }}
                />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={11}
                  domain={[40, 100]}
                  label={{
                    value: 'Congestion Level (%)',
                    angle: -90,
                    position: 'insideLeft',
                    fill: '#94A3B8',
                    fontSize: 10,
                  }}
                />
                <RechartsTooltip contentStyle={TOOLTIP_STYLE} />
                <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: '11px' }} />
                {(modeTab === 'all' || modeTab === 'unmitigated') && (
                  <Area
                    type="monotone"
                    dataKey="projected"
                    name="Unmitigated Estimate (%)"
                    stroke="#EF4444"
                    fill="url(#projGrad)"
                    strokeWidth={2.5}
                  />
                )}
                {(modeTab === 'all' || modeTab === 'adaptive') && (
                  <Area
                    type="monotone"
                    dataKey="optimized"
                    name="Adaptive Signal Estimate (%)"
                    stroke="#00D5FF"
                    fill="url(#optGrad)"
                    strokeWidth={2.5}
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>

        <div className="xl:col-span-5">
          <ChartContainer
            title="Expected Traffic Surge Volume"
            subtitle="Projected vehicles on network over next 30 minutes (vehicles)"
          >
            <ResponsiveContainer width="100%" height={270}>
              <BarChart
                data={timeline}
                margin={{ top: 10, right: 16, left: 10, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis
                  dataKey="step"
                  stroke="#94A3B8"
                  fontSize={11}
                  label={{
                    value: 'Forecast Horizon (minutes)',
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
                    value: 'Projected Vehicles',
                    angle: -90,
                    position: 'insideLeft',
                    fill: '#94A3B8',
                    fontSize: 10,
                  }}
                />
                <RechartsTooltip contentStyle={TOOLTIP_STYLE} />
                <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: '11px' }} />
                <Bar
                  dataKey="volume"
                  name="Projected Vehicles (count)"
                  fill="#4388FF"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>
      </div>

      {/* Network Impact Visualization + Congestion Propagation Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Network Impact Panel */}
        <Card className="lg:col-span-5 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-[#EAF2FF] flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#F59E0B]" />
                Network Impact ({activeForecast.horizon})
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Simulated impact breakdown for selected horizon
              </p>
            </div>
            <StatusBadge status={activeForecast.surgeLevel} />
          </div>

          <div className="space-y-3.5 pt-1">
            <ProgressBar
              label="Gridlock Cascade Probability (Sim)"
              value={activeForecast.gridlockProbability}
              color={activeForecast.gridlockProbability > 65 ? '#EF4444' : '#F59E0B'}
            />
            <ProgressBar
              label="Corridor Capacity Utilization"
              value={activeForecast.networkCongestion}
              color="#00D5FF"
            />
            <ProgressBar
              label="Adaptive Signal Mitigation Potential"
              value={Math.max(20, 100 - activeForecast.minutes)}
              color="#22C55E"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-[#0D1422] border border-slate-400/12 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Gauge className="w-4 h-4 text-[#00D5FF]" />
              <div>
                <p className="text-xs font-semibold text-[#EAF2FF]">Estimated Speed Floor</p>
                <p className="text-[11px] text-[#94A3B8]">Across primary ring corridors</p>
              </div>
            </div>
            <span className="text-lg font-bold text-[#EAF2FF] font-display">
              {activeForecast.avgSpeed} km/h
            </span>
          </div>
        </Card>

        {/* Congestion Propagation Panels */}
        <Card className="lg:col-span-7 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-[#EAF2FF] flex items-center gap-2">
                <Waves className="w-4 h-4 text-[#8B5CF6]" />
                Congestion Propagation Chains (Simulated)
              </h3>
              <p className="text-xs text-[#94A3B8]">
                How upstream bottlenecks cascade into neighboring arterials
              </p>
            </div>
            <StatusBadge status="Simulated" />
          </div>

          <div className="space-y-4">
            {propagationChains.map((chain) => (
              <div
                key={chain.id}
                className="p-4 rounded-xl bg-[#172438]/75 border border-slate-400/12"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#EF4444] mb-3">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Trigger: {chain.origin}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {chain.hops.map((hop, idx) => (
                    <div
                      key={hop.node}
                      className="relative p-3 rounded-xl bg-[#0D1422] border border-slate-400/12"
                    >
                      <div className="flex items-center justify-between text-[11px] text-[#00D5FF] font-semibold">
                        <span>Hop {idx + 1}</span>
                        <span>{hop.eta}</span>
                      </div>
                      <p className="text-xs font-semibold text-[#EAF2FF] mt-1">{hop.node}</p>
                      <p className="text-[11px] text-[#F59E0B] mt-1 flex items-center gap-1">
                        <ArrowRight className="w-3 h-3" /> {hop.impact}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Predicted High-Risk Roads */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#EAF2FF] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#00D5FF]" />
              Predicted High-Risk Roads (Simulated Estimates)
            </h3>
            <p className="text-xs text-[#94A3B8]">
              Corridors projected to exceed saturation thresholds within 30 minutes
            </p>
          </div>
          <StatusBadge status="Simulated" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-400/15 text-[11px] uppercase tracking-wider text-[#94A3B8]">
                <th className="py-3 pr-4">Corridor</th>
                <th className="py-3 px-4">Current Index</th>
                <th className="py-3 px-4">+15m Estimate</th>
                <th className="py-3 px-4">+30m Estimate</th>
                <th className="py-3 px-4">Surge Indicator</th>
                <th className="py-3 pl-4">Primary Trigger</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-400/10 text-xs">
              {highRiskRoads.map((row) => (
                <tr key={row.id} className="hover:bg-[#172438]/50 transition-colors">
                  <td className="py-3.5 pr-4 font-semibold text-[#EAF2FF]">{row.road}</td>
                  <td className="py-3.5 px-4 text-[#94A3B8]">{row.currentScore}%</td>
                  <td className="py-3.5 px-4 font-semibold text-[#F59E0B]">
                    {row.forecast15m}%
                  </td>
                  <td className="py-3.5 px-4 font-bold text-[#EF4444]">
                    {row.forecast30m}%
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status="High">{row.surgeIndicator}</StatusBadge>
                  </td>
                  <td className="py-3.5 pl-4 text-[#94A3B8]">{row.trigger}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </motion.div>
  );
}
