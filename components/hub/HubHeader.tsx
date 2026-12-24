"use client";

import { usePathname } from "next/navigation";
import Header from "@/components/Header";
import { isAdminEmail } from "@/lib/admin-email";
import { HUB_PATH } from "@/lib/content/hub";
import { ABHYAS_PATH } from "@/lib/learner/journal";
import { loginHref } from "./HubBar";
import { useLearner } from "./LearnerProvider";

/** The site header with the Hub's own links, for everyone inside the Hub and in Abhyas. */
export default function HubHeader() {
  const pathname = usePathname();
  const { ready, learner, signOut } = useLearner();
  const onMyLearning = pathname.startsWith(`${HUB_PATH}/my-learning`);
  const onLogin = pathname === `${HUB_PATH}/login`;
  const onAbhyas = pathname.startsWith(ABHYAS_PATH);

  return (
    <Header
      links={[
        { href: HUB_PATH, label: "Natyashastra Hub", current: !onMyLearning && !onLogin && !onAbhyas },
        { href: "/tala-metronome", label: "Metronome Practice" },
        { href: `${HUB_PATH}/my-learning`, label: "My learning", current: onMyLearning },
        { href: ABHYAS_PATH, label: "Abhyas", current: onAbhyas },
      ]}
      cta={ready && !learner && !onLogin ? { href: loginHref(pathname), label: "Log in" } : undefined}
      onSignOut={learner ? () => void signOut() : undefined}
      // Google accounts are verified; the admin checks again on the server.
      showAdmin={isAdminEmail(learner?.email, Boolean(learner?.email))}
    />
  );
}
