import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { FlowNexLogo, Button } from '../components/UI';

const PUBLIC_NAV = [
  { label: 'Home', path: '/' },
  { label: 'About', path: '/about' },
  { label: 'Uses', path: '/uses' },
  { label: 'User Guide', path: '/instructions' },
];

export default function PublicLayout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#141415] text-[#EDEDED] flex flex-col">
      <header className="sticky top-0 z-30 h-16 bg-[#141415]/95 backdrop-blur-sm border-b border-[#EDEDED]/[0.08]">
        <div className="max-w-[1200px] mx-auto h-full px-6 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <FlowNexLogo className="w-7 h-7" />
            <span className="text-[15px] font-semibold tracking-tight text-[#EDEDED]">
              FlowNex AI
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6" aria-label="Primary">
            {PUBLIC_NAV.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  `text-sm transition-colors duration-150 ${
                    isActive
                      ? 'text-[#EDEDED] font-medium'
                      : 'text-[#85858B] hover:text-[#EDEDED]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <Link to="/dashboard" className="hidden sm:inline-flex">
              <Button variant="primary" size="sm">
                Open Live App
              </Button>
            </Link>
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="md:hidden h-8 w-8 rounded-lg bg-[#19191B] border border-[#EDEDED]/[0.08] flex items-center justify-center text-[#EDEDED] cursor-pointer"
              aria-label="Toggle menu"
            >
              {menuOpen ? (
                <X className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <Menu className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="md:hidden bg-[#0F0F10] border-b border-[#EDEDED]/[0.08] px-6 py-4 space-y-2">
            {PUBLIC_NAV.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `block py-2 text-sm ${
                    isActive ? 'text-[#EDEDED] font-medium' : 'text-[#A1A1A6]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="pt-2">
              <Link to="/dashboard" onClick={() => setMenuOpen(false)}>
                <Button variant="primary" size="sm" className="w-full">
                  Open Live App
                </Button>
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#EDEDED]/[0.08] bg-[#0F0F10]">
        <div className="max-w-[1200px] mx-auto px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <FlowNexLogo className="w-6 h-6" />
            <div>
              <p className="text-sm font-medium text-[#EDEDED]">FlowNex AI</p>
              <p className="text-xs text-[#85858B]">Urban traffic monitoring and routing</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[#85858B]">
            <Link to="/about" className="hover:text-[#EDEDED] transition-colors">
              About
            </Link>
            <Link to="/uses" className="hover:text-[#EDEDED] transition-colors">
              Uses
            </Link>
            <Link to="/instructions" className="hover:text-[#EDEDED] transition-colors">
              User Guide
            </Link>
            <Link to="/dashboard" className="hover:text-[#EDEDED] transition-colors">
              Live App
            </Link>
            <a
              href="https://flow-nex-ai.vercel.app/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#EDEDED] transition-colors"
            >
              Vercel Site
            </a>
            <span>Made by Route Rebels</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
