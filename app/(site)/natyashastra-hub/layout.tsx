import HubHeader from "@/components/hub/HubHeader";
import LearnerProvider from "@/components/hub/LearnerProvider";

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
