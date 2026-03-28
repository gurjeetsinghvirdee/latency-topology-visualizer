import React from "react";
import { div } from "three/tsl";

interface StatusPanelProps {
    markerCount: number;
    connectionCount: number;
    apiHealthy: boolean;
    lastUpdated?: Date;
}

export default function StatusPanel({
    markerCount,
    connectionCount,
    apiHealthy,
    lastUpdated
}: StatusPanelProps) {
    return (
        <div className="text-xs rounded p-2 flex flex-col gap-2 font-mono text-gray-300">
            <div className="flex justify-between items-center border-b border-white/10 pb-2">
                <span className="uppercase tracking-widest text-[#48C6EF]">Nodes</span>
                <span className="font-semibold text-white">{markerCount}</span>
            </div>
            <div className="flex justify-between items-center border-b border-white/10 pb-2">
                <span className="uppercase tracking-widest text-[#48C6EF]">Connections</span>
                <span className="font-semibold text-white">{connectionCount}</span>
            </div>
            <div className="flex justify-between items-center border-b border-white/10 pb-2">
                <span className="uppercase tracking-widest text-[#48C6EF]">System Status</span>
                <span className={`font-semibold ${apiHealthy ? "text-green-400" : "text-red-400"} flex items-center gap-2`}>
                    {apiHealthy && <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>}
                    {apiHealthy ? "LIVE" : "OFFLINE"}
                </span>
            </div>
            {lastUpdated && (
                <div className="text-right text-white/50 text-[10px] mt-1 italic pr-1">
                    Sync: {lastUpdated.toLocaleTimeString()}
                </div>
            )}
        </div>    
    );
}