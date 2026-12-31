import { prisma } from "@/backend/lib/prisma";
import { PageHeader } from "@/admin/components/ui";
import { UpcomingPhoneForm } from "@/admin/components/UpcomingPhoneForm";
import { saveUpcoming } from "../actions";

export default async function NewUpcomingPhonePage() {
  const brands = await prisma.product.findMany({ distinct: ["brand"], orderBy: { brand: "asc" }, select: { brand: true } });
  return (
    <div className="max-w-3xl">
      <PageHeader back={{ href: "/admin/coming-soon", label: "Coming Soon" }} title="Add a coming soon phone" />
      <UpcomingPhoneForm action={saveUpcoming.bind(null, null)} brands={brands.map((b) => b.brand)} submitLabel="Add phone" />
    </div>
  );
}
