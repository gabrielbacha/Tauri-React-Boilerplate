import Ellipsis from "lucide-react/dist/esm/icons/ellipsis.mjs";
import Mail from "lucide-react/dist/esm/icons/mail.mjs";
import Pin from "lucide-react/dist/esm/icons/pin.mjs";
import Trash2 from "lucide-react/dist/esm/icons/trash-2.mjs";
import UserRound from "lucide-react/dist/esm/icons/user-round.mjs";
import { useState } from "react";

import { Avatar } from "@/components/arc/avatar/avatar";
import { Badge } from "@/components/arc/badge/badge";
import { Button } from "@/components/arc/button/button";
import { Checkbox } from "@/components/arc/checkbox/checkbox";
import { IconButton } from "@/components/common/IconButton";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/common/Menu";
import { notify } from "@/utils/notify";

import { COMPANIES, CUSTOMERS, type Customer, type Plan, type StatData } from "../data";
import {
  CompanyCell,
  DemoFrame,
  DemoSearch,
  FilterMenu,
  HealthLabel,
  StatGrid,
  TableSparkline,
  Tabs,
  matches,
  money,
  ui,
} from "../ui";

import styles from "./pages.module.css";

// The demo's segments: everyone, the accounts at risk, open trials and late payers.
type Segment = "all" | "risk" | "trial" | "due";
const SEGMENTS: Record<Segment, (item: Customer) => boolean> = {
  all: () => true,
  risk: (item) => item.health === "At risk",
  trial: (item) => item.flag === "Trial",
  due: (item) => item.flag === "Past due",
};
const count = (segment: Segment): number => CUSTOMERS.filter(SEGMENTS[segment]).length;
const PLANS: { value: "all" | Plan; label: string }[] = [
  { value: "all", label: "All plans" },
  { value: "Enterprise", label: "Enterprise" },
  { value: "Scale", label: "Scale" },
  { value: "Growth", label: "Growth" },
  { value: "Starter", label: "Starter" },
];

const sum = (items: Customer[], key: "mrr" | "seats"): number => items.reduce((total, item) => total + item[key], 0);
const atRisk = CUSTOMERS.filter(SEGMENTS.risk);

const STATS: StatData[] = [
  {
    label: "Recurring revenue",
    value: sum(CUSTOMERS, "mrr"),
    prefix: "$",
    delta: "4.6% this month",
    trend: "up",
    good: true,
  },
  { label: "Accounts", value: CUSTOMERS.length, delta: `${count("trial")} trials started`, trend: "up", good: true },
  { label: "Active seats", value: sum(CUSTOMERS, "seats"), delta: "3.1% this month", trend: "up", good: true },
  {
    label: "MRR at risk",
    value: sum(atRisk, "mrr"),
    prefix: "$",
    delta: `${atRisk.length} accounts`,
    trend: "up",
    good: false,
  },
];

