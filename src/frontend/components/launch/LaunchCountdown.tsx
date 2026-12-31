"use client";

import { launchMoment } from "@/shared/upcoming";
import { splitSeconds, useSecondsUntil } from "./use-countdown";

const two = (n: number) => String(n).padStart(2, "0");

/** Days, hours, minutes and seconds to a launch; a plain line once it has passed. */
export function LaunchCountdown({ launchAt, className = "" }: { launchAt: string; className?: string }) {
  const left = useSecondsUntil(launchAt);

  if (left === 0) {
    return <p className={`text-body-lg font-bold text-lime-ink ${className}`}>Launched on {launchMoment(launchAt)}</p>;
  }

  const t = left === null ? null : splitSeconds(left);
  const cells = [
    ["Days", t && String(t.days)],
    ["Hours", t && two(t.hours)],
    ["Minutes", t && two(t.minutes)],
    ["Seconds", t && two(t.seconds)],
  ] as const;

  return (
    <div className={className}>
      <p className="text-small font-semibold text-ink-2">Launching {launchMoment(launchAt)}</p>
      {/* The date above says it once; a ticking clock would be noise for a screen reader. */}
      <div aria-hidden className="mt-2.5 grid max-w-sm grid-cols-4 gap-2">
        {cells.map(([label, value]) => (
          <div key={label} className="rounded-md border border-line bg-surface px-1 py-2.5 text-center">
            <p className="text-2xl font-extrabold leading-none tabular-nums text-ink sm:text-3xl">{value ?? "–"}</p>
            <p className="mt-1.5 text-[11px] font-semibold text-ink-3">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
