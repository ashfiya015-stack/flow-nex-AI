import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Radio,
  Car,
  Gauge,
  AlertTriangle,
  Waves,
  Play,
  Pause,
  Filter,
  Camera,
  Store,
  RefreshCw,
  Clock,
} from 'lucide-react';
import { motion } from 'framer-motion';
import TrafficMap from '../components/TrafficMap';
import AlertCard from '../components/AlertCard';
import StatCard from '../components/StatCard';
import {
  Button,
  Card,
  DemoBanner,
  EmptyState,
  ProgressBar,
  StatusBadge,
} from '../components/UI';
import {
  TRAFFIC_ROADS,
  JUNCTIONS,
  TRAFFIC_EVENTS,
  INITIAL_VEHICLES,
  BOTTLENECK_INTELLIGENCE,
  TRAFFIC_CAMERAS,
  getTrafficStatusFromCongestion,
} from '../data/mockData';
import { trafficApi } from '../services/api';
import { useWebSocket } from '../hooks/useWebSocket';

const STATUS_FILTERS = ['All', 'Smooth', 'Moderate', 'Heavy', 'Severe'];
const VEHICLE_TYPES = ['All', 'Car', 'EV', 'Bus', 'Truck', 'Two-Wheeler', 'Emergency'];
const BOTTLENECK_CATEGORIES = ['All', 'D-Mart & Retail', 'Grocery & Market', 'Malls', 'Schools', 'Events'];
const CAMERA_STATUS_FILTERS = ['All', 'Online', 'High Load', 'Maintenance'];

