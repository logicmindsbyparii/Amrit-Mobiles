"use client";

import { useState, type FormEvent } from "react";
import { unstable_rethrow } from "next/navigation";
import { ConfirmSubmitButton } from "./ConfirmSubmitButton";
import { PlusIcon } from "./icons";
import { Card, Field, Notice, btn, input } from "./ui";

type Size = { key: number; ram: string; storage: string; price: string; mrp: string; stock: string };
const blank = (key: number): Size => ({ key, ram: "", storage: "", price: "", mrp: "", stock: "" });
const digits = (v: string) => v.replace(/\D/g, "");

/** The price is out: enter it per size, and the phone becomes a normal product. */
export function LaunchForm({
  action,
  name,
  colours,
  early,
}: {
  action: (formData: FormData) => Promise<{ error?: string } | void>;
  name: string;
  colours: string[];
  /** The launch time hasn't come yet. */
  early: boolean;
}) {
  const [sizes, setSizes] = useState<Size[]>([blank(0)]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = (key: number, patch: Partial<Size>) => setSizes((prev) => prev.map((s) => (s.key === key ? { ...s, ...patch } : s)));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;
    const warning = early ? "The launch time hasn't come yet. " : "";
    if (!window.confirm(`${warning}Put ${name} on sale now with this price?`)) return;
    setError(null);
    setSaving(true);
    const formData = new FormData();
    formData.set("sizes", JSON.stringify(sizes));
    try {
      const res = await action(formData);
      if (res?.error) {
        setError(res.error);
        setSaving(false);
      }
    } catch (err) {
      unstable_rethrow(err); // the redirect after launching
      setError("The phone couldn't be launched. Check your connection and try again.");
      setSaving(false);
    }
  }

  return (
    <form id="price" onSubmit={submit} className="mb-5 scroll-mt-24">
      <Card title="Enter the price and launch">
        <p className="mb-4 text-sm text-ink-3">
          Do this when the price is out. The phone moves to Products with Add to cart, at the same web address.
          {colours.length > 1 && ` It's created in all ${colours.length} colours; you can change each one's stock in Products.`}
        </p>
        {error && (
          <div className="mb-4">
            <Notice tone="error">{error}</Notice>
          </div>
        )}
        <div className="space-y-4">
          {sizes.map((s) => (
            <div key={s.key} className="grid grid-cols-2 items-end gap-3 border-b border-line pb-4 sm:grid-cols-5">
              <Field label="RAM">
                <input value={s.ram} onChange={(e) => set(s.key, { ram: e.target.value })} placeholder="8GB" className={input} />
              </Field>
              <Field label="Storage">
                <input value={s.storage} onChange={(e) => set(s.key, { storage: e.target.value })} placeholder="256GB" className={input} />
              </Field>
              <Field label="Price (₹)">
                <input value={s.price} onChange={(e) => set(s.key, { price: digits(e.target.value) })} inputMode="numeric" required className={input} />
              </Field>
              <Field label="MRP (₹)">
                <input value={s.mrp} onChange={(e) => set(s.key, { mrp: digits(e.target.value) })} inputMode="numeric" placeholder="Optional" className={input} />
              </Field>
              <Field label={colours.length > 1 ? "Stock per colour" : "Stock"}>
                <input value={s.stock} onChange={(e) => set(s.key, { stock: digits(e.target.value) })} inputMode="numeric" required className={input} />
              </Field>
              {sizes.length > 1 && (
                <button
                  type="button"
                  onClick={() => setSizes((prev) => prev.filter((x) => x.key !== s.key))}
                  className="justify-self-start py-1 text-xs font-semibold text-danger hover:underline"
                >
                  Remove this size
                </button>
              )}
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap justify-between gap-3">
          <button type="button" onClick={() => setSizes((prev) => [...prev, blank(Math.max(...prev.map((s) => s.key)) + 1)])} className={btn.secondary}>
            <PlusIcon className="h-4 w-4" />
            Add another size
          </button>
          <ConfirmSubmitButton isPending={saving} className={btn.primary} pendingLabel="Launching…">
            Launch now
          </ConfirmSubmitButton>
        </div>
      </Card>
    </form>
  );
}
