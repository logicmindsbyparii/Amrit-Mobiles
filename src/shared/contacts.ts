// The helpline and every branch's call / WhatsApp number. The owner edits them
// at /admin/settings (SiteSetting "contacts"); until then, and for anything not
// saved, the numbers in branches.ts are used.
//
// Server code reads them with getContacts() (backend/lib/queries.ts), client
// components with useContacts() (frontend/lib/contacts-context.tsx).

import { BRANCHES, DEFAULT_BRANCH_SLUG, DEFAULT_HELPLINE, type Branch } from "./branches";

/** Digits only with country code; null when the branch has no such number. */
export type BranchNumbers = { phone: string | null; whatsapp: string | null };
export type Contacts = { helpline: string; branches: Record<string, BranchNumbers> };

export const CONTACTS_KEY = "contacts";

export const DEFAULT_CONTACTS: Contacts = {
  helpline: DEFAULT_HELPLINE,
  branches: Object.fromEntries(BRANCHES.map((b) => [b.slug, { phone: b.phone, whatsapp: b.phone }])),
};

const asNumber = (v: unknown, fallback: string | null) =>
  v === null ? null : typeof v === "string" && /^\d{10,13}$/.test(v) ? v : fallback;

/** The saved JSON on top of the defaults; anything missing or malformed is ignored. */
export function parseContacts(json: string | null | undefined): Contacts {
  if (!json) return DEFAULT_CONTACTS;
  let saved: { helpline?: unknown; branches?: Record<string, Partial<BranchNumbers> | undefined> } | null;
  try {
    saved = JSON.parse(json);
  } catch {
    return DEFAULT_CONTACTS;
  }
  return {
    helpline: asNumber(saved?.helpline, DEFAULT_CONTACTS.helpline) ?? DEFAULT_CONTACTS.helpline,
    branches: Object.fromEntries(
      Object.entries(DEFAULT_CONTACTS.branches).map(([slug, d]) => {
        const s = saved?.branches?.[slug];
        return [slug, { phone: asNumber(s?.phone, d.phone), whatsapp: asNumber(s?.whatsapp, d.whatsapp) }];
      }),
    ),
  };
}

export type ContactBranch = Branch & BranchNumbers;
export type ChatBranch = ContactBranch & { whatsapp: string };

/** Everything the site shows, worked out from the numbers. */
export function contactDetails(contacts: Contacts) {
  const branches: ContactBranch[] = BRANCHES.map((b) => ({ ...b, ...contacts.branches[b.slug] }));
  /** Branches a visitor can message on WhatsApp. */
  const chatBranches = branches.filter((b): b is ChatBranch => b.whatsapp !== null);
  // The settings form keeps at least one WhatsApp number; the last step only guards bad data.
  const defaultBranch: ChatBranch =
    chatBranches.find((b) => b.slug === DEFAULT_BRANCH_SLUG) ??
    chatBranches[0] ?? { ...branches[0], whatsapp: contacts.helpline };
  return {
    helpline: contacts.helpline,
    helplineDisplay: displayNumber(contacts.helpline),
    helplineTel: `tel:+${contacts.helpline}`,
    branches,
    chatBranches,
    defaultBranch,
  };
}

/** "918000224433" -> "+91 80002 24433". */
export function displayNumber(digits: string) {
  const m = /^91(\d{5})(\d{5})$/.exec(digits);
  return m ? `+91 ${m[1]} ${m[2]}` : `+${digits}`;
}
