import { useState } from "react";

import { Avatar } from "@/components/arc/avatar/avatar";
import { Button } from "@/components/arc/button/button";
import { CopyButton } from "@/components/arc/copy-button/copy-button";
import { InlineEdit } from "@/components/arc/inline-edit/inline-edit";
import { Select } from "@/components/arc/select/select";
import { Switch } from "@/components/arc/switch/switch";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { notify } from "@/utils/notify";

import { ACCOUNT } from "../data";
import { DemoFrame, Section, SettingRow, Tabs, ui } from "../ui";

import styles from "./pages.module.css";

type Tab = "general" | "profile" | "preferences" | "notifications";

const TIME_ZONES = [
  { value: "Europe/London", label: "London (GMT)" },
  { value: "Europe/Berlin", label: "Berlin (CET)" },
  { value: "America/New_York", label: "New York (EST)" },
  { value: "America/Los_Angeles", label: "Los Angeles (PST)" },
  { value: "Asia/Dubai", label: "Dubai (GST)" },
];

const NOTIFICATIONS: [string, string, boolean][] = [
  ["Failed payments", "When a customer's card is declined", true],
  ["New customers", "When a trial becomes a paying customer", true],
  ["Project reviews", "When you're asked to review a project", true],
  ["Weekly summary", "Revenue and activity every Monday", false],
];

const required = (label: string) => (next: string) => (next.trim() ? null : `${label} can't be empty.`);

export default function Settings() {
  const [tab, setTab] = useState<Tab>("general");
  const [workspace, setWorkspace] = useState(ACCOUNT.workspace);
  const [name, setName] = useState(ACCOUNT.name);
  const [timeZone, setTimeZone] = useState("Europe/London");
  const [deleting, setDeleting] = useState(false);
  const address = `${workspace.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.northstar.app`;

  return (
    <DemoFrame
      className={ui.narrow}
      below={
        <Tabs
          label="Settings"
          value={tab}
          onValueChange={setTab}
          options={[
            { value: "general", label: "General" },
            { value: "profile", label: "Profile" },
            { value: "preferences", label: "Preferences" },
            { value: "notifications", label: "Notifications" },
          ]}
        />
      }
    >
      {tab === "general" ? (
        <>
          <Section title="Workspace">
            <div className={ui.settings}>
              <SettingRow label="Name" hint="Shown in the sidebar and on invoices">
                <InlineEdit
                  label="Workspace name"
                  value={workspace}
                  validate={required("The name")}
                  onSave={(next) => {
                    setWorkspace(next.trim());
                    notify.success("Workspace renamed.");
                  }}
                />
              </SettingRow>
              <SettingRow label="Address" hint="People sign in here">
                <code className={styles.code}>{address}</code>
                <CopyButton value={`https://${address}`} label="Copy address" iconOnly variant="plain" />
              </SettingRow>
              <SettingRow label="Time zone" hint="Rotas and reports use this time">
                <Select
                  className={styles.select}
                  label="Time zone"
                  options={TIME_ZONES}
                  value={timeZone}
                  onValueChange={setTimeZone}
                />
              </SettingRow>
            </div>
          </Section>

          <Section title="Danger zone">
            <div className={[ui.settings, styles.danger].join(" ")}>
              <SettingRow
                label="Delete workspace"
                hint="Removes every customer, project and person. You can't undo this."
              >
                <Button type="button" variant="danger" size="sm" onClick={() => setDeleting(true)}>
                  Delete workspace
                </Button>
              </SettingRow>
            </div>
          </Section>
        </>
      ) : tab === "profile" ? (
        <Section title="Profile">
          <div className={ui.settings}>
            <SettingRow label="Photo">
              <Avatar name={name} size="lg" />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => notify.info("Photos are not part of the demo.")}
              >
                Change
              </Button>
            </SettingRow>
            <SettingRow label="Name">
              <InlineEdit
                label="Your name"
                value={name}
                validate={required("Your name")}
                onSave={(next) => {
                  setName(next.trim());
                  notify.success("Name saved.");
                }}
              />
            </SettingRow>
            <SettingRow label="Email" hint="Used to sign in">
              {ACCOUNT.email}
            </SettingRow>
          </div>
        </Section>
      ) : tab === "preferences" ? (
        <Section title="Preferences">
          <div className={ui.settings}>
            <SettingRow label="Start the week on Monday" hint="For rotas and weekly reports">
              <Switch aria-label="Start the week on Monday" defaultChecked />
            </SettingRow>
            <SettingRow label="24-hour time" hint="Shifts show 14:00 instead of 2:00 PM">
              <Switch aria-label="24-hour time" />
            </SettingRow>
            <SettingRow label="Compact tables" hint="Fit more rows on screen">
              <Switch aria-label="Compact tables" />
            </SettingRow>
          </div>
        </Section>
      ) : (
        <Section title="Email notifications">
          <div className={ui.settings}>
            {NOTIFICATIONS.map(([label, hint, on]) => (
              <SettingRow key={label} label={label} hint={hint}>
                <Switch aria-label={label} defaultChecked={on} />
              </SettingRow>
            ))}
          </div>
        </Section>
      )}

      <ConfirmDialog
        open={deleting}
        title={`Delete ${workspace}?`}
        description="Every customer, project and person in this workspace is removed for good."
        confirmLabel="Delete workspace"
        destructive
        onCancel={() => setDeleting(false)}
        onConfirm={() => {
          setDeleting(false);
          notify.info("Deleting is not part of the demo.");
        }}
      />
    </DemoFrame>
  );
}
