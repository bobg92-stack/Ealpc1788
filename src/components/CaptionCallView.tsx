import React, { useState } from 'react';
import { Copy, Check, RotateCw, AlertTriangle } from 'lucide-react';
import {
  CAPTIONCALL_LANDMARKS,
  CAPTIONCALL_PHOTOS,
  CAPTIONCALL_RUNBOOK,
} from '../data/benchData';

type PinRole = 'UNPROBED' | 'GND' | 'VCC' | 'PHONE_TX' | 'PHONE_RX';

const ROLE_OPTIONS: Array<{ value: PinRole; label: string; target: string }> = [
  { value: 'UNPROBED', label: 'Unprobed', target: 'Measure passively vs GND5 first' },
  { value: 'GND', label: 'GND (0.00 V, cont. GND5)', target: '-> LPC1788 J15-1 (GND)' },
  { value: 'PHONE_TX', label: 'Phone TX (~3.3 V idle, dips on boot)', target: '-> LPC1788 J15-7 (P0.11 UART2 RX, R100 470Ω)' },
  { value: 'PHONE_RX', label: 'Phone RX (weak pull / input)', target: '-> LPC1788 J15-8 (P0.10 UART2 TX, R101 470Ω)' },
  { value: 'VCC', label: 'VCC (steady 3.3 V / 5 V)', target: 'LEAVE DISCONNECTED (power phone via 12V jack)' },
];

