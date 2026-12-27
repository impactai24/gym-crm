import type { ReactNode } from "react";

/*
 * Gym Manager's own icons: thin lines only, no fill and no colour of their own, on a 24 grid. They take
 * the colour of the text beside them.
 */

export interface IconProps {
  size?: number;
  strokeWidth?: number;
  className?: string;
  "aria-label"?: string;
}
export type IconType = React.ComponentType<IconProps>;

/** `shape` is the main outline and `line` the details; both are only lines. */
function icon(name: string, shape: ReactNode, line?: ReactNode): IconType {
  const Icon = ({ size = 24, strokeWidth = 1.75, className, "aria-label": label }: IconProps) => (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className ?? ""}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {shape}
      {line}
    </svg>
  );
  Icon.displayName = name;
  return Icon;
}

const person = (
  <>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20c0-4 2.5-6 6.5-6s6.5 2 6.5 6z" />
  </>
);
const calendar = <path d="M3 5h18v16H3z" />;
const calendarLines = "M3 10h18M8 2.5V7M16 2.5V7";

/** The app's own mark, the same loaded bar as the app icon. */
export const Barbell = icon("Barbell", <path d="M7.5 5h1a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 8.5 19h-1A1.5 1.5 0 0 1 6 17.5v-11A1.5 1.5 0 0 1 7.5 5zM15.5 5h1A1.5 1.5 0 0 1 18 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-1a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 15.5 5z" />, <path d="M10 12h4M6 8.5H4.5A1.5 1.5 0 0 0 3 10v4a1.5 1.5 0 0 0 1.5 1.5H6M18 8.5h1.5A1.5 1.5 0 0 1 21 10v4a1.5 1.5 0 0 1-1.5 1.5H18M3 12H1.5M21 12h1.5" />);

// Tabs and places
export const Home = icon("Home", <path d="M5 10.5V20h14v-9.5L12 5z" />, <path d="M2.5 12.5 12 4l9.5 8.5M10 20v-6h4v6" />);
export const Users = icon("Users", person, <path d="M15.5 4.8a3.4 3.4 0 0 1 0 6.4M18 14.4c2.3.8 3.5 2.7 3.5 5.6" />);
export const BellRing = icon("BellRing", <path d="M6 17v-6a6 6 0 0 1 12 0v6l2 2H4z" />, <path d="M10 22h4M2.5 7.5c.3-1.8 1.1-3.2 2.4-4.3M21.5 7.5c-.3-1.8-1.1-3.2-2.4-4.3" />);
export const IndianRupee = icon("IndianRupee", null, <path d="M6 4h12M6 9h12M6 4h4a5 5 0 0 1 0 10H6l8.5 7" />);
export const Plates = icon("Plates", <circle cx="12" cy="12" r="9" />, <path d="M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM12 3v3.5M12 17.5V21M3 12h3.5M17.5 12H21" />);
export const Settings = icon(
  "Settings",
  <>
    <circle cx="16" cy="7" r="3" />
    <circle cx="8" cy="17" r="3" />
  </>,
  <path d="M3 7h10M19 7h2M3 17h2M11 17h10" />,
);
export const MoreHorizontal = icon("MoreHorizontal", null, <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth={2.4} />);
export const Store = icon("Store", <path d="M3 4h18l1 6H2z" />, <path d="M4 10v11h16V10M10 21v-6h4v6" />);
export const Database = icon("Database", <ellipse cx="12" cy="6" rx="8" ry="3" />, <path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />);

// People
export const UserPlus = icon("UserPlus", person, <path d="M19 6v6M16 9h6" />);
export const UserMinus = icon("UserMinus", person, <path d="M16 9h6" />);
export const UserX = icon("UserX", person, <path d="m16.5 6.5 5 5M21.5 6.5l-5 5" />);
export const UserRound = icon(
  "UserRound",
  <>
    <circle cx="12" cy="8" r="4" />
    <path d="M4.5 21c0-4.5 3-7 7.5-7s7.5 2.5 7.5 7z" />
  </>,
);

