import { auth } from "@/lib/firebase";
import type { Entry, EntryInput } from "./journal";

/** Calls the Abhyas API as the logged-in learner. */
async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const user = auth.currentUser;
  if (!user) throw new Error("Please log in.");
  const res = await fetch(`/api/abhyas${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${await user.getIdToken()}` },
  });
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(body.error ?? "Something went wrong. Please try again.");
  return body;
}

export const abhyas = {
  list: async () => (await call<{ entries: Entry[] }>("")).entries,
  add: async (e: EntryInput) => (await call<{ entry: Entry }>("", { method: "POST", body: JSON.stringify(e) })).entry,
  save: async (id: string, e: EntryInput) => (await call<{ entry: Entry }>(`/${id}`, { method: "PUT", body: JSON.stringify(e) })).entry,
  remove: async (id: string) => void (await call(`/${id}`, { method: "DELETE" })),
};

