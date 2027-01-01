import React from 'react';

export function SkeletonBox({ className = '' }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-[#172438]/90 border border-slate-400/10 ${className}`}
    />
  );
}

export default function Loading({ label = 'Loading simulated telemetry...', rows = 3 }) {
  return (
    <div className="space-y-4 w-full py-4">
      <div className="flex items-center gap-3 text-xs text-[#94A3B8]">
        <span className="w-2.5 h-2.5 rounded-full bg-[#00D5FF] animate-ping" />
        <span>{label}</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: rows }).map((_, i) => (
          <SkeletonBox key={i} className="h-28 w-full" />
        ))}
      </div>
    </div>
  );
}
