import { useEffect, useState, useRef, useMemo } from "react";
import mockLatency from "../data/mockLatency.json";

export interface LatencyPoint {
  timestamp: number;
  latency: number;
}

export function useRealTimeMockLatency(
  selectedExchange: string | null,
  selectedRegion: string | null,
  intervalMs = 1000
) {
  const [history, setHistory] = useState<LatencyPoint[]>([]);
  const [loading, setLoading] = useState(false);

  // Find baseline latency
  const baseline = useMemo(() => {
    if (!selectedExchange || !selectedRegion) return null;
    const conn = mockLatency.find(
      (c) => c.exchange === selectedExchange && c.region === selectedRegion
    );
    return conn ? conn.latency : 50; // Default to 50 if not found
  }, [selectedExchange, selectedRegion]);

  useEffect(() => {
    if (!baseline || !selectedExchange || !selectedRegion) {
      setHistory([]);
      return;
    }

    setLoading(true);

    // Initial load: generate last 30 data points for a smooth starting chart
    const now = Date.now();
    const initialHistory: LatencyPoint[] = [];
    let currentLatency = baseline;

    for (let i = 30; i >= 0; i--) {
      // Random walk with mean reversion
      const change = (Math.random() - 0.5) * (baseline * 0.2); // Jitter proportional to baseline
      currentLatency = Math.max(2, currentLatency + change);
      // Mean reversion towards baseline
      currentLatency += (baseline - currentLatency) * 0.2;

      initialHistory.push({
        timestamp: now - i * intervalMs,
        latency: Math.round(currentLatency),
      });
    }

    setHistory(initialHistory);
    setLoading(false);

    let lastLatency = currentLatency;

    const intervalId = setInterval(() => {
      setHistory((prev) => {
        const change = (Math.random() - 0.5) * (baseline * 0.2);
        lastLatency = Math.max(2, lastLatency + change);
        lastLatency += (baseline - lastLatency) * 0.2;

        const newPoint = {
          timestamp: Date.now(),
          latency: Math.round(lastLatency),
        };

        // Keep a sliding window of 30 points
        return [...prev.slice(1), newPoint];
      });
    }, intervalMs);

    return () => clearInterval(intervalId);
  }, [selectedExchange, selectedRegion, baseline, intervalMs]);

  return { history, loading };
}