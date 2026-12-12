import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { OverviewView } from './components/OverviewView';
import { LcdStudioView } from './components/LcdStudioView';
import { WiringView } from './components/WiringView';
import { ElfCatalogView } from './components/ElfCatalogView';
import { CliRunbookView } from './components/CliRunbookView';
import { CaptionCallView } from './components/CaptionCallView';
import { ManualsDrawer } from './components/ManualsDrawer';
import { SYSTEM_META } from './data/benchData';

type ActiveView = 'overview' | 'captioncall' | 'lcd' | 'wiring' | 'elfs' | 'cli';

const NAV_ITEMS: Array<{ id: ActiveView; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'captioncall', label: '67TB & SDR' },
  { id: 'lcd', label: 'LCD Studio' },
  { id: 'wiring', label: 'Wiring & Pins' },
  { id: 'elfs', label: '42 ELFs' },
  { id: 'cli', label: 'CLI & Runbook' },
];

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('captioncall');
  const [manualsOpen, setManualsOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#07090E]/95 backdrop-blur-sm">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            onClick={() => setActiveView('overview')}
            className="text-sm font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0 hover:text-cyan-300 transition-colors"
          >
            LPC5LP Bench
          </button>

          {/* Zone 2: 5 concise nav items */}
          <nav
            aria-label="Primary sections"
            className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveView(item.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'border-cyan-400 text-cyan-300'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <button
            onClick={() => setManualsOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono whitespace-nowrap shrink-0 border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Manuals
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeView === 'overview' && <OverviewView onJumpToTab={(tab) => setActiveView(tab)} />}
        {activeView === 'captioncall' && <CaptionCallView />}
        {activeView === 'lcd' && <LcdStudioView />}
        {activeView === 'wiring' && <WiringView />}
        {activeView === 'elfs' && <ElfCatalogView />}
        {activeView === 'cli' && <CliRunbookView />}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-800/80 bg-[#07090E]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs font-mono text-slate-500">
          <div className="truncate">
            {SYSTEM_META.workspace} · 67TB Trixie {SYSTEM_META.bonanzaKernel} ({SYSTEM_META.bonanzaIp}) · LPC {SYSTEM_META.boardIp} · SDR :8090
          </div>
          <button
            onClick={() => setManualsOpen(true)}
            className="self-start sm:self-auto text-slate-400 hover:text-cyan-300 transition-colors whitespace-nowrap"
          >
            Download .md Manuals ({SYSTEM_META.lastUpdated})
          </button>
        </div>
      </footer>

      <ManualsDrawer open={manualsOpen} onClose={() => setManualsOpen(false)} />
    </div>
  );
}
