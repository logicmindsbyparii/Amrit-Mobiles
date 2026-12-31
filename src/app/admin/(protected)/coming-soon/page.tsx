import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/backend/lib/prisma";
import { ConfirmSubmitButton } from "@/admin/components/ConfirmSubmitButton";
import { EmptyState, Notice, PageHeader, btn } from "@/admin/components/ui";
import { ImageIcon, PlusIcon, TrashIcon } from "@/admin/components/icons";
import { formatDateTime } from "@/admin/lib/format";
import { deleteUpcoming, toggleUpcoming } from "./actions";

export default async function AdminComingSoonPage({ searchParams }: { searchParams: Promise<{ launched?: string }> }) {
  const { launched } = await searchParams;
  const all = await prisma.upcomingPhone.findMany({
    orderBy: { launchAt: "asc" },
    include: { images: { orderBy: { position: "asc" }, take: 1 } },
  });
  const now = new Date();
  const waiting = all.filter((p) => !p.launchedAt);
  const done = all.filter((p) => p.launchedAt).reverse();

  return (
    <div>
      <PageHeader
        title="Coming Soon"
        description="Phones you're announcing before their price. When the price is out, enter it here and the phone becomes a normal product."
        actions={
          <Link href="/admin/coming-soon/new" className={btn.primary}>
            <PlusIcon className="h-4 w-4" />
            Add phone
          </Link>
        }
      />

      {launched && (
        <div className="mb-5">
          <Notice tone="success">Launched. The phone is now in Products and customers can add it to the cart.</Notice>
        </div>
      )}

      {waiting.length === 0 ? (
        <EmptyState title="No phones coming soon">
          Add the next launch with its photos, date and colours. The price isn&apos;t needed yet.
        </EmptyState>
      ) : (
        <ul className="overflow-hidden rounded-2xl border border-line bg-white">
          {waiting.map((p) => (
            <li key={p.id} className="border-b border-line px-4 py-4 last:border-0 sm:px-5">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                <Link href={`/admin/coming-soon/${p.id}/edit`} className="flex min-w-0 flex-1 basis-60 items-center gap-3.5">
                  <Thumb url={p.images[0]?.url} />
                  <span className="min-w-0">
                    <span className="block font-bold text-ink">{p.name}</span>
                    <span className="block text-sm text-ink-3">
                      {p.launchAt > now ? "Launches" : "Launch time was"} {formatDateTime(p.launchAt)}
                    </span>
                  </span>
                </Link>
                <div className="flex items-center gap-1.5">
                  <Link href={`/admin/coming-soon/${p.id}/edit#price`} className={p.launchAt > now ? btn.secondary : btn.primary}>
                    Enter price
                  </Link>
                  <form action={deleteUpcoming}>
                    <input type="hidden" name="id" value={p.id} />
                    <ConfirmSubmitButton
                      aria-label={`Delete ${p.name}`}
                      confirmMessage={`Delete "${p.name}"? This can't be undone.`}
                      className="grid h-9 w-9 place-items-center rounded-full text-ink-4 transition-colors hover:bg-danger/8 hover:text-danger"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </ConfirmSubmitButton>
                  </form>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
                <Switch id={p.id} phone={p.name} field="isActive" on={p.isActive} label="On the website" />
                <Switch id={p.id} phone={p.name} field="showBanner" on={p.showBanner} label="Home banner" disabled={!p.isActive} />
                <Switch id={p.id} phone={p.name} field="showStrip" on={p.showStrip} label="Bottom strip" disabled={!p.isActive} />
              </div>
              {p.launchAt <= now && (
                <p className="mt-3 text-sm font-semibold text-[#8A5A00]">
                  The launch time has passed. Enter the price so customers can buy it.
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      {done.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-[15px] font-bold text-ink">Launched</h2>
          <ul className="overflow-hidden rounded-2xl border border-line bg-white">
            {done.map((p) => (
              <li key={p.id} className="flex items-center gap-3.5 border-b border-line px-4 py-3 last:border-0 sm:px-5">
                <Thumb url={p.images[0]?.url} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-ink">{p.name}</span>
                  <span className="block text-sm text-ink-3">On sale since {formatDateTime(p.launchedAt!)}</span>
                </span>
                <Link href={`/admin/products?q=${encodeURIComponent(p.name)}`} className={btn.ghost}>
                  Open in Products
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Thumb({ url }: { url?: string }) {
  return (
    <span className="relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-paper">
      {url ? <Image src={url} alt="" fill sizes="48px" className="object-contain" /> : <ImageIcon className="h-5 w-5 text-ink-4" />}
    </span>
  );
}

function Switch({ id, phone, field, on, label, disabled }: { id: string; phone: string; field: string; on: boolean; label: string; disabled?: boolean }) {
  return (
    <form action={toggleUpcoming}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="field" value={field} />
      <input type="hidden" name="value" value={String(!on)} />
      <ConfirmSubmitButton
        disabled={disabled}
        aria-pressed={on}
        aria-label={`${label} for ${phone}`}
        className="flex items-center gap-2 py-1 text-sm font-semibold text-ink-2 disabled:opacity-45"
      >
        <span
          aria-hidden
          className={`relative h-6 w-10 rounded-full transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform ${
            on ? "bg-lime-ink after:translate-x-4" : "bg-line"
          }`}
        />
        {label}: {on ? "ON" : "OFF"}
      </ConfirmSubmitButton>
    </form>
  );
}
