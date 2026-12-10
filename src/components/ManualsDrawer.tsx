import React from 'react';
import { X, Download, FileText, ExternalLink } from 'lucide-react';
import { MANUAL_FILES, SYSTEM_META } from '../data/benchData';

interface ManualsDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const ManualsDrawer: React.FC<ManualsDrawerProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="System Manuals and Documentation Downloads"
    >
      <div
        className="w-full max-w-lg h-full bg-[#0D111A] border-l border-slate-800 flex flex-col justify-between overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Bench Manuals &amp; Reference Files
              </h2>
              <p className="text-xs font-mono text-slate-400 mt-0.5">
                Verified snapshot · {SYSTEM_META.lastUpdated}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 border border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-600"
              aria-label="Close manuals panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-4">
            {MANUAL_FILES.map((doc) => (
              <div key={doc.id} className="border border-slate-800 bg-[#090D15] p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <FileText className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-100">{doc.title}</h3>
                    <div className="text-xs font-mono text-slate-400 mt-0.5 truncate">
                      {doc.filename} · Updated {doc.updated}
                    </div>
                    <p className="text-xs text-slate-300 mt-2 leading-relaxed">{doc.scope}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                  <a
                    href={doc.url}
                    download={doc.filename}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono bg-cyan-500/20 border border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/30 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download .md
                  </a>
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-slate-700 text-slate-300 hover:border-slate-500 hover:text-slate-100 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Raw
                  </a>
                </div>
              </div>
            ))}

            <div className="border border-slate-800 bg-[#090D15] p-4 space-y-2 text-xs font-mono">
              <div className="text-slate-400 uppercase tracking-wider text-[11px]">
                Authoritative Build Baseline
              </div>
              <div className="flex justify-between text-slate-300 tabular-nums">
                <span>LPC1788 Kernel</span>
                <span>{SYSTEM_META.kernelBytes.toLocaleString()} B (93.67%)</span>
              </div>
              <div className="flex justify-between text-slate-300 tabular-nums">
                <span>PSoC 5LP Coprocessor</span>
                <span>{SYSTEM_META.psocFwVersion} · {SYSTEM_META.psocBytes.toLocaleString()} B</span>
              </div>
              <div className="flex justify-between text-slate-300 tabular-nums">
                <span>RingNet C50 Radio v2</span>
                <span>{SYSTEM_META.ringRadioBytes.toLocaleString()} B · NODE {SYSTEM_META.ringNodeId}</span>
              </div>
              <div className="flex justify-between text-slate-300 tabular-nums">
                <span>SD-Card ELFs</span>
                <span>{SYSTEM_META.elfCount} binaries · {SYSTEM_META.elfTotalBytes.toLocaleString()} B</span>
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-800 text-xs font-mono text-slate-500">
          Workspace: {SYSTEM_META.workspace}
        </div>
      </div>
    </div>
  );
};
