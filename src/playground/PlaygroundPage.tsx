import { useLocation, useNavigate } from "@tanstack/react-router";
import type { ReactElement } from "react";

import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import DeferredSurface from "@/components/common/DeferredSurface";
import { split, type SplitComponent } from "@/routes/lazy-modules";
import { focusFromScript } from "@/utils/script-focus";

import { PLAYGROUND_CATEGORIES, getItemsByCategory } from "./catalog";
import { PLAYGROUND_LABEL, PLAYGROUND_PATH, validatePlaygroundSearch } from "./playground-route";

import styles from "./PlaygroundPage.module.css";

// One chunk per category, so a category loads only when it is opened or its tab is pointed at.
const DEMOS: Record<string, SplitComponent<object>> = {
  actions: split(() => import("./demos/actions-demos").then((module) => ({ default: module.ActionsDemos }))),
  inputs: split(() => import("./demos/inputs-demos").then((module) => ({ default: module.InputsDemos }))),
  "advanced-inputs": split(() =>
    import("./demos/advanced-inputs-demos").then((module) => ({ default: module.AdvancedInputsDemos })),
  ),
  data: split(() => import("./demos/data-demos").then((module) => ({ default: module.DataDemos }))),
  charts: split(() => import("./demos/charts-demos").then((module) => ({ default: module.ChartsDemos }))),
  disclosure: split(() => import("./demos/disclosure-demos").then((module) => ({ default: module.DisclosureDemos }))),
  feedback: split(() => import("./demos/feedback-demos").then((module) => ({ default: module.FeedbackDemos }))),
};

/** Every free Arc UI component, live, by category: the arc-site playground inside the app. */
export default function PlaygroundPage(): ReactElement {
  const location = useLocation();
  const navigate = useNavigate();
  const { category } = validatePlaygroundSearch(location.search);
  const current = PLAYGROUND_CATEGORIES.find((item) => item.id === category) ?? PLAYGROUND_CATEGORIES[0];
  const items = getItemsByCategory(current.id);
  const Demos = DEMOS[current.id].Component;

  return (
    <div className={styles.page}>
      <h1 className="visually-hidden">{PLAYGROUND_LABEL}</h1>
      <header className={styles.header}>
        <SegmentedControl
          label="Component category"
          options={PLAYGROUND_CATEGORIES.map((item) => ({ value: item.id, label: item.shortLabel }))}
          value={current.id}
          onOptionIntent={(value) => void DEMOS[value]?.load().catch(() => undefined)}
          onValueChange={(value) => void navigate({ to: PLAYGROUND_PATH, search: { category: value } })}
        />
        <p className={styles.description}>
          {current.description} {items.length} components.
        </p>
        <nav className={styles.index} aria-label={`${current.label} components`}>
          {items.map((item) => (
            <button
              key={item.slug}
              type="button"
              className={styles.jump}
              title={item.summary}
              onClick={() => {
                const stage = document.getElementById(item.slug);
                if (!stage) return;
                stage.scrollIntoView({ block: "start" });
                focusFromScript(stage, { preventScroll: true });
              }}
            >
              {item.title}
            </button>
          ))}
        </nav>
      </header>
      <DeferredSurface key={current.id}>
        <Demos />
      </DeferredSurface>
    </div>
  );
}
