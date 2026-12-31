"use client";

import { useState, useTransition, type FormEvent } from "react";
import { saveContacts, type SettingsState } from "@/app/admin/(protected)/settings/actions";
import { ConfirmSubmitButton } from "./ConfirmSubmitButton";
import { Card, Field, Notice, btn, input } from "./ui";

type BranchRow = { slug: string; name: string; area: string; phone: string; whatsapp: string };

export function ContactsForm({ helpline, branches }: { helpline: string; branches: BranchRow[] }) {
  const [state, setState] = useState<SettingsState>({ status: "idle" });
  const [saving, startSaving] = useTransition();

  // onSubmit rather than <form action>: an action resets the fields, which
  // would wipe the typed numbers when one of them has a mistake.
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startSaving(async () => {
      try {
        setState(await saveContacts(state, formData));
      } catch {
        setState({ status: "error", message: "The numbers couldn't be saved. Check your connection and try again." });
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <Card title="Helpline">
        <Field label="Helpline number" hint="The “Call” and “Helpline” buttons across the website.">
          <input name="helpline" type="tel" required defaultValue={helpline} className={`${input} max-w-xs`} />
        </Field>
      </Card>

      <Card title="Branches">
        <p className="mb-4 text-sm text-ink-3">
          10-digit numbers. Chats and orders for a branch go to its WhatsApp number. Leave a number blank to hide that button for the branch.
        </p>
        <ul className="divide-y divide-line">
          {branches.map((b) => (
            <li key={b.slug} className="grid gap-3 py-4 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1.2fr)_1fr_1fr] sm:items-center">
              <p>
                <span className="block font-bold text-ink">{b.name}</span>
                <span className="block text-xs text-ink-3">{b.area}</span>
              </p>
              <Field label="Call">
                <input name={`phone-${b.slug}`} type="tel" aria-label={`Call number of ${b.name}`} defaultValue={b.phone} className={input} />
              </Field>
              <Field label="WhatsApp">
                <input name={`whatsapp-${b.slug}`} type="tel" aria-label={`WhatsApp number of ${b.name}`} defaultValue={b.whatsapp} className={input} />
              </Field>
            </li>
          ))}
        </ul>
      </Card>

      {state.status === "error" && <Notice tone="error">{state.message}</Notice>}
      {state.status === "saved" && !saving && <Notice tone="success">Saved. The website now shows these numbers.</Notice>}
      <div className="sticky bottom-20 z-10 flex justify-end lg:bottom-4">
        <ConfirmSubmitButton isPending={saving} className={`${btn.primary} px-6 py-3`} pendingLabel="Saving…">
          Save numbers
        </ConfirmSubmitButton>
      </div>
    </form>
  );
}
