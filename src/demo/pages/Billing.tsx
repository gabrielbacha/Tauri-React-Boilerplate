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
import { Columns, DemoFrame, Section, Tabs, money, ui } from "../ui";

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
          <section className={styles.plan}>
            <div className={styles.planText}>
              <span className={styles.planName}>{PLAN.name} plan</span>
              <span className={styles.planMeta}>
                {money(PLAN.price)} a month · {PLAN.seats} seats at {money(PLAN.seatPrice)} · renews {PLAN.renews}
              </span>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => notify.info("Plans are not part of the demo.")}
            >
              Change plan
            </Button>
          </section>

          <Columns>
            <UsageMeter label="Seats" segments={SEAT_USE} limit={PLAN.seats} decimals={0} freeLabel="free" />
            <UsageMeter
              label="API requests until Dec 14"
              segments={API_USE}
              limit={2.5}
              unit="M"
              decimals={2}
              freeLabel="free"
              warnAt={0.8}
            />
          </Columns>

          <Section title="Payment">
            <div className={styles.billingRows}>
              <div className={styles.billingRow}>
                <CreditCard aria-hidden="true" className={styles.cardIcon} />
                <span className={styles.billingRowText}>
                  <span>Visa ending 4242</span>
                  <span className={ui.muted}>Expires 08/28 · {ACCOUNT.billingEmail}</span>
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => notify.info("Cards are not part of the demo.")}
                >
                  Update
                </Button>
              </div>
              <div className={styles.billingRow}>
                <span className={styles.billingRowText}>
                  <span>Cancel subscription</span>
                  <span className={ui.muted}>
                    Your workspace stays open until Dec 14 and you can export everything first.
                  </span>
                </span>
                <Button type="button" variant="ghost" size="sm" onClick={() => setCancelling(true)}>
                  Cancel
                </Button>
              </div>
            </div>
          </Section>
        </>
      ) : (
        <div className={ui.tableWrap}>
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
