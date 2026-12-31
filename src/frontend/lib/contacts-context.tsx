"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { DEFAULT_CONTACTS, contactDetails, type Contacts } from "@/shared/contacts";

const ContactsContext = createContext(contactDetails(DEFAULT_CONTACTS));

/** Mounted once in the root layout with the numbers saved at /admin/settings. */
export function ContactsProvider({ contacts, children }: { contacts: Contacts; children: ReactNode }) {
  const value = useMemo(() => contactDetails(contacts), [contacts]);
  return <ContactsContext.Provider value={value}>{children}</ContactsContext.Provider>;
}

/** The current helpline, and the branches with their call and WhatsApp numbers. */
export const useContacts = () => useContext(ContactsContext);
