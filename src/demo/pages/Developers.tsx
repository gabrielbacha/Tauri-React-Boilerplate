import Plus from "lucide-react/dist/esm/icons/plus.mjs";
import ScrollText from "lucide-react/dist/esm/icons/scroll-text.mjs";
import Webhook from "lucide-react/dist/esm/icons/webhook.mjs";
import { useState } from "react";

import { Avatar } from "@/components/arc/avatar/avatar";
import { Button } from "@/components/arc/button/button";
import { EmptyState } from "@/components/arc/empty-state/empty-state";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { notify } from "@/utils/notify";

import { API_KEYS } from "../data";
import { DemoFrame, Tabs, ui } from "../ui";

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
          <Plus aria-hidden="true" />
          <span className={ui.hideNarrow}>Create key</span>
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
        <div className={ui.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th style={{ width: "24%" }}>Name</th>
                <th style={{ width: "26%" }}>Key</th>
                <th data-hide="sm">Environment</th>
                <th data-hide="md">Created by</th>
                <th data-hide="sm">Last used</th>
                <th aria-label="Actions" className={ui.end} style={{ width: 96 }} />
              </tr>
            </thead>
            <tbody>
              {keys.map((key) => (
                <tr key={key.last4}>
                  <td>
                    <div className={ui.primaryCell}>
                      {key.name}
                      <div className={ui.mobileLine}>
                        <span>{key.environment}</span>
                        <span aria-hidden="true">·</span>
                        <span>{key.lastUsed === "Never" ? "Never used" : `Used ${key.lastUsed}`}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <code className={styles.token}>{masked(key)}</code>
                  </td>
                  <td data-hide="sm">
                    <span className={styles.env} data-env={key.environment === "Production" ? "production" : undefined}>
                      {key.environment}
                    </span>
                  </td>
                  <td data-hide="md">
                    <span className={ui.person}>
                      <Avatar name={key.createdBy} size="sm" />
                      <span className={styles.memberText}>
                        <span>{key.createdBy}</span>
                        <span className={styles.memberEmail}>{key.created}</span>
                      </span>
                    </span>
                  </td>
                  <td data-hide="sm" className={key.lastUsed === "Never" ? ui.muted : undefined}>
                    {key.lastUsed}
                  </td>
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
