// "Coming Soon" phones: announced before their price. The owner manages them at
// /admin/coming-soon; the page is /product/<slug> before and after launch.

/** What the shop needs to show one. launchAt is an ISO string. */
export type UpcomingPhoneData = {
  id: string;
  name: string;
  slug: string;
  brand: string;
  tagline: string;
  description: string;
  launchAt: string;
  colours: string[];
  specs: Record<string, string>;
  showBanner: boolean;
  showStrip: boolean;
  images: { id: string; url: string }[];
};

export function parseColours(json: string): string[] {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.filter((c): c is string => typeof c === "string" && c !== "") : [];
  } catch {
    return [];
  }
}

const ist = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", ...opts });

/** "17 Dec" */
export const launchDay = (iso: string) => ist(iso, { day: "numeric", month: "short" });

/** "17 Dec, 12:00 pm" */
export const launchMoment = (iso: string) =>
  ist(iso, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** The WhatsApp message behind "Notify me"; {store} becomes the branch name. */
export const notifyMessage = (name: string) =>
  `Hi Amrit Mobiles {store}! Please notify me on WhatsApp when the ${name} launches, with its price and offers.`;

/** Once the launch time has passed but the price isn't on the website yet. */
export const askPriceMessage = (name: string) =>
  `Hi Amrit Mobiles {store}! What is the price of the ${name}, and is it available?`;
