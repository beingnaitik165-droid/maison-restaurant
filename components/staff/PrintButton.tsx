"use client";

export function PrintButton() {
  return <button type="button" className="area-chip" onClick={() => window.print()}>Print receipt</button>;
}
