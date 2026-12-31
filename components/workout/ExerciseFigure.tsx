import { FIGURES, type Pose } from "@/lib/workout/figures";

function PoseShape({ p }: { p: Pose }) {
  return (
    <>
      {p.gear && <path d={p.gear} fill="none" stroke="#9A9C94" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />}
      {p.band && <path d={p.band} fill="none" stroke="#E8602C" strokeWidth="3" strokeLinecap="round" />}
      <path d={p.body} fill="none" stroke="#1A1A18" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={p.head[0]} cy={p.head[1]} r="9" fill="#1A1A18" />
    </>
  );
}

/** Start → finish stick-figure guide on a light panel (same in light and dark mode). */
export function ExerciseFigure({ figure, name }: { figure: string; name: string }) {
  const f = FIGURES[figure];
  if (!f) return null;
  return (
    <div className="rounded-[14px] bg-[#F6F5F0] px-2.5 pt-2 pb-1.5">
      <svg viewBox="0 0 340 120" className="block w-full" role="img" aria-label={`${name}: start and finish positions`}>
        <line x1="0" y1="110" x2="340" y2="110" stroke="#D9D7CF" strokeWidth="2" />
        <PoseShape p={f.s} />
        <path d="M152 56 L170 56 M164 50 L170 56 L164 62" fill="none" stroke="#B5B3AA" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <g transform="translate(180 0)">
          <PoseShape p={f.f} />
        </g>
      </svg>
      <div className="flex justify-around font-mono text-[11px] text-[#5C5E57]">
        <span>Start</span>
        <span>Finish</span>
      </div>
    </div>
  );
}
