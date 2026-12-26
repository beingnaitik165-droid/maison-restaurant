import type { DiningTable } from "@/lib/reservations/layout";
import type { FloorStatus } from "@/lib/staff/types";

/** "unknown" is used while availability is loading or not connected; "unsuitable" when the party doesn't fit. */
export type DisplayStatus = "available" | "reserved" | "unavailable" | "unsuitable" | "unknown";
/** Staff see more states than guests do (see lib/staff/types). Each has its own ring in globals.css. */
export type PlanStatus = DisplayStatus | FloorStatus;

type Seat = { x: number; y: number; facing: number };

/** Where people sit, relative to the centre of the table. `facing` is the direction to the table in degrees. */
function seatsOf({ shape, size, seats }: DiningTable): Seat[] {
  if (shape === "round") {
    const distance = size[0] / 2 + 17;
    return Array.from({ length: seats }, (_, i) => {
      const angle = (i / seats) * Math.PI * 2 - Math.PI / 2;
      return { x: round(Math.cos(angle) * distance), y: round(Math.sin(angle) * distance), facing: (i / seats) * 360 + 180 };
    });
  }
  const [length, depth] = size;
  const withEnds = seats === 2 || seats === 10;
  const perSide = seats === 2 ? 0 : (seats - (withEnds ? 2 : 0)) / 2;
  const result: Seat[] = [];
  for (let i = 0; i < perSide; i++) {
    const x = round(((i + 0.5) / perSide - 0.5) * length);
    result.push({ x, y: -(depth / 2 + 17), facing: 180 }, { x, y: depth / 2 + 17, facing: 0 });
  }
  if (withEnds) result.push({ x: -(length / 2 + 17), y: 0, facing: 90 }, { x: length / 2 + 17, y: 0, facing: 270 });
  return result;
}

/* Rounded so the server and the browser draw exactly the same numbers. */
const round = (value: number) => Math.round(value * 100) / 100;

function Chair({ x, y, facing }: Seat) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${facing})`}>
      <ellipse cx="3" cy="5" rx="25" ry="24" fill="url(#shadow)" />
      <rect x="-19" y="-17" width="38" height="36" rx="11" fill="url(#velvet)" stroke="#2c0a11" strokeWidth="1" />
      <path d="M-18 8Q-19 21 0 21.5Q19 21 18 8" fill="none" stroke="#6b4526" strokeWidth="6" strokeLinecap="round" />
      <path d="M-18 8Q-19 21 0 21.5Q19 21 18 8" fill="none" stroke="#a87b4a" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
}

function PlaceSetting({ x, y, facing }: Seat) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${facing}) translate(0 -33)`}>
      <circle r="11.5" fill="#fffdf7" stroke="#b9ad94" strokeWidth="0.8" />
      <circle r="7.5" fill="none" stroke="#d5cab2" strokeWidth="0.8" />
      <path d="M-15.5 -8V8M15.5 -8V8" stroke="#8d8573" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="12" cy="-14" r="3.6" fill="#fff" fillOpacity="0.55" stroke="#8f8774" strokeWidth="0.8" />
    </g>
  );
}

function Booth({ radius }: { radius: number }) {
  const r = radius + 24;
  const arc = `M${-r} 14A${r} ${r} 0 1 1 ${r} 14`;
  return (
    <>
      <circle r={r + 24} cy="4" fill="url(#shadow)" opacity="0.7" />
      <path d={arc} fill="none" stroke="#2b0a10" strokeWidth="38" strokeLinecap="round" />
      <path d={arc} fill="none" stroke="#6d1c2a" strokeWidth="33" strokeLinecap="round" />
      <path d={`M${-r - 11} 14A${r + 11} ${r + 11} 0 1 1 ${r + 11} 14`} fill="none" stroke="#8b2a3a" strokeWidth="8" strokeLinecap="round" />
    </>
  );
}

/** The table's own shape, optionally enlarged on every side. */
function Outline({ table, grow, ...rest }: { table: DiningTable; grow: number; className?: string; fill?: string; stroke?: string; opacity?: string; transform?: string }) {
  const [length, depth] = table.size;
  return table.shape === "round" ? (
    <circle r={length / 2 + grow} {...rest} />
  ) : (
    <rect x={-length / 2 - grow} y={-depth / 2 - grow} width={length + grow * 2} height={depth + grow * 2} rx={6 + grow} {...rest} />
  );
}

const SURFACE: Record<DiningTable["area"], { fill: string; label: string }> = {
  window: { fill: "url(#linen)", label: "#1a1714" },
  main: { fill: "url(#linen)", label: "#1a1714" },
  romantic: { fill: "url(#linen)", label: "#1a1714" },
  private: { fill: "url(#linen)", label: "#1a1714" },
  family: { fill: "url(#walnut)", label: "#fbf6ea" },
  bar: { fill: "url(#marble)", label: "#fbf6ea" },
};

type PlanTableProps = {
  table: DiningTable;
  status: PlanStatus;
  selected: boolean;
  label: string;
  onSelect: (id: string) => void;
  onPoint: (id: string | null) => void;
};

/** One bookable table: a real button for mouse, touch, keyboard and screen readers. */
export function PlanTable({ table, status, selected, label, onSelect, onPoint }: PlanTableProps) {
  const [length, depth] = table.size;
  const seats = seatsOf(table);
  const boothSeats: Seat[] = [
    { x: -(length / 2 + 18), y: -6, facing: 90 },
    { x: length / 2 + 18, y: -6, facing: 270 },
  ];
  // The small bar tables are for drinks, so they aren't laid.
  const settings = table.area === "bar" ? [] : table.booth ? boothSeats : seats;
  const surface = SURFACE[table.area];
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-pressed={selected}
      data-status={status}
      data-selected={selected}
      data-table={table.id}
      className="plan-table"
      transform={`translate(${table.x} ${table.y})`}
      onClick={() => onSelect(table.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect(table.id);
        }
      }}
      onPointerEnter={(event) => event.pointerType === "mouse" && onPoint(table.id)}
      onPointerLeave={() => onPoint(null)}
      onFocus={(event) => event.currentTarget.matches(":focus-visible") && onPoint(table.id)}
      onBlur={() => onPoint(null)}
    >
      {/* A generous, invisible target that includes the chairs */}
      <circle r={Math.max(length, depth) / 2 + 40} fill="transparent" />
      <circle className="plan-halo" r={Math.max(length, depth) / 2 + 70} fill="url(#lamp)" />
      <g className="plan-lift">
        <g transform={table.turn ? `rotate(${table.turn})` : undefined}>
          {table.booth ? <Booth radius={length / 2} /> : seats.map((seat, i) => <Chair key={i} {...seat} />)}
          <Outline table={table} grow={7} fill="#000" opacity="0.4" transform="translate(4 6)" />
          <Outline table={table} grow={0} fill={surface.fill} stroke="#00000055" />
          {settings.map((seat, i) => (
            <PlaceSetting key={i} {...seat} />
          ))}
          <Outline table={table} grow={5} className="plan-ring" fill="none" />
        </g>
        <text className="plan-number" fill={surface.label} dy="0.35em">
          {table.id}
        </text>
      </g>
    </g>
  );
}
