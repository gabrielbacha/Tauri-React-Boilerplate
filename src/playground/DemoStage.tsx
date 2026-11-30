import type { ReactElement, ReactNode } from "react";

import { Badge } from "@/components/arc/badge/badge";
import { CopyButton } from "@/components/arc/copy-button/copy-button";

import styles from "./DemoStage.module.css";

interface DemoStageProps {
  /** The registry name, which is also the folder in src/components/arc. */
  id: string;
  title: string;
  description: string;
  controls?: ReactNode;
  fullBleed?: boolean;
  minHeight?: string;
  children: ReactNode;
}

/** One component's live demo: its name, registry id and install command, and the demo itself. */
export function DemoStage({
  id,
  title,
  description,
  controls,
  fullBleed = false,
  minHeight,
  children,
}: DemoStageProps): ReactElement {
  return (
    <section id={id} className={styles.stage} aria-labelledby={`${id}-title`}>
      <header className={styles.header}>
        <div className={styles.text}>
          <div className={styles.titleRow}>
            <h2 id={`${id}-title`}>{title}</h2>
            <Badge tone="neutral" size="sm">
              {id}
            </Badge>
          </div>
          <p>{description}</p>
        </div>
        <div className={styles.controls}>
          {controls}
          <CopyButton value={`pnpm run ui:add ${id}`} label="Copy install command" />
        </div>
      </header>
      <div className={styles.body} data-full-bleed={fullBleed} style={minHeight ? { minHeight } : undefined}>
        {children}
      </div>
    </section>
  );
}
