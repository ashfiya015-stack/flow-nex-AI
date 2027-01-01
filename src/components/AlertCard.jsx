import React from 'react';
import { Clock } from 'lucide-react';
import { StatusBadge } from './UI';

export default function AlertCard({ event, onSelect, compact = false }) {
  return (
    <div
      onClick={() => onSelect && onSelect(event)}
      className={`rounded-lg bg-[#141415] border border-[#EDEDED]/[0.08] p-3.5 transition-colors duration-150 ${
        onSelect ? 'cursor-pointer hover:bg-[#232325] hover:border-[#EDEDED]/15' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-[#EDEDED] leading-snug">
          {event.title}
        </span>
        <StatusBadge status={event.severity} className="shrink-0" />
      </div>
      <p className="text-xs text-[#85858B] mt-1">{event.location}</p>
      {!compact && (
        <div className="mt-2 space-y-1 text-xs text-[#A1A1A6]">
          <p>
            <span className="text-[#85858B]">Cause: </span>
            {event.rootCause}
          </p>
          <p>
            <span className="text-[#85858B]">Impact: </span>
            {event.impact}
          </p>
        </div>
      )}
      <div className="flex items-center justify-between gap-2 mt-2.5 text-[11px] text-[#85858B]">
        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
          <Clock className="w-3 h-3" strokeWidth={1.5} />
          {event.timeAgo}
        </span>
        <span className="font-mono text-[#A1A1A6]">{event.type}</span>
      </div>
    </div>
  );
}
