import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  Route,
  ArrowRightLeft,
  Search,
  Clock,
  Navigation,
  Fuel,
  ShieldCheck,
  Sparkles,
  GitCommitHorizontal,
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
  ROUTE_LOCATIONS,
  findRoutesForPair,
  TRAFFIC_ROADS,
  JUNCTIONS,
  TRAFFIC_EVENTS,
} from '../data/mockData';

const TOOLTIP_STYLE = {
  backgroundColor: '#19191B',
  border: '1px solid rgba(237,237,237,0.12)',
  borderRadius: '10px',
  color: '#EDEDED',
  fontSize: '12px',
};

export default function RouteShield() {
  const [locations, setLocations] = useState(ROUTE_LOCATIONS);
  const [roads, setRoads] = useState(TRAFFIC_ROADS);
  const [junctions, setJunctions] = useState(JUNCTIONS);
  const [events, setEvents] = useState(TRAFFIC_EVENTS);

  const [originId, setOriginId] = useState('jnc-anil-kumble');
  const [destinationId, setDestinationId] = useState('jnc-bellandur');
  const [candidateRoutes, setCandidateRoutes] = useState(() =>
    findRoutesForPair('loc-mg', 'loc-bellandur')
  );
  const [selectedRouteId, setSelectedRouteId] = useState(null);
  const [loadingRoutes, setLoadingRoutes] = useState(false);
  const [apiConnected, setApiConnected] = useState(false);
  const [graphStats, setGraphStats] = useState({ junctionCount: 12, activeRoadEdges: 18 });
  const [errorMsg, setErrorMsg] = useState('');

  const runOptimization = useCallback(async (origId, destId, saveToDb = false) => {
    if (!origId || !destId || origId === destId) return;
    setLoadingRoutes(true);
    setErrorMsg('');
    const res = await trafficApi.optimizeRoutes(origId, destId, saveToDb);
    const nextRoutes = res.data?.routes || [];
    if (nextRoutes.length > 0) {
      setCandidateRoutes(nextRoutes);
      setSelectedRouteId(nextRoutes[0].id);
    }
    if (res.data?.graphStats) {
      setGraphStats(res.data.graphStats);
    }
    setApiConnected(res.source === 'api');
    if (res.source !== 'api' && res.error) {
      setErrorMsg('Using local fallback routes (backend offline)');
    }
    setLoadingRoutes(false);
  }, []);

  useEffect(() => {
    let active = true;
    async function hydrate() {
      const [locRes, roadRes, jncRes, evtRes] = await Promise.all([
        trafficApi.getRouteLocations(),
        trafficApi.getLiveRoads(),
        trafficApi.getJunctions(),
        trafficApi.getTrafficEvents(),
      ]);
      if (!active) return;

      if (Array.isArray(roadRes.data) && roadRes.data.length) setRoads(roadRes.data);
      if (Array.isArray(jncRes.data) && jncRes.data.length) setJunctions(jncRes.data);
      if (Array.isArray(evtRes.data) && evtRes.data.length) setEvents(evtRes.data);

      let initialOrig = 'jnc-anil-kumble';
      let initialDest = 'jnc-bellandur';
      if (Array.isArray(locRes.data) && locRes.data.length >= 2) {
        setLocations(locRes.data);
        const hasDefaultOrig = locRes.data.some((l) => l.id === initialOrig);
        const hasDefaultDest = locRes.data.some((l) => l.id === initialDest);
        initialOrig = hasDefaultOrig ? initialOrig : locRes.data[0].id;
        initialDest = hasDefaultDest ? initialDest : locRes.data[1].id;
        setOriginId(initialOrig);
        setDestinationId(initialDest);
      }
      await runOptimization(initialOrig, initialDest, false);
    }
    hydrate();
    return () => {
      active = false;
    };
  }, [runOptimization]);

  const activeRoute = useMemo(
    () => candidateRoutes.find((r) => r.id === selectedRouteId) || candidateRoutes[0],
    [candidateRoutes, selectedRouteId]
  );

  const handleSearchRoutes = async (e) => {
    e.preventDefault();
    if (originId === destinationId) return;
    await runOptimization(originId, destinationId, true);
  };

  const handleSwap = () => {
    setOriginId(destinationId);
    setDestinationId(originId);
  };

  const comparisonData = useMemo(
    () =>
      candidateRoutes.map((r) => ({
        name: r.algorithm || r.badge,
        timeMin: r.estimatedTimeMin,
        congestion: r.congestionScore,
        distanceKm: r.distanceKm,
      })),
    [candidateRoutes]
  );

  const originLoc = locations.find((l) => l.id === originId);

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
          <div className="mb-1.5">
            <DemoBanner
              label={apiConnected ? 'Live Dijkstra & A* Routing' : 'Standby Route Mode'}
              description={
                apiConnected
                  ? `Active city road graph (${graphStats.junctionCount} junctions · ${graphStats.activeRoadEdges} road links)`
                  : 'Local corridor routing'
              }
            />
          </div>
          <h2 className="text-2xl font-bold text-[#EDEDED] font-display">
            RouteShield — Dijkstra &amp; A* Route Optimization
          </h2>
          <p className="text-xs sm:text-sm text-[#A1A1A6] mt-0.5">
            Compare shortest-distance (Dijkstra) and congestion-aware (A*) paths directly on the Nexora City street map.
          </p>
        </div>
      </div>

      {/* Origin / Destination Search Bar */}
      <Card className="p-4 sm:p-5">
        <form
          onSubmit={handleSearchRoutes}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-4">
            <label className="block text-[11px] font-semibold text-[#A1A1A6] uppercase tracking-wider mb-1.5">
              Origin Junction
            </label>
            <select
              value={originId}
              onChange={(e) => setOriginId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#141415] border border-[#EDEDED]/[0.1] text-xs text-[#EDEDED] focus:outline-none focus:border-[#22D3EE]/60 cursor-pointer"
            >
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.code ? `${loc.code} · ${loc.name}` : loc.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-1 flex justify-center">
            <button
              type="button"
              onClick={handleSwap}
              className="p-2.5 rounded-xl bg-[#232325] border border-[#EDEDED]/[0.1] text-[#22D3EE] hover:bg-[#2C2C2F] cursor-pointer"
              title="Swap origin and destination"
              aria-label="Swap origin and destination"
            >
              <ArrowRightLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="md:col-span-4">
            <label className="block text-[11px] font-semibold text-[#A1A1A6] uppercase tracking-wider mb-1.5">
              Destination Junction
            </label>
            <select
              value={destinationId}
              onChange={(e) => setDestinationId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#141415] border border-[#EDEDED]/[0.1] text-xs text-[#EDEDED] focus:outline-none focus:border-[#22D3EE]/60 cursor-pointer"
            >
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.code ? `${loc.code} · ${loc.name}` : loc.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <Button
              type="submit"
              variant="primary"
              className="w-full py-2.5"
              icon={Search}
              disabled={originId === destinationId || loadingRoutes}
            >
              {loadingRoutes
                ? 'Computing Graph...'
                : originId === destinationId
                ? 'Select Distinct Junctions'
                : 'Optimize Route'}
            </Button>
          </div>
        </form>
        {errorMsg && <p className="text-[11px] text-[#E5A93C] mt-2">{errorMsg}</p>}
      </Card>

      {/* Route Cards + Interactive Map */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Route Options List */}
        <div className="xl:col-span-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#EDEDED] flex items-center gap-2">
              <Route className="w-4 h-4 text-[#22D3EE]" />
              Algorithm Routes ({candidateRoutes.length})
            </h3>
            <div className="flex items-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 text-[#22D3EE]">
                <span className="w-2 h-2 rounded-full bg-[#22D3EE]" /> A*
              </span>
              <span className="inline-flex items-center gap-1 text-[#A855F7]">
                <span className="w-2 h-2 rounded-full bg-[#A855F7]" /> Dijkstra
              </span>
              <span className="inline-flex items-center gap-1 text-[#E5A93C]">
                <span className="w-2 h-2 rounded-full bg-[#E5A93C]" /> Alt
              </span>
            </div>
          </div>

          {candidateRoutes.map((rt) => {
            const isSelected = activeRoute?.id === rt.id;
            const timeSaved = Math.max(0, Math.round((rt.baselineTimeMin - rt.estimatedTimeMin) * 10) / 10);
            const algoColor =
              rt.routeColor ||
              (rt.algorithm === 'A*'
                ? '#22D3EE'
                : rt.algorithm === 'Dijkstra'
                ? '#A855F7'
                : '#E5A93C');
            return (
              <div
                key={rt.id}
                onClick={() => setSelectedRouteId(rt.id)}
                style={{ borderLeftWidth: '4px', borderLeftColor: algoColor }}
                className={`rounded-xl p-4 border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#232325] border-[#22D3EE]/50'
                    : 'bg-[#19191B] border-[#EDEDED]/[0.08] hover:border-[#EDEDED]/20'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border"
                        style={{
                          color: algoColor,
                          backgroundColor: `${algoColor}1F`,
                          borderColor: `${algoColor}55`,
                        }}
                      >
                        <Sparkles className="w-3 h-3" /> {rt.badge}
                      </span>
                      <StatusBadge status={rt.trafficCondition} />
                    </div>
                    <h4 className="text-sm font-semibold text-[#EDEDED] mt-2">{rt.name}</h4>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-[#EDEDED]/[0.06] text-xs">
                  <div>
                    <span className="text-[10px] text-[#85858B] flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Est. Time
                    </span>
                    <p className="font-bold text-[#EDEDED] mt-0.5 font-mono tabular-nums">
                      {rt.estimatedTimeMin} min
                      {timeSaved > 0 && (
                        <span className="text-[10px] text-[#4CC38A] ml-1">
                          (-{timeSaved}m)
                        </span>
                      )}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#85858B] flex items-center gap-1">
                      <Navigation className="w-3 h-3" /> Distance
                    </span>
                    <p className="font-bold text-[#EDEDED] mt-0.5 font-mono tabular-nums">
                      {rt.distanceKm} km
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#85858B] flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" /> Congestion
                    </span>
                    <p className="font-bold text-[#22D3EE] mt-0.5 font-mono tabular-nums">
                      {rt.congestionScore}/100
                    </p>
                  </div>
                </div>

                {Array.isArray(rt.pathRoadCodes) && rt.pathRoadCodes.length > 0 && (
                  <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-mono text-[#A1A1A6]">
                    <GitCommitHorizontal className="w-3.5 h-3.5 text-[#85858B] shrink-0" />
                    <span className="truncate">{rt.pathRoadCodes.join(' → ')}</span>
                  </div>
                )}

                <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-[#85858B]">
                  <span className="inline-flex items-center gap-1 shrink-0">
                    <Fuel className="w-3 h-3 text-[#4CC38A]" />
                    {rt.fuelLiters}L · {rt.co2Kg} kg CO2
                  </span>
                  <span className="text-[#A1A1A6] truncate">{rt.highlights}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Route Map Visualization */}
        <div className="xl:col-span-7 space-y-6">
          <TrafficMap
            roads={roads}
            junctions={junctions}
            events={events}
            routes={candidateRoutes}
            selectedRouteId={activeRoute?.id}
            onSelectRoute={(r) => setSelectedRouteId(r.id)}
            focusCenter={originLoc?.coords}
            focusZoom={12}
            initialLayers={{
              roads: true,
              vehicles: false,
              junctions: true,
              events: true,
              heatmap: false,
              routes: true,
            }}
            heightClass="h-[420px] sm:h-[480px]"
            title="FlowNex AI – Nexora City RouteShield Map"
            subtitle={
              activeRoute
                ? `Selected (${activeRoute.algorithmLabel}): ${activeRoute.name} · A* (Cyan) vs Dijkstra (Purple)`
                : 'A* (Cyan) vs Dijkstra (Purple) recommended routes'
            }
          />
        </div>
      </div>

      {/* Route Comparison Chart */}
      <ChartContainer
        title="Route Comparison: A* vs Dijkstra vs Alternative"
        subtitle="Estimated travel time (minutes) and congestion score (0–100) across live graph routes"
        badge={
          <StatusBadge status={apiConnected ? 'Optimal' : 'Simulated'}>
            {apiConnected ? 'FastAPI Graph' : 'Fallback'}
          </StatusBadge>
        }
      >
        <ResponsiveContainer width="100%" height={260}>
          <BarChart
            data={comparisonData}
            margin={{ top: 10, right: 16, left: 10, bottom: 20 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(237,237,237,0.08)" />
            <XAxis
              dataKey="name"
              stroke="#85858B"
              fontSize={11}
              label={{
                value: 'Routing Algorithm',
                position: 'insideBottom',
                offset: -12,
                fill: '#85858B',
                fontSize: 10,
              }}
            />
            <YAxis
              stroke="#85858B"
              fontSize={11}
              label={{
                value: 'Minutes / Score (0–100)',
                angle: -90,
                position: 'insideLeft',
                fill: '#85858B',
                fontSize: 10,
              }}
            />
            <RechartsTooltip contentStyle={TOOLTIP_STYLE} />
            <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: '11px' }} />
            <Bar dataKey="timeMin" name="Travel Time (min)" fill="#22D3EE" radius={[4, 4, 0, 0]} />
            <Bar
              dataKey="congestion"
              name="Congestion Score (0–100)"
              fill="#A855F7"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartContainer>
    </motion.div>
  );
}
