import HubHeader from "@/components/hub/HubHeader";
import LearnerProvider from "@/components/hub/LearnerProvider";

/** Abhyas uses the Hub's login, so it shares the Hub's header. */
export default function AbhyasLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <LearnerProvider>
      <HubHeader />
      <main>{children}</main>
    </LearnerProvider>
  );
}
