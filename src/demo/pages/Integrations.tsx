import ChevronRight from "lucide-react/dist/esm/icons/chevron-right.mjs";
import { useState } from "react";

import { Button } from "@/components/arc/button/button";
import { Switch } from "@/components/arc/switch/switch";
import { notify } from "@/utils/notify";

import { INTEGRATIONS, type Integration, type IntegrationCategory } from "../data";
import { DemoFrame, DemoSearch, Tabs, matches, toneColor, ui } from "../ui";

import styles from "./pages.module.css";

type Filter = "all" | "connected" | IntegrationCategory;
type Sync = Integration["sync"];

export default function Integrations() {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [sync, setSync] = useState<Record<string, Sync>>(() =>
    Object.fromEntries(INTEGRATIONS.map((item) => [item.name, item.sync])),
  );
  const connected = INTEGRATIONS.filter((item) => sync[item.name]).length;
  const cards = INTEGRATIONS.filter(
    (item) =>
      (filter === "all" || (filter === "connected" ? Boolean(sync[item.name]) : item.category === filter)) &&
      matches(query, item.name, item.description, item.category),
  );

  return (
    <DemoFrame
      below={
        <>
          <Tabs
            label="Category"
            value={filter}
            onValueChange={setFilter}
            options={[
              { value: "all", label: "All" },
              { value: "connected", label: "Connected", count: connected },
              { value: "Communication", label: "Communication" },
              { value: "Data", label: "Data" },
              { value: "Storage", label: "Storage" },
            ]}
          />
          <DemoSearch label="Search integrations" value={query} onValueChange={setQuery} />
        </>
      }
    >
      <div className={styles.grid}>
        {cards.map((item) => {
          const state = sync[item.name];
          return (
            <article key={item.name} className={styles.integration} data-connected={state ? true : undefined}>
              <div className={styles.integrationHead}>
                <span className={styles.appMark} style={{ background: toneColor(item.tone) }} aria-hidden="true">
                  {item.name[0]}
                </span>
                {state ? (
                  <button
                    type="button"
                    className={styles.appName}
                    onClick={() => notify.info(`${item.name} settings are not part of the demo.`)}
                  >
                    {item.name}
                    <ChevronRight aria-hidden="true" />
                  </button>
                ) : (
                  <span className={styles.appTitle}>{item.name}</span>
                )}
              </div>
              <p className={styles.integrationText}>{item.description}</p>
              <div className={styles.integrationFoot}>
                {state ? (
                  <>
                    <span className={ui.muted}>{state.on ? state.label : "Sync paused"}</span>
                    <Switch
                      aria-label={`Sync ${item.name}`}
                      checked={state.on}
                      onCheckedChange={(on) =>
                        setSync((current) => ({
                          ...current,
                          [item.name]: { label: on ? "Synced just now" : "Sync paused", on },
                        }))
                      }
                    />
                  </>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setSync((current) => ({ ...current, [item.name]: { label: "Synced just now", on: true } }));
                      notify.success(`${item.name} connected.`);
                    }}
                  >
                    Connect
                  </Button>
                )}
              </div>
            </article>
          );
        })}
      </div>
      {cards.length === 0 ? <p className={ui.empty}>No integrations match these filters.</p> : null}
    </DemoFrame>
  );
}
