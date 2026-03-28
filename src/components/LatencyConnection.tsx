'use client';

import { useRef, useMemo } from "react";
import { useFrame } from '@react-three/fiber';
import * as THREE from "three";

interface LatencyLineProps {
  start: [number, number, number];
  end: [number, number, number];
  latency: number;
  onPointerDown?: (e: THREE.Event) => void;
}

function getColor(latency: number): string {
  if (latency < 50) return "#4ade80"; // Bright Green
  if (latency < 100) return "#facc15"; // Bright Yellow
  return "#f87171"; // Bright Red
}

export default function LatencyConnection({ 
  start, 
  end, 
  latency, 
  onPointerDown, 
}: LatencyLineProps) {
  const lineRef = useRef<THREE.Line | null>(null);
  const particleRef = useRef<THREE.Mesh | null>(null);

  // Math variables for animation
  const animationOffset = useMemo(() => Math.random(), []);
  const speed = useMemo(() => 0.1 + (150 - Math.min(latency, 150)) / 1000, [latency]); 
  
  const { curve, points } = useMemo(() => {
    const startVec = new THREE.Vector3(...start);
    const endVec = new THREE.Vector3(...end);
    
    // Distance between points to determine the height of the curve
    const distance = startVec.distanceTo(endVec);
    
    // Midpoint to pull the curve outwards
    const midPoint = startVec.clone().lerp(endVec, 0.5);
    
    // The globe is approx radius 100. Normalize midpoint to surface, then scale out.
    // Scale out depending on the distance so longer lines make bigger arcs.
    midPoint.normalize().multiplyScalar(100 + distance * 0.4);

    const quadCurve = new THREE.QuadraticBezierCurve3(startVec, midPoint, endVec);
    return { curve: quadCurve, points: quadCurve.getPoints(50) };
  }, [start, end]);

  const positions = useMemo(() => {
    const arr = new Float32Array(points.length * 3);
    points.forEach((p, i) => {
      arr[i * 3] = p.x;
      arr[i * 3 + 1] = p.y;
      arr[i * 3 + 2] = p.z;
    });
    return arr;
  }, [points]);

  const color = getColor(latency);

  useFrame(({ clock }) => {
    if (particleRef.current) {
      // Loop particle from 0 to 1 along the path
      const time = (clock.getElapsedTime() * speed + animationOffset) % 1;
      const pointOnCurve = curve.getPoint(time);
      particleRef.current.position.copy(pointOnCurve);
      
      // Make particle pulse
      const scale = 1 + Math.sin(time * Math.PI * 10) * 0.2;
      particleRef.current.scale.set(scale, scale, scale);
    }
    
    if (lineRef.current) {
      const material = lineRef.current.material as THREE.LineBasicMaterial;
      material.opacity = 0.15 + 0.15 * Math.sin(clock.getElapsedTime() * 2 + animationOffset * Math.PI * 2);
    }
  });

  return (
    <group onPointerDown={onPointerDown}>
      {/* The base curved line, semi-transparent */}
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <line ref={lineRef as any}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[positions, 3]}
            count={points.length}
          />
        </bufferGeometry>
        <lineBasicMaterial
          color={color}
          linewidth={1}
          opacity={0.3}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </line>

      {/* The glowing moving particle simulating data flow */}
      <mesh ref={particleRef}>
        <sphereGeometry args={[1.0, 8, 8]} />
        <meshBasicMaterial 
          color={color} 
          transparent 
          opacity={0.9} 
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}