"use client";

import { useEffect, useState } from "react";

type Line = { id: number; time: string; proto: "TCP" | "MQTT" | "WS"; src: string; msg: string };

const POOL: Omit<Line, "id" | "time">[] = [
  { proto: "TCP", src: "vend-fr-042", msg: "STATUS ok · 4.1°C" },
  { proto: "MQTT", src: "lamp-17", msg: "cmd/power → ON" },
  { proto: "TCP", src: "vend-fr-118", msg: "SALE €2.50 · slot B3" },
  { proto: "WS", src: "dash/team-9", msg: "athlete.update pushed" },
  { proto: "MQTT", src: "lamp-03", msg: "ack in 42ms" },
  { proto: "TCP", src: "vend-fr-007", msg: "STOCK low · slot A1" },
  { proto: "MQTT", src: "lamp-22", msg: "onboard → paired" },
  { proto: "TCP", src: "vend-fr-064", msg: "HEARTBEAT ok" },
  { proto: "WS", src: "dash/coach-2", msg: "session.start" },
  { proto: "TCP", src: "vend-fr-091", msg: "REPORT daily → sent" },
];
const COLOR = { TCP: "text-accent-2", MQTT: "text-live", WS: "text-sky" } as const;
const BARS = [30, 22, 18, 26, 40, 55, 62, 48, 70, 84, 66, 58, 74, 90];

const stamp = (offsetSec: number) => {
  const d = new Date(Date.now() - offsetSec * 1000);
  return [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, "0")).join(":");
};

