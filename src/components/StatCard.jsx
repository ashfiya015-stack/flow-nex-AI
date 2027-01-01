import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

export default function StatCard({
  title,
  value,
  unit,
  subtitle,
  trend,
  trendDirection = 'up',
  comparison,
  status = 'info',
  to,
}) {
  const TrendIcon = trendDirection === 'down' ? ArrowDownRight : ArrowUpRight;

  const trendColor =
    status === 'success'
      ? 'text-[#4CC38A]'
      : status === 'critical'
      ? 'text-[#E5484D]'
      : status === 'warning'
      ? 'text-[#E5A93C]'
      : 'text-[#A1A1A6]';

  const content = (
    <div className="rounded-xl bg-[#19191B] border border-[#EDEDED]/[0.08] p-5 hover:border-[#EDEDED]/20 transition-colors duration-150">
      <p className="text-xs text-[#85858B] truncate">{title}</p>
      <div className="flex items-baseline gap-1.5 mt-2">
        <span className="text-[28px] leading-none font-medium text-[#EDEDED] tabular-nums">
          {value}
        </span>
        {unit && <span className="text-xs text-[#85858B]">{unit}</span>}
      </div>

      {subtitle && (
        <p className="text-xs text-[#85858B] mt-2 truncate">{subtitle}</p>
      )}

      {(trend || comparison) && (
        <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-[#EDEDED]/[0.06] text-xs">
          <span className={`inline-flex items-center gap-0.5 font-mono tabular-nums ${trendColor}`}>
            <TrendIcon className="w-3.5 h-3.5" strokeWidth={1.5} />
            {trend}
          </span>
          <span className="text-[#85858B] truncate">{comparison}</span>
        </div>
      )}
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]/50 rounded-xl">
        {content}
      </Link>
    );
  }

  return content;
}
