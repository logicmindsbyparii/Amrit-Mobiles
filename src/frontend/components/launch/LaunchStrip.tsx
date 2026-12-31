"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { UpcomingPhoneData } from "@/shared/upcoming";
import { launchDay } from "@/shared/upcoming";
import { splitSeconds, useSecondsUntil } from "./use-countdown";

const CLOSED_KEY = "amrit:launch-strip-closed";

/**
 * "Launching soon" along the bottom of every page, for the next phone the owner
 * switched it on for. The visitor can close it for the visit. It publishes its
 * height as --launch-strip-h so the footer and the mobile buy bar make room.
 */
export function LaunchStrip({
  phones,
  mobileBarHeight = 0,
}: {
  phones: UpcomingPhoneData[];
  /** Height of the page's own fixed bar on phones; the strip sits on top of it. */
  mobileBarHeight?: number;
}) {
  const pathname = usePathname();
  // A phone's own page already says all this.
  const phone = phones.find((p) => p.showStrip && pathname !== `/product/${p.slug}`);
  return phone ? <Strip key={phone.id} phone={phone} mobileBarHeight={mobileBarHeight} /> : null;
}

function Strip({ phone, mobileBarHeight }: { phone: UpcomingPhoneData; mobileBarHeight: number }) {
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(true);
  const left = useSecondsUntil(phone.launchAt);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows it was closed
      if (sessionStorage.getItem(CLOSED_KEY) === phone.id) setOpen(false);
    } catch {}
  }, [phone.id]);

  useEffect(() => {
    const el = ref.current;
    if (!open || !el) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => root.style.setProperty("--launch-strip-h", `${el.offsetHeight}px`));
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--launch-strip-h");
    };
  }, [open]);

  if (!open) return null;

  const close = () => {
    setOpen(false);
    try {
      sessionStorage.setItem(CLOSED_KEY, phone.id);
    } catch {}
  };

  const t = left ? splitSeconds(left) : null;
  const clock = t && `${t.days > 0 ? `${t.days}d ` : ""}${t.hours}h ${t.minutes}m ${String(t.seconds).padStart(2, "0")}s`;

  return (
    <aside
      ref={ref}
      aria-label="Launching soon"
      style={{ "--bar": `var(--mobile-bar-h, ${mobileBarHeight}px)` } as React.CSSProperties}
      className="fixed inset-x-0 bottom-(--bar) z-30 bg-lime text-[#2A2A2A] shadow-[0_-10px_30px_-18px_rgba(26,28,25,0.6)] transition-[bottom] duration-300 md:bottom-0"
    >
      <div className="mx-auto flex max-w-site items-center gap-3 py-1.5 pl-3 pr-1.5 sm:px-6">
        <Link href={`/product/${phone.slug}`} className="flex min-w-0 flex-1 items-center gap-3 text-[#2A2A2A]">
          {phone.images[0] && (
            <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-sm bg-white">
              <Image src={phone.images[0].url} alt="" fill sizes="40px" className="object-contain p-0.5" />
            </span>
          )}
          <span className="min-w-0 flex-1 leading-tight sm:flex sm:items-baseline sm:gap-2.5">
            <span className="block truncate text-body font-extrabold">{phone.name}</span>
            <span className="block truncate text-small font-semibold">
              {left === 0 ? "Now launched" : `Launching soon, ${launchDay(phone.launchAt)}`}
            </span>
          </span>
          {clock && (
            <span aria-hidden className="shrink-0 text-small font-bold tabular-nums sm:text-body">
              {clock}
            </span>
          )}
          <span className="hidden shrink-0 rounded-full bg-[#2A2A2A] px-4 py-2 text-small font-bold text-white sm:block">See the phone</span>
        </Link>
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-black/10"
        >
          <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
            <path strokeLinecap="round" d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
    </aside>
  );
}