export default function Customers() {
  const [segment, setSegment] = useState<Segment>("all");
  const [plan, setPlan] = useState<"all" | Plan>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const rows = CUSTOMERS.filter(
    (item) =>
      SEGMENTS[segment](item) &&
      (plan === "all" || item.plan === plan) &&
      matches(query, COMPANIES[item.company].name, COMPANIES[item.company].domain, item.plan, item.owner),
  );
  const allSelected = rows.length > 0 && rows.every((item) => selected.includes(item.company));

  return (
    <DemoFrame
      actions={
        <>
          <Button type="button" variant="secondary" size="sm" onClick={() => notify.success("Exported 12 customers.")}>
            Export
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => notify.info("Adding customers is not part of the demo.")}
          >
            Add customer
          </Button>
        </>
      }
      below={
        <>
          <Tabs
            label="Segment"
            value={segment}
            onValueChange={setSegment}
            options={[
              { value: "all", label: "All", count: count("all") },
              { value: "risk", label: "At risk", count: count("risk") },
              { value: "trial", label: "Trials", count: count("trial") },
              { value: "due", label: "Past due", count: count("due") },
            ]}
          />
          <FilterMenu label="Plan" options={PLANS} value={plan} onValueChange={setPlan} />
          <DemoSearch label="Filter customers" value={query} onValueChange={setQuery} />
        </>
      }
    >
      <StatGrid stats={STATS} />

      <div className={styles.tableWrap}>
        <table className={ui.table}>
          <thead>
            <tr>
              <th className={ui.check}>
                <Checkbox
                  aria-label="Select all customers"
                  checked={allSelected ? true : selected.length > 0 ? "indeterminate" : false}
                  onCheckedChange={() => setSelected(allSelected ? [] : rows.map((item) => item.company))}
                />
              </th>
              <th>Customer</th>
              <th>Plan</th>
              <th className={ui.end}>MRR</th>
              <th className={ui.end}>Seats</th>
              <th>Last 12 weeks</th>
              <th>Health</th>
              <th>Owner</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {rows.map((item) => {
              const name = COMPANIES[item.company].name;
              const checked = selected.includes(item.company);
              return (
                <tr key={item.company} data-selected={checked}>
                  <td className={ui.check}>
                    <Checkbox
                      aria-label={`Select ${name}`}
                      checked={checked}
                      onCheckedChange={(next) =>
                        setSelected((current) =>
                          next === true ? [...current, item.company] : current.filter((id) => id !== item.company),
                        )
                      }
                    />
                  </td>
                  <td>
                    <CompanyCell company={item.company} detail={COMPANIES[item.company].domain} />
                  </td>
                  <td>
                    <span className={styles.inline}>
                      {item.plan}
                      {item.flag ? (
                        <Badge size="sm" tone={item.flag === "Past due" ? "danger" : "info"}>
                          {item.flag}
                        </Badge>
                      ) : null}
                    </span>
                  </td>
                  <td className={ui.end}>{money(item.mrr)}</td>
                  <td className={ui.end}>
                    {item.seats}
                    <span className={ui.muted}> / {item.seatLimit}</span>
                  </td>
                  <td>
                    <TableSparkline
                      data={item.trend}
                      label={`${name} usage`}
                      tone={item.health === "At risk" ? "danger" : item.health === "Watch" ? "warning" : "success"}
                    />
                  </td>
                  <td>
                    <HealthLabel health={item.health} />
                  </td>
                  <td>
                    <span className={ui.person}>
                      <Avatar name={item.owner} size="sm" />
                      {item.owner}
                    </span>
                  </td>
                  <td className={ui.end}>
                    <Menu>
                      <MenuTrigger asChild>
                        <IconButton label={`${name} actions`}>
                          <Ellipsis aria-hidden="true" />
                        </IconButton>
                      </MenuTrigger>
                      <MenuContent align="end">
                        <MenuItem icon={<UserRound />} onSelect={() => notify.info(`Opened ${name}.`)}>
                          Open account
                        </MenuItem>
                        <MenuItem icon={<Mail />} onSelect={() => notify.success(`Email drafted to ${name}.`)}>
                          Email owner
                        </MenuItem>
                        <MenuItem icon={<Pin />} onSelect={() => notify.success(`Pinned ${name}.`)}>
                          Pin to sidebar
                        </MenuItem>
                        <MenuSeparator />
                        <MenuItem
                          destructive
                          icon={<Trash2 />}
                          onSelect={() => notify.info("Archiving is not part of the demo.")}
                        >
                          Archive
                        </MenuItem>
                      </MenuContent>
                    </Menu>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 ? <p className={ui.empty}>No customers match these filters.</p> : null}
      </div>

      {selected.length > 0 ? (
        <div className={styles.selection} role="status">
          <span>{selected.length} selected</span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => notify.success(`Exported ${selected.length} customers.`)}
          >
            Export
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setSelected([])}>
            Clear
          </Button>
        </div>
      ) : null}
    </DemoFrame>
  );
}
