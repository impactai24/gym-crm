import Link from "next/link";
import { diffDays } from "@/lib/dates";

/*
 * Drawings made from gym equipment, in thin lines only. A shape is filled with white just to hide the
 * line behind it. The one bit of colour is the small dot of a member's status: green active, amber
 * ending soon, red expired, the same as everywhere else in the app.
 */
const DOT = { green: "#10B981", yellow: "#F59E0B", red: "#F43F5E" } as const;
const LINE = "#0F172A";
const SOFT = "#94A3B8";

/** The pen every drawing uses. */
const pen = { fill: "none", stroke: LINE, strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" } as const;

// ---------------- Home: the plate rack ----------------

export interface PlateGroup {
  label: string;
  count: number;
  href: string;
  colour: "green" | "yellow" | "red";
}

/** A weight plate seen from the front: rim, three grip holes and a round centre of 21. */
const PlateFace = ({ cx, cy, r }: { cx: number; cy: number; r: number }) => {
  const g = (r + 15) / 2; // the grip holes sit halfway between the centre and the rim
  const at = (deg: number) => `${(cx + g * Math.cos((deg * Math.PI) / 180)).toFixed(2)} ${(cy + g * Math.sin((deg * Math.PI) / 180)).toFixed(2)}`;
  const holes = [90, 210, 330].map((d) => `M${at(d - 24)}A${g} ${g} 0 0 1 ${at(d + 24)}`).join("");
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill="#fff" />
      <circle cx={cx} cy={cy} r={r - 4.5} stroke={SOFT} strokeWidth={1.25} />
      <path d={holes} strokeWidth={7.5} />
      <path d={holes} stroke="#fff" strokeWidth={4.7} />
      <circle cx={cx} cy={cy} r="21" fill="#fff" />
    </>
  );
};

/** Plates standing in a rack, one stack per group of members; more members, more plates in the stack. Each stack opens its list. */
export function PlateRack({ groups }: { groups: PlateGroup[] }) {
  const FLOOR = 122;
  const SLOT = 116;
  const most = Math.max(1, ...groups.map((g) => g.count));
  return (
    <svg viewBox="0 0 360 172" className="block w-full max-w-[560px]" role="group" aria-label="Members by plan status">
      {/* the rack: posts behind the plates, a rail under them, feet */}
      <g {...pen} strokeWidth={1.5}>
        {[4, 120, 236, 350].map((x) => (
          <path key={x} d={`M${x} ${FLOOR}V62a3 3 0 0 1 6 0V${FLOOR}`} fill="#fff" />
        ))}
        <rect x="1" y={FLOOR} width="358" height="9" rx="3" fill="#fff" />
        <path d={`M16 ${FLOOR + 9}v7M30 ${FLOOR + 9}v7M10 ${FLOOR + 16}h26M330 ${FLOOR + 9}v7M344 ${FLOOR + 9}v7M324 ${FLOOR + 16}h26`} />
      </g>
      {groups.map((g, i) => {
        const r = 47 - i * 2;
        const cx = 58 + i * SLOT;
        const cy = FLOOR - r;
        const behind = g.count ? Math.max(1, Math.round((3 * g.count) / most)) : 0;
        return (
          <Link key={g.label} href={g.href} aria-label={`${g.label}: ${g.count}`} className="group outline-none">
            <rect x={i * SLOT + 6} y="0" width={SLOT - 4} height="172" fill="transparent" />
            <g {...pen} strokeWidth={1.5} className="transition-[stroke-width] group-hover:[stroke-width:2.2] group-focus-visible:[stroke-width:2.8]">
              {Array.from({ length: behind }, (_, n) => (
                <circle key={n} cx={cx + (behind - n) * 4.5} cy={cy} r={r} fill="#fff" />
              ))}
              <PlateFace cx={cx} cy={cy} r={r} />
            </g>
            <text x={cx} y={cy + (g.count > 99 ? 6.5 : 9)} textAnchor="middle" fontSize={g.count > 999 ? 15 : g.count > 99 ? 19 : 25} fontWeight="600" fill={LINE} className="font-display">
              {g.count}
            </text>
            <circle cx={cx - (g.label.length * 6.8) / 2 - 9} cy="158" r="3.5" fill={DOT[g.colour]} />
            <text x={cx} y="162.5" textAnchor="middle" fontSize="12" fontWeight="500" fill="#475569">
              {g.label}
            </text>
          </Link>
        );
      })}
    </svg>
  );
}

// ---------------- Member: how much of the plan is used ----------------

