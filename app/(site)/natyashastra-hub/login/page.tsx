import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import AuthPanel from "@/components/hub/AuthPanel";
import RasaLotus from "@/components/hub/RasaLotus";
import { Mandala, Toran } from "@/components/ui";

export const metadata: Metadata = {
  title: "Log in — Natyashastra Hub",
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  return (
    <section className="hero-section auth-page">
      <Toran />
      <div className="auth-shell">
        <div className="auth-aside">
          <Mandala style={{ left: "50%", top: "50%", width: 760, height: 760, margin: "-400px 0 0 -380px" }} />
          <h1>Can you make this face?</h1>
          <RasaLotus />
          <Link href="/natyashastra-hub" className="auth-aside__back">
            ← Back to the library
          </Link>
        </div>
        <Suspense>
          <AuthPanel />
        </Suspense>
      </div>
    </section>
  );
}
