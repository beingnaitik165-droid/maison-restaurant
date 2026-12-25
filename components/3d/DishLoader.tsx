"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";

/* The 3D scene is loaded only in the browser, after the page has rendered.
   Server components cannot use ssr:false directly, so this client wrapper does it. */
const PlatedDish = dynamic(() => import("./PlatedDish"), { ssr: false });

export function DishLoader(props: ComponentProps<typeof PlatedDish>) {
  return <PlatedDish {...props} />;
}
