'use client';

import React, { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
const Map3D = dynamic(() => import('./Map3D'), { ssr: false });
import ControlPanel from './ControlPanel';
import Tooltip from './ToolTip/Tooltip';
import LatencyChart from './LatencyChart';
import StatusPanel from './StatusPanel';
import { FilterPanel } from './FilterPanel';
import { useRealTimeMockLatency } from '../hooks/useLiveLatency';
import { MarkerData } from '../types/marker';
import { FilterState } from '../types/filter';
import { Exchange } from '../types/exchange';
import { Region } from '../types/Regions';
import exchanges from '../data/exchanges.json';
import regions from '../data/regions.json';
import mockLatency from '../data/mockLatency.json';

export default function Map3DWrapper() {
  const [hovered, setHovered] = useState<MarkerData | null>(null);
  const [selectedConnection, setSelectedConnection] = useState<{
    exchange: string | null;
    region: string | null;
  }>({
    exchange: null,
    region: null,
  });

  const initialFilters: FilterState = {
    provider: 'All',
    exchange: '',
    latency: 'all',
    search: '',
    showMarkers: true,
    showConnections: true,
    showClusters: true,
  };

  const [filters, setFilters] = useState(initialFilters);
  const [coords, setCoords] = useState({ x: 0, y: 0 });
  const [isPanelVisible, setIsPanelVisible] = useState(false);

  const setState = (partial: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...partial }));
  };

  const handleConnectionSelect = (exchange: string, region: string) => {
    setSelectedConnection({ exchange, region });
  };

  const handleClose = () => {
    setIsPanelVisible(false);
  };

  const { history, loading } = useRealTimeMockLatency(
    selectedConnection.exchange,
    selectedConnection.region,
    1000
  );

  const filteredExchanges = useMemo(() =>
    exchanges.filter((ex: Exchange) =>
      (filters.provider === 'All' || ex.provider === filters.provider) &&
      (!filters.exchange || ex.name === filters.exchange) &&
      (filters.search === "" ||
        ex.name.toLowerCase().includes(filters.search.toLowerCase()) ||
        ex.location.toLowerCase().includes(filters.search.toLowerCase()))
    ), [filters.provider, filters.exchange, filters.search]
  );

  const filteredRegions = useMemo(() =>
    regions.filter((region: Region) =>
      (filters.provider === 'All' || region.provider === filters.provider) &&
      (filters.search === "" ||
        region.location.toLowerCase().includes(filters.search.toLowerCase()) ||
        region.code.toLowerCase().includes(filters.search.toLowerCase()))
    ), [filters.provider, filters.search]
  );

  const markerCount = filteredExchanges.length + filteredRegions.length;

  const connectionCount = mockLatency.filter((conn) => {
    if (filters.latency === "low" && !(conn.latency < 50)) return false;
    if (filters.latency === "medium" && !(conn.latency >= 50 && conn.latency <= 100)) return false;
    if (filters.latency === "high" && !(conn.latency > 100)) return false;
    const hasExchange = filteredExchanges.some(ex => ex.name === conn.exchange);
    const hasRegion = filteredRegions.some(reg => reg.code === conn.region);
    return hasExchange && hasRegion;
  }).length;

  return (
    <div className="relative flex flex-col md:flex-row h-screen w-full overflow-hidden p-0 m-0">
      {/* Search and control panels overlayed on top */}
      <div className="absolute top-4 left-4 z-10 w-full max-w-[320px] flex-shrink-0 text-white overflow-y-auto hidden md:flex flex-col gap-4 max-h-[calc(100vh-2rem)]">
        <div className="glass-panel text-white">
          <StatusPanel
            markerCount={markerCount}
            connectionCount={connectionCount}
            apiHealthy={!loading}
            lastUpdated={new Date()}
          />
        </div>
        <div className="glass-panel text-white p-4">
          <ControlPanel state={filters} setState={setState} />
        </div>
          <div className="glass-panel p-4">
            <LatencyChart
              history={history}
              loading={loading}
              selectedExchange={selectedConnection.exchange}
              selectedRegion={selectedConnection.region}
            />
          </div>
        </div>

      {/* Main Content */}
      <main
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%', zIndex: 1 }}
        onMouseMove={e => setCoords({ x: e.clientX, y: e.clientY })}
      >
        <Map3D
          filters={filters}
          setHovered={setHovered}
          selectedConnection={selectedConnection}
          onConnectionSelect={handleConnectionSelect}
        />

        {/* Mobile Toggle Button */}
        <button
          onClick={() => setIsPanelVisible((prev) => !prev)}
          className="absolute top-4 right-4 z-50 md:hidden text-white p-2 bg-gray-300 rounded"
        >
          {isPanelVisible ? (
            <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6">
              <path d="M18 6L6 18" stroke="#ff0000" strokeWidth="3" strokeLinecap="round" />
              <path d="M6 6L18 18" stroke="#ff0000" strokeWidth="3" strokeLinecap="round" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6">
              <path d="M4 6h16M4 12h16M4 18h16" stroke="#092E42" strokeWidth="3" strokeLinecap="round" />
            </svg>
          )}
        </button>

        {/* Mobile Panel */}
        <div className={`fixed top-0 left-0 w-full h-full glass-panel !rounded-none text-white z-40 transform transition-transform duration-300 ease-in-out ${isPanelVisible ? 'translate-x-0' : '-translate-x-full'} md:hidden overflow-y-auto p-4 flex flex-col gap-4`}>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Latency Topology</h2>
            <button onClick={handleClose}>
              <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6">
                <path d="M18 6L6 18" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
                <path d="M6 6L18 18" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <StatusPanel
            markerCount={markerCount}
            connectionCount={connectionCount}
            apiHealthy={!loading}
            lastUpdated={new Date()}
          />
          <ControlPanel state={filters} setState={setState} />
          <LatencyChart
            history={history}
            loading={loading}
            selectedExchange={selectedConnection.exchange}
            selectedRegion={selectedConnection.region}
          />
        </div>

        {/* Tooltip */}
        {hovered && (
          <Tooltip data={hovered} x={coords.x} y={coords.y} />
        )}
      </main>
    </div>
  );
}