import { prisma } from "@/backend/lib/prisma";

/** A photo kept in the database (storage.ts). Its id is never reused, so it can be cached for good. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const image = await prisma.storedImage.findUnique({ where: { id } });
  if (!image) return new Response("Not found", { status: 404 });
  return new Response(image.data, {
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      // An uploaded SVG opened on its own must not run scripts on this site.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
