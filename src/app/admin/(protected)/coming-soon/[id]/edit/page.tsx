import { notFound, redirect } from "next/navigation";
import { prisma } from "@/backend/lib/prisma";
import { PageHeader } from "@/admin/components/ui";
import { LaunchForm } from "@/admin/components/LaunchForm";
import { UpcomingPhoneForm } from "@/admin/components/UpcomingPhoneForm";
import { istDateTimeInput } from "@/admin/lib/format";
import { parseSpecs } from "@/shared/phone-catalog";
import { parseColours } from "@/shared/upcoming";
import { launchUpcoming, saveUpcoming } from "../../actions";

export default async function EditUpcomingPhonePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [phone, brands] = await Promise.all([
    prisma.upcomingPhone.findUnique({ where: { id }, include: { images: { orderBy: { position: "asc" } } } }),
    prisma.product.findMany({ distinct: ["brand"], orderBy: { brand: "asc" }, select: { brand: true } }),
  ]);
  if (!phone) notFound();
  if (phone.launchedAt) redirect("/admin/coming-soon");
  const colours = parseColours(phone.colours);

  return (
    <div className="max-w-3xl">
      <PageHeader
        back={{ href: "/admin/coming-soon", label: "Coming Soon" }}
        title={phone.name}
        description={
          phone.isActive ? (
            <a href={`/product/${phone.slug}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-lime-ink hover:underline">
              View on the website ↗
            </a>
          ) : (
            "Hidden from the website"
          )
        }
      />
      <LaunchForm action={launchUpcoming.bind(null, id)} name={phone.name} colours={colours} early={phone.launchAt > new Date()} />
      <UpcomingPhoneForm
        action={saveUpcoming.bind(null, id)}
        brands={brands.map((b) => b.brand)}
        submitLabel="Save changes"
        phone={{
          name: phone.name,
          brand: phone.brand,
          tagline: phone.tagline,
          description: phone.description,
          launchAt: istDateTimeInput(phone.launchAt),
          colours,
          specs: Object.entries(parseSpecs(phone.specs))
            .map(([k, v]) => `${k}: ${v}`)
            .join("\n"),
          isActive: phone.isActive,
          showBanner: phone.showBanner,
          showStrip: phone.showStrip,
          images: phone.images.map((i) => ({ id: i.id, url: i.url, colour: i.colour })),
        }}
      />
    </div>
  );
}
