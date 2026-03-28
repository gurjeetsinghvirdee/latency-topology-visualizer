'use client';
import React, { useMemo } from 'react';

import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, Stars } from "@react-three/drei";
import * as THREE from "three";
import exchanges from "../data/exchanges.json";
import regions from "../data/regions.json";
import latencyData from "../data/mockLatency.json";
import { latLngToXYZ } from '../utils/latLngToXYZ';
import { offsetCloseMarkers } from "../utils/offsetCloseMarkers";
import LatencyConnection from "./LatencyConnection";
import { MarkerData } from "../types/marker";
import { FilterState } from "../types/filter";

const providerColors: Record<string, string> = {
  AWS: "#FFB400",
  GCP: "#48C6EF",
  Azure: "#24FF47",
  Default: "#FFFFFF",
};

interface Map3DProps {
  setHovered: React.Dispatch<React.SetStateAction<MarkerData | null>>;
  filters: FilterState;
  selectedConnection: { exchange: string | null; region: string | null };
  onConnectionSelect: (exchange: string, region: string) => void;
}

function Markers({
  setHovered,
  filters,
  exchangePositions,
  regionPositions,
}: {
  setHovered: React.Dispatch<React.SetStateAction<MarkerData | null>>;
  filters: FilterState;
  exchangePositions: [number, number, number][];
  regionPositions: [number, number, number][];
}) {
  const cameraDistance = useThree((state) => state.camera.position.length());
  // Base scale relative to 100-radius globe
  const markerScale = Math.max(0.6, Math.min(1.5, 300 / cameraDistance));

  // Filtered Exchanges and Regions
  const filteredExchanges = exchanges.filter(
    (ex) =>
      (filters.provider === "All" || ex.provider === filters.provider) &&
      (!filters.exchange || ex.name === filters.exchange) &&
      (filters.search === "" ||
        ex.name.toLowerCase().includes(filters.search.toLowerCase()) ||
        ex.location.toLowerCase().includes(filters.search.toLowerCase
    ()))
  );

  const filteredRegions = regions.filter(
    (region) =>
      (filters.provider === "All" || region.provider === filters.provider) &&
      (filters.search === "" ||
        region.location.toLowerCase().includes(filters.search.toLowerCase()) ||
        region.code?.toLowerCase().includes(filters.search.toLowerCase
    ()))
  );

  return (
    <>
      {/* Clusters/Regions */}
      {filters.showClusters && regions
        .filter(r =>
          filters.provider === "All" || r.provider === filters.provider
        )
        .map(region => {
          const [x, y, z] = latLngToXYZ(region.lat, region.lng);
          const color = providerColors[region.provider] || providerColors.Default;
          return (
            <mesh
              key={`region-dome-${region.code}`}
              position={[x, y, z]}
              scale={[1, 1, 0.6]}
            >
              <sphereGeometry args={[5, 16, 16]} />
              <meshBasicMaterial
                color={color}
                opacity={0.1}
                transparent
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
          );
        })}
      
      {/* Exchanges */}
      {filters.showMarkers &&
        filteredExchanges.map((exchange, idx) => {
          const [x, y, z] = exchangePositions[idx];
          const color =
            providerColors[exchange.provider] || providerColors.Default;
          return (
            <group key={`exchange-${exchange.name}`} position={[x, y, z]} scale={[markerScale, markerScale, markerScale]}>
              {/* Outer Glow */}
              <mesh>
                <sphereGeometry args={[1.6, 16, 16]} />
                <meshBasicMaterial 
                  color={color} 
                  transparent 
                  opacity={0.25} 
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
              {/* Core */}
              <mesh
                onPointerOver={(e) => {
                  e.stopPropagation();
                  setHovered({
                    type: "exchange",
                    name: exchange.name,
                    location: exchange.location,
                    provider: exchange.provider,
                    lat: exchange.lat,
                    lng: exchange.lng,
                  });
                }}
                onPointerOut={() => setHovered(null)}
              >
                <sphereGeometry args={[0.5, 16, 16]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>
          );
        })}
      
      {/* Regions */}
      {filters.showMarkers &&
        filteredRegions.map((region, idx) => {
          const [x, y, z] = regionPositions[idx];
          const color =
            providerColors[region.provider] || providerColors.Default;
          return (
            <group key={`region-${region.code || idx}`} position={[x, y, z]} scale={[markerScale, markerScale, markerScale]}>
              {/* Core */}
              <mesh
                onPointerOver={(e) => {
                  e.stopPropagation();
                  setHovered({
                    type: "region",
                    name: region.code,
                    location: region.location,
                    provider: region.provider,
                    lat: region.lat,
                    lng: region.lng,
                  });
                }}
                onPointerOut={() => setHovered(null)}
              >
                <boxGeometry args={[0.8, 0.8, 0.8]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
              {/* Outer Glow */}
              <mesh>
                <boxGeometry args={[1.6, 1.6, 1.6]} />
                <meshBasicMaterial color={color} transparent opacity={0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            </group>
          );
        })}
    </>
  );
}

import ThreeGlobe from 'three-globe';
import countries from '../data/countries.geo.json';

function DottedGlobe() {
  const globe = useMemo(() => {
    const g = new ThreeGlobe()
      .hexPolygonsData(countries.features)
      .hexPolygonResolution(3)
      .hexPolygonMargin(0.65)
      .hexPolygonColor(() => '#48C6EF') // Changed to bright cyan to guarantee visibility
      .showAtmosphere(false); // We provide our own custom atmosphere
      
    // Force material update for glowing effect
    const globeMaterial = g.globeMaterial() as THREE.MeshStandardMaterial;
    globeMaterial.color = new THREE.Color('#060A14');
    globeMaterial.roughness = 0.9;
    
    return g;
  }, []);

  return <primitive object={globe} />;
}

export default function Map3D({
  setHovered,
  filters,
  selectedConnection,
  onConnectionSelect,
}: Map3DProps) {
  // Prepare filtered exchanges & regions for positions
  const filteredExchanges = exchanges.filter(
    (ex) =>
      (filters.provider === "All" || ex.provider === filters.provider) &&
      (!filters.exchange || ex.name === filters.exchange) &&
      (filters.search === "" ||
        ex.name.toLowerCase().includes(filters.search.toLowerCase()) ||
        ex.location.toLowerCase().includes(filters.search.toLowerCase()))
  );

  const filteredRegions = regions.filter(
    (region) =>
      (filters.provider === "All" || region.provider === filters.provider) &&
      (filters.search === "" ||
        region.location.toLowerCase().includes(filters.search.toLowerCase()) ||
        region.code?.toLowerCase().includes(filters.search.toLowerCase()))
  );

  // Compute offset positions
  const exchangePositions = filteredExchanges.map((m) =>
    latLngToXYZ(m.lat, m.lng)
  );
  const regionPositions = filteredRegions.map((m) =>
    latLngToXYZ(m.lat, m.lng)
  );
  const combinedPositions = [...exchangePositions, ...regionPositions];
  const adjustedPositions = offsetCloseMarkers(combinedPositions, 4.6);
  const adjustedExchangePositions = adjustedPositions.slice(
    0,
    exchangePositions.length
  );
  const adjustedRegionPositions = adjustedPositions.slice(
    exchangePositions.length
  );

  return (
    <Canvas camera={{ position: [0, 0, 300], fov: 45 }}>
      <ambientLight intensity={0.2} />
      <directionalLight position={[150, 150, 75]} intensity={2} color="#ffffff" />
      <directionalLight position={[-150, -150, -75]} intensity={0.5} color="#48C6EF" />
      
      <Stars radius={200} depth={50} count={2000} fade speed={0.5} factor={2} />
      
      <OrbitControls 
        enableZoom 
        enablePan={false}
        enableRotate 
        autoRotate 
        autoRotateSpeed={0.5} 
        minDistance={120} 
        maxDistance={450} 
      />
      
      {/* Atmosphere Glow */}
      <mesh>
        <sphereGeometry args={[104, 64, 64]} />
        <meshStandardMaterial 
          color="#0066ff" 
          transparent 
          opacity={0.08} 
          blending={THREE.AdditiveBlending}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Solid Base Globe */}
      <mesh>
        <sphereGeometry args={[100, 64, 64]} />
        <meshStandardMaterial 
          color="#0B132B" 
          roughness={0.9}
        />
      </mesh>

      {/* Dotted Continents */}
      <DottedGlobe />

      {/* Draw Latency Connections */}
      {filters.showConnections &&
        latencyData.map((conn) => {
          const exchangeIndex = filteredExchanges.findIndex(
            (ex) => ex.name === conn.exchange
          );
          const regionIndex = filteredRegions.findIndex(
            (r) => r.code === conn.region
          );
          if (exchangeIndex === -1 || regionIndex === -1) return null;

          if (filters.latency === "low" && !(conn.latency < 50)) return null;
          if (filters.latency === "medium" && !(conn.latency >= 50 && conn.latency <= 100)) return null;
          if (filters.latency === "high" && !(conn.latency > 100)) return null;

          const start = adjustedExchangePositions[exchangeIndex];
          const end = adjustedRegionPositions[regionIndex];

          return (
            <LatencyConnection
              key={`${conn.exchange}-${conn.region}`}
              start={start}
              end={end}
              latency={conn.latency}
              onPointerDown={() =>
                onConnectionSelect(conn.exchange, conn.region)
              }
            />
          );
        })}

      <Markers
        setHovered={setHovered}
        filters={filters}
        exchangePositions={adjustedExchangePositions}
        regionPositions={adjustedRegionPositions}
      />
    </Canvas>
  );
}