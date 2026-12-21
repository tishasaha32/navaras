import HubHeader from "@/components/hub/HubHeader";
import LearnerProvider from "@/components/hub/LearnerProvider";

/** Hub pages are cached and rebuilt at most once a minute; publishing in the admin refreshes them at once. */
export const revalidate = 60;

export default function HubLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <LearnerProvider>
      <HubHeader />
      <main>
        {children}
      </main>
    </LearnerProvider>
  );
}
