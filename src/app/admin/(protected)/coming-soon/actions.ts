"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/backend/lib/prisma";
import { requireAdminSession } from "@/backend/lib/auth";
import { launchSizesSchema, slugify, specsFromLines, upcomingPhoneSchema } from "@/backend/lib/validation";
import { deleteUnusedImages, uploadProductImage } from "@/backend/lib/storage";
import { refreshCatalog } from "@/backend/lib/catalog-cache";
import { parseSpecs } from "@/shared/phone-catalog";
import { parseColours } from "@/shared/upcoming";

const newId = () => `c${randomUUID().replace(/-/g, "").slice(0, 24)}`;

/** A free /product/<slug>, checked against products and other upcoming phones. */
async function freeSlug(name: string, taken: Set<string> = new Set(), exceptPhoneId?: string) {
  const base = slugify(name) || "phone";
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (taken.has(slug)) continue;
    const [product, phone] = await Promise.all([
      prisma.product.findUnique({ where: { slug }, select: { id: true } }),
      prisma.upcomingPhone.findUnique({ where: { slug }, select: { id: true } }),
    ]);
    if (!product && (!phone || phone.id === exceptPhoneId)) return slug;
  }
}

function refresh() {
  revalidatePath("/admin", "layout");
  refreshCatalog();
}

/** The photo list from the form, in order: saved photos by id, new ones by position in "images". */
const photosSchema = z.array(
  z.object({ id: z.string().optional(), file: z.number().int().min(0).optional(), colour: z.string() }),
);

