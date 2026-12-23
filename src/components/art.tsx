import Link from "next/link";
import { diffDays } from "@/lib/dates";

/*
 * Drawings made from gym equipment. Competition plates have fixed colours, and the app uses the
 * same ones for a member's status everywhere: green active, yellow ending soon, red expired.
 */
export const PLATE = { blue: "#1B3FAB", green: "#2A8C50", yellow: "#FFC52E", red: "#D13A2C", steel: "#C3CBD8", iron: "#17223B" } as const;

// ---------------- Home: the loaded bar ----------------

export interface BarGroup {
  label: string;
  count: number;
  href: string;
  colour: "green" | "yellow" | "red";
}

/** One plate per group of members; more members, thicker plate. Each plate opens its list. */
export function LoadedBar({ groups }: { groups: BarGroup[] }) {
  const START = 34;
  const ROOM = 284; // sleeve space for all the plates and the gaps between them
  const GAP = 14;
  const MIN = 68; // room for the label under a thin plate
  const spare = ROOM - GAP * (groups.length - 1) - MIN * groups.length;
  const total = groups.reduce((n, g) => n + g.count, 0);
  let x = START;
  return (
    <svg viewBox="0 0 360 172" className="block w-full max-w-[560px]" role="group" aria-label="Members by plan status">
      <rect x="0" y="68" width="360" height="12" fill="#DCE2EC" />
      <rect x="0" y="77" width="360" height="3" fill="#A9B4C6" />
      <rect x="18" y="52" width="11" height="44" rx="2" fill="#DCE2EC" />
      <rect x="25" y="52" width="4" height="44" rx="1" fill="#A9B4C6" />
      {groups.map((g, i) => {
        const w = MIN + (total ? (spare * g.count) / total : spare / groups.length);
        const h = 140 - i * 16;
        const left = x;
        x += w + GAP;
        const ink = g.colour === "yellow" ? PLATE.iron : "#fff";
        return (
          <Link key={g.label} href={g.href} aria-label={`${g.label}: ${g.count}`} className="group outline-none">
            <rect x={left} y="0" width={w} height="172" fill="transparent" />
            <rect x={left} y={74 - h / 2} width={w} height={h} rx="11" fill={PLATE[g.colour]} className="stroke-white/0 stroke-2 transition-[stroke] group-hover:stroke-white group-focus-visible:stroke-white" />
            <rect x={left + w - 7} y={74 - h / 2 + 8} width="2" height={h - 16} fill="#000" opacity=".18" />
            <rect x={left + 5} y={74 - h / 2 + 8} width="2" height={h - 16} fill="#fff" opacity=".35" />
            <text x={left + w / 2} y="86" textAnchor="middle" fontSize="34" fontWeight="700" fill={ink} className="font-display">
              {g.count}
            </text>
            <text x={left + w / 2} y="165" textAnchor="middle" fontSize="14" fontWeight="500" fill="#fff">
              {g.label}
            </text>
          </Link>
        );
      })}
    </svg>
  );
}

// ---------------- Member: how much of the plan is used ----------------

/** The plan as a bar: the clip slides from the start date to the end date. */
export function PlanBar({ start, end, today, colour }: { start: string; end: string; today: string; colour: "green" | "yellow" | "red" }) {
  const days = diffDays(start, end) + 1;
  const day = Math.min(days, Math.max(1, diffDays(start, today) + 1));
  const at = 14 + (292 * day) / days;
  return (
    <div>
      <svg viewBox="0 0 320 36" className="block w-full max-w-[560px]" aria-hidden="true">
        <rect x="8" y="15" width="304" height="6" fill="#D5DBE5" />
        <rect x="8" y="15" width={at - 8} height="6" fill={PLATE[colour]} />
        <rect x="0" y="8" width="8" height="20" rx="2" fill="#A9B4C6" />
        <rect x="312" y="8" width="8" height="20" rx="2" fill="#A9B4C6" />
        <rect x={at - 6} y="1" width="12" height="34" rx="3" fill={PLATE[colour]} />
      </svg>
      <p className="mt-1.5 text-[13px] text-slate-600">
        Day {day} of {days}
      </p>
    </div>
  );
}

