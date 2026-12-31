import { z } from "zod";

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

/** The specs box in the admin forms: one "Key: value" per line. */
export function specsFromLines(raw: string): Record<string, string> {
  const specs: Record<string, string> = {};
  for (const line of raw.split("\n")) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const value = line.slice(idx + 1).trim();
    if (key && value) specs[key] = value;
  }
  return specs;
}

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
});

export const productSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required"),
    brand: z.string().trim().min(1, "Brand is required"),
    description: z.string().trim().min(1, "Description is required"),
    price: z.coerce.number().int("Price must be a whole rupee amount").positive("Price must be a positive number"),
    mrp: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? undefined : v),
      z.coerce.number().int("MRP must be a whole rupee amount").positive("MRP must be a positive number").optional()
    ),
    stock: z.coerce.number().int("Stock must be a whole number").min(0, "Stock cannot be negative"),
    categoryId: z.string().trim().min(1, "Category is required"),
    isActive: z.coerce.boolean(),
  })
  .refine((data) => data.mrp === undefined || data.mrp >= data.price, {
    message: "MRP cannot be lower than the selling price",
    path: ["mrp"],
  });

const blankToUndefined = (v: unknown) => (v === "" || v === null || v === undefined ? undefined : v);

// <input type="date"> gives YYYY-MM-DD; offers start and end on Indian days.
const istDay = (edge: "start" | "end") =>
  z.preprocess(
    blankToUndefined,
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid date")
      .transform((d) => new Date(`${d}T${edge === "start" ? "00:00:00.000" : "23:59:59.999"}+05:30`))
      .optional()
  );

export const offerSchema = z
  .object({
    kind: z.enum(["BANK", "CREDIT_CARD", "DEBIT_CARD", "EMI", "UPI"], "Choose the offer type"),
    provider: z.string().trim().min(1, "Enter the bank or company name").max(60, "Keep the name under 60 characters"),
    title: z.string().trim().min(1, "Enter a headline").max(90, "Keep the headline under 90 characters"),
    details: z.string().trim().min(1, "Enter the offer details").max(2000, "The details are too long"),
    brands: z.array(z.string()),
    minPrice: z.preprocess(
      blankToUndefined,
      z.coerce.number().int("Minimum price must be a whole rupee amount").positive("Minimum price must be positive").optional()
    ),
    startsAt: istDay("start"),
    endsAt: istDay("end"),
    position: z.preprocess(blankToUndefined, z.coerce.number().int("Display order must be a whole number").default(0)),
    isActive: z.coerce.boolean(),
  })
  .refine((d) => !d.startsAt || !d.endsAt || d.startsAt <= d.endsAt, {
    message: "The end date is before the start date",
    path: ["endsAt"],
  });

/** Indian mobile number -> 10 digits (accepts spaces, dashes, +91 or a leading 0). */
export function normalizeIndianMobile(raw: string) {
  let d = raw.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d;
}

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, "Enter your name").max(80, "That name is too long"),
  phone: z
    .string()
    .transform(normalizeIndianMobile)
    .refine((v) => /^[6-9]\d{9}$/.test(v), "Enter a 10-digit mobile number"),
  address: z.string().trim().min(5, "Enter your address or area").max(300, "That address is too long"),
  // Online payment isn't live yet: every order is completed on WhatsApp.
  checkoutMethod: z.literal("WHATSAPP"),
  branchSlug: z.string().min(1, "Choose a store"),
  note: z.string().trim().max(300, "That note is too long").optional().default(""),
  // Optional and never pre-ticked: the order goes through either way.
  marketingConsent: z.boolean().optional().default(false),
});

const rupees = (label: string) =>
  z.coerce.number(`${label} must be a whole amount`).int(`${label} must be a whole amount`).positive(`Enter the ${label.toLowerCase()}`);

export const upcomingPhoneSchema = z.object({
  name: z.string().trim().min(1, "Enter the phone's name").max(80, "Keep the name under 80 characters"),
  brand: z.string().trim().min(1, "Enter the brand"),
  tagline: z.string().trim().max(120, "Keep the short line under 120 characters"),
  description: z.string().trim().max(3000, "The description is too long"),
  // <input type="datetime-local"> gives YYYY-MM-DDTHH:mm; launches are in Indian time.
  launchAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, "Pick the launch date and time")
    .transform((v) => new Date(`${v.slice(0, 16)}:00+05:30`)),
  colours: z
    .string()
    .transform((v) => [...new Set(v.split(/[\n,]/).map((c) => c.trim()).filter(Boolean))])
    .refine((c) => c.length <= 12, "Add up to 12 colours"),
  isActive: z.boolean(),
  showBanner: z.boolean(),
  showStrip: z.boolean(),
});

/** One RAM + storage size with its price, entered when a Coming Soon phone launches. */
export const launchSizesSchema = z
  .array(
    z
      .object({
        ram: z.string().trim().max(20),
        storage: z.string().trim().max(20),
        price: rupees("Price"),
        mrp: z.preprocess(blankToUndefined, rupees("MRP").optional()),
        stock: z.preprocess(blankToUndefined, z.coerce.number("Enter the stock").int("Stock must be a whole number").min(0, "Stock can't be negative")),
      })
      .refine((s) => s.mrp === undefined || s.mrp >= s.price, "MRP can't be lower than the price"),
  )
  .min(1, "Enter the price")
  .max(10, "Add up to 10 sizes")
  .refine((s) => new Set(s.map((x) => `${x.ram}|${x.storage}`.toLowerCase())).size === s.length, "Two sizes have the same RAM and storage");