/** The plan as a bar that fills from the start date to the end date. */
export function PlanBar({ start, end, today, colour }: { start: string; end: string; today: string; colour: "green" | "yellow" | "red" }) {
  const days = diffDays(start, end) + 1;
  const day = Math.min(days, Math.max(1, diffDays(start, today) + 1));
  return (
    <div className="max-w-[560px]">
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
        <div className={`h-full rounded-full ${colour === "green" ? "bg-slate-900" : colour === "yellow" ? "bg-amber-500" : "bg-rose-500"}`} style={{ width: `${(day / days) * 100}%` }} />
      </div>
      <p className="mt-2 text-[13px] text-slate-500">
        Day {day} of {days}
      </p>
    </div>
  );
}

// ---------------- Plans: a plate, bigger for longer plans ----------------

const monthsOf = (value: number, unit: "day" | "month") => (unit === "day" ? value / 30 : value);

/** The plan's length printed on a plate, the way a weight is. Longer plan, bigger plate. */
export function PlanPlate({ value, unit, off, className = "size-[84px]" }: { value: number; unit: "day" | "month"; off?: boolean; className?: string }) {
  const months = monthsOf(value, unit);
  const r = months >= 12 ? 48 : months >= 6 ? 45 : months >= 3 ? 42 : months >= 1 ? 39 : 36;
  const ink = off ? SOFT : LINE;
  return (
    <svg viewBox="0 0 100 100" className={`shrink-0 ${className}`} aria-hidden="true">
      <circle cx="50" cy="50" r={r} {...pen} fill="#fff" stroke={ink} strokeWidth={2} />
      <circle cx="50" cy="50" r={r - 5} {...pen} stroke="#CBD5E1" strokeWidth={1.25} />
      <text x="50" y="54" textAnchor="middle" fontSize="29" fontWeight="600" fill={ink} className="font-display">
        {value}
      </text>
      <text x="50" y="70" textAnchor="middle" fontSize="12.5" fontWeight="500" fill={off ? SOFT : "#475569"}>
        {unit === "day" ? (value === 1 ? "day" : "days") : value === 1 ? "month" : "months"}
      </text>
    </svg>
  );
}

// ---------------- Scenes ----------------

const SidePlate = ({ x, h, w = 9, cy }: { x: number; h: number; w?: number; cy: number }) => <rect x={x} y={cy - h / 2} width={w} height={h} rx="3" fill="#fff" />;

const Kettlebell = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-12 -29 L-9 -44 Q-7 -51 0 -51 Q7 -51 9 -44 L12 -29M-6 -32 L-4.5 -42 Q-4 -45 0 -45 Q4 -45 4.5 -42 L6 -32" />
    <path d="M-12 0 C-23 -7 -22 -34 0 -34 C22 -34 23 -7 12 0 Z" fill="#fff" />
    <circle cx="0" cy="-16" r="7" />
  </g>
);

const Dumbbell = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M15 -13H37M15 -8H37" />
    <rect x="0" y="-18" width="6" height="15" rx="2" fill="#fff" />
    <rect x="6" y="-21" width="9" height="21" rx="2.5" fill="#fff" />
    <rect x="37" y="-21" width="9" height="21" rx="2.5" fill="#fff" />
    <rect x="46" y="-18" width="6" height="15" rx="2" fill="#fff" />
  </g>
);

/** Sign-in: a squat rack with a loaded bar. */
export function RackScene({ className = "" }: { className?: string }) {
  const cy = 92;
  return (
    <svg viewBox="0 0 400 240" className={`block ${className}`} aria-hidden="true">
      <g {...pen} strokeWidth={1.5}>
        <path d="M6 216H394" />
        <path d="M24 224H120M150 224H214M262 224H372" stroke={SOFT} />
        {/* rack */}
        <rect x="112" y="24" width="176" height="9" rx="2" fill="#fff" />
        {[112, 278].map((x) => (
          <g key={x}>
            <rect x={x} y="24" width="10" height="186" fill="#fff" />
            <rect x={x - 16} y="208" width="42" height="8" rx="2" fill="#fff" />
            {[46, 62, 124, 140, 156, 172, 188].map((y) => (
              <circle key={y} cx={x + 5} cy={y} r="1.6" stroke={SOFT} />
            ))}
          </g>
        ))}
        {/* bench */}
        <path d="M168 177v39M174 177v39M226 177v39M232 177v39" />
        <rect x="156" y="164" width="88" height="13" rx="5" fill="#fff" />
        <path d="M160 216h22M218 216h22" />
        {/* bar on its hooks */}
        <rect x="34" y={cy - 3} width="332" height="6" rx="2" fill="#fff" />
        <path d="M106 84v18h20M294 84v18h-20" />
        <path d="M176 89v6M182 89v6M188 89v6M212 89v6M218 89v6M224 89v6" stroke={SOFT} />
        <SidePlate x={84} h={104} w={12} cy={cy} />
        <SidePlate x={71} h={104} w={12} cy={cy} />
        <SidePlate x={60} h={78} w={10} cy={cy} />
        <SidePlate x={50} h={56} w={9} cy={cy} />
        <SidePlate x={304} h={104} w={12} cy={cy} />
        <SidePlate x={317} h={104} w={12} cy={cy} />
        <SidePlate x={330} h={78} w={10} cy={cy} />
        <SidePlate x={341} h={56} w={9} cy={cy} />
        {/* floor */}
        <Kettlebell x={48} y={216} s={0.9} />
        <Kettlebell x={370} y={216} s={0.75} />
        <Dumbbell x={298} y={216} />
      </g>
    </svg>
  );
}

