import ScrollText from "lucide-react/dist/esm/icons/scroll-text.mjs";
import Webhook from "lucide-react/dist/esm/icons/webhook.mjs";
import { useState } from "react";

import { Badge } from "@/components/arc/badge/badge";
import { Button } from "@/components/arc/button/button";
import { CopyButton } from "@/components/arc/copy-button/copy-button";
import { EmptyState } from "@/components/arc/empty-state/empty-state";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { notify } from "@/utils/notify";

import { API_KEYS } from "../data";
import { DemoFrame, Section, Tabs, ui } from "../ui";

import styles from "./pages.module.css";

type Tab = "keys" | "webhooks" | "logs";
type Key = (typeof API_KEYS)[number];

const masked = (key: Key): string => `ns_${key.prefix}_••••${key.last4}`;

export default function Developers() {
  const [tab, setTab] = useState<Tab>("keys");
  const [keys, setKeys] = useState(API_KEYS);
  const [revoking, setRevoking] = useState<Key | null>(null);

  return (
    <DemoFrame
      actions={
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={() => notify.info("Creating keys is not part of the demo.")}
        >
          Create key
        </Button>
      }
      below={
        <Tabs
          label="Developer tools"
          value={tab}
          onValueChange={setTab}
          options={[
            { value: "keys", label: "API keys", count: keys.length },
            { value: "webhooks", label: "Webhooks" },
            { value: "logs", label: "Logs" },
          ]}
        />
      }
    >
      {tab === "keys" ? (
        <Section title="API keys" meta="Keys act with the permissions of the person who made them">
          <div className={styles.tableWrap}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Key</th>
                  <th>Environment</th>
                  <th>Created by</th>
                  <th>Created</th>
                  <th>Last used</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {keys.map((key) => (
                  <tr key={key.last4}>
                    <td>{key.name}</td>
                    <td>
                      <span className={styles.inline}>
                        <code className={styles.code}>{masked(key)}</code>
                        <CopyButton iconOnly variant="plain" value={masked(key)} label={`Copy ${key.name} key`} />
                      </span>
                    </td>
                    <td>
                      <Badge size="sm" tone={key.environment === "Production" ? "success" : "neutral"} dot>
                        {key.environment}
                      </Badge>
                    </td>
                    <td>{key.createdBy}</td>
                    <td>{key.created}</td>
                    <td className={key.lastUsed === "Never" ? ui.muted : undefined}>{key.lastUsed}</td>
                    <td className={ui.end}>
                      <Button type="button" variant="ghost" size="sm" onClick={() => setRevoking(key)}>
                        Revoke
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {keys.length === 0 ? <p className={ui.empty}>No API keys. Create one to call the API.</p> : null}
          </div>
        </Section>
      ) : tab === "webhooks" ? (
        <EmptyState
          icon={<Webhook aria-hidden="true" />}
          title="No webhooks yet"
          description="Send events such as payroll.approved to your own endpoint."
          action={
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => notify.info("Webhooks are not part of the demo.")}
            >
              Add endpoint
            </Button>
          }
        />
      ) : (
        <EmptyState
          icon={<ScrollText aria-hidden="true" />}
          title="No requests in the last hour"
          description="Requests made with your keys show here as they arrive."
        />
      )}

      <ConfirmDialog
        open={revoking !== null}
        title={`Revoke ${revoking?.name ?? ""}?`}
        description="Apps that use this key stop working right away. You can't undo this."
        confirmLabel="Revoke key"
        destructive
        onCancel={() => setRevoking(null)}
        onConfirm={() => {
          if (!revoking) return;
          setKeys((current) => current.filter((key) => key !== revoking));
          notify.success(`${revoking.name} revoked.`);
          setRevoking(null);
        }}
      />
    </DemoFrame>
  );
}
