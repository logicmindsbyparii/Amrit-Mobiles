"use client";

import { useRef, useState, type FormEvent } from "react";
import { unstable_rethrow } from "next/navigation";
import { shrinkPhoto } from "@/admin/lib/shrink-photo";
import { ConfirmSubmitButton } from "./ConfirmSubmitButton";
import { PlusIcon } from "./icons";
import { Card, Field, Notice, btn, input } from "./ui";

type Photo = { key: string; id?: string; file?: File; url: string; colour: string };

export type UpcomingDefaults = {
  name: string;
  brand: string;
  tagline: string;
  description: string;
  /** datetime-local value, Indian time. */
  launchAt: string;
  colours: string[];
  specs: string;
  isActive: boolean;
  showBanner: boolean;
  showStrip: boolean;
  images: { id: string; url: string; colour: string }[];
};

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

/** Add or edit a phone that has no price yet. */
export function UpcomingPhoneForm({
  action,
  brands,
  submitLabel,
  phone,
}: {
  action: (formData: FormData) => Promise<{ error?: string } | void>;
  brands: string[];
  submitLabel: string;
  phone?: UpcomingDefaults;
}) {
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [colours, setColours] = useState(phone?.colours.join(", ") ?? "");
  const [photos, setPhotos] = useState<Photo[]>(() => phone?.images.map((i) => ({ ...i, key: i.id })) ?? []);
  const fileInput = useRef<HTMLInputElement>(null);
  const colourList = [...new Set(colours.split(",").map((c) => c.trim()).filter(Boolean))];

  function fail(message: string) {
    setError(message);
    setSaving(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function addFiles(files: File[]) {
    setError(null);
    const results = await Promise.allSettled(files.map(shrinkPhoto));
    const added = results.flatMap((r) =>
      r.status === "fulfilled" ? [{ key: crypto.randomUUID(), file: r.value, url: URL.createObjectURL(r.value), colour: "" }] : [],
    );
    setPhotos((prev) => [...prev, ...added]);
    if (added.length < files.length) fail(`${files.length - added.length} file(s) couldn't be opened as photos. Use JPG, PNG or WebP.`);
  }

  const update = (key: string, colour: string) => setPhotos((prev) => prev.map((p) => (p.key === key ? { ...p, colour } : p)));
  const remove = (key: string) => setPhotos((prev) => prev.filter((p) => p.key !== key));
  const makeCover = (key: string) => setPhotos((prev) => [...prev.filter((p) => p.key === key), ...prev.filter((p) => p.key !== key)]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;
    setError(null);
    const formData = new FormData(e.currentTarget);
    const files = photos.flatMap((p) => (p.file ? [p.file] : []));
    if (files.reduce((n, f) => n + f.size, 0) > MAX_UPLOAD_BYTES) {
      return fail("That's too many new photos for one save. Save with fewer, then add the rest.");
    }
    formData.set("photos", JSON.stringify(photos.map((p) => ({ id: p.id, file: p.file && files.indexOf(p.file), colour: p.colour }))));
    files.forEach((f) => formData.append("images", f));

    setSaving(true);
    try {
      const res = await action(formData);
      if (res?.error) fail(res.error);
    } catch (err) {
      unstable_rethrow(err); // the redirect after a successful save
      fail("The phone couldn't be saved. Check your connection and try again.");
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}

      <Card title="The phone">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name">
            <input name="name" required maxLength={80} defaultValue={phone?.name} placeholder="e.g. vivo V80 FE" className={input} />
          </Field>
          <Field label="Brand">
            <input name="brand" required list="upcoming-brands" defaultValue={phone?.brand} placeholder="e.g. Vivo" className={input} />
            <datalist id="upcoming-brands">
              {brands.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </Field>
          <Field label="Launch date and time" hint="Indian time. The countdown runs to this moment.">
            <input name="launchAt" type="datetime-local" required defaultValue={phone?.launchAt} className={input} />
          </Field>
          <Field label="Colours" hint="Separate with commas.">
            <input name="colours" value={colours} onChange={(e) => setColours(e.target.value)} placeholder="e.g. Ocean Blue, Black" className={input} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Short line (optional)">
              <input name="tagline" maxLength={120} defaultValue={phone?.tagline} placeholder="One line shown under the name" className={input} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Description (optional)">
              <textarea name="description" rows={3} defaultValue={phone?.description} className={input} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Specs" hint="One per line, like Battery: 6500 mAh. Leave out RAM and storage: you add those with the price.">
              <textarea
                name="specs"
                rows={5}
                defaultValue={phone?.specs}
                placeholder={"Display: 6.7-inch AMOLED\nBattery: 6500 mAh"}
                className={`${input} font-mono text-[13px]`}
              />
            </Field>
          </div>
        </div>
      </Card>

      <Card
        title="Photos"
        action={
          <button type="button" onClick={() => fileInput.current?.click()} className={btn.secondary}>
            <PlusIcon className="h-4 w-4" />
            Add photos
          </button>
        }
      >
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            void addFiles(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        {photos.length === 0 ? (
          <p className="text-sm text-ink-3">No photos yet. The first photo is the cover shown in the banner and the strip.</p>
        ) : (
          <>
            <p className="mb-3 text-sm text-ink-3">
              The first photo is the cover. If a photo shows one colour, choose it, and that colour gets the photo after launch.
            </p>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {photos.map((p, i) => (
                <li key={p.key} className={`overflow-hidden rounded-xl border bg-white ${i === 0 ? "border-lime-ink" : "border-line"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt={`Photo ${i + 1}`} className="aspect-square w-full bg-paper object-contain" />
                  <div className="space-y-2 p-2">
                    <select aria-label={`Colour in photo ${i + 1}`} value={colourList.includes(p.colour) ? p.colour : ""} onChange={(e) => update(p.key, e.target.value)} className={`${input} px-2 py-1.5`}>
                      <option value="">All colours</option>
                      {colourList.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                    <div className="flex justify-between text-xs font-semibold">
                      {i === 0 ? (
                        <span className="py-1 text-lime-ink">Cover</span>
                      ) : (
                        <button type="button" onClick={() => makeCover(p.key)} className="py-1 text-ink-2 hover:underline">
                          Make cover
                        </button>
                      )}
                      <button type="button" onClick={() => remove(p.key)} className="py-1 text-danger hover:underline">
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <Card title="Where it shows">
        <div className="space-y-3">
          <Check name="isActive" label="On the website" hint="Its own page, with the countdown and “Notify me on WhatsApp”." on={phone?.isActive ?? true} />
          <Check name="showBanner" label="Home banner" hint="The large banner on the home page." on={phone?.showBanner ?? true} />
          <Check name="showStrip" label="Bottom strip" hint="“Launching soon” along the bottom of every page." on={phone?.showStrip ?? true} />
        </div>
      </Card>

      <div className="sticky bottom-20 z-10 flex justify-end lg:bottom-4">
        <ConfirmSubmitButton isPending={saving} className={`${btn.primary} px-6 py-3`} pendingLabel="Saving…">
          {submitLabel}
        </ConfirmSubmitButton>
      </div>
    </form>
  );
}

function Check({ name, label, hint, on }: { name: string; label: string; hint: string; on: boolean }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" name={name} defaultChecked={on} className="mt-0.5 h-4.5 w-4.5 accent-lime-ink" />
      <span>
        <span className="block text-sm font-semibold text-ink">{label}</span>
        <span className="block text-xs text-ink-3">{hint}</span>
      </span>
    </label>
  );
}
