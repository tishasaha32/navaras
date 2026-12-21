import { HUB_PATH } from "@/lib/content/hub";

export const loginHref = (next: string) => `${HUB_PATH}/login?next=${encodeURIComponent(next)}`;
