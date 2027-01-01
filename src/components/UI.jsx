import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Info, Inbox } from 'lucide-react';

export function FlowNexLogo({ className = 'w-8 h-8' }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="FlowNex AI"
    >
      <rect width="32" height="32" rx="8" fill="#232325" />
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="7.5"
        stroke="rgba(237,237,237,0.12)"
      />
      <path
        d="M7 22C12 22 13 10 18 10C22 10 21 18 25 18"
        stroke="#22D3EE"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M7 13C11 13 13 21 18 21C22 21 22.5 11 25 11"
        stroke="#EDEDED"
        strokeOpacity="0.45"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="7" cy="22" r="2" fill="#EDEDED" />
      <circle cx="18" cy="10" r="2" fill="#22D3EE" />
    </svg>
  );
}

export function Card({ children, className = '', elevated = false, ...props }) {
  return (
    <div
      className={`rounded-xl border border-[#EDEDED]/[0.08] ${
        elevated ? 'bg-[#232325]' : 'bg-[#19191B]'
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  icon: Icon,
  ...props
}) {
  const variants = {
    primary:
      'bg-[#EDEDED] text-[#0F0F10] hover:bg-white font-medium',
    secondary:
      'bg-[#232325] text-[#EDEDED] border border-[#EDEDED]/[0.1] hover:bg-[#2C2C2F] font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]',
    ghost:
      'bg-transparent text-[#A1A1A6] hover:text-[#EDEDED] hover:bg-[#232325]',
    danger:
      'bg-[#E5484D]/12 text-[#E5484D] border border-[#E5484D]/25 hover:bg-[#E5484D]/20',
  };

  const sizes = {
    sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
    md: 'h-9 px-4 text-sm rounded-lg gap-2',
    lg: 'h-11 px-5 text-sm rounded-lg gap-2',
  };

  return (
    <button
      className={`inline-flex items-center justify-center transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]/50 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {Icon && <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />}
      {children}
    </button>
  );
}

const BADGE_STYLES = {
  Smooth: 'text-[#4CC38A] bg-[#4CC38A]/10 border-[#4CC38A]/20',
  Optimal: 'text-[#4CC38A] bg-[#4CC38A]/10 border-[#4CC38A]/20',
  Normal: 'text-[#4CC38A] bg-[#4CC38A]/10 border-[#4CC38A]/20',
  Cleared: 'text-[#4CC38A] bg-[#4CC38A]/10 border-[#4CC38A]/20',
  Moderate: 'text-[#E5A93C] bg-[#E5A93C]/10 border-[#E5A93C]/20',
  Watch: 'text-[#E5A93C] bg-[#E5A93C]/10 border-[#E5A93C]/20',
  Elevated: 'text-[#E5A93C] bg-[#E5A93C]/10 border-[#E5A93C]/20',
  Balanced: 'text-[#A1A1A6] bg-[#232325] border-[#EDEDED]/[0.08]',
  Heavy: 'text-[#E5A93C] bg-[#E5A93C]/12 border-[#E5A93C]/25',
  High: 'text-[#E5A93C] bg-[#E5A93C]/12 border-[#E5A93C]/25',
  Severe: 'text-[#E5484D] bg-[#E5484D]/10 border-[#E5484D]/25',
  Critical: 'text-[#E5484D] bg-[#E5484D]/10 border-[#E5484D]/25',
  'High Delay': 'text-[#E5484D] bg-[#E5484D]/10 border-[#E5484D]/25',
  Congested: 'text-[#E5484D] bg-[#E5484D]/10 border-[#E5484D]/25',
  Recommended: 'text-[#22D3EE] bg-[#22D3EE]/10 border-[#22D3EE]/25',
  Simulated: 'text-[#A1A1A6] bg-[#232325] border-[#EDEDED]/[0.08]',
  info: 'text-[#22D3EE] bg-[#22D3EE]/10 border-[#22D3EE]/25',
};

export function StatusBadge({ status, children, className = '' }) {
  const style =
    BADGE_STYLES[status] ||
    'bg-[#232325] text-[#A1A1A6] border-[#EDEDED]/[0.08]';
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium border ${style} ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
      {children || status}
    </span>
  );
}

export function DemoBanner({ label = 'Simulated data', description }) {
  const isLive = label.toLowerCase().includes('live');
  return (
    <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#19191B] border border-[#EDEDED]/[0.08] text-xs text-[#A1A1A6]">
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          isLive ? 'bg-[#4CC38A]' : 'bg-[#85858B]'
        }`}
      />
      <span className="font-medium text-[#EDEDED]">{label}</span>
      {description && (
        <span className="hidden sm:inline text-[#85858B]">· {description}</span>
      )}
    </div>
  );
}

export function ProgressBar({ value = 0, max = 100, color = '#22D3EE', label, showValue = true }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="w-full">
      {(label || showValue) && (
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-[#A1A1A6]">{label}</span>
          {showValue && (
            <span className="text-[#EDEDED] font-medium font-mono tabular-nums">
              {Math.round(pct)}%
            </span>
          )}
        </div>
      )}
      <div className="w-full h-1.5 rounded-sm bg-[#232325] overflow-hidden">
        <div
          className="h-full rounded-sm transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export function Tabs({ tabs, activeTab, onChange, className = '' }) {
  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0F0F10] border border-[#EDEDED]/[0.08] ${className}`}
    >
      {tabs.map((tab) => {
        const active = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors duration-150 cursor-pointer ${
              active
                ? 'bg-[#232325] text-[#EDEDED] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                : 'text-[#85858B] hover:text-[#EDEDED]'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export function ChartContainer({ title, subtitle, action, badge, children, className = '' }) {
  return (
    <Card className={`p-5 flex flex-col ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-medium text-[#EDEDED]">{title}</h3>
            {badge}
          </div>
          {subtitle && <p className="text-xs text-[#85858B] mt-0.5">{subtitle}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="flex-1 min-h-[240px] w-full">{children}</div>
    </Card>
  );
}

export function Tooltip({ text, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      {children}
      {open && text && (
        <div className="pointer-events-none absolute left-full ml-2 z-50 whitespace-nowrap px-2.5 py-1.5 rounded-md bg-[#232325] border border-[#EDEDED]/[0.1] text-xs text-[#EDEDED]">
          {text}
        </div>
      )}
    </div>
  );
}

export function InfoHint({ text }) {
  return (
    <span title={text} className="inline-flex items-center text-[#85858B] hover:text-[#EDEDED] cursor-help">
      <Info className="w-3.5 h-3.5" strokeWidth={1.5} />
    </span>
  );
}

export function EmptyState({ title = 'No matching data', message = 'Try adjusting your filters or search criteria.', action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4 rounded-xl border border-dashed border-[#EDEDED]/[0.12] bg-[#19191B]">
      <div className="w-10 h-10 rounded-lg bg-[#232325] flex items-center justify-center text-[#A1A1A6] mb-3">
        <Inbox className="w-4 h-4" strokeWidth={1.5} />
      </div>
      <h4 className="text-sm font-medium text-[#EDEDED]">{title}</h4>
      <p className="text-xs text-[#85858B] mt-1 max-w-sm">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({ isOpen, onClose, title, subtitle, children }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 6 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-lg rounded-2xl bg-[#19191B] border border-[#EDEDED]/[0.1] p-6 shadow-[0_16px_48px_rgba(0,0,0,0.5)]"
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h3 className="text-base font-medium text-[#EDEDED]">{title}</h3>
                {subtitle && <p className="text-xs text-[#85858B] mt-0.5">{subtitle}</p>}
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-[#85858B] hover:text-[#EDEDED] hover:bg-[#232325] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