// ---------------- Plans: a plate, bigger for longer plans ----------------

const monthsOf = (value: number, unit: "day" | "month") => (unit === "day" ? value / 30 : value);
const plateColour = (months: number) => (months >= 12 ? PLATE.red : months >= 6 ? "#7A3FB8" : months >= 3 ? PLATE.yellow : months >= 1 ? PLATE.blue : PLATE.green);

/** The plan's length printed on a plate, the way a weight is. Longer plan, bigger plate. */
export function PlanPlate({ value, unit, off, className = "size-[84px]" }: { value: number; unit: "day" | "month"; off?: boolean; className?: string }) {
  const months = monthsOf(value, unit);
  const r = months >= 12 ? 49 : months >= 6 ? 46 : months >= 3 ? 43 : months >= 1 ? 40 : 37;
  const fill = off ? "#DDE2EA" : plateColour(months);
  const ink = off ? "#5B677B" : fill === PLATE.yellow ? PLATE.iron : "#fff";
  return (
    <svg viewBox="0 0 100 100" className={`shrink-0 ${className}`} aria-hidden="true">
      <circle cx="50" cy="50" r={r} fill={fill} />
      <circle cx="50" cy="50" r={r - 5} fill="none" stroke={ink} strokeOpacity=".4" strokeWidth="1.5" />
      <text x="50" y="55" textAnchor="middle" fontSize="33" fontWeight="700" fill={ink} className="font-display">
        {value}
      </text>
      <text x="50" y="72" textAnchor="middle" fontSize="14" fontWeight="600" fill={ink}>
        {unit === "day" ? (value === 1 ? "day" : "days") : value === 1 ? "month" : "months"}
      </text>
    </svg>
  );
}

// ---------------- Scenes ----------------

const SidePlate = ({ x, h, w = 9, fill, cy }: { x: number; h: number; w?: number; fill: string; cy: number }) => (
  <>
    <rect x={x} y={cy - h / 2} width={w} height={h} rx="2.5" fill={fill} />
    <rect x={x + w - 2.5} y={cy - h / 2 + 3} width="1.2" height={h - 6} fill="#000" opacity=".2" />
  </>
);

