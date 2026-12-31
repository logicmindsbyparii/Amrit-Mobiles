"use client";

import { WhatsAppIcon } from "@/frontend/components/icons";
import { useStoreChatLink } from "@/frontend/store/store-chat-store";
import { askPriceMessage, notifyMessage } from "@/shared/upcoming";
import { useSecondsUntil } from "./use-countdown";

/** Opens WhatsApp with the visitor's store: "notify me" before launch, "what's the price" after. */
export function NotifyButton({ name, launchAt, className = "" }: { name: string; launchAt: string; className?: string }) {
  const launched = useSecondsUntil(launchAt) === 0;
  const chat = useStoreChatLink(launched ? askPriceMessage(name) : notifyMessage(name));
  return (
    <a
      {...chat}
      className={`inline-flex items-center justify-center gap-2 rounded-full bg-lime px-6 py-3.5 text-body font-bold text-[#2A2A2A] shadow-[0_12px_24px_-12px_rgba(95,138,13,0.9)] transition-transform hover:-translate-y-px ${className}`}
    >
      <WhatsAppIcon className="h-5 w-5" />
      {launched ? "Ask the price on WhatsApp" : "Notify me on WhatsApp"}
    </a>
  );
}

/** Where the price would be. */
export function PricePending({ launchAt }: { launchAt: string }) {
  return <>{useSecondsUntil(launchAt) === 0 ? "Price coming shortly" : "Price announced at launch"}</>;
}

export function LaunchBadge({ launchAt }: { launchAt: string }) {
  const launched = useSecondsUntil(launchAt) === 0;
  return (
    <p className="w-fit rounded-full bg-lime px-3 py-1 text-small font-bold text-[#2A2A2A]">{launched ? "Just launched" : "Coming soon"}</p>
  );
}
