import Image from "next/image";
import Link from "next/link";
import type { UpcomingPhoneData } from "@/shared/upcoming";
import { LaunchCountdown } from "./LaunchCountdown";
import { LaunchBadge, NotifyButton, PricePending } from "./NotifyButton";

/** The home page banner: one card per phone the owner switched it on for. */
export function LaunchBanner({ phones }: { phones: UpcomingPhoneData[] }) {
  const shown = phones.filter((p) => p.showBanner);
  if (shown.length === 0) return null;

  return (
    <section aria-label="Launching soon" className="relative z-10 mx-auto max-w-site space-y-5 px-4 py-10 sm:px-6 md:px-10">
      {shown.map((p) => (
        <article
          key={p.id}
          className="grid overflow-hidden rounded-lg border border-line bg-white shadow-sh-2 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"
        >
          <div className="order-2 flex flex-col items-start justify-center p-6 sm:p-10 md:order-1 lg:p-14">
            <LaunchBadge launchAt={p.launchAt} />
            <h2 className="mt-4 mb-0 text-h1 font-extrabold text-ink md:text-display">{p.name}</h2>
            {p.tagline && <p className="mt-3 max-w-md text-body-lg text-ink-2">{p.tagline}</p>}
            <LaunchCountdown launchAt={p.launchAt} className="mt-6 w-full" />
            <p className="mt-5 text-body-lg font-bold text-ink">
              <PricePending launchAt={p.launchAt} />
            </p>
            <div className="mt-5 flex w-full flex-wrap items-center gap-x-6 gap-y-4">
              <NotifyButton name={p.name} launchAt={p.launchAt} className="max-sm:w-full" />
              <Link href={`/product/${p.slug}`} className="text-body font-bold text-ink underline decoration-lime decoration-2 underline-offset-4">
                See the phone
              </Link>
            </div>
          </div>
          <Link
            href={`/product/${p.slug}`}
            tabIndex={-1}
            aria-hidden
            className="relative order-1 min-h-72 bg-linear-to-br from-lime/25 via-paper to-teal/20 md:order-2 md:min-h-120"
          >
            {p.images[0] && (
              <Image
                src={p.images[0].url}
                alt=""
                fill
                sizes="(min-width: 768px) 45vw, 100vw"
                className="object-contain p-6 sm:p-10"
              />
            )}
          </Link>
        </article>
      ))}
    </section>
  );
}