export function LiveDemo() {
  const [view, setView] = useState<"ui" | "log">("ui");
  const [tick, setTick] = useState(0);
  const [lines, setLines] = useState<Line[]>([]);
  const [lamps, setLamps] = useState({ "lamp-17": true, "lamp-03": false });

  useEffect(() => {
    // Seed after mount so server and browser HTML match (timestamps are local time).
    const seed = setTimeout(() => setLines(Array.from({ length: 9 }, (_, i) => ({ ...POOL[i % POOL.length], id: i, time: stamp((9 - i) * 2) }))), 0);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setInterval> | undefined;
    let n = 0;
    const sync = () => {
      clearInterval(timer);
      if (mq.matches) return;
      timer = setInterval(() => {
        n += 1;
        const step = n;
        setTick(step);
        setLines((ls) => [...ls.slice(1), { ...POOL[(step + 8) % POOL.length], id: step + 9, time: stamp(0) }]);
      }, 1400);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => {
      clearTimeout(seed);
      clearInterval(timer);
      mq.removeEventListener("change", sync);
    };
  }, []);

  const shift = tick % BARS.length;
  const tab = (active: boolean) =>
    `rounded-md px-3 py-1.5 min-h-8 text-xs transition ${active ? "bg-fg text-ink" : "text-muted hover:text-fg"}`;

  return (
    <div className="min-w-0 flex-[1_1_440px] overflow-hidden rounded-2xl border border-line-2 bg-panel-2 shadow-[var(--shadow)]">
      <div className="flex items-center justify-between border-b border-line px-4 py-3 font-mono text-xs text-faint">
        <div className="flex gap-1.5 max-sm:hidden" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-line-3" />
          <span className="h-2.5 w-2.5 rounded-full bg-line-3" />
          <span className="h-2.5 w-2.5 rounded-full bg-line-3" />
        </div>
        <div role="tablist" aria-label="Demo view" className="flex gap-1 rounded-lg border border-line bg-ink p-[3px]">
          <button type="button" role="tab" aria-selected={view === "ui"} onClick={() => setView("ui")} className={tab(view === "ui")}>
            interface
          </button>
          <button type="button" role="tab" aria-selected={view === "log"} onClick={() => setView("log")} className={tab(view === "log")}>
            fleet.log
          </button>
        </div>
        <span className="flex items-center gap-1.5 text-live">
          <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-live" />
          {110 + (tick % 5)} online
        </span>
      </div>

      {view === "ui" ? (
        <div className="flex min-h-[316px] flex-col gap-3 p-4">
          <div className="flex items-center justify-between">
            <p className="font-display text-[17px] font-semibold">Fleet overview</p>
            <span className="font-mono text-[11px] text-faint">updated just now</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {(Object.keys(lamps) as (keyof typeof lamps)[]).map((id) => (
              <div key={id} className="flex items-center justify-between gap-2 rounded-xl border border-line-2 bg-raised px-3.5 py-3">
                <div>
                  <p className="text-[13px] font-semibold">{id}</p>
                  <p className="text-xs text-muted-2">{lamps[id] ? "on · 80%" : "off"}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={lamps[id]}
                  aria-label={`Toggle ${id}`}
                  onClick={() => setLamps((l) => ({ ...l, [id]: !l[id] }))}
                  className={`flex h-[26px] w-11 rounded-full p-[3px] transition-colors ${lamps[id] ? "justify-end bg-live" : "justify-start bg-line-3"}`}
                >
                  <span className="h-5 w-5 rounded-full bg-ink" />
                </button>
              </div>
            ))}
            <Machine id="vend-fr-042" level={72} status="4.1°C" tone="ok" />
            <Machine id="vend-fr-007" level={12} status="restock" tone="warn" note="slot A1" />
          </div>
          <div className="rounded-xl border border-line-2 bg-raised px-3.5 py-3">
            <div className="flex items-baseline justify-between">
              <p className="text-[13px] font-semibold">Sales today</p>
              <span className="font-mono text-[11px] text-faint">per hour</span>
            </div>
            <div className="mt-2.5 flex h-14 items-end gap-1.5" aria-hidden="true">
              {BARS.map((_, i) => (
                <span
                  key={i}
                  className={`flex-1 rounded-t-[3px] transition-[height] duration-500 ${i === BARS.length - 1 ? "bg-accent" : "bg-line-3"}`}
                  style={{ height: `${BARS[(i + shift) % BARS.length]}%` }}
                />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="min-h-[316px] px-4 pt-4 pb-2 font-mono text-[13px] leading-[1.9]" aria-live="off">
          {lines.map((l) => (
            <div key={l.id} className="flex gap-3 overflow-hidden whitespace-nowrap">
              <span className="text-faint max-sm:hidden">{l.time}</span>
              <span className={`w-11 flex-none ${COLOR[l.proto]}`}>{l.proto}</span>
              <span className="w-[120px] flex-none truncate text-fg-2">{l.src}</span>
              <span className="truncate text-muted-2">{l.msg}</span>
            </div>
          ))}
        </div>
      )}

      <div className="flex justify-between border-t border-line px-4 py-3 font-mono text-xs text-faint">
        <span>{view === "ui" ? "React · TypeScript · Tailwind" : "TCP · MQTT · WebSockets"}</span>
        <span className="max-sm:hidden">simulated · both ends</span>
      </div>
    </div>
  );
}

function Machine({ id, level, status, tone, note }: { id: string; level: number; status: string; tone: "ok" | "warn"; note?: string }) {
  const color = tone === "ok" ? "bg-live" : "bg-accent-2";
  return (
    <div className={`rounded-xl border bg-raised px-3.5 py-3 ${tone === "warn" ? "border-warn-line" : "border-line-2"}`}>
      <div className="flex justify-between">
        <p className="text-[13px] font-semibold">{id}</p>
        <span className={`text-xs ${tone === "ok" ? "text-live" : "text-accent-2"}`}>{status}</span>
      </div>
      <div className="mt-2.5 h-1.5 rounded-sm bg-line-2">
        <div className={`h-1.5 rounded-sm ${color}`} style={{ width: `${level}%` }} />
      </div>
      <p className="mt-1.5 text-[11px] text-faint">
        stock {level}%{note ? ` · ${note}` : ""}
      </p>
    </div>
  );
}