// Actions
export const LogOut = icon("LogOut", <path d="M12 4H4v16h8" />, <path d="M9 12h11M16 7.5l4.5 4.5-4.5 4.5" />);
export const ArrowLeft = icon("ArrowLeft", null, <path d="M21 12H4.5M11 5l-7 7 7 7" />);
export const X = icon("X", null, <path d="m5 5 14 14M19 5 5 19" />);
export const Plus = icon("Plus", null, <path d="M12 4v16M4 12h16" />);
export const Minus = icon("Minus", null, <path d="M4 12h16" />);
export const Search = icon("Search", <circle cx="10.5" cy="10.5" r="6.5" />, <path d="M15.3 15.3 21 21" />);
export const Download = icon("Download", null, <path d="M12 3v12M6.5 9.5 12 15l5.5-5.5M4 20.5h16" />);
export const Pencil = icon("Pencil", <path d="m4 20 1-5L16 4l4 4L9 19z" />, <path d="m13 7 4 4" />);
export const Trash2 = icon("Trash2", <path d="m6 7 1 14h10l1-14z" />, <path d="M3.5 7h17M9 7V3.5h6V7M10.2 11v6M13.8 11v6" />);
export const Undo2 = icon("Undo2", null, <path d="M8.5 4.5 4 9l4.5 4.5M4 9h10a5.5 5.5 0 0 1 0 11H9" />);
export const RotateCcw = icon("RotateCcw", null, <path d="M4 4v6h6M4.6 10a8 8 0 1 1-.4 4" />);
export const RefreshCw = icon("RefreshCw", null, <path d="M20 11A8 8 0 0 0 5.3 7.5L3.5 10M3.5 4v6h6M4 13a8 8 0 0 0 14.7 3.5l1.8-2.5M20.5 20v-6h-6" />);
export const Copy = icon("Copy", <path d="M9 9h12v12H9z" />, <path d="M15 9V3H3v12h6" />);
export const Printer = icon("Printer", <path d="M6 14h12v7H6z" />, <path d="M6 9V3h12v6M6 18H3V9h18v9h-3" />);
export const Pause = icon("Pause", <path d="M6.5 4h4v16h-4zM13.5 4h4v16h-4z" />);
export const Play = icon("Play", <path d="m7 4 12 8-12 8z" />);
export const KeyRound = icon("KeyRound", <circle cx="8" cy="15.5" r="4.5" />, <path d="M11.2 12.3 20.5 3M16 7.5l3.5 3.5" />);
export const Eye = icon("Eye", <path d="M2 12c2.5-4.7 5.8-7 10-7s7.5 2.3 10 7c-2.5 4.7-5.8 7-10 7s-7.5-2.3-10-7z" />, <circle cx="12" cy="12" r="3" />);
export const EyeOff = icon("EyeOff", <path d="M2 12c2.5-4.7 5.8-7 10-7s7.5 2.3 10 7c-2.5 4.7-5.8 7-10 7s-7.5-2.3-10-7z" />, <path d="m4 3 16 18" />);

// Things
export const Phone = icon("Phone", <path d="M5 3h4l2 5-2.5 2a12 12 0 0 0 5.5 5.5l2-2.5 5 2v4a2 2 0 0 1-2 2C10.5 21 3 13.5 3 5a2 2 0 0 1 2-2z" />);
export const Camera = icon("Camera", <path d="M3 7h4l2-3h6l2 3h4v13H3z" />, <circle cx="12" cy="13" r="3.5" />);
export const ImagePlus = icon("ImagePlus", <path d="m3 17 5-5 4 4 3-3 6 5v2H3z" />, <path d="M13 4H3v16h18v-9M19 1.5v7M15.5 5h7" />);
export const CalendarPlus = icon("CalendarPlus", calendar, <path d={`${calendarLines}M12 12.5v6M9 15.5h6`} />);
export const Receipt = icon("Receipt", <path d="M5 3h14v18l-2.3-2-2.4 2-2.3-2-2.3 2-2.4-2L5 21z" />, <path d="M9 8h6M9 12h6" />);
export const CalendarCheck = icon("CalendarCheck", calendar, <path d={`${calendarLines}M8 15.2l2.8 2.8 5-5.3`} />);
export const Chart = icon("Chart", <path d="M5 12h4v8H5zM10.5 4h4v16h-4zM16 9h4v11h-4z" />, <path d="M2.5 21.5h19" />);
export const Wallet = icon("Wallet", <path d="M3 7h18v13H3z" />, <path d="M3 7l12-4v4M21 11.5h-5v4h5" />);
export const PhoneCall = icon("PhoneCall", <path d="M5 4h4l2 5-2.5 2a12 12 0 0 0 5 5l2-2.5 5 2v4a1.5 1.5 0 0 1-1.5 1.5C10.5 21 4 13.5 3.5 5.5A1.5 1.5 0 0 1 5 4z" />, <path d="M14 3a7 7 0 0 1 7 7M14 7a3 3 0 0 1 3 3" />);
export const ChevronRight = icon("ChevronRight", null, <path d="m9 5 7 7-7 7" />);
export const CheckCircle2 = icon("CheckCircle2", <circle cx="12" cy="12" r="9" />, <path d="m7.5 12 3.2 3.2 6-6.4" />);
export const Cake = icon("Cake", <path d="M4 12.5h16V21H4z" />, <path d="M2.5 21h19M4 16.5c1.3 1.3 2.7 1.3 4 0s2.7-1.3 4 0 2.7 1.3 4 0 2.7-1.3 4 0M8 12.5V9M12 12.5V9M16 12.5V9M8 5.5v.5M12 5.5v.5M16 5.5v.5" />);
export const Info = icon("Info", <circle cx="12" cy="12" r="9" />, <path d="M12 11v6M12 7v2" />);

/** WhatsApp's own logo in its own green: the one icon here that is not a thin line. */
export const WhatsApp: IconType = ({ size = 24, className, "aria-label": label }: IconProps) => (
  <svg viewBox="0 0 24 24" width={size} height={size} className={`shrink-0 ${className ?? ""}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
    <path fill="#25D366" d="M20.463 3.488A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    <path
      fill="#fff"
      d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347"
    />
  </svg>
);
