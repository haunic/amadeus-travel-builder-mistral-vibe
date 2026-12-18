"use client";

import dynamic from "next/dynamic";
import type { FlightSceneProps } from "./flight-scene";

const FlightScene = dynamic(
  () => import("./flight-scene").then((module) => module.FlightScene),
  {
    ssr: false,
    loading: () => (
      <div className="fixed inset-0 z-0 bg-[radial-gradient(circle_at_center,#0a1b31_0%,#050811_58%)]">
        <div className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full border border-sky-300/10 shadow-[0_0_80px_rgba(56,189,248,0.08)]" />
      </div>
    ),
  },
);

export function FlightSceneLoader(props: FlightSceneProps) {
  return <FlightScene {...props} />;
}