export default function LiveTraffic() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [vehicleFilter, setVehicleFilter] = useState('All');
  const [bottleneckCategory, setBottleneckCategory] = useState('All');
  const [cameraStatusFilter, setCameraStatusFilter] = useState('All');
  const [simPlaying, setSimPlaying] = useState(true);
  const [roads, setRoads] = useState(TRAFFIC_ROADS);
  const [junctions, setJunctions] = useState(JUNCTIONS);
  const [events, setEvents] = useState(TRAFFIC_EVENTS);
  const [vehicles, setVehicles] = useState(INITIAL_VEHICLES);
  const [bottlenecks, setBottlenecks] = useState(BOTTLENECK_INTELLIGENCE);
  const [cameras, setCameras] = useState(TRAFFIC_CAMERAS);
  const [apiConnected, setApiConnected] = useState(false);
  const [selectedRoad, setSelectedRoad] = useState(TRAFFIC_ROADS[0]);
  const [focusCenter, setFocusCenter] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  // Subscribe to FastAPI WebSocket snapshots for real-time road & vehicle streaming
  const { status: wsStatus } = useWebSocket({
    enabled: !trafficApi.isDemoMode() && simPlaying,
    onMessage: (msg) => {
      if (msg?.type !== 'traffic_snapshot') return;
      if (Array.isArray(msg.roads) && msg.roads.length) {
        const updateMap = {};
        msg.roads.forEach((u) => {
          updateMap[u.id] = u;
        });
        setRoads((prev) =>
          prev.map((r) => (updateMap[r.id] ? { ...r, ...updateMap[r.id] } : r))
        );
      }
      if (Array.isArray(msg.vehicles) && msg.vehicles.length) {
        const vehMap = {};
        msg.vehicles.forEach((u) => {
          vehMap[u.id] = u;
        });
        setVehicles((prev) =>
          prev.map((v) => (vehMap[v.id] ? { ...v, ...vehMap[v.id] } : v))
        );
      }
      setLastUpdated(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    },
  });

  // Hydrate full live traffic state from FastAPI + SQLite (with mock fallback)
  useEffect(() => {
    let cancelled = false;
    async function hydrateFromApi() {
      const [roadRes, vehicleRes, jncRes, evtRes, bnRes, camRes] = await Promise.all([
        trafficApi.getLiveRoads(),
        trafficApi.getVehicles(),
        trafficApi.getJunctions(),
        trafficApi.getTrafficEvents(),
        trafficApi.getBottlenecks(),
        trafficApi.getCameras(),
      ]);
      if (cancelled) return;
      if (Array.isArray(roadRes.data) && roadRes.data.length) {
        setRoads(roadRes.data);
        setSelectedRoad(roadRes.data[0]);
      }
      if (Array.isArray(vehicleRes.data) && vehicleRes.data.length) {
        setVehicles(vehicleRes.data);
      }
      if (Array.isArray(jncRes.data) && jncRes.data.length) {
        setJunctions(jncRes.data);
      }
      if (Array.isArray(evtRes.data) && evtRes.data.length) {
        setEvents(evtRes.data);
      }
      if (Array.isArray(bnRes.data) && bnRes.data.length) {
        setBottlenecks(bnRes.data);
      }
      if (Array.isArray(camRes.data) && camRes.data.length) {
        setCameras(camRes.data);
      }
      setApiConnected(roadRes.source === 'api');
      setLastUpdated(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    }
    hydrateFromApi();
    return () => {
      cancelled = true;
    };
  }, []);

  // Client-side fallback motion only when WebSocket is disconnected
  useEffect(() => {
    if (!simPlaying || wsStatus === 'CONNECTED') return;
    const interval = setInterval(() => {
      setVehicles((prev) =>
        prev.map((v) => {
          const step = (v.speed / 1800) * 1.4;
          const nextProg = v.progress + step;
          return {
            ...v,
            progress: nextProg > 1 ? nextProg - 1 : nextProg,
          };
        })
      );

      setRoads((prev) =>
        prev.map((r) => {
          const jitter = Math.round((Math.random() - 0.5) * 4);
          const nextScore = Math.max(15, Math.min(96, r.congestionScore + jitter));
          const nextSpeed = Math.max(
            9,
            Math.round(r.freeFlowSpeed * (1 - nextScore / 115))
          );
          return {
            ...r,
            congestionScore: nextScore,
            avgSpeed: nextSpeed,
            density: Math.min(98, Math.max(20, nextScore + 3)),
            status: getTrafficStatusFromCongestion(nextScore),
          };
        })
      );

      setCameras((prev) =>
        prev.map((cam) =>
          cam.status === 'Maintenance'
            ? cam
            : {
                ...cam,
                vehicleCount: Math.max(
                  450,
                  cam.vehicleCount + Math.round((Math.random() - 0.45) * 45)
                ),
              }
        )
      );

      setLastUpdated(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    }, 1800);

    return () => clearInterval(interval);
  }, [simPlaying, wsStatus]);

  const filteredBottlenecks = useMemo(() => {
    if (bottleneckCategory === 'All') return bottlenecks;
    return bottlenecks.filter((b) => b.category === bottleneckCategory);
  }, [bottleneckCategory, bottlenecks]);

  const filteredCameras = useMemo(() => {
    if (cameraStatusFilter === 'All') return cameras;
    return cameras.filter((c) => c.status === cameraStatusFilter);
  }, [cameras, cameraStatusFilter]);

  const filteredRoads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return roads.filter((r) => {
      const matchesSearch =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        r.zone.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'All' || r.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [roads, searchQuery, statusFilter]);

  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      const matchesType = vehicleFilter === 'All' || v.type === vehicleFilter;
      const roadVisible = filteredRoads.some((r) => r.id === v.roadId);
      return matchesType && roadVisible;
    });
  }, [vehicles, vehicleFilter, filteredRoads]);

  const avgNetworkSpeed = useMemo(() => {
    if (filteredRoads.length === 0) return 0;
    const sum = filteredRoads.reduce((acc, r) => acc + r.avgSpeed, 0);
    return (sum / filteredRoads.length).toFixed(1);
  }, [filteredRoads]);

  const severeCount = useMemo(
    () => filteredRoads.filter((r) => r.status === 'Severe' || r.status === 'Heavy').length,
    [filteredRoads]
  );

  const activeSelectedRoad = useMemo(
    () => roads.find((r) => r.id === selectedRoad?.id) || filteredRoads[0] || roads[0],
    [roads, selectedRoad, filteredRoads]
  );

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
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <DemoBanner
              label={
                wsStatus === 'CONNECTED'
                  ? 'Live Stream Active'
                  : apiConnected
                  ? 'Live Traffic Feed'
                  : 'Standby Mode'
              }
              description={
                wsStatus === 'CONNECTED'
                  ? 'Real-time road & vehicle positions updating automatically'
                  : 'Corridors, bottlenecks & camera telemetry'
              }
            />
          </div>
          <h2 className="text-2xl font-bold text-[#EAF2FF] font-display">
            Live Traffic Monitor
          </h2>
          <p className="text-xs sm:text-sm text-[#94A3B8] mt-0.5">
            Track road speeds, traffic bottlenecks near shops &amp; schools, and live camera vehicle counts across Nexora City.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#121D2D] border border-slate-400/15 text-xs text-[#94A3B8]">
            <RefreshCw className="w-3.5 h-3.5 text-[#22C55E]" />
            <span>
              Last Updated: <strong className="text-[#EAF2FF] tabular-nums">{lastUpdated}</strong>
            </span>
          </div>
          <Button
            variant={simPlaying ? 'secondary' : 'primary'}
            size="sm"
            icon={simPlaying ? Pause : Play}
            onClick={() => setSimPlaying((v) => !v)}
          >
            {simPlaying ? 'Pause Live Feed' : 'Resume Live Feed'}
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Tracked Vehicles (Sim)"
          value={filteredVehicles.length}
          unit="markers"
          subtitle={`Filter: ${vehicleFilter} across ${filteredRoads.length} corridors`}
          status="info"
          icon={Car}
        />
        <StatCard
          title="Mean Corridor Speed"
          value={avgNetworkSpeed}
          unit="km/h"
          subtitle="Simulated instantaneous average"
          status={Number(avgNetworkSpeed) < 25 ? 'warning' : 'success'}
          icon={Gauge}
        />
        <StatCard
          title="Heavy / Severe Corridors"
          value={severeCount}
          unit={`/ ${filteredRoads.length}`}
          subtitle="Density > 58% threshold"
          status={severeCount > 3 ? 'critical' : 'warning'}
          icon={AlertTriangle}
        />
        <StatCard
          title="Active Traffic Events"
          value={events.filter((e) => e.status !== 'Cleared').length}
          unit="events"
          subtitle="Includes phantom jam & merge alerts"
          status="warning"
          icon={Waves}
        />
      </div>

      {/* Search & Filter Toolbar */}
      <Card className="p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by road name, corridor code, or zone..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#080D18] border border-slate-400/15 text-xs text-[#EAF2FF] placeholder-[#94A3B8] focus:outline-none focus:border-[#00D5FF]/50"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[#94A3B8] inline-flex items-center gap-1 mr-1">
                <Filter className="w-3.5 h-3.5" /> Status:
              </span>
              {STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                    statusFilter === st
                      ? 'bg-[#00D5FF]/15 text-[#00D5FF] border-[#00D5FF]/40'
                      : 'bg-[#080D18] text-[#94A3B8] border-slate-400/15 hover:text-[#EAF2FF]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <label className="text-[11px] text-[#94A3B8]" htmlFor="veh-type-select">
                Vehicle:
              </label>
              <select
                id="veh-type-select"
                value={vehicleFilter}
                onChange={(e) => setVehicleFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-[#080D18] border border-slate-400/15 text-xs text-[#EAF2FF] focus:outline-none cursor-pointer"
              >
                {VEHICLE_TYPES.map((vt) => (
                  <option key={vt} value={vt}>
                    {vt}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </Card>

      {/* Main Map + Side Info Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8">
          <TrafficMap
            roads={filteredRoads}
            junctions={junctions}
            events={events}
            vehicles={filteredVehicles}
            selectedRoadId={activeSelectedRoad?.id}
            focusCenter={focusCenter}
            focusZoom={focusCenter ? 13 : 12}
            onSelectRoad={(road) => {
              setSelectedRoad(road);
              setFocusCenter(road.coordinates[1] || road.coordinates[0]);
            }}
            heightClass="h-[420px] sm:h-[520px]"
            title="FlowNex AI – Nexora City Live Traffic Map"
            subtitle="Green = Smooth • Yellow = Moderate • Orange = Heavy • Red = Severe"
          />
        </div>

        {/* Side Information Panel */}
        <div className="xl:col-span-4 space-y-4">
          {activeSelectedRoad && (
            <Card className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold text-[#00D5FF] uppercase tracking-wider">
                    Selected Corridor ({activeSelectedRoad.code})
                  </span>
                  <h3 className="text-base font-bold text-[#EAF2FF] mt-0.5">
                    {activeSelectedRoad.name}
                  </h3>
                  <p className="text-xs text-[#94A3B8]">{activeSelectedRoad.zone}</p>
                </div>
                <StatusBadge status={activeSelectedRoad.status} />
              </div>

              <div className="grid grid-cols-3 gap-2.5 my-4">
                <div className="p-2.5 rounded-xl bg-[#080D18] border border-slate-400/12">
                  <p className="text-[10px] text-[#94A3B8]">Sim Speed</p>
                  <p className="text-sm font-bold text-[#EAF2FF] mt-0.5">
                    {activeSelectedRoad.avgSpeed} km/h
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#080D18] border border-slate-400/12">
                  <p className="text-[10px] text-[#94A3B8]">Density</p>
                  <p className="text-sm font-bold text-[#EAF2FF] mt-0.5">
                    {activeSelectedRoad.density}%
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#080D18] border border-slate-400/12">
                  <p className="text-[10px] text-[#94A3B8]">Flow</p>
                  <p className="text-sm font-bold text-[#EAF2FF] mt-0.5">
                    {activeSelectedRoad.vehicleCount}/h
                  </p>
                </div>
              </div>

              <ProgressBar
                label="Congestion Index (Simulated)"
                value={activeSelectedRoad.congestionScore}
                color={
                  activeSelectedRoad.congestionScore >= 78
                    ? '#EF4444'
                    : activeSelectedRoad.congestionScore >= 58
                    ? '#F97316'
                    : activeSelectedRoad.congestionScore >= 35
                    ? '#F59E0B'
                    : '#22C55E'
                }
              />

              <p className="text-xs text-[#94A3B8] mt-3 pt-3 border-t border-slate-400/10">
                <strong className="text-[#EAF2FF]">Condition Note:</strong>{' '}
                {activeSelectedRoad.incidentType}
              </p>
            </Card>
          )}

          {/* Filtered Corridor List */}
          <Card className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[#EAF2FF] flex items-center gap-1.5">
                <Radio className="w-4 h-4 text-[#00D5FF]" />
                Monitored Roads ({filteredRoads.length})
              </h3>
              <span className="text-[10px] text-[#94A3B8]">Click to focus</span>
            </div>

            {filteredRoads.length === 0 ? (
              <EmptyState
                title="No matching corridors"
                message="Reset your road search or status filter to view corridors."
                action={
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('All');
                    }}
                  >
                    Reset Filters
                  </Button>
                }
              />
            ) : (
              <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                {filteredRoads.map((road) => {
                  const isActive = activeSelectedRoad?.id === road.id;
                  return (
                    <button
                      key={road.id}
                      onClick={() => {
                        setSelectedRoad(road);
                        setFocusCenter(road.coordinates[1] || road.coordinates[0]);
                      }}
                      className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        isActive
                          ? 'bg-[#172438] border-[#00D5FF]/45'
                          : 'bg-[#0D1422]/70 border-slate-400/10 hover:border-slate-400/25'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#EAF2FF] truncate">
                          {road.name}
                        </p>
                        <p className="text-[11px] text-[#94A3B8]">
                          {road.avgSpeed} km/h • {road.density}% density
                        </p>
                      </div>
                      <StatusBadge status={road.status} />
                    </button>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Bottleneck Intelligence: D-Mart, Grocery Shops, Malls, Schools, Events */}
      <Card className="p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#EAF2FF] flex items-center gap-2">
              <Store className="w-4 h-4 text-[#F59E0B]" />
              Bottleneck Intelligence (D-Mart, Grocery Shops, Malls, Schools &amp; Events)
            </h3>
            <p className="text-xs text-[#94A3B8]">
              Identifies localized congestion triggered by retail parking queues, curbside deliveries, school drop-offs, and event crowds
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {BOTTLENECK_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setBottleneckCategory(cat)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                  bottleneckCategory === cat
                    ? 'bg-[#00D5FF]/15 text-[#00D5FF] border-[#00D5FF]/40'
                    : 'bg-[#080D18] text-[#94A3B8] border-slate-400/15 hover:text-[#EAF2FF]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredBottlenecks.map((item) => (
            <div
              key={item.id}
              className="rounded-xl bg-[#172438]/75 border border-slate-400/12 p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-[#00D5FF]/12 text-[#00D5FF] text-[10px] font-semibold">
                    {item.category}
                  </span>
                  <StatusBadge status={item.severity} />
                </div>
                <h4 className="text-sm font-bold text-[#EAF2FF]">{item.venue}</h4>
                <p className="text-[11px] text-[#94A3B8] mt-0.5">{item.corridor}</p>
                <p className="text-xs text-[#EAF2FF]/85 mt-2">{item.causeSummary}</p>
              </div>

              <div className="pt-3 border-t border-slate-400/10 space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#F59E0B]" /> Peak: {item.peakWindow}
                  </span>
                  <span className="font-semibold text-[#EF4444]">
                    +{item.avgDelayMin} min delay
                  </span>
                </div>
                <p className="text-[#22C55E]">
                  <strong>Suggested Fix:</strong> {item.suggestedFix}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Camera Monitoring System */}
      <Card className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#EAF2FF] flex items-center gap-2">
              <Camera className="w-4 h-4 text-[#00D5FF]" />
              Camera Monitoring System
            </h3>
            <p className="text-xs text-[#94A3B8]">
              Simulated roadside camera nodes tracking live vehicle counts and feed health
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {CAMERA_STATUS_FILTERS.map((st) => (
              <button
                key={st}
                onClick={() => setCameraStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                  cameraStatusFilter === st
                    ? 'bg-[#00D5FF]/15 text-[#00D5FF] border-[#00D5FF]/40'
                    : 'bg-[#080D18] text-[#94A3B8] border-slate-400/15 hover:text-[#EAF2FF]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-400/15 text-[11px] uppercase tracking-wider text-[#94A3B8]">
                <th className="py-3 pr-3">Camera ID</th>
                <th className="py-3 px-3">Location</th>
                <th className="py-3 px-3">Corridor</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Vehicle Count</th>
                <th className="py-3 pl-3">Last Ping</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-400/10 text-xs">
              {filteredCameras.map((cam) => (
                <tr key={cam.id} className="hover:bg-[#172438]/50 transition-colors">
                  <td className="py-3 pr-3 font-mono font-semibold text-[#00D5FF]">
                    {cam.id}
                  </td>
                  <td className="py-3 px-3 font-medium text-[#EAF2FF]">{cam.location}</td>
                  <td className="py-3 px-3 text-[#94A3B8]">{cam.corridor}</td>
                  <td className="py-3 px-3">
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
                  </td>
                  <td className="py-3 px-3 font-bold text-[#EAF2FF]">
                    {cam.vehicleCount.toLocaleString()} veh/hr
                  </td>
                  <td className="py-3 pl-3 text-[#94A3B8]">{cam.lastPing}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Recent Traffic Events Grid */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#EAF2FF]">Recent Traffic Events</h3>
            <p className="text-xs text-[#94A3B8]">
              Simulated root-cause detection, phantom jam alerts, and bottleneck flags
            </p>
          </div>
          <StatusBadge status="Simulated" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {events.map((evt) => (
            <AlertCard
              key={evt.id}
              event={evt}
              onSelect={(e) => setFocusCenter(e.coords)}
            />
          ))}
        </div>
      </Card>
    </motion.div>
  );
}
