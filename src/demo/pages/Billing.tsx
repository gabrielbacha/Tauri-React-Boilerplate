import CreditCard from "lucide-react/dist/esm/icons/credit-card.mjs";
import Download from "lucide-react/dist/esm/icons/download.mjs";
import { useState } from "react";

import { Badge } from "@/components/arc/badge/badge";
import { Button } from "@/components/arc/button/button";
import { UsageMeter } from "@/components/arc/usage-meter/usage-meter";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { IconButton } from "@/components/common/IconButton";
import { notify } from "@/utils/notify";

import { ACCOUNT, API_USE, PLAN, SEAT_USE } from "../data";
import { DemoFrame, Section, SettingRow, Tabs, money, ui } from "../ui";

import styles from "./pages.module.css";

type Tab = "overview" | "invoices";

const INVOICES = ["Nov", "Oct", "Sep", "Aug", "Jul", "Jun"].map((month, index) => ({
  id: `NS-2026-${1190 - index * 7}`,
  date: `${month} 14, 2026`,
  amount: PLAN.price + (12 - Math.min(index, 4)) * PLAN.seatPrice,
}));

export default function Billing() {
  const [tab, setTab] = useState<Tab>("overview");
  const [cancelling, setCancelling] = useState(false);

  return (
    <DemoFrame
      className={ui.narrow}
      below={
        <Tabs
          label="Billing"
          value={tab}
          onValueChange={setTab}
          options={[
            { value: "overview", label: "Overview" },
            { value: "invoices", label: "Invoices", count: INVOICES.length },
          ]}
        />
      }
    >
      {tab === "overview" ? (
        <>
          <div className={styles.plan}>
            <span className={ui.cellText}>
              <span className={styles.inline}>
                <span className={styles.planName}>{PLAN.name} plan</span>
                <Badge size="sm" tone="success">
                  Active
                </Badge>
              </span>
              <span className={ui.muted}>
                {money(PLAN.price)} a month plus {money(PLAN.seatPrice)} a seat · Renews {PLAN.renews}
              </span>
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => notify.info("Plans are not part of the demo.")}
            >
              Change plan
            </Button>
          </div>

          <Section title="Usage" meta="This billing period">
            <div className={styles.meters}>
              <UsageMeter label="Seats" segments={SEAT_USE} limit={PLAN.seats} decimals={0} freeLabel="Open" />
              <UsageMeter
                label="API requests until Dec 14"
                segments={API_USE}
                limit={2.5}
                unit="M"
                decimals={2}
                freeLabel="Remaining"
                warnAt={0.8}
              />
            </div>
          </Section>

          <Section title="Payment">
            <div className={ui.settings}>
              <SettingRow label="Payment method" hint="Charged on the 14th of each month">
                <span className={styles.inline}>
                  <CreditCard aria-hidden="true" className={styles.cardIcon} />
                  Visa ending 4242
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => notify.info("Cards are not part of the demo.")}
                >
                  Update
                </Button>
              </SettingRow>
              <SettingRow label="Billing email" hint="Invoices and receipts go here">
                {ACCOUNT.email}
              </SettingRow>
              <SettingRow label="Cancel subscription" hint="Your workspace stays readable until the period ends">
                <Button type="button" variant="danger" size="sm" onClick={() => setCancelling(true)}>
                  Cancel plan
                </Button>
              </SettingRow>
            </div>
          </Section>
        </>
      ) : (
        <div className={styles.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Date</th>
                <th>Status</th>
                <th className={ui.end}>Amount</th>
                <th aria-label="Download" />
              </tr>
            </thead>
            <tbody>
              {INVOICES.map((invoice) => (
                <tr key={invoice.id}>
                  <td>{invoice.id}</td>
                  <td>{invoice.date}</td>
                  <td>
                    <Badge size="sm" tone="success">
                      Paid
                    </Badge>
                  </td>
                  <td className={ui.end}>{money(invoice.amount)}</td>
                  <td className={ui.end}>
                    <IconButton
                      label={`Download ${invoice.id}`}
                      onClick={() => notify.success(`${invoice.id} downloaded.`)}
                    >
                      <Download aria-hidden="true" />
                    </IconButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={cancelling}
        title="Cancel the Growth plan?"
        description={`Northstar stays readable until ${PLAN.renews}. After that, people can't sign in.`}
        cancelLabel="Keep plan"
        confirmLabel="Cancel plan"
        destructive
        onCancel={() => setCancelling(false)}
        onConfirm={() => {
          setCancelling(false);
          notify.info("Cancelling is not part of the demo.");
        }}
      />
    </DemoFrame>
  );
}
