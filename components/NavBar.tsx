'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Search, Zap, Bell, Settings } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/detect', label: 'Detect', icon: Search },
];

export function NavBar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200/60 bg-white/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo (Boltshift style) */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-full bg-[#7393b3] flex items-center justify-center shadow-xs">
            <Zap className="w-4.5 h-4.5 text-white fill-white" />
          </div>
          <span className="font-bold text-lg text-zinc-900 tracking-tight">
            ReachOut
          </span>
        </Link>

        {/* Nav links (Boltshift style capsule pills) */}
        <nav className="flex items-center gap-1 bg-zinc-100/50 p-1 rounded-full border border-zinc-200/40">
          {NAV_ITEMS.map(({ href, label }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all duration-150 ${
                  active
                    ? 'bg-zinc-950 text-white shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-150/40'
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Right side utilities (Boltshift style) */}
        <div className="flex items-center gap-4">
          {/* Bell & Settings icons */}
          <div className="flex items-center gap-1 text-zinc-400">
            <button className="p-2 hover:text-zinc-650 transition-colors rounded-full hover:bg-zinc-100/80">
              <Bell className="w-4 h-4" />
            </button>
            <button className="p-2 hover:text-zinc-650 transition-colors rounded-full hover:bg-zinc-100/80">
              <Settings className="w-4 h-4" />
            </button>
          </div>

          {/* User profile block */}
          <div className="flex items-center gap-2.5 pl-3 border-l border-zinc-200">
            <div className="flex flex-col text-right hidden sm:flex">
              <span className="text-xs font-bold text-zinc-900 leading-tight">Ankit Bhavarthe</span>
              <span className="text-[10px] text-zinc-400 font-semibold tracking-tight">ankit@reachout.dev</span>
            </div>
            <div className="w-8.5 h-8.5 rounded-full bg-zinc-200 overflow-hidden border border-zinc-350 shadow-xs flex items-center justify-center">
              {/* Fallback avatar initials */}
              <span className="text-xs font-bold text-zinc-600 select-none">AB</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
