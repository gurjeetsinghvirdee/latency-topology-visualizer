'use client';

import React from "react";
import { AreaChart, Area, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

interface LatencyPoint {
  timestamp: number;
  latency: number;
}

interface LatencyChartProps {
  history: LatencyPoint[];
  loading: boolean;
  selectedExchange: string | null;
  selectedRegion: string | null;
}

export default function LatencyChart({
  history,
  loading,
  selectedExchange,
  selectedRegion
}: LatencyChartProps) {
  if (!selectedExchange || !selectedRegion) {
    return (
      <section className="p-2 mb-2 mt-2 min-h-[250px] flex items-center justify-center text-gray-400 select-none text-sm text-center">
        Select a node and region connection to view historic latency trends.
      </section>
    );
  }

  if (loading || !history.length) {
    return (
      <section className="p-2 mb-2 min-h-[250px] flex items-center justify-center text-white select-none text-sm animate-pulse">
        {loading ? "Loading telemetry data..." : `No telemetry available for ${selectedExchange} to ${selectedRegion}`}
      </section>
    );
  }

  const latencies = history.map((p) => p.latency);
  const min = Math.min(...latencies);
  const max = Math.max(...latencies);
  const avg = Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length);

  return (
    <section className="w-full text-white font-medium font-sans select-none">
      <h2 className="text-lg font-bold mb-1 tracking-wide">
        Trajectory Telemetry: <span className="text-[#48C6EF]">{selectedExchange}</span>
      </h2>
      <p className="mb-6 text-xs text-gray-400 flex gap-3 border-b border-white/10 pb-3">
        <span><strong className="text-green-400">Min:</strong> {min}ms</span>
        <span><strong className="text-red-400">Max:</strong> {max}ms</span>
        <span><strong className="text-orange-400">Avg:</strong> {avg}ms</span>
      </p>
      <div className="w-full h-48">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={history}>
            <defs>
              <linearGradient id="colorLatency" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#48C6EF" stopOpacity={0.4}/>
                <stop offset="95%" stopColor="#48C6EF" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#ffffff" strokeOpacity={0.05} vertical={false} />
            <XAxis
              dataKey="timestamp"
              tickFormatter={(ts) => 
                new Date(ts).toLocaleTimeString([], {
                  hour: '2-digit', 
                  minute: '2-digit',
                  second: '2-digit'
                })
              }
              stroke="#a1a1aa"
              tick={{ fill: '#a1a1aa', fontSize: 10 }}
              minTickGap={20}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              domain={['dataMin - 5', 'dataMax + 5']}
              stroke="#a1a1aa"
              allowDecimals={false}
              width={30}
              tick={{ fill: '#a1a1aa', fontSize: 10 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              labelFormatter={(label) =>
                new Date(label * 1).toLocaleTimeString()
              }
              contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(4px)' }}
              itemStyle={{ color: '#48C6EF', fontWeight: 'bold' }}
            />
            <Area
              type="monotone"
              dataKey="latency"
              stroke="#48C6EF"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorLatency)"
              isAnimationActive={false} // Disable to avoid constant redrawing on live updates
              activeDot={{ r: 4, fill: '#48C6EF', stroke: '#fff', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}