export const CaptionCallView: React.FC = () => {
  const [selectedPhotoId, setSelectedPhotoId] = useState<string>(CAPTIONCALL_PHOTOS[0].id);
  const [rotateDeg, setRotateDeg] = useState<number>(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Interactive J5 pin probe worksheet (user records measurements on their exact 2015 board)
  const [j5Pins, setJ5Pins] = useState<Record<number, PinRole>>({
    1: 'UNPROBED',
    2: 'UNPROBED',
    3: 'UNPROBED',
    4: 'UNPROBED',
  });

  const activePhoto =
    CAPTIONCALL_PHOTOS.find((p) => p.id === selectedPhotoId) || CAPTIONCALL_PHOTOS[0];

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  const gndPin = Object.entries(j5Pins).find(([, r]) => r === 'GND')?.[0];
  const txPin = Object.entries(j5Pins).find(([, r]) => r === 'PHONE_TX')?.[0];
  const rxPin = Object.entries(j5Pins).find(([, r]) => r === 'PHONE_RX')?.[0];
  const vccPin = Object.entries(j5Pins).find(([, r]) => r === 'VCC')?.[0];
  const readyForUart2 = Boolean(gndPin && txPin && rxPin);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-100">
            CaptionCall 67TB (Project D) · LPC1788 &amp; PSoC 5LP Integration
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Evidence-based bring-up plan for your <span className="font-mono text-slate-200">© 2015 CAPTIONCALL</span> board: why <span className="font-mono text-amber-300">PROG STUDIO</span> read <span className="font-mono text-amber-300">00 00 00 00</span>, safe passive <span className="font-mono text-cyan-300">J5</span> discovery, native <span className="font-mono text-cyan-300">UART2</span> flashing/console, and <span className="font-mono text-emerald-300">10.0.0.3/24</span> bench integration.
          </p>
        </div>
        <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
          SanDisk SDIN7DP2-4G · 10.0.0.3/24 Target
        </span>
      </div>

      {/* Immediate Diagnosis Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-px bg-slate-800 border border-slate-800 rounded-lg overflow-hidden">
        <div className="bg-[#0D111A] p-5">
          <div className="text-xs font-mono text-rose-400 font-semibold">
            ✖ Why PROG STUDIO Read 00 00 00 00
          </div>
          <p className="mt-2 text-xs text-slate-300 leading-relaxed">
            Your live LCD photos show <span className="font-mono text-slate-100">PSOC:P3</span> active with <span className="font-mono text-amber-300">AUTO-&gt;UART [P3 0mV]</span> and <span className="font-mono text-amber-300">RX(64 B): 00 00 00 00</span>. A live 3.3 V TTL UART TX idles HIGH (~3.3 V); 0 mV / all-zero bytes mean the phone TX was not present on <span className="font-mono">P3[0..5]</span> (wired to <span className="font-mono">P12</span>, <span className="font-mono">J23</span>, or unpowered/no shared GND).
          </p>
        </div>

        <div className="bg-[#0D111A] p-5">
          <div className="text-xs font-mono text-amber-400 font-semibold">
            ▲ J23 Is NOT UART · Probe J5 Passively
          </div>
          <p className="mt-2 text-xs text-slate-300 leading-relaxed">
            Your teardown close-up proves <span className="font-mono text-slate-100">J23</span> is the factory 3-wire harness (blue/red/yellow) feeding the bottom-right <span className="font-mono">J1/ANT</span> board. The open 4-pin white shrouded header <span className="font-mono text-cyan-300">J5</span> (below the SanDisk eMMC, next to <span className="font-mono">GND5</span> and <span className="font-mono">SW1</span>) is the UART candidate — probe it passively with PSoC <span className="font-mono">DMM</span> or <span className="font-mono">LA16</span> first.
          </p>
        </div>

        <div className="bg-[#0D111A] p-5">
          <div className="text-xs font-mono text-emerald-400 font-semibold">
            ● Best LPC/5LP Wiring &amp; Integration Path
          </div>
          <p className="mt-2 text-xs text-slate-300 leading-relaxed">
            Once <span className="font-mono text-cyan-300">J5</span> GND/TX/RX are verified, wire them to LPC1788 native hardware <span className="font-mono text-slate-100">UART2 (J15-1/7/8)</span> using <span className="font-mono">uartmon.elf</span> (470Ω protected, lossless 115200 8N1). After Linux/Debian boots, join the bench LAN at <span className="font-mono text-cyan-300">10.0.0.3/24</span> to control LPC1788 (<span className="font-mono">10.0.0.2</span>), RingNet C50, GDB, and PSoC 5LP from the 7&quot; screen.
          </p>
        </div>
      </section>

      {/* Bench Photo Evidence Inspector */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-[#0D111A] border border-slate-800 rounded-lg p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                Bench Photo Evidence Inspector ({CAPTIONCALL_PHOTOS.length} Captures)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Inspect your actual 2015 CaptionCall 67TB PCB and live LPC1788 PROG STUDIO captures.
              </p>
            </div>
            <button
              onClick={() => setRotateDeg((d) => (d + 90) % 360)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono border border-slate-700 text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300"
            >
              <RotateCw className="w-3.5 h-3.5" />
              Rotate {rotateDeg}°
            </button>
          </div>

          {/* Photo selector tabs */}
          <div className="flex flex-wrap gap-1.5 mb-4">
            {CAPTIONCALL_PHOTOS.map((photo, idx) => (
              <button
                key={photo.id}
                onClick={() => {
                  setSelectedPhotoId(photo.id);
                  setRotateDeg(0);
                }}
                className={`px-2.5 py-1 text-xs font-mono border transition-colors ${
                  activePhoto.id === photo.id
                    ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-800 bg-[#090D15] text-slate-400 hover:text-slate-200'
                }`}
              >
                0{idx + 1} · {photo.tag} · {photo.id === 'pcb-overview' ? 'Mainboard' : photo.id === 'pcb-right-j23' ? 'J23 / Touch' : photo.id === 'pcb-side-flex' ? 'Side Flex' : photo.id === 'lcd-prog-main' ? 'PROG 0mV' : 'TERM 00s'}
              </button>
            ))}
          </div>

          {/* Active Image Viewport */}
          <div className="bg-[#05080F] border border-slate-800 rounded overflow-hidden flex items-center justify-center h-[380px] p-2">
            <img
              src={activePhoto.url}
              alt={activePhoto.title}
              style={{ transform: `rotate(${rotateDeg}deg)` }}
              className="max-h-full max-w-full object-contain transition-transform duration-200"
            />
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800">
            <div className="text-sm font-medium text-slate-100">{activePhoto.title}</div>
            <p className="text-xs text-slate-400 mt-1">{activePhoto.caption}</p>
            <ul className="mt-3 space-y-1.5 text-xs text-slate-300 list-disc list-inside">
              {activePhoto.findings.map((f, i) => (
                <li key={i} className="leading-relaxed">
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right: Interactive J5 Pin Verification Worksheet */}
        <div className="lg:col-span-5 bg-[#0D111A] border border-slate-800 rounded-lg p-5 space-y-5">
          <div>
            <div className="text-xs font-mono text-cyan-400">Interactive Bench Worksheet</div>
            <h3 className="text-base font-semibold text-slate-100 mt-1">
              J5 Passive Pinout Verifier -&gt; LPC1788 J15
            </h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Measure J5 pins 1–4 passively against <span className="font-mono text-slate-200">GND5</span> using PSoC LAB <span className="font-mono text-slate-200">DMM (P0[6..7])</span> or <span className="font-mono text-slate-200">LA16 (P4[0..3])</span>, then log each pin below to lock your exact 3-wire <span className="font-mono text-cyan-300">UART2</span> harness.
            </p>
          </div>

          <div className="space-y-2.5">
            {[1, 2, 3, 4].map((pinNum) => (
              <div
                key={pinNum}
                className="p-3 border border-slate-800 bg-[#090D15] flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-cyan-300">
                    J5 Pin {pinNum}
                  </span>
                  <select
                    value={j5Pins[pinNum]}
                    onChange={(e) =>
                      setJ5Pins((prev) => ({
                        ...prev,
                        [pinNum]: e.target.value as PinRole,
                      }))
                    }
                    className="bg-[#0D111A] border border-slate-700 text-xs font-mono text-slate-200 px-2 py-1 focus:outline-none focus:border-cyan-400"
                  >
                    {ROLE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="text-[11px] font-mono text-slate-400">
                  {ROLE_OPTIONS.find((o) => o.value === j5Pins[pinNum])?.target}
                </div>
              </div>
            ))}
          </div>

          {/* Generated Wiring Summary */}
          <div className="border border-slate-800 bg-[#070A11] p-4 space-y-2 text-xs font-mono">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-300 font-semibold">Verified UART2 Harness</span>
              <span className={readyForUart2 ? 'text-emerald-400' : 'text-amber-400'}>
                {readyForUart2 ? '● READY TO WIRE' : '▲ PROBE ALL PINS'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">J5 Pin {gndPin ?? '?'} (GND)</span>
              <span className="text-slate-200">&lt;-&gt; LPC1788 J15-1 (GND)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">J5 Pin {txPin ?? '?'} (Phone TX)</span>
              <span className="text-cyan-300">--&gt; LPC1788 J15-7 (UART2 RX)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">J5 Pin {rxPin ?? '?'} (Phone RX)</span>
              <span className="text-cyan-300">&lt;-- LPC1788 J15-8 (UART2 TX)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">J5 Pin {vccPin ?? '?'} (VCC)</span>
              <span className="text-rose-400">DO NOT CONNECT</span>
            </div>
          </div>

          <div className="p-3 border border-amber-500/35 bg-amber-500/10 text-xs text-amber-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <span className="font-semibold">Electrical Guard:</span> Do not use PSoC LAB software UART (<span className="font-mono">P12[7]</span>) before verifying pin directions because <span className="font-mono">P12[7]</span> initializes strong-high. Verify LPC1788 <span className="font-mono">JP6</span> jumpers (1-2, 3-4, 5-6) are closed for <span className="font-mono">/dev/ttyS1</span>.
            </div>
          </div>
        </div>
      </section>

      {/* Verified PCB Landmarks Table */}
      <section className="bg-[#0D111A] border border-slate-800 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              2015 CaptionCall 67TB PCB Landmarks &amp; Evidence Status
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Strict separation between visually verified parts on your board vs community-reported internals awaiting live boot-log confirmation.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">
            ● Verified on PCB · ▲ Verify Passively · ○ Reported
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0A0D14] text-slate-400 font-mono">
                <th className="py-3 px-6">Designator</th>
                <th className="py-3 px-4">Component / Interface</th>
                <th className="py-3 px-4">Evidence Status</th>
                <th className="py-3 px-4">Board Location</th>
                <th className="py-3 px-6">Engineering Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {CAPTIONCALL_LANDMARKS.map((lm) => (
                <tr key={lm.designator} className="hover:bg-slate-900/50">
                  <td className="py-3 px-6 font-mono font-semibold text-cyan-300 whitespace-nowrap">
                    {lm.designator}
                  </td>
                  <td className="py-3 px-4 text-slate-100 font-medium whitespace-nowrap">
                    {lm.component}
                  </td>
                  <td className="py-3 px-4 font-mono whitespace-nowrap">
                    <span
                      className={
                        lm.status === 'Verified on PCB'
                          ? 'text-emerald-400'
                          : lm.status === 'Verify Passively'
                          ? 'text-amber-300'
                          : 'text-slate-400'
                      }
                    >
                      {lm.status === 'Verified on PCB'
                        ? '● Verified on PCB'
                        : lm.status === 'Verify Passively'
                        ? '▲ Verify Passively'
                        : '○ Reported (Unverified)'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-300">{lm.location}</td>
                  <td className="py-3 px-6 text-slate-300 leading-relaxed min-w-[260px]">
                    {lm.notes}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5-Phase Programming & Integration Runbook */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800 pb-2">
          <h3 className="text-base font-semibold text-slate-100">
            5-Phase Programming &amp; LPC/5LP Integration Runbook
          </h3>
          <span className="text-xs font-mono text-slate-500">
            Passive Discovery -&gt; LPC1788 UART2 -&gt; eMMC Backup -&gt; Debian armhf -&gt; 10.0.0.3/24 Bench Node
          </span>
        </div>

        <div className="space-y-4">
          {CAPTIONCALL_RUNBOOK.map((step) => (
            <div key={step.id} className="bg-[#0D111A] border border-slate-800 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-800 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-[11px] font-mono text-cyan-400">
                    {step.phase} · {step.toolPath}
                  </div>
                  <h4 className="text-sm font-semibold text-slate-100 mt-0.5">{step.title}</h4>
                  <p className="text-xs text-slate-400 mt-1">{step.summary}</p>
                </div>
                <button
                  onClick={() => handleCopy(step.id, step.commands)}
                  className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-slate-700 text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300 shrink-0"
                >
                  {copiedId === step.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy Steps
                    </>
                  )}
                </button>
              </div>
              {step.caution && (
                <div className="px-5 py-2 bg-amber-500/10 border-b border-slate-800 text-xs font-mono text-amber-300">
                  ▲ Caution: {step.caution}
                </div>
              )}
              <pre className="p-4 overflow-x-auto text-xs font-mono text-slate-200 bg-[#070A11] leading-relaxed">
                <code>{step.commands}</code>
              </pre>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
