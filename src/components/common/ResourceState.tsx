import { Alert } from "@/components/arc/alert/alert";
import { Button } from "@/components/arc/button/button";

import styles from "./ResourceState.module.css";

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" className={styles.loading}>
      <span className={styles.pulse} aria-hidden="true" /> {label}
    </div>
  );
}

export function RecoverableError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Alert tone="danger" title={message} className={styles.error}>
      <Button size="sm" variant="secondary" onClick={onRetry}>
        Retry
      </Button>
    </Alert>
  );
}
