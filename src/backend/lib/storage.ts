import "server-only";
import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { prisma } from "@/backend/lib/prisma";

const MEDIA_PATH = "/media/";
const MAX_STORED_BYTES = 3 * 1024 * 1024;

/**
 * Stores an admin-uploaded product image and returns its public URL.
 *
 * With BLOB_READ_WRITE_TOKEN set (a Vercel Blob store attached to the
 * project), uploads go to Vercel Blob. Without it, a Vercel deployment (whose
 * disk is read-only) keeps the photo in the database and serves it at
 * /media/<id>, and local development writes it to public/uploads. Callers
 * don't need to change when the token is added.
 */
export async function uploadProductImage(file: File, folder = "products"): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const filename = `${randomUUID()}.${ext}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import("@vercel/blob");
    const blob = await put(`${folder}/${filename}`, file, { access: "public" });
    return blob.url;
  }

  if (process.env.VERCEL) {
    if (!file.type.startsWith("image/")) throw new Error("this isn't an image file");
    if (file.size > MAX_STORED_BYTES) throw new Error("keep each photo under 3 MB");
    await prisma.storedImage.create({
      data: { id: filename, contentType: file.type, data: new Uint8Array(await file.arrayBuffer()) },
    });
    return MEDIA_PATH + filename;
  }

  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadsDir, { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(uploadsDir, filename), buffer);
  return `/uploads/${filename}`;
}

/**
 * Call after removing photos: deletes the ones kept in the database that
 * nothing uses any more. A launched phone shares its photos with its products.
 */
export async function deleteUnusedImages(urls: string[]) {
  for (const url of new Set(urls.filter((u) => u.startsWith(MEDIA_PATH)))) {
    const used = await Promise.all([
      prisma.productImage.count({ where: { url } }),
      prisma.upcomingPhoneImage.count({ where: { url } }),
      prisma.offer.count({ where: { logoUrl: url } }),
    ]);
    if (used.every((n) => n === 0)) await prisma.storedImage.deleteMany({ where: { id: url.slice(MEDIA_PATH.length) } });
  }
}
