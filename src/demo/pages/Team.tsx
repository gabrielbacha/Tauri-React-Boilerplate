import Check from "lucide-react/dist/esm/icons/check.mjs";
import ChevronDown from "lucide-react/dist/esm/icons/chevron-down.mjs";
import Minus from "lucide-react/dist/esm/icons/minus.mjs";
import Shield from "lucide-react/dist/esm/icons/shield.mjs";
import UserPlus from "lucide-react/dist/esm/icons/user-plus.mjs";
import { useState } from "react";

import { Avatar } from "@/components/arc/avatar/avatar";
import { Badge } from "@/components/arc/badge/badge";
import { Button } from "@/components/arc/button/button";
import { Checkbox } from "@/components/arc/checkbox/checkbox";
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/common/Menu";
import { notify } from "@/utils/notify";

import { PEOPLE, PERMISSIONS, ROLES, type Department, type Role } from "../data";
import { DemoFrame, DemoSearch, Section, Tabs, matches, ui } from "../ui";

import styles from "./pages.module.css";
import arc from "@/components/arc/dropdown-menu/dropdown-menu.module.css";

const DEPARTMENTS: Department[] = ["Growth", "Product", "Engineering", "Success", "Sales"];

export default function Team() {
  const [department, setDepartment] = useState<"all" | "invited" | Department>("all");
  const [query, setQuery] = useState("");
  const [roles, setRoles] = useState<Record<string, Role>>(() =>
    Object.fromEntries(PEOPLE.map((person) => [person.name, person.role])),
  );
  const [selected, setSelected] = useState<string[]>([]);
  const rows = PEOPLE.filter(
    (person) =>
      (department === "all" || (department === "invited" ? person.invited : person.team === department)) &&
      matches(query, person.name, person.email, person.title),
  );

  const allSelected = rows.length > 0 && rows.every((person) => selected.includes(person.name));

  return (
    <DemoFrame
      actions={
        <Button type="button" variant="primary" size="sm" onClick={() => notify.success("Invite link copied.")}>
          <UserPlus aria-hidden="true" />
          <span className={ui.hideNarrow}>Invite</span>
        </Button>
      }
      below={
        <>
          <Tabs
            label="Team"
            value={department}
            onValueChange={setDepartment}
            options={[
              { value: "all", label: "Everyone" },
              ...DEPARTMENTS.map((value) => ({ value, label: value })),
              { value: "invited", label: "Invited", count: PEOPLE.filter((person) => person.invited).length },
            ]}
          />
          <DemoSearch label="Search people" value={query} onValueChange={setQuery} />
        </>
      }
    >
      <div className={ui.tableWrap}>
        <table className={ui.table}>
          <thead>
            <tr>
              <th className={ui.check}>
                <Checkbox
                  aria-label="Select all people"
                  checked={allSelected ? true : selected.length > 0 ? "indeterminate" : false}
                  onCheckedChange={() => setSelected(allSelected ? [] : rows.map((person) => person.name))}
                />
              </th>
              <th>Name</th>
              <th data-hide="md" style={{ width: "20%" }}>
                Title
              </th>
              <th data-hide="md" style={{ width: "13%" }}>
                Team
              </th>
              <th data-hide="sm" style={{ width: "15%" }}>
                Role
              </th>
              <th data-hide="sm" className={ui.end} style={{ width: "14%" }}>
                Last active
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((person) => {
              const role = roles[person.name];
              const checked = selected.includes(person.name);
              const lastActive = person.invited ? (
                <Badge size="sm" tone="info">
                  Invited
                </Badge>
              ) : (
                person.lastActive
              );
              return (
                <tr key={person.name} data-selected={checked}>
                  <td className={ui.check}>
                    <Checkbox
                      aria-label={`Select ${person.name}`}
                      checked={checked}
                      onCheckedChange={(next) =>
                        setSelected((current) =>
                          next === true ? [...current, person.name] : current.filter((name) => name !== person.name),
                        )
                      }
                    />
                  </td>
                  <td>
                    <div className={ui.primaryCell}>
                      <span className={ui.person}>
                        <Avatar name={person.name} size="sm" />
                        <span className={styles.memberText}>
                          <span>{person.name}</span>
                          <span className={styles.memberEmail}>{person.email}</span>
                        </span>
                      </span>
                      <div className={ui.mobileLine}>
                        <span>{role}</span>
                        <span aria-hidden="true">·</span>
                        <span>{lastActive}</span>
                      </div>
                    </div>
                  </td>
                  <td data-hide="md" className={styles.secondary}>
                    {person.title}
                  </td>
                  <td data-hide="md">{person.team}</td>
                  <td data-hide="sm">
                    {role === "Owner" ? (
                      <span className={styles.owner}>
                        <Shield aria-hidden="true" />
                        Owner
                      </span>
                    ) : (
                      <Menu>
                        <MenuTrigger className={arc.trigger} aria-label={`${person.name}'s role: ${role}`}>
                          {role}
                          <ChevronDown className={arc.chevron} size={15} strokeWidth={1.8} aria-hidden="true" />
                        </MenuTrigger>
                        <MenuContent align="start">
                          <MenuRadioGroup
                            value={role}
                            onValueChange={(next) => {
                              setRoles((current) => ({ ...current, [person.name]: next as Role }));
                              notify.success(
                                `${person.name} is now ${next === "Admin" ? "an" : "a"} ${next.toLowerCase()}.`,
                              );
                            }}
                          >
                            {ROLES.filter((item) => item !== "Owner").map((item) => (
                              <MenuRadioItem key={item} value={item}>
                                {item}
                              </MenuRadioItem>
                            ))}
                          </MenuRadioGroup>
                        </MenuContent>
                      </Menu>
                    )}
                  </td>
                  <td data-hide="sm" className={`${ui.end} ${styles.secondary}`}>
                    {lastActive}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 ? <p className={ui.empty}>No one matches these filters.</p> : null}
      </div>

      <Section title="Roles">
        <div className={styles.matrixWrap}>
          <table className={styles.matrix}>
            <thead>
              <tr>
                <th scope="col">
                  <span className={styles.srOnly}>Permission</span>
                </th>
                {ROLES.map((role) => (
                  <th key={role} scope="col">
                    {role}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERMISSIONS.map(([permission, holders]) => (
                <tr key={permission}>
                  <th scope="row">{permission}</th>
                  {ROLES.map((role) => (
                    <td key={role}>
                      {holders.includes(role) ? (
                        <Check aria-label="Allowed" className={styles.yes} />
                      ) : (
                        <Minus aria-label="Not allowed" className={styles.no} />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </DemoFrame>
  );
}