/** Create (id null) or update a Coming Soon phone. */
export async function saveUpcoming(id: string | null, formData: FormData): Promise<{ error?: string } | void> {
  await requireAdminSession();

  const parsed = upcomingPhoneSchema.safeParse({
    name: formData.get("name"),
    brand: formData.get("brand"),
    tagline: formData.get("tagline"),
    description: formData.get("description"),
    launchAt: formData.get("launchAt"),
    colours: formData.get("colours"),
    isActive: formData.get("isActive") === "on",
    showBanner: formData.get("showBanner") === "on",
    showStrip: formData.get("showStrip") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const current = id ? await prisma.upcomingPhone.findUnique({ where: { id }, include: { images: true } }) : null;
  if (id && !current) return { error: "This phone was deleted." };
  if (current?.launchedAt) return { error: "This phone has already launched. Edit it in Products." };

  let photos: z.infer<typeof photosSchema>;
  try {
    photos = photosSchema.parse(JSON.parse(String(formData.get("photos") || "[]")));
  } catch {
    return { error: "The photos couldn't be read. Reload the page and try again." };
  }
  const files = formData.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.some((f) => !f.type.startsWith("image/"))) return { error: "Photos must be image files." };

  let urls: string[];
  try {
    urls = await Promise.all(files.map((f) => uploadProductImage(f)));
  } catch (err) {
    return { error: "Failed to save the photos: " + (err instanceof Error ? err.message : "Upload error") };
  }

  const { colours, ...fields } = parsed.data;
  const saved = new Map(current?.images.map((i) => [i.id, i.url]));
  const images = photos.flatMap((p) => {
    const url = p.id ? saved.get(p.id) : p.file !== undefined ? urls[p.file] : undefined;
    return url ? [{ url, colour: colours.includes(p.colour) ? p.colour : "" }] : [];
  });

  const data = {
    ...fields,
    colours: JSON.stringify(colours),
    specs: JSON.stringify(specsFromLines(String(formData.get("specs") || ""))),
    // The address stays the same after a rename: it has been shared by then.
    slug: current?.slug ?? (await freeSlug(fields.name)),
    images: { create: images.map((image, position) => ({ ...image, position })) },
  };

  if (id) {
    await prisma.$transaction([
      prisma.upcomingPhoneImage.deleteMany({ where: { phoneId: id } }),
      prisma.upcomingPhone.update({ where: { id }, data }),
    ]);
  } else {
    await prisma.upcomingPhone.create({ data });
  }
  await deleteUnusedImages([...saved.values()]);
  refresh();
  redirect("/admin/coming-soon");
}

const SWITCHES = ["isActive", "showBanner", "showStrip"] as const;

/** Turn the page, the home banner or the bottom strip on or off from the list. */
export async function toggleUpcoming(formData: FormData) {
  await requireAdminSession();
  const field = SWITCHES.find((s) => s === formData.get("field"));
  if (!field) return;
  await prisma.upcomingPhone.update({
    where: { id: String(formData.get("id") || "") },
    data: { [field]: formData.get("value") === "true" },
  });
  refresh();
}

export async function deleteUpcoming(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id") || "");
  const images = await prisma.upcomingPhoneImage.findMany({ where: { phoneId: id }, select: { url: true } });
  await prisma.upcomingPhone.delete({ where: { id } }).catch(() => {});
  await deleteUnusedImages(images.map((i) => i.url));
  refresh();
  redirect("/admin/coming-soon");
}

/**
 * The price is out: turn the phone into normal products, one per colour and
 * size like the rest of the catalogue (tied together by the "Model" spec). The
 * first one takes over the phone's address, so links already shared keep working.
 */
export async function launchUpcoming(id: string, formData: FormData): Promise<{ error?: string } | void> {
  await requireAdminSession();

  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("sizes") || "[]"));
  } catch {
    raw = null;
  }
  const parsed = launchSizesSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  // Cheapest first, so the shared address opens on the "from" price.
  const sizes = [...parsed.data].sort((a, b) => a.price - b.price);

  const phone = await prisma.upcomingPhone.findUnique({
    where: { id },
    include: { images: { orderBy: { position: "asc" } } },
  });
  if (!phone) return { error: "This phone was deleted." };
  if (phone.launchedAt) return { error: "This phone has already launched." };

  const category = await prisma.category.findUnique({ where: { slug: "phones" } });
  if (!category) return { error: "The “Phones” category is missing. Add it in Categories first." };

  const colours = parseColours(phone.colours);
  const taken = new Set<string>();
  const products = [];
  for (const size of sizes) {
    for (const colour of colours.length ? colours : [""]) {
      const memory = [size.ram, size.storage].filter(Boolean).join(" + ");
      const name = [phone.name, memory, colour].filter(Boolean).join(" ");
      const slug = await freeSlug(taken.size === 0 ? phone.slug : name, taken, phone.id);
      taken.add(slug);

      const own = phone.images.filter((i) => i.colour === colour && colour !== "");
      const shared = phone.images.filter((i) => i.colour === "");
      const photos = own.length + shared.length > 0 ? [...own, ...shared] : phone.images;
      products.push({
        id: newId(),
        name,
        slug,
        brand: phone.brand,
        description: phone.description || phone.tagline || `${phone.name}, now at Amrit Mobiles.`,
        price: size.price,
        mrp: size.mrp ?? null,
        stock: size.stock,
        categoryId: category.id,
        specs: JSON.stringify({
          ...parseSpecs(phone.specs),
          Model: phone.name,
          ...(colour && { Colour: colour }),
          ...(size.ram && { RAM: size.ram }),
          ...(size.storage && { Storage: size.storage }),
        }),
        images: { create: photos.map((p, position) => ({ url: p.url, position })) },
      });
    }
  }

  try {
    await prisma.$transaction([
      // Only one of two simultaneous clicks gets past this line.
      prisma.upcomingPhone.update({
        where: { id, launchedAt: null },
        data: { launchedAt: new Date(), productSlug: products[0].slug },
      }),
      ...products.map((data) => prisma.product.create({ data })),
    ]);
  } catch (err) {
    console.error("Launching an upcoming phone failed.", err);
    return { error: "The phone couldn't be launched, and nothing was changed. Try again." };
  }
  refresh();
  redirect("/admin/coming-soon?launched=1");
}
