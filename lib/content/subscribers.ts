import { createHash } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { firebaseEnabled, firestore } from "@/lib/firebase-admin";
import { DATA_DIR } from "./paths";

/**
 * Newsletter subscribers: in Firestore under subscribers/ (one document per address, so signing up
 * twice changes nothing), or in data/subscribers.json until content moves to Firebase.
 * Only the server reads or writes these; see them in the Firebase console.
 *
 * What each person chose is remembered under newsletterChoices/, without their address. The login
 * page's box, which starts ticked, counts only for someone who has no choice there yet: it can't sign
 * up again anyone who said no, or whose address was deleted from subscribers/ at their request.
 */
const FILE = path.join(DATA_DIR, "subscribers.json");

type Source = "footer" | "login";
type Subscriber = { email: string; subscribedAt: string; source?: Source };

// The ids are a hash, since an address can hold characters a document id can't.
const idOf = (address: string) => createHash("sha256").update(address).digest("hex");
const subscriberRef = (address: string) => firestore().collection("subscribers").doc(idOf(address));
const choiceRef = (address: string) => firestore().collection("newsletterChoices").doc(idOf(address));
const choice = (subscribed: boolean) => ({ subscribed, at: new Date().toISOString() });

/** Adds an address its owner asked us to add; `false` when it was already subscribed. */
export async function addSubscriber(email: string, source: Source = "footer"): Promise<boolean> {
  const address = email.trim().toLowerCase();
  const entry: Subscriber = { email: address, subscribedAt: new Date().toISOString(), source };

  if (firebaseEnabled) {
    await choiceRef(address).set(choice(true));
    try {
      await subscriberRef(address).create(entry);
      return true;
    } catch (err) {
      if ((err as { code?: number }).code === 6) return false; // ALREADY_EXISTS
      throw err;
    }
  }

  const list: Subscriber[] = JSON.parse(await fs.readFile(FILE, "utf8").catch(() => "[]"));
  if (list.some((s) => s.email === address)) return false;
  list.push(entry);
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(list, null, 2), "utf8");
  return true;
}

/**
 * The login page's box, for the account that logged in. Unticked takes the address off the list.
 * Ticked adds it, but if its owner only left the box as it was (`chosen` is false), an earlier choice stands.
 * Says whether the address is now subscribed. Learner accounts need Firebase, so there is no file version.
 */
export async function setSubscription(email: string, subscribe: boolean, chosen: boolean): Promise<boolean> {
  const address = email.trim().toLowerCase();
  if (!subscribe) {
    const batch = firestore().batch();
    batch.delete(subscriberRef(address));
    batch.set(choiceRef(address), choice(false));
    await batch.commit();
    return false;
  }
  if (!chosen && (await choiceRef(address).get()).exists) return (await subscriberRef(address).get()).exists;
  await addSubscriber(address, "login");
  return true;
}
