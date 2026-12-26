"use client";

import { Minus, Plus, Scan } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, media } from "@/lib/gsap";
import { AREAS, PLAN, TABLES, tableById, type DiningTable } from "@/lib/reservations/layout";
import { PlanArchitecture } from "./PlanArchitecture";
import { PlanTable, type DisplayStatus, type PlanStatus } from "./PlanTable";

export const STATUS_TEXT: Record<DisplayStatus, string> = {
  available: "Available",
  reserved: "Reserved",
  unavailable: "Out of service",
  unsuitable: "Not suited to your party or chosen area",
  unknown: "Availability not known",
};

type FloorPlanProps = {
  statusOf: (table: DiningTable) => PlanStatus;
  /** The words for each status. The staff plan has its own. */
  statusText?: Partial<Record<PlanStatus, string>>;
  selectedId: string | null;
  onSelect: (id: string) => void;
};

type View = { x: number; y: number; k: number };

const DESKTOP = 1024;
const MAX_ZOOM = 2.6;

/**
 * The interactive plan. Drag or swipe to move, pinch or use the buttons to zoom.
 * A press only counts as choosing a table if the finger or mouse has not moved.
 */
export function FloorPlan({ statusOf, statusText = STATUS_TEXT, selectedId, onSelect }: FloorPlanProps) {
  const frame = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const view = useRef<View>({ x: 0, y: 0, k: 1 });
  const dragged = useRef(false);
  const gliding = useRef(false);
  const [pointedAt, setPointedAt] = useState<{ id: string; x: number; y: number; below: boolean } | null>(null);

  /** Smallest zoom: the whole plan on desktop, full height (swipe sideways) on phones. */
  const baseZoom = useCallback(() => {
    const box = frame.current!;
    const contain = Math.min(box.clientWidth / PLAN.width, box.clientHeight / PLAN.height);
    return box.clientWidth < DESKTOP ? Math.max(contain, box.clientHeight / PLAN.height) : contain;
  }, []);

  const moveTo = useCallback(
    (next: View, animate = true) => {
      const box = frame.current;
      if (!box || !stage.current) return;
      const k = Math.min(Math.max(next.k, baseZoom()), MAX_ZOOM);
      const keepInside = (offset: number, size: number, room: number) =>
        size <= room ? (room - size) / 2 : Math.min(0, Math.max(room - size, offset));
      // With a table chosen, the panel covers one side, so the plan may slide a little further.
      const desktop = box.clientWidth >= DESKTOP;
      const width = PLAN.width * k;
      const height = PLAN.height * k;
      const selected = stage.current.dataset.selected === "true";
      const x = selected && desktop ? Math.min(0, Math.max(box.clientWidth - width - 420, next.x)) : keepInside(next.x, width, box.clientWidth);
      const y = selected && !desktop ? Math.min(0, Math.max(120 - height, next.y)) : keepInside(next.y, height, box.clientHeight);
      view.current = { x, y, k };
      const still = !animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gliding.current = !still;
      gsap.to(stage.current, { x, y, scale: k, duration: still ? 0 : 1.1, ease: "power3.inOut", overwrite: true, onComplete: () => void (gliding.current = false) });
      stage.current.dataset.zoomed = String(k > baseZoom() * 1.05);
    },
    [baseZoom],
  );

  const zoomBy = useCallback(
    (factor: number, centreX?: number, centreY?: number, animate = true) => {
      const box = frame.current;
      if (!box) return;
      const cx = centreX ?? box.clientWidth / 2;
      const cy = centreY ?? box.clientHeight / 2;
      const { x, y, k } = view.current;
      const next = Math.min(Math.max(k * factor, baseZoom()), MAX_ZOOM);
      moveTo({ k: next, x: cx - ((cx - x) / k) * next, y: cy - ((cy - y) / k) * next }, animate);
    },
    [baseZoom, moveTo],
  );

  const showAll = useCallback(
    (animate = true) => {
      const box = frame.current;
      if (!box) return;
      const k = baseZoom();
      // Phones start on the main dining room.
      moveTo({ k, x: box.clientWidth / 2 - PLAN.width * 0.48 * k, y: 0 }, animate);
    },
    [baseZoom, moveTo],
  );

  useEffect(() => {
    const box = frame.current;
    if (!box) return;
    let width = 0;
    const observer = new ResizeObserver(() => {
      if (box.clientWidth === width) return; // ignore phone address bars sliding in and out
      width = box.clientWidth;
      showAll(false);
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, [showAll]);

  // Glide to the chosen table, leaving room for the panel.
  useEffect(() => {
    const box = frame.current;
    if (!box || !stage.current) return;
    stage.current.dataset.selected = String(Boolean(selectedId));
    const table = tableById(selectedId);
    if (!table) return showAll();
    const desktop = box.clientWidth >= DESKTOP;
    const k = baseZoom() * (desktop ? 1.75 : 1.35);
    moveTo({
      k,
      x: (desktop ? (box.clientWidth - 420) / 2 : box.clientWidth / 2) - table.x * k,
      y: (desktop ? box.clientHeight * 0.5 : 120) - table.y * k,
    });
    // On phones the details cover the lower part, so bring the table up into the part still visible.
    if (!desktop) {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      box.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
    }
  }, [selectedId, baseZoom, moveTo, showAll]);

  // Drag, pinch and trackpad zoom.
  useEffect(() => {
    const box = frame.current;
    if (!box) return;
    const fingers = new Map<number, { x: number; y: number }>();
    let start = { x: 0, y: 0 };

    const down = (event: PointerEvent) => {
      if (event.button !== 0 || (event.target as Element).closest("button")) return;
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (fingers.size === 1) {
        dragged.current = false;
        start = { x: event.clientX, y: event.clientY };
      }
    };
    const move = (event: PointerEvent) => {
      const last = fingers.get(event.pointerId);
      if (!last) return;
      const now = { x: event.clientX, y: event.clientY };
      if (fingers.size === 1) {
        if (!dragged.current && Math.hypot(now.x - start.x, now.y - start.y) < 8) return;
        if (!dragged.current) {
          dragged.current = true;
          box.setPointerCapture(event.pointerId);
          setPointedAt(null);
        }
        moveTo({ ...view.current, x: view.current.x + now.x - last.x, y: view.current.y + now.y - last.y }, false);
      } else {
        dragged.current = true;
        const other = [...fingers].find(([id]) => id !== event.pointerId)![1];
        const before = Math.hypot(last.x - other.x, last.y - other.y);
        const after = Math.hypot(now.x - other.x, now.y - other.y);
        const bounds = box.getBoundingClientRect();
        if (before > 0) zoomBy(after / before, (now.x + other.x) / 2 - bounds.left, (now.y + other.y) / 2 - bounds.top, false);
      }
      fingers.set(event.pointerId, now);
    };
    const up = (event: PointerEvent) => {
      fingers.delete(event.pointerId);
      // Any click caused by this drag fires first; after that, presses count again.
      if (fingers.size === 0) window.setTimeout(() => (dragged.current = false), 60);
    };
    // Only a trackpad pinch (or Ctrl + wheel) zooms; the ordinary wheel keeps scrolling the page.
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      event.stopPropagation();
      const bounds = box.getBoundingClientRect();
      zoomBy(Math.exp(-event.deltaY * 0.01), event.clientX - bounds.left, event.clientY - bounds.top, false);
    };

    box.addEventListener("pointerdown", down);
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerup", up);
    box.addEventListener("pointercancel", up);
    box.addEventListener("wheel", wheel, { passive: false });
    return () => {
      box.removeEventListener("pointerdown", down);
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerup", up);
      box.removeEventListener("pointercancel", up);
      box.removeEventListener("wheel", wheel);
    };
  }, [moveTo, zoomBy]);

  // The house lights come up, then the tables are set.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(media.motion, () => {
        gsap
          .timeline({ scrollTrigger: { trigger: frame.current, start: "top 70%", once: true } })
          .from(".plan-room", { opacity: 0, duration: 1.4, ease: "power2.out" })
          .from(".plan-table", { opacity: 0, duration: 0.7, stagger: { each: 0.045, from: "center" }, ease: "power2.out", clearProps: "opacity" }, 0.45);
      });
    },
    { scope: frame },
  );

  const point = useCallback((id: string | null) => {
    if (!id) return setPointedAt(null);
    const target = frame.current?.querySelector(`[data-table="${id}"] .plan-lift`);
    const bounds = frame.current?.getBoundingClientRect();
    if (!target || !bounds || dragged.current || gliding.current) return;
    const box = target.getBoundingClientRect();
    // Near the top edge the note goes below the table, so it is never cut off.
    const below = box.top - bounds.top < 150;
    const x = Math.min(Math.max(box.left + box.width / 2 - bounds.left, 145), bounds.width - 145);
    setPointedAt({ id, x, y: (below ? box.bottom : box.top) - bounds.top, below });
  }, []);

  const select = useCallback(
    (id: string) => {
      if (dragged.current) {
        dragged.current = false;
        return;
      }
      setPointedAt(null);
      onSelect(id);
    },
    [onSelect],
  );

  const hovered = tableById(pointedAt?.id ?? null);

  return (
    <div ref={frame} className="plan-frame relative h-[68svh] min-h-[26rem] overflow-hidden lg:h-[min(80svh,56vw)]">
      <div ref={stage} className="plan-stage absolute left-0 top-0 origin-top-left" style={{ width: PLAN.width, height: PLAN.height }}>
        <svg viewBox={`0 0 ${PLAN.width} ${PLAN.height}`} width={PLAN.width} height={PLAN.height} role="group" aria-label="Restaurant floor plan. Choose a table.">
          <g className="plan-room" aria-hidden="true">
            <PlanArchitecture />
          </g>
          {TABLES.map((table) => {
            const status = statusOf(table);
            return (
              <PlanTable
                key={table.id}
                table={table}
                status={status}
                selected={table.id === selectedId}
                label={`Table ${table.id.slice(1)}, ${AREAS[table.area].name}, seats ${table.seats}. ${statusText[status]}.`}
                onSelect={select}
                onPoint={point}
              />
            );
          })}
        </svg>
      </div>

      {hovered && pointedAt && (
        <div aria-hidden="true" className="plan-tip pointer-events-none absolute z-10" data-below={pointedAt.below} style={{ left: pointedAt.x, top: pointedAt.y }}>
          <p className="font-display text-2xl leading-none">Table {hovered.id.slice(1)}</p>
          <p className="mt-2 text-ivory-100/80">
            {AREAS[hovered.area].name} · seats {hovered.seats}
          </p>
          <p className="mt-1" data-status={statusOf(hovered)}>
            {statusText[statusOf(hovered)]}
          </p>
        </div>
      )}

      <div className="absolute bottom-4 left-4 z-10 flex gap-2">
        <button type="button" className="plan-control" aria-label="Zoom in" onClick={() => zoomBy(1.4)}>
          <Plus size={18} strokeWidth={1.5} />
        </button>
        <button type="button" className="plan-control" aria-label="Zoom out" onClick={() => zoomBy(1 / 1.4)}>
          <Minus size={18} strokeWidth={1.5} />
        </button>
        <button type="button" className="plan-control" aria-label="Show the whole plan" onClick={() => showAll()}>
          <Scan size={18} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
