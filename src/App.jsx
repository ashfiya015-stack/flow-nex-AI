import React, { Component, Suspense, lazy, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import PublicLayout from './layouts/PublicLayout';
import Loading from './components/Loading';
import { Button } from './components/UI';

const Landing = lazy(() => import('./pages/Landing'));
const About = lazy(() => import('./pages/About'));
const Uses = lazy(() => import('./pages/Uses'));
const Instructions = lazy(() => import('./pages/Instructions'));

const Dashboard = lazy(() => import('./pages/Dashboard'));
const LiveTraffic = lazy(() => import('./pages/LiveTraffic'));
const TrafficPrediction = lazy(() => import('./pages/TrafficPrediction'));
const JunctionIQ = lazy(() => import('./pages/JunctionIQ'));
const RouteShield = lazy(() => import('./pages/RouteShield'));
const DigitalTwin = lazy(() => import('./pages/DigitalTwin'));
const EcoFlow = lazy(() => import('./pages/EcoFlow'));
const Reports = lazy(() => import('./pages/Reports'));

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || 'Unexpected UI error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#141415] text-[#EDEDED] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl bg-[#19191B] border border-[#E5484D]/30 p-6 text-center space-y-3">
            <h2 className="text-base font-medium text-[#E5484D]">
              FlowNex AI view recovery
            </h2>
            <p className="text-xs text-[#A1A1A6]">{this.state.errorMessage}</p>
            <Button
              variant="primary"
              size="sm"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
            >
              Reload view
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function PublicRoute({ children }) {
  return (
    <PublicLayout>
      <Suspense fallback={<Loading label="Loading page..." rows={4} />}>
        {children}
      </Suspense>
    </PublicLayout>
  );
}

function ConsoleRoute({ children, globalSearch, onGlobalSearchChange, appMode, onChangeAppMode }) {
  return (
    <DashboardLayout
      globalSearch={globalSearch}
      onGlobalSearchChange={onGlobalSearchChange}
      appMode={appMode}
      onChangeAppMode={onChangeAppMode}
    >
      <Suspense fallback={<Loading label="Loading window..." rows={6} />}>
        {children}
      </Suspense>
    </DashboardLayout>
  );
}

export default function App() {
  const [globalSearch, setGlobalSearch] = useState('');
  const [appMode, setAppMode] = useState(() => {
    const saved = localStorage.getItem('flownex_app_mode');
    return saved === 'user' ? 'user' : 'manager';
  });

  const handleChangeAppMode = (mode) => {
    setAppMode(mode);
    localStorage.setItem('flownex_app_mode', mode);
  };

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          {/* Public website pages */}
          <Route path="/" element={<PublicRoute><Landing onSelectMode={handleChangeAppMode} /></PublicRoute>} />
          <Route path="/about" element={<PublicRoute><About /></PublicRoute>} />
          <Route path="/uses" element={<PublicRoute><Uses /></PublicRoute>} />
          <Route path="/instructions" element={<PublicRoute><Instructions /></PublicRoute>} />

          {/* Application windows */}
          <Route
            path="/dashboard"
            element={
              <ConsoleRoute globalSearch={globalSearch} onGlobalSearchChange={setGlobalSearch} appMode={appMode} onChangeAppMode={handleChangeAppMode}>
                <Dashboard />
              </ConsoleRoute>
            }
          />
          <Route
            path="/live-traffic"
            element={
              <ConsoleRoute globalSearch={globalSearch} onGlobalSearchChange={setGlobalSearch} appMode={appMode} onChangeAppMode={handleChangeAppMode}>
                <LiveTraffic />
              </ConsoleRoute>
            }
          />
          <Route
            path="/prediction"
            element={
              <ConsoleRoute globalSearch={globalSearch} onGlobalSearchChange={setGlobalSearch} appMode={appMode} onChangeAppMode={handleChangeAppMode}>
                <TrafficPrediction />
              </ConsoleRoute>
            }
          />
          <Route
            path="/junction-iq"
            element={
              <ConsoleRoute globalSearch={globalSearch} onGlobalSearchChange={setGlobalSearch} appMode={appMode} onChangeAppMode={handleChangeAppMode}>
                <JunctionIQ />
              </ConsoleRoute>
            }
          />
          <Route
            path="/route-shield"
            element={
              <ConsoleRoute globalSearch={globalSearch} onGlobalSearchChange={setGlobalSearch} appMode={appMode} onChangeAppMode={handleChangeAppMode}>
                <RouteShield />
              </ConsoleRoute>
            }
          />
          <Route
            path="/digital-twin"
            element={
              <ConsoleRoute globalSearch={globalSearch} onGlobalSearchChange={setGlobalSearch} appMode={appMode} onChangeAppMode={handleChangeAppMode}>
                <DigitalTwin />
              </ConsoleRoute>
            }
          />
          <Route
            path="/ecoflow"
            element={
              <ConsoleRoute globalSearch={globalSearch} onGlobalSearchChange={setGlobalSearch} appMode={appMode} onChangeAppMode={handleChangeAppMode}>
                <EcoFlow />
              </ConsoleRoute>
            }
          />
          <Route
            path="/reports"
            element={
              <ConsoleRoute globalSearch={globalSearch} onGlobalSearchChange={setGlobalSearch} appMode={appMode} onChangeAppMode={handleChangeAppMode}>
                <Reports />
              </ConsoleRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
