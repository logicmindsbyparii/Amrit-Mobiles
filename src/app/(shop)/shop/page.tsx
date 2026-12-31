import { TinkerScrollHero } from "@/frontend/components/tinker/TinkerScrollHero";
import { ShopAllBody } from "@/frontend/components/shop/ShopAllBody";
import { LaunchBanner } from "@/frontend/components/launch/LaunchBanner";
import { getAllStorefrontProducts, getUpcomingPhones } from "@/backend/lib/queries";

// Rendered per request: the storefront reads its filters from the URL with
// useSearchParams, which a cached page could only show after hydration. The
// catalogue read itself is cached (queries.ts), so this stays fast.
export const dynamic = "force-dynamic";

export default async function ShopAllPage() {
  const [allProducts, upcoming] = await Promise.all([getAllStorefrontProducts(), getUpcomingPhones()]);

  return (
    <div className="bg-white min-h-screen text-ink overflow-x-hidden selection:bg-danger selection:text-white font-sans">
      <TinkerScrollHero totalProducts={allProducts.length} />
      <LaunchBanner phones={upcoming} />
      <ShopAllBody allProducts={allProducts} />
    </div>
  );
}
