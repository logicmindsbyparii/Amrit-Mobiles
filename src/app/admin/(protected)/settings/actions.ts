"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/backend/lib/prisma";
import { requireAdminSession } from "@/backend/lib/auth";
import { normalizeIndianMobile } from "@/backend/lib/validation";
import { refreshCatalog } from "@/backend/lib/catalog-cache";
import { BRANCHES } from "@/shared/branches";
import { CONTACTS_KEY, type Contacts } from "@/shared/contacts";

export type SettingsState = { status: "idle" } | { status: "saved"; at: number } | { status: "error"; message: string };

/** "98252 98923" -> "919825298923"; "" -> null; undefined when it isn't a 10-digit number. */
function readNumber(raw: FormDataEntryValue | null, pattern: RegExp) {
  const text = String(raw ?? "").trim();
  if (!text) return null;
  const digits = normalizeIndianMobile(text);
  return pattern.test(digits) ? `91${digits}` : undefined;
}
// Calls may go to a landline with its STD code; WhatsApp needs a mobile.
const ANY_PHONE = /^[1-9]\d{9}$/;
const MOBILE = /^[6-9]\d{9}$/;

/** Save the helpline and the branches' call and WhatsApp numbers. */
export async function saveContacts(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  await requireAdminSession();

  const helpline = readNumber(formData.get("helpline"), ANY_PHONE);
  if (!helpline) return { status: "error", message: "Helpline: enter a 10-digit number." };

  const branches: Contacts["branches"] = {};
  for (const b of BRANCHES) {
    const phone = readNumber(formData.get(`phone-${b.slug}`), ANY_PHONE);
    if (phone === undefined) return { status: "error", message: `${b.name}: the call number must have 10 digits.` };
    const whatsapp = readNumber(formData.get(`whatsapp-${b.slug}`), MOBILE);
    if (whatsapp === undefined) return { status: "error", message: `${b.name}: the WhatsApp number must be a 10-digit mobile number.` };
    branches[b.slug] = { phone, whatsapp };
  }
  if (!Object.values(branches).some((b) => b.whatsapp)) {
    return { status: "error", message: "Keep a WhatsApp number for at least one branch: orders are sent there." };
  }

  const value = JSON.stringify({ helpline, branches } satisfies Contacts);
  await prisma.siteSetting.upsert({ where: { key: CONTACTS_KEY }, create: { key: CONTACTS_KEY, value }, update: { value } });
  revalidatePath("/admin", "layout");
  refreshCatalog(); // the numbers are on every page
  return { status: "saved", at: Date.now() };
}
