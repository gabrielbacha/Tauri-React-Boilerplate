import { Component, Suspense, useEffect, useState, type ReactNode } from "react";

import { Alert } from "@/components/arc/alert/alert";
import { Button } from "@/components/arc/button/button";

import styles from "./DeferredSurface.module.css";

class SurfaceBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <Alert tone="danger" title="This view could not load." className={styles.failed}>
        <Button size="sm" variant="secondary" onClick={() => window.location.reload()}>
          Reload workspace
        </Button>
      </Alert>
    ) : (
      this.props.children
    );
  }
}
/** Keep an opened dialog mounted so its close animation and focus restoration finish. */
export default function DeferredSurface({ active = true, children }: { active?: boolean; children: ReactNode }) {
  const [loaded, setLoaded] = useState(active);
  useEffect(() => {
    if (active) setLoaded(true);
  }, [active]);
  if (!active && !loaded) return null;
  return (
    <SurfaceBoundary>
      <Suspense
        fallback={
          <div role="status" className="visually-hidden">
            Loading…
          </div>
        }
      >
        {children}
      </Suspense>
    </SurfaceBoundary>
  );
}
