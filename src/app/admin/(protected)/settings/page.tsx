import { PageHeader } from "@/admin/components/ui";
import { ContactsForm } from "@/admin/components/ContactsForm";
import { prisma } from "@/backend/lib/prisma";
import { BRANCHES } from "@/shared/branches";
import { CONTACTS_KEY, parseContacts } from "@/shared/contacts";

const local = (n: string | null) => (n ? n.replace(/^91(?=\d{10}$)/, "") : "");

export default async function AdminSettingsPage() {
  const row = await prisma.siteSetting.findUnique({ where: { key: CONTACTS_KEY } });
  const contacts = parseContacts(row?.value);
  return (
    <div className="max-w-3xl">
      <PageHeader title="Settings" description="Phone numbers shown on the website. Changes show straight away." />
      <ContactsForm
        helpline={local(contacts.helpline)}
        branches={BRANCHES.map((b) => ({
          slug: b.slug,
          name: b.name,
          area: b.area,
          phone: local(contacts.branches[b.slug].phone),
          whatsapp: local(contacts.branches[b.slug].whatsapp),
        }))}
      />
    </div>
  );
}
