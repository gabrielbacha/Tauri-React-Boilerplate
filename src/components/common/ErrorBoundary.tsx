import { Component, type ErrorInfo, type ReactNode } from "react";

import { Button } from "@/components/arc/button/button";

import styles from "./ErrorBoundary.module.css";

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  public state: State = { error: null };

  public static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("Renderer error", error, info);
    // The window is hidden until the first page draws; show the recovery screen now instead of after the fallback.
    window.desktop?.window.reveal().catch(() => undefined);
  }

  public render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className={styles.page}>
        <section className={styles.card}>
          <p className={styles.eyebrow}>Interface error</p>
          <h1>The interface stopped working.</h1>
          <p className={styles.text}>
            Reload the interface to recover. Unsaved edits may be lost. Exported files are unaffected.
          </p>
          {import.meta.env.DEV ? <pre className={styles.detail}>{this.state.error.message}</pre> : null}
          <div className={styles.actions}>
            <Button size="sm" onClick={() => window.location.reload()}>
              Reload workspace
            </Button>
            <Button size="sm" variant="secondary" onClick={() => this.setState({ error: null })}>
              Try again
            </Button>
          </div>
        </section>
      </main>
    );
  }
}
