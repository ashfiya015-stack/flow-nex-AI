import React, { useMemo, useState, useEffect } from 'react';
import {
  MapContainer,
  TileLayer,
  Polyline,
  CircleMarker,
  Circle,
  Marker,
  Popup,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import { Layers, AlertTriangle, Navigation, Radio, MapPin, WifiOff, Flame, X, RotateCcw } from 'lucide-react';
import {
  DEMO_CITY_CENTER,
  TRAFFIC_ROADS,
  JUNCTIONS,
  TRAFFIC_EVENTS,
  INITIAL_VEHICLES,
  getStatusColor,
  interpolatePolyline,
} from '../data/mockData';
import { StatusBadge } from './UI';

function createBadgeIcon(color, label, pulse = false) {
  return L.divIcon({
    className: 'flownex-div-icon',
    html: `<div style="position:relative;display:flex;align-items:center;justify-content:center;width:24px;height:24px;">
      ${
        pulse
          ? `<span style="position:absolute;inset:-3px;border-radius:9999px;background:${color};opacity:0.35;animation:ping 1.8s cubic-bezier(0,0,0.2,1) infinite;"></span>`
          : ''
      }
      <span style="width:18px;height:18px;border-radius:9999px;background:#0D1422;border:2px solid ${color};color:${color};font-size:9px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 0 12px ${color}66;">${label}</span>
    </div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

function createHotspotIcon(color, score, isSevere = false) {
  return L.divIcon({
    className: 'flownex-div-icon',
    html: `<div style="position:relative;display:flex;align-items:center;justify-content:center;width:44px;height:24px;">
      <span style="position:absolute;inset:-4px;border-radius:9999px;background:${color};opacity:${isSevere ? '0.32' : '0.22'};animation:ping ${isSevere ? '1.6s' : '2.4s'} cubic-bezier(0,0,0.2,1) infinite;"></span>
      <span style="position:relative;padding:2px 6px;border-radius:9999px;background:#080D18;border:1.5px solid ${color};color:#EAF2FF;font-size:10px;font-weight:700;letter-spacing:0.02em;white-space:nowrap;box-shadow:0 0 14px ${color}99;">${score}%</span>
    </div>`,
    iconSize: [44, 24],
    iconAnchor: [22, 12],
  });
}

function MapViewportUpdater({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, zoom || map.getZoom(), { duration: 0.65 });
    }
  }, [center, zoom, map]);
  return null;
}

export default function TrafficMap({
  roads = TRAFFIC_ROADS,
  junctions = JUNCTIONS,
  events = TRAFFIC_EVENTS,
  vehicles = INITIAL_VEHICLES,
  routes = [],
  selectedRouteId = null,
  selectedJunctionId = null,
  selectedRoadId = null,
  onSelectRoad,
  onSelectJunction,
  onSelectEvent,
  onSelectRoute,
  focusCenter = null,
  focusZoom = 12,
  heightClass = 'h-[380px] sm:h-[440px]',
  showLayerControls = true,
  showLegend = true,
  initialLayers = {
    roads: true,
    vehicles: true,
    junctions: true,
    events: true,
    heatmap: true,
    routes: true,
  },
  title = 'FlowNex AI – Nexora City Live Traffic Map',
  subtitle = 'Interactive city road corridors, hotspots, and live routing',
}) {
  const [layers, setLayers] = useState(initialLayers);
  const [mapTheme, setMapTheme] = useState('street');
  const [tileError, setTileError] = useState(false);
  const [selectedInfo, setSelectedInfo] = useState(null);
  const [localFocus, setLocalFocus] = useState(null);

  const toggleLayer = (key) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const hotspots = useMemo(() => {
    const roadSpots = roads
      .filter((r) => r.congestionScore >= 60 && Array.isArray(r.coordinates) && r.coordinates.length > 0)
      .map((r) => {
        const midIdx = Math.floor(r.coordinates.length / 2);
        return {
          id: `spot-${r.id}`,
          label: r.code,
          title: r.name,
          kind: 'Corridor Hotspot',
          coords: r.coordinates[midIdx],
          score: r.congestionScore,
          status: r.status,
          color: getStatusColor(r.status),
          details: `${r.avgSpeed} km/h • ${r.density}% density • ${r.incidentType}`,
        };
      });

    const jncSpots = junctions
      .filter((j) => j.congestionScore >= 75 && Array.isArray(j.coords) && j.coords.length === 2)
      .map((j) => ({
        id: `spot-${j.id}`,
        label: j.code,
        title: j.name,
        kind: 'Junction Hotspot',
        coords: j.coords,
        score: j.congestionScore,
        status: j.status,
        color: getStatusColor(j.status),
        details: `Wait ${j.avgWaitSec}s • Queue ${j.queueLengthM}m • ${j.bottleneckCause}`,
      }));

    return [...jncSpots, ...roadSpots]
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
  }, [roads, junctions]);

  const roadLookup = useMemo(() => {
    const map = {};
    roads.forEach((r) => {
      map[r.id] = r;
    });
    return map;
  }, [roads]);

  const vehiclePositions = useMemo(() => {
    return vehicles.map((v) => {
      const road = roadLookup[v.roadId] || roads[0];
      const pos = interpolatePolyline(road?.coordinates, v.progress);
      return { ...v, coords: pos, roadName: road?.name || 'Corridor' };
    });
  }, [vehicles, roadLookup, roads]);

  return (
    <div className="rounded-2xl bg-[#121D2D] border border-slate-400/12 overflow-hidden flex flex-col">
      {/* Map Header Bar */}
      <div className="px-4 py-3 border-b border-slate-400/12 flex flex-wrap items-center justify-between gap-3 bg-[#0D1422]/70">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#00D5FF]/12 border border-[#00D5FF]/30 flex items-center justify-center text-[#00D5FF] shrink-0">
            <Navigation className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-[#EAF2FF] truncate">{title}</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#4CC38A]/15 text-[#4CC38A] border border-[#4CC38A]/30">
                LIVE
              </span>
            </div>
            <p className="text-[11px] text-[#94A3B8] truncate">{subtitle}</p>
          </div>
        </div>

        {showLayerControls && (
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex items-center rounded-lg bg-[#172438] border border-slate-400/15 p-0.5 mr-1">
              <button
                onClick={() => setMapTheme('street')}
                className={`px-2 py-0.5 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                  mapTheme === 'street'
                    ? 'bg-[#00D5FF] text-[#080D18]'
                    : 'text-[#94A3B8] hover:text-[#EAF2FF]'
                }`}
              >
                Street Map
              </button>
              <button
                onClick={() => setMapTheme('dark')}
                className={`px-2 py-0.5 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                  mapTheme === 'dark'
                    ? 'bg-[#00D5FF] text-[#080D18]'
                    : 'text-[#94A3B8] hover:text-[#EAF2FF]'
                }`}
              >
                Dark Map
              </button>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8] mr-1">
              <Layers className="w-3.5 h-3.5" />
              Layers:
            </span>
            {[
              { key: 'roads', label: 'Roads' },
              { key: 'heatmap', label: 'Hotspots' },
              { key: 'junctions', label: 'Junctions' },
              { key: 'vehicles', label: 'Vehicles' },
              { key: 'events', label: 'Incidents' },
              ...(routes.length > 0 ? [{ key: 'routes', label: 'Routes' }] : []),
            ].map((item) => (
              <button
                key={item.key}
                onClick={() => toggleLayer(item.key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                  layers[item.key]
                    ? 'bg-[#00D5FF]/15 text-[#00D5FF] border-[#00D5FF]/35'
                    : 'bg-[#172438] text-[#94A3B8] border-slate-400/15 hover:text-[#EAF2FF]'
                }`}
              >
                {item.label}
              </button>
            ))}
            {localFocus && (
              <button
                onClick={() => setLocalFocus({ center: DEMO_CITY_CENTER, zoom: 12 })}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-[#172438] text-[#EAF2FF] border border-slate-400/20 hover:border-[#00D5FF]/40 cursor-pointer"
                title="Reset map zoom"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            )}
          </div>
        )}
        {showLayerControls && hotspots.length > 0 && (
          <div className="w-full pt-2 mt-1 border-t border-slate-400/10 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F59E0B] mr-1">
              <Flame className="w-3.5 h-3.5" />
              Active Hotspots:
            </span>
            {hotspots.map((spot) => (
              <button
                key={spot.id}
                onClick={() => {
                  setLayers((prev) => ({ ...prev, heatmap: true }));
                  setLocalFocus({ center: spot.coords, zoom: 13.5 });
                  setSelectedInfo({
                    kind: spot.kind,
                    title: spot.title,
                    status: spot.status,
                    details: spot.details,
                  });
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#172438] border border-slate-400/15 hover:border-[#00D5FF]/45 text-[#EAF2FF] cursor-pointer transition-colors"
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: spot.color }}
                />
                <span>{spot.label}</span>
                <span className="font-bold" style={{ color: spot.color }}>
                  {spot.score}%
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Map Canvas */}
      <div className={`relative w-full ${heightClass} bg-[#0B1220]`}>
        {tileError && (
          <div className="absolute top-3 left-14 z-[450] px-3 py-1.5 rounded-xl bg-[#121D2D]/95 border border-[#F59E0B]/40 text-[11px] text-[#F59E0B] flex items-center gap-1.5 shadow-lg">
            <WifiOff className="w-3.5 h-3.5" />
            Offline tile fallback active — simulated vector corridor overlay intact
          </div>
        )}

        <MapContainer
          center={focusCenter || DEMO_CITY_CENTER}
          zoom={focusZoom}
          scrollWheelZoom={true}
          className="w-full h-full z-10"
        >
          <MapViewportUpdater
            center={localFocus?.center || focusCenter}
            zoom={localFocus?.zoom || focusZoom}
          />

          {!tileError && (
            <TileLayer
              key={mapTheme}
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
              className={mapTheme === 'dark' ? 'flownex-dark-tiles' : ''}
              eventHandlers={{
                tileerror: () => setTileError(true),
              }}
            />
          )}

          {/* High-Visibility Congestion Hotspot Zones & Score Badges */}
          {layers.heatmap &&
            hotspots.map((spot) => {
              const isSevere = spot.score >= 78;
              return (
                <React.Fragment key={spot.id}>
                  <Circle
                    center={spot.coords}
                    radius={spot.score * 16}
                    pathOptions={{
                      color: spot.color,
                      fillColor: spot.color,
                      fillOpacity: isSevere ? 0.2 : 0.14,
                      weight: 1.5,
                      dashArray: '6 5',
                    }}
                  />
                  <Circle
                    center={spot.coords}
                    radius={spot.score * 7}
                    pathOptions={{
                      color: spot.color,
                      fillColor: spot.color,
                      fillOpacity: isSevere ? 0.36 : 0.26,
                      weight: 1.5,
                    }}
                  />
                  <Marker
                    position={spot.coords}
                    icon={createHotspotIcon(spot.color, spot.score, isSevere)}
                    eventHandlers={{
                      click: () => {
                        setSelectedInfo({
                          kind: spot.kind,
                          title: spot.title,
                          status: spot.status,
                          details: spot.details,
                        });
                      },
                    }}
                  >
                    <Popup>
                      <div className="min-w-[210px] space-y-1 text-xs">
                        <div className="font-semibold" style={{ color: spot.color }}>
                          {spot.kind} • {spot.score}% Load
                        </div>
                        <div className="font-semibold text-[#EAF2FF]">{spot.title}</div>
                        <div className="text-[#94A3B8]">{spot.details}</div>
                        <div className="text-[10px] text-[#A78BFA] pt-1 border-t border-slate-400/15">
                          Simulated congestion hotspot
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                </React.Fragment>
              );
            })}

          {/* Road Network Polylines */}
          {layers.roads &&
            roads.map((road) => {
              const color = getStatusColor(road.status);
              const isSelected = selectedRoadId === road.id;
              const relatedEvent = events.find(
                (e) => e.roadId === road.id && e.status !== 'Cleared'
              );
              const incidentSummary = relatedEvent
                ? `${relatedEvent.type}: ${relatedEvent.title}`
                : road.incidentType;
              return (
                <Polyline
                  key={road.id}
                  positions={road.coordinates}
                  pathOptions={{
                    color,
                    weight: isSelected ? 8 : 5,
                    opacity: isSelected ? 1 : 0.88,
                  }}
                  eventHandlers={{
                    click: () => {
                      setSelectedInfo({
                        kind: `Road Corridor (${road.code})`,
                        title: road.name,
                        status: road.status,
                        details: `Speed: ${road.avgSpeed} km/h • Congestion: ${road.congestionScore}% • Vehicles: ${road.vehicleCount.toLocaleString()}/hr • Incident: ${incidentSummary}`,
                      });
                      if (onSelectRoad) onSelectRoad(road);
                    },
                  }}
                >
                  <Popup>
                    <div className="min-w-[235px] space-y-1.5 text-xs">
                      <div className="font-semibold text-[#EAF2FF]">{road.name}</div>
                      <div className="text-[#94A3B8]">
                        Code: <span className="text-[#EAF2FF]">{road.code}</span> • {road.zone}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-slate-400/15">
                        <div>
                          <span className="text-[#94A3B8] block text-[10px]">Avg Speed</span>
                          <span className="font-semibold text-[#EAF2FF]">
                            {road.avgSpeed} km/h
                          </span>
                        </div>
                        <div>
                          <span className="text-[#94A3B8] block text-[10px]">Congestion</span>
                          <span style={{ color }} className="font-semibold">
                            {road.congestionScore}% ({road.status})
                          </span>
                        </div>
                        <div>
                          <span className="text-[#94A3B8] block text-[10px]">Vehicle Count</span>
                          <span className="font-semibold text-[#00D5FF]">
                            {road.vehicleCount.toLocaleString()} veh/hr
                          </span>
                        </div>
                        <div>
                          <span className="text-[#94A3B8] block text-[10px]">Density</span>
                          <span className="font-semibold text-[#EAF2FF]">{road.density}%</span>
                        </div>
                      </div>
                      <div className="pt-1.5 border-t border-slate-400/15">
                        <span className="text-[#94A3B8] block text-[10px]">
                          Incident Details
                        </span>
                        <span className="font-medium text-[#F59E0B]">{incidentSummary}</span>
                      </div>
                      <div className="text-[10px] text-[#A78BFA] pt-1">
                        Simulated telemetry data
                      </div>
                    </div>
                  </Popup>
                </Polyline>
              );
            })}

          {/* RouteShield Alternative Route Lines (Dijkstra & A* color-coded) */}
          {layers.routes &&
            routes.map((route) => {
              const isSelected = route.id === selectedRouteId;
              const routeColor =
                route.routeColor ||
                (route.algorithm === 'A*'
                  ? '#00D5FF'
                  : route.algorithm === 'Dijkstra'
                  ? '#A855F7'
                  : '#F59E0B');
              return (
                <Polyline
                  key={route.id}
                  positions={route.coordinates}
                  pathOptions={{
                    color: routeColor,
                    weight: isSelected ? 8 : 5,
                    opacity: isSelected ? 1 : 0.82,
                    dashArray: isSelected ? undefined : '10 6',
                  }}
                  eventHandlers={{
                    click: () => {
                      setSelectedInfo({
                        kind: route.algorithmLabel || 'Route Option',
                        title: route.name,
                        status: route.trafficCondition,
                        details: `Distance: ${route.distanceKm} km • Time: ${route.estimatedTimeMin} min • Congestion: ${route.congestionScore}/100`,
                      });
                      if (onSelectRoute) onSelectRoute(route);
                    },
                  }}
                >
                  <Popup>
                    <div className="min-w-[210px] text-xs space-y-1">
                      <div className="font-semibold" style={{ color: routeColor }}>
                        {route.algorithmLabel || route.badge}
                      </div>
                      <div className="font-semibold text-[#EAF2FF]">{route.name}</div>
                      <div>Distance: {route.distanceKm} km</div>
                      <div>Est. Time: {route.estimatedTimeMin} min</div>
                      <div>Congestion Score: {route.congestionScore}/100</div>
                    </div>
                  </Popup>
                </Polyline>
              );
            })}

          {/* Junction Markers */}
          {layers.junctions &&
            junctions
              .filter((jnc) => Array.isArray(jnc?.coords) && jnc.coords.length === 2)
              .map((jnc) => {
              const color = getStatusColor(jnc.status);
              const isSelected = selectedJunctionId === jnc.id;
              return (
                <CircleMarker
                  key={jnc.id}
                  center={jnc.coords}
                  radius={isSelected ? 10 : 7}
                  pathOptions={{
                    color: '#EAF2FF',
                    weight: isSelected ? 2.5 : 1.5,
                    fillColor: color,
                    fillOpacity: 0.92,
                  }}
                  eventHandlers={{
                    click: () => {
                      setSelectedInfo({
                        kind: 'Junction Node',
                        title: jnc.name,
                        status: jnc.status,
                        details: `Wait ${jnc.avgWaitSec}s • Inflow ${jnc.inflowPerHr}/hr • Queue ${jnc.queueLengthM}m`,
                      });
                      if (onSelectJunction) onSelectJunction(jnc);
                    },
                  }}
                >
                  <Popup>
                    <div className="min-w-[200px] space-y-1 text-xs">
                      <div className="font-semibold text-[#EAF2FF]">{jnc.name}</div>
                      <div className="text-[#94A3B8]">{jnc.code} • {jnc.zone}</div>
                      <div className="flex justify-between pt-1">
                        <span>Avg Wait:</span>
                        <span className="font-semibold">{jnc.avgWaitSec}s</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Congestion:</span>
                        <span style={{ color }} className="font-semibold">
                          {jnc.congestionScore}/100
                        </span>
                      </div>
                      <div className="text-[10px] text-[#00D5FF] pt-1">
                        {jnc.recommendedTiming}
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}

          {/* Incident / Accident / Phantom Jam Markers */}
          {layers.events &&
            events
              .filter(
                (e) =>
                  e.status !== 'Cleared' &&
                  Array.isArray(e?.coords) &&
                  e.coords.length === 2
              )
              .map((evt) => {
                const color =
                  evt.severity === 'Critical'
                    ? '#EF4444'
                    : evt.severity === 'High'
                    ? '#F97316'
                    : '#F59E0B';
                return (
                  <Marker
                    key={evt.id}
                    position={evt.coords}
                    icon={createBadgeIcon(color, '!', evt.severity === 'Critical')}
                    eventHandlers={{
                      click: () => {
                        setSelectedInfo({
                          kind: evt.type,
                          title: evt.title,
                          status: evt.severity,
                          details: `${evt.location} • ${evt.impact}`,
                        });
                        if (onSelectEvent) onSelectEvent(evt);
                      },
                    }}
                  >
                    <Popup>
                      <div className="min-w-[210px] space-y-1 text-xs">
                        <div className="font-semibold text-[#EF4444]">{evt.type}</div>
                        <div className="font-medium text-[#EAF2FF]">{evt.title}</div>
                        <div className="text-[#94A3B8]">{evt.location}</div>
                        <div className="text-[11px] pt-1">Cause: {evt.rootCause}</div>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}

          {/* Vehicle Markers */}
          {layers.vehicles &&
            vehiclePositions.map((veh) => {
              const vehColor =
                veh.type === 'Emergency'
                  ? '#EF4444'
                  : veh.type === 'EV'
                  ? '#22C55E'
                  : veh.type === 'Bus'
                  ? '#8B5CF6'
                  : veh.type === 'Truck'
                  ? '#F59E0B'
                  : '#00D5FF';
              return (
                <CircleMarker
                  key={veh.id}
                  center={veh.coords}
                  radius={4.5}
                  pathOptions={{
                    color: '#080D18',
                    weight: 1,
                    fillColor: vehColor,
                    fillOpacity: 0.95,
                  }}
                >
                  <Popup>
                    <div className="text-xs space-y-0.5">
                      <div className="font-semibold text-[#EAF2FF]">
                        {veh.id} ({veh.type})
                      </div>
                      <div className="text-[#94A3B8]">{veh.roadName}</div>
                      <div>Simulated Speed: {veh.speed} km/h</div>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
        </MapContainer>

        {/* Selected Location Overlay Card */}
        {selectedInfo && (
          <div className="absolute bottom-3 left-3 z-[450] max-w-xs rounded-xl bg-[#0D1422]/95 border border-slate-400/20 p-3 shadow-2xl backdrop-blur-sm">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#00D5FF] flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {selectedInfo.kind}
              </span>
              <div className="flex items-center gap-1.5">
                <StatusBadge status={selectedInfo.status} />
                <button
                  onClick={() => setSelectedInfo(null)}
                  className="p-0.5 rounded text-[#94A3B8] hover:text-[#EAF2FF] cursor-pointer"
                  aria-label="Close selection"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <p className="text-xs font-semibold text-[#EAF2FF]">{selectedInfo.title}</p>
            <p className="text-[11px] text-[#94A3B8] mt-0.5">{selectedInfo.details}</p>
          </div>
        )}
      </div>

      {/* Map Legend */}
      {showLegend && (
        <div className="px-4 py-2.5 bg-[#0D1422]/85 border-t border-slate-400/12 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#94A3B8]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" /> Smooth
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" /> Moderate
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F97316]" /> Heavy
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" /> Severe
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Flame className="w-3 h-3 text-[#F59E0B]" /> Hotspot Zone
            </span>
            <span className="inline-flex items-center gap-1.5">
              <AlertTriangle className="w-3 h-3 text-[#EF4444]" /> Incident
            </span>
            {routes.length > 0 && (
              <>
                <span className="inline-flex items-center gap-1.5 text-[#00D5FF] font-medium">
                  <span className="w-3 h-1 rounded-full bg-[#00D5FF]" /> A* Route
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#A855F7] font-medium">
                  <span className="w-3 h-1 rounded-full bg-[#A855F7]" /> Dijkstra Route
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#F59E0B] font-medium">
                  <span className="w-3 h-1 rounded-full bg-[#F59E0B]" /> Baseline
                </span>
              </>
            )}
          </div>
          <div className="inline-flex items-center gap-1.5 text-[#94A3B8]">
            <Radio className="w-3 h-3 text-[#4CC38A]" />
            <span>Nexora City Live Traffic Grid</span>
          </div>
        </div>
      )}
    </div>
  );
}
