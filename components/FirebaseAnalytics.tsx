"use client";

import { useEffect } from "react";
import { startAnalytics } from "@/lib/analytics";

/** Starts Google Analytics (lib/analytics.ts). */
export default function FirebaseAnalytics() {
  useEffect(() => {
    startAnalytics().catch(() => {});
  }, []);
  return null;
}
