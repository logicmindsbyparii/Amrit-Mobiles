import { SiteNav } from "@/frontend/components/layout/SiteNav";
import { BottomNav } from "@/frontend/components/layout/BottomNav";
import { CinematicFooter } from "@/frontend/components/motion/CinematicFooter";
import { LaunchStrip } from "@/frontend/components/launch/LaunchStrip";
import { getUpcomingPhones } from "@/backend/lib/queries";
import { SmoothScrollProvider } from "@/frontend/components/motion/SmoothScrollProvider";
import { StoreChatPicker } from "@/frontend/components/whatsapp/StoreChatPicker";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const upcoming = await getUpcomingPhones();
  return (
    <SmoothScrollProvider>
      <div className="flex min-h-screen flex-col">
        <SiteNav />
        <main className="flex-1 pt-[96px] pb-20 md:pb-0">{children}</main>
        <CinematicFooter />
        <BottomNav />
      </div>
      <LaunchStrip phones={upcoming} mobileBarHeight={61} />
      <StoreChatPicker />
    </SmoothScrollProvider>
  );
}
