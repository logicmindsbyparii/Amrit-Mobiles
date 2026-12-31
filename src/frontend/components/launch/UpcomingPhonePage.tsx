import Link from "next/link";
import { ProductGallery } from "@/frontend/components/shop/ProductGallery";
import { ProductSpecSheet } from "@/frontend/components/shop/ProductSpecSheet";
import { ProductTrustStrip } from "@/frontend/components/shop/ProductTrustStrip";
import { swatchFor } from "@/shared/colour-swatch";
import { PHONE_BRANDS } from "@/shared/phone-catalog";
import type { UpcomingPhoneData } from "@/shared/upcoming";
import { LaunchCountdown } from "./LaunchCountdown";
import { LaunchBadge, NotifyButton, PricePending } from "./NotifyButton";

/** The product page of a phone that has no price yet. */
export function UpcomingPhonePage({ phone }: { phone: UpcomingPhoneData }) {
  const brand = PHONE_BRANDS.find((b) => b.dbBrand.toLowerCase() === phone.brand.toLowerCase());
  return (
    <div className="mx-auto max-w-site px-4 py-8 pb-16">
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-3">
        <Link href="/phones" className="hover:text-ink">
          Phones
        </Link>
        <span aria-hidden>/</span>
        {brand ? (
          <Link href={`/phones/${brand.slug}`} className="hover:text-ink">
            {brand.name}
          </Link>
        ) : (
          <span>{phone.brand}</span>
        )}
        <span aria-hidden>/</span>
        <span className="text-ink">{phone.name}</span>
      </nav>

      <div className="grid gap-10 *:min-w-0 md:grid-cols-2 md:gap-12">
        <ProductGallery images={phone.images} name={phone.name} brand={phone.brand} price={null} mrp={null} discount={null} />

        <div>
          <LaunchBadge launchAt={phone.launchAt} />
          <h1 className="mt-3 text-3xl font-bold text-ink sm:text-4xl">{phone.name}</h1>
          {phone.tagline && <p className="text-body-lg text-ink-2">{phone.tagline}</p>}

          <p className="mt-5 text-2xl font-bold text-ink">
            <PricePending launchAt={phone.launchAt} />
          </p>
          <LaunchCountdown launchAt={phone.launchAt} className="mt-5" />

          {phone.colours.length > 0 && (
            <div className="mt-7">
              <h2 className="mb-2.5 text-small font-bold text-ink">Colours</h2>
              <ul className="flex flex-wrap gap-2.5">
                {phone.colours.map((c) => (
                  <li key={c} className="flex items-center gap-2 rounded-full border border-line bg-surface py-1.5 pl-1.5 pr-3.5 text-small font-semibold text-ink-2">
                    <span className="h-6 w-6 rounded-full border border-ink/15" style={{ background: swatchFor(c) }} />
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <NotifyButton name={phone.name} launchAt={phone.launchAt} className="mt-7 w-full" />
          <div className="mt-8">
            <ProductTrustStrip />
          </div>
        </div>
      </div>

      {phone.description && (
        <section className="mt-14 max-w-3xl">
          <h2 className="mb-3 text-xl font-bold text-ink">About this phone</h2>
          <p className="whitespace-pre-line text-body leading-relaxed text-ink-2">{phone.description}</p>
        </section>
      )}
      {Object.keys(phone.specs).length > 0 && (
        <section className="mt-14">
          <h2 className="mb-4 text-xl font-bold text-ink">Specifications</h2>
          <ProductSpecSheet specs={phone.specs} />
        </section>
      )}
    </div>
  );
}
