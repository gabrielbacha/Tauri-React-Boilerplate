import { EmptyState } from "@/components/arc/empty-state/empty-state";
import { useDesktop } from "@/context/DesktopContext";

import styles from "./StarterPage.module.css";

export default function StarterPage() {
  const { appInfo } = useDesktop();
  return (
    <section className={styles.page} aria-label="Application workspace">
      <EmptyState title={appInfo?.name ?? "Workspace"} description="Your workspace is ready." />
    </section>
  );
}