const Kettlebell = ({ x, y, fill, s = 1 }: { x: number; y: number; fill: string; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-11 -30 L-8 -46 Q-7 -51 -2 -51 H2 Q7 -51 8 -46 L11 -30" fill="none" stroke={fill} strokeWidth="6" />
    <path d="M-12 0 C-22 -6 -23 -34 0 -34 C23 -34 22 -6 12 0 Z" fill={fill} />
    <circle cx="0" cy="-17" r="7.5" fill="#fff" opacity=".9" />
  </g>
);

const Dumbbell = ({ x, y, fill, bar = "#DCE2EC" }: { x: number; y: number; fill: string; bar?: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="14" y="-13" width="24" height="5" fill={bar} />
    <rect x="0" y="-18" width="6" height="15" rx="1.5" fill={fill} />
    <rect x="6" y="-21" width="9" height="21" rx="2" fill={fill} />
    <rect x="37" y="-21" width="9" height="21" rx="2" fill={fill} />
    <rect x="46" y="-18" width="6" height="15" rx="1.5" fill={fill} />
  </g>
);

/** Sign-in: a squat rack with a loaded bar, on the blue wall. */
export function RackScene({ className = "" }: { className?: string }) {
  const upright = "#4767CB";
  const cy = 92;
  return (
    <svg viewBox="0 0 400 240" className={`block ${className}`} aria-hidden="true">
      <rect x="0" y="216" width="400" height="24" fill="#15328A" />
      {/* rack */}
      <rect x="112" y="24" width="176" height="9" fill={upright} />
      {[112, 278].map((x) => (
        <g key={x}>
          <rect x={x} y="24" width="10" height="192" fill={upright} />
          <rect x={x - 16} y="208" width="42" height="8" fill={upright} />
          {[50, 68, 122, 140, 158, 176].map((y) => (
            <circle key={y} cx={x + 5} cy={y} r="1.8" fill="#1B3FAB" />
          ))}
        </g>
      ))}
      {/* bench */}
      <rect x="156" y="164" width="88" height="13" rx="4" fill="#17223B" />
      <path d="M168 177v39M232 177v39M160 212h16M224 212h16" stroke="#C3CBD8" strokeWidth="6" />
      {/* bar on its hooks */}
      <path d="M108 86v16h18M292 86v16h-18" fill="none" stroke="#F2B91D" strokeWidth="5" />
      <rect x="34" y={cy - 3} width="332" height="6" fill="#DCE2EC" />
      <rect x="34" y={cy + 1} width="332" height="2" fill="#A9B4C6" />
      <SidePlate x={82} h={104} w={13} fill={PLATE.red} cy={cy} />
      <SidePlate x={68} h={104} w={12} fill={PLATE.red} cy={cy} />
      <SidePlate x={56} h={78} w={10} fill={PLATE.yellow} cy={cy} />
      <SidePlate x={46} h={56} w={8} fill={PLATE.green} cy={cy} />
      <SidePlate x={305} h={104} w={13} fill={PLATE.red} cy={cy} />
      <SidePlate x={320} h={104} w={12} fill={PLATE.red} cy={cy} />
      <SidePlate x={334} h={78} w={10} fill={PLATE.yellow} cy={cy} />
      <SidePlate x={346} h={56} w={8} fill={PLATE.green} cy={cy} />
      {/* floor */}
      <Kettlebell x={48} y={216} fill="#17223B" s={0.9} />
      <Kettlebell x={374} y={216} fill={PLATE.yellow} s={0.72} />
      <Dumbbell x={294} y={216} fill="#17223B" />
    </svg>
  );
}

export type SceneName = "members" | "done" | "money" | "search" | "messages" | "plans" | "gyms" | "lost";

const steel = "#A9B4C6";
const pale = "#DCE2EC";

const SCENES: Record<SceneName, React.ReactNode> = {
  // An empty bar on the rack, waiting for plates.
  members: (
    <>
      <path d="M52 100V26M128 100V26M40 100h24M116 100h24" stroke={steel} strokeWidth="7" />
      <path d="M48 44v12h12M132 44v12h-12" fill="none" stroke={PLATE.yellow} strokeWidth="4" />
      <rect x="12" y="45" width="156" height="6" fill={PLATE.iron} />
      <rect x="28" y="39" width="5" height="18" rx="1" fill={PLATE.iron} />
      <rect x="147" y="39" width="5" height="18" rx="1" fill={PLATE.iron} />
    </>
  ),
  // Bar down, work finished.
  done: (
    <>
      <rect x="10" y="67" width="160" height="6" fill={PLATE.iron} />
      <SidePlate x={42} h={60} w={12} fill={PLATE.green} cy={70} />
      <SidePlate x={30} h={44} w={9} fill={PLATE.blue} cy={70} />
      <SidePlate x={126} h={60} w={12} fill={PLATE.green} cy={70} />
      <SidePlate x={141} h={44} w={9} fill={PLATE.blue} cy={70} />
      <path d="m76 34 11 11 20-23" fill="none" stroke={PLATE.green} strokeWidth="7" />
    </>
  ),
  money: (
    <>
      <path d="M58 14h56v86l-9.3-7-9.4 7-9.3-7-9.3 7-9.4-7-9.3 7z" fill="#fff" stroke={steel} strokeWidth="3" />
      <path d="M76 30h22M76 38h22M76 30h8a8 8 0 0 1 0 16h-8l15 13" fill="none" stroke={PLATE.blue} strokeWidth="4" />
      <path d="M72 72h28M72 80h18" stroke={pale} strokeWidth="4" />
      <ellipse cx="136" cy="95" rx="15" ry="5" fill={PLATE.yellow} />
      <ellipse cx="136" cy="88" rx="15" ry="5" fill="#E0A000" />
      <ellipse cx="136" cy="85" rx="15" ry="5" fill={PLATE.yellow} />
    </>
  ),
  search: (
    <>
      <circle cx="62" cy="68" r="32" fill={pale} />
      <circle cx="62" cy="68" r="26" fill="none" stroke={steel} strokeWidth="2" />
      <circle cx="62" cy="68" r="6" fill="#fff" stroke={steel} strokeWidth="2" />
      <path d="m123 65 22 24" stroke={PLATE.iron} strokeWidth="9" />
      <circle cx="107" cy="46" r="23" fill="#fff" fillOpacity=".75" stroke={PLATE.blue} strokeWidth="6" />
    </>
  ),
  messages: (
    <>
      <path d="M36 20h84v46H62L46 80V66H36z" fill="#fff" stroke={steel} strokeWidth="3" />
      <path d="M50 36h56M50 49h34" stroke={pale} strokeWidth="5" />
      <Kettlebell x={138} y={100} fill={PLATE.blue} s={0.85} />
    </>
  ),
  plans: (
    <>
      <rect x="22" y="92" width="136" height="8" fill={steel} />
      <circle cx="58" cy="62" r="30" fill={PLATE.red} />
      <circle cx="58" cy="62" r="6" fill="#fff" />
      <circle cx="104" cy="70" r="22" fill={PLATE.yellow} />
      <circle cx="104" cy="70" r="5" fill="#fff" />
      <circle cx="138" cy="77" r="15" fill={PLATE.green} />
      <circle cx="138" cy="77" r="4" fill="#fff" />
    </>
  ),
  gyms: (
    <>
      <path d="M36 44h108v56H36z" fill="#fff" stroke={steel} strokeWidth="3" />
      <path d="M30 24h120l6 22H24z" fill={PLATE.blue} />
      <path d="M50 24h20l-2 22H46zM90 24h20l4 22H90zM132 24h18l6 22h-20z" fill="#4767CB" />
      <path d="M52 60h34v24H52z" fill={pale} />
      <path d="M102 100V60h26v40" fill={PLATE.iron} />
    </>
  ),
  // A bar that has tipped over, with one plate rolling away.
  lost: (
    <>
      <g transform="rotate(-17 60 70)">
        <rect x="2" y="67" width="122" height="6" fill={PLATE.iron} />
        <SidePlate x={22} h={56} w={12} fill={PLATE.red} cy={70} />
        <SidePlate x={11} h={40} w={9} fill={PLATE.yellow} cy={70} />
      </g>
      <circle cx="146" cy="76" r="24" fill={PLATE.red} />
      <circle cx="146" cy="76" r="19" fill="none" stroke="#000" strokeOpacity=".16" strokeWidth="1.5" />
      <circle cx="146" cy="76" r="5" fill="#fff" />
    </>
  ),
};

/** A small drawing for an empty list or a missing page. */
export function Scene({ name, className = "w-40" }: { name: SceneName; className?: string }) {
  return (
    <svg viewBox="0 0 180 106" className={className} aria-hidden="true">
      <rect x="0" y="100" width="180" height="3" fill={steel} />
      {SCENES[name]}
    </svg>
  );
}

/** The torn bottom edge of a paper receipt. */
export function TornEdge() {
  return (
    <svg viewBox="0 0 448 10" preserveAspectRatio="none" className="block h-2.5 w-full" aria-hidden="true">
      <path d={`M0 0H448V2${Array.from({ length: 28 }, (_, i) => `L${448 - i * 16 - 8} 10L${448 - (i + 1) * 16} 2`).join("")}Z`} fill="#fff" />
    </svg>
  );
}