export type SceneName = "members" | "done" | "money" | "search" | "messages" | "plans" | "gyms" | "lost" | "attendance" | "reports" | "enquiries" | "expenses" | "settings" | "admission" | "reminders";

const SCENES: Record<SceneName, React.ReactNode> = {
  // An empty bar on the rack, waiting for plates.
  members: (
    <>
      <path d="M49 100V26h6v74M125 100V26h6v74M40 100h24M116 100h24" />
      <rect x="12" y="45" width="156" height="6" rx="2" fill="#fff" />
      <path d="M46 42v13h14M134 42v13h-14" />
      <rect x="27" y="38" width="6" height="20" rx="2" fill="#fff" />
      <rect x="147" y="38" width="6" height="20" rx="2" fill="#fff" />
    </>
  ),
  // Bar down, work finished.
  done: (
    <>
      <rect x="10" y="67" width="160" height="6" rx="2" fill="#fff" />
      <SidePlate x={42} h={60} w={12} cy={70} />
      <SidePlate x={31} h={44} w={9} cy={70} />
      <SidePlate x={126} h={60} w={12} cy={70} />
      <SidePlate x={140} h={44} w={9} cy={70} />
      <circle cx="90" cy="34" r="17" />
      <path d="m82 34 6 6 11-12" />
    </>
  ),
  money: (
    <>
      <path d="M58 14h56v86l-9.3-7-9.4 7-9.3-7-9.3 7-9.4-7-9.3 7z" fill="#fff" />
      <path d="M76 30h22M76 38h22M76 30h8a8 8 0 0 1 0 16h-8l15 13" />
      <path d="M72 72h28M72 80h18" stroke={SOFT} />
      <path d="M121 84v10c0 3 7 5.5 15 5.5s15-2.5 15-5.5V84" />
      <path d="M121 89c0 3 7 5.5 15 5.5s15-2.5 15-5.5" />
      <ellipse cx="136" cy="84" rx="15" ry="5" fill="#fff" />
    </>
  ),
  search: (
    <>
      <circle cx="62" cy="68" r="32" />
      <circle cx="62" cy="68" r="26" stroke={SOFT} />
      <circle cx="62" cy="68" r="6" />
      <circle cx="107" cy="46" r="23" fill="#fff" />
      <circle cx="107" cy="46" r="18" stroke={SOFT} />
      <path d="m122 64 20 21a4 4 0 0 0 6-5l-20-21" />
    </>
  ),
  messages: (
    <>
      <path d="M44 20h68a8 8 0 0 1 8 8v30a8 8 0 0 1-8 8H62L46 80V66h-2a8 8 0 0 1-8-8V28a8 8 0 0 1 8-8z" fill="#fff" />
      <path d="M50 37h56M50 49h34" stroke={SOFT} />
      <Kettlebell x={138} y={100} s={0.85} />
    </>
  ),
  plans: (
    <>
      <rect x="22" y="92" width="136" height="8" rx="2" />
      <circle cx="58" cy="62" r="30" />
      <circle cx="58" cy="62" r="24" stroke={SOFT} />
      <circle cx="58" cy="62" r="6" />
      <circle cx="110" cy="70" r="22" />
      <circle cx="110" cy="70" r="17" stroke={SOFT} />
      <circle cx="110" cy="70" r="5" />
      <circle cx="147" cy="77" r="15" fill="#fff" />
      <circle cx="147" cy="77" r="4" />
    </>
  ),
  gyms: (
    <>
      <path d="M36 46h108v54H36z" />
      <path d="M32 24h116l8 16a6 6 0 0 1-6 6H30a6 6 0 0 1-6-6z" fill="#fff" />
      <path d="M62 24l-4 22M90 24v22M118 24l4 22" stroke={SOFT} />
      <rect x="50" y="60" width="36" height="24" rx="2" />
      <path d="M102 100V60h26v40M122 81v3" />
    </>
  ),
  // The day's sheet with its ticks, and a kettlebell.
  attendance: (
    <>
      <rect x="44" y="18" width="62" height="82" rx="6" fill="#fff" />
      <rect x="62" y="11" width="26" height="13" rx="4" fill="#fff" />
      <path d="m54 40 4 4 7-8M54 58l4 4 7-8M54 76l4 4 7-8" />
      <path d="M73 41h23M73 59h23M73 77h23" stroke={SOFT} />
      <Kettlebell x={136} y={100} s={0.85} />
    </>
  ),
  // Plates piled up like the bars of a chart.
  reports: (
    <>
      {[
        [28, 2],
        [68, 4],
        [108, 6],
      ].map(([x, n]) =>
        Array.from({ length: n! }, (_, i) => <rect key={`${x}-${i}`} x={x} y={88 - i * 12.5} width="34" height="12.5" rx="4" fill="#fff" />),
      )}
      <path d="M30 58 66 34l18 8 40-32M112 9l12 1-1 12" />
    </>
  ),
  enquiries: (
    <>
      <path d="M42 34h13l7 18-10 8a42 42 0 0 0 20 20l8-10 18 7v13a7 7 0 0 1-7 7C61 97 35 71 35 41a7 7 0 0 1 7-7z" fill="#fff" />
      <path d="M92 12h48a8 8 0 0 1 8 8v24a8 8 0 0 1-8 8h-28L98 64V52h-6a8 8 0 0 1-8-8V20a8 8 0 0 1 8-8z" fill="#fff" />
      <path d="M98 27h36M98 38h22" stroke={SOFT} />
    </>
  ),
  expenses: (
    <>
      <path d="M36 38 102 16a5 5 0 0 1 7 5v17" />
      <rect x="30" y="38" width="96" height="62" rx="8" fill="#fff" />
      <path d="M126 58h-20a11 11 0 0 0 0 22h20" fill="#fff" />
      <circle cx="107" cy="69" r="3" />
      <path d="M40 50h46M40 90h46" stroke={SOFT} />
      <Dumbbell x={124} y={103} />
    </>
  ),
  settings: (
    <>
      <path d="M24 34H156M24 64H156M24 94H156" stroke={SOFT} />
      <SidePlate x={52} h={26} w={8} cy={34} />
      <SidePlate x={61} h={18} w={7} cy={34} />
      <SidePlate x={108} h={26} w={8} cy={64} />
      <SidePlate x={117} h={18} w={7} cy={64} />
      <SidePlate x={74} h={26} w={8} cy={90} />
      <SidePlate x={83} h={18} w={7} cy={90} />
    </>
  ),
  // A new member's card.
  admission: (
    <>
      <rect x="30" y="22" width="96" height="68" rx="8" fill="#fff" />
      <circle cx="56" cy="46" r="9" />
      <path d="M40 76c0-11 6-16 16-16s16 5 16 16" />
      <path d="M84 42h30M84 54h30M84 66h18" stroke={SOFT} />
      <circle cx="132" cy="82" r="17" fill="#fff" />
      <path d="M132 74v16M124 82h16" />
    </>
  ),
  reminders: (
    <>
      <path d="M58 82V52a28 28 0 0 1 56 0v30l9 9H49z" fill="#fff" />
      <path d="M77 91a9 9 0 0 0 18 0M86 24v-7M40 42c1-9 5-16 12-22M132 42c-1-9-5-16-12-22" />
      <path d="M68 78V53a18 18 0 0 1 9-15" stroke={SOFT} />
    </>
  ),
  // A bar that has tipped over, with one plate rolling away.
  lost: (
    <>
      <g transform="rotate(-17 60 70)">
        <rect x="2" y="67" width="122" height="6" rx="2" fill="#fff" />
        <SidePlate x={22} h={56} w={12} cy={70} />
        <SidePlate x={12} h={40} w={9} cy={70} />
      </g>
      <circle cx="146" cy="76" r="24" />
      <circle cx="146" cy="76" r="19" stroke={SOFT} />
      <circle cx="146" cy="76" r="5" />
    </>
  ),
};

/** A small drawing for an empty list or a missing page. */
export function Scene({ name, className = "w-36" }: { name: SceneName; className?: string }) {
  return (
    <svg viewBox="0 0 180 106" className={`overflow-visible ${className}`} aria-hidden="true">
      <g {...pen}>
        <path d="M4 101H176" stroke={SOFT} />
        {SCENES[name]}
      </g>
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
