import axios from 'axios';
import {
  DASHBOARD_KPIS_BY_RANGE,
  TRAFFIC_ROADS,
  JUNCTIONS,
  TRAFFIC_EVENTS,
  INITIAL_VEHICLES,
  PREDICTION_HORIZONS,
  FORECAST_TIMELINE_SERIES,
  PREDICTED_HIGH_RISK_ROADS,
  CONGESTION_PROPAGATION_CHAINS,
  TRAFFIC_VOLUME_TRENDS,
  CONGESTION_TRENDS,
  CORRIDOR_SPEED_DATA,
  JUNCTION_PERFORMANCE_CHART,
  EMISSIONS_TREND_DATA,
  BOTTLENECK_INTELLIGENCE,
  TRAFFIC_CAMERAS,
  REPORT_RECORDS,
  ECOFLOW_ROAD_EMISSIONS,
  ROUTE_LOCATIONS,
  findRoutesForPair,
} from '../data/mockData';

// Axios instance for Python / FastAPI backend integration.
// Falls back cleanly to mockData.js when VITE_APP_MODE=demo or when the backend is unreachable.

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
const HEALTH_URL = API_BASE_URL.replace(/\/api\/v1\/?$/, '') + '/health';
const APP_MODE = import.meta.env.VITE_APP_MODE || 'live';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
    'X-Client-App': 'FlowNex-AI-Frontend',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('flownex_access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const normalized = {
      message: error?.response?.data?.detail || error?.message || 'Network unavailable',
      status: error?.response?.status || 0,
      isDemoFallback: true,
    };
    return Promise.reject(normalized);
  }
);

async function withDemoFallback(requestFn, mockFallback) {
  if (APP_MODE === 'demo') {
    return {
      source: 'simulated',
      demoMode: true,
      data: typeof mockFallback === 'function' ? mockFallback() : mockFallback,
    };
  }
  try {
    const data = await requestFn();
    return { source: 'api', demoMode: false, data };
  } catch (err) {
    return {
      source: 'simulated-fallback',
      demoMode: true,
      error: err.message,
      data: typeof mockFallback === 'function' ? mockFallback() : mockFallback,
    };
  }
}

export const trafficApi = {
  getBaseUrl: () => API_BASE_URL,
  getAppMode: () => APP_MODE,
  isDemoMode: () => APP_MODE === 'demo',

  checkHealth: async () => {
    try {
      const res = await axios.get(HEALTH_URL, { timeout: 4000 });
      return { ok: true, ...res.data };
    } catch (err) {
      return { ok: false, error: err?.message || 'Backend unreachable' };
    }
  },

  getDashboardSummary: (range = '1H') =>
    withDemoFallback(
      () => apiClient.get('/dashboard/summary', { params: { range } }),
      () => DASHBOARD_KPIS_BY_RANGE[range] || DASHBOARD_KPIS_BY_RANGE['1H']
    ),

  getLiveRoads: () =>
    withDemoFallback(() => apiClient.get('/traffic/roads'), () => TRAFFIC_ROADS),

  getVehicles: () =>
    withDemoFallback(() => apiClient.get('/traffic/vehicles'), () => INITIAL_VEHICLES),

  getTrafficAnalytics: () =>
    withDemoFallback(
      () => apiClient.get('/traffic/analytics'),
      () => ({
        volumeTrends: TRAFFIC_VOLUME_TRENDS,
        congestionTrends: CONGESTION_TRENDS,
        corridorSpeeds: CORRIDOR_SPEED_DATA,
        junctionPerformance: JUNCTION_PERFORMANCE_CHART,
        emissionsTrend: EMISSIONS_TREND_DATA,
      })
    ),

  getBottlenecks: () =>
    withDemoFallback(() => apiClient.get('/traffic/bottlenecks'), () => BOTTLENECK_INTELLIGENCE),

  getCameras: () =>
    withDemoFallback(() => apiClient.get('/traffic/cameras'), () => TRAFFIC_CAMERAS),

  getJunctions: () =>
    withDemoFallback(() => apiClient.get('/junctions'), () => JUNCTIONS),

  getTrafficEvents: () =>
    withDemoFallback(() => apiClient.get('/traffic/events'), () => TRAFFIC_EVENTS),

  getPredictions: () =>
    withDemoFallback(() => apiClient.get('/predictions'), () => PREDICTION_HORIZONS),

  getPredictionsFull: () =>
    withDemoFallback(
      () => apiClient.get('/predictions/full'),
      () => ({
        horizons: PREDICTION_HORIZONS,
        timeline: FORECAST_TIMELINE_SERIES,
        highRiskRoads: PREDICTED_HIGH_RISK_ROADS,
        propagationChains: CONGESTION_PROPAGATION_CHAINS,
      })
    ),

  getAlerts: () =>
    withDemoFallback(() => apiClient.get('/alerts'), () => TRAFFIC_EVENTS),

  getRouteLocations: () =>
    withDemoFallback(() => apiClient.get('/routes/locations'), () => ROUTE_LOCATIONS),

  optimizeRoutes: (originId, destinationId, save = false) =>
    withDemoFallback(
      () =>
        apiClient.get('/routes/optimize', {
          params: { origin_id: originId, destination_id: destinationId, save },
        }),
      () => ({
        routes: findRoutesForPair(originId, destinationId),
        graphStats: { junctionCount: JUNCTIONS.length, activeRoadEdges: TRAFFIC_ROADS.length },
      })
    ),

  getSavedRoutes: () =>
    withDemoFallback(() => apiClient.get('/routes'), () => []),

  getEmissions: () =>
    withDemoFallback(() => apiClient.get('/ecoflow/roads'), () => ECOFLOW_ROAD_EMISSIONS),

  getReports: (filters = {}) =>
    withDemoFallback(
      () => apiClient.get('/reports', { params: filters }),
      () => REPORT_RECORDS
    ),

  getSimulationState: () =>
    withDemoFallback(
      () => apiClient.get('/simulation/state'),
      () => ({ id: 1, scenarioId: 'normal', status: 'paused', speedMultiplier: 1.0, tickCount: 0 })
    ),

  controlSimulation: (payload) =>
    withDemoFallback(
      () => apiClient.post('/simulation/control', payload),
      () => ({ id: 1, ...payload })
    ),

  tickSimulation: () =>
    withDemoFallback(
      () => apiClient.post('/simulation/tick'),
      () => ({ id: 1, tickCount: 1 })
    ),
};

export default apiClient;
