import Check from "lucide-react/dist/esm/icons/check.mjs";
import ChevronDown from "lucide-react/dist/esm/icons/chevron-down.mjs";
import { useState } from "react";

import { Avatar } from "@/components/arc/avatar/avatar";
import { Badge } from "@/components/arc/badge/badge";
import { Button } from "@/components/arc/button/button";
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/common/Menu";
import { notify } from "@/utils/notify";

import { PEOPLE, PERMISSIONS, ROLES, type Department, type Role } from "../data";
import { DemoFrame, DemoSearch, Section, Tabs, matches, ui } from "../ui";

import styles from "./pages.module.css";

const DEPARTMENTS: Department[] = ["Growth", "Product", "Engineering", "Success", "Sales"];

export default function Team() {
  const [department, setDepartment] = useState<"all" | "invited" | Department>("all");
  const [query, setQuery] = useState("");
  const [roles, setRoles] = useState<Record<string, Role>>(() =>
    Object.fromEntries(PEOPLE.map((person) => [person.name, person.role])),
  );
  const rows = PEOPLE.filter(
    (person) =>
      (department === "all" || (department === "invited" ? person.invited : person.team === department)) &&
      matches(query, person.name, person.email, person.title),
  );

  return (
    <DemoFrame
      actions={
        <Button type="button" variant="primary" size="sm" onClick={() => notify.success("Invite link copied.")}>
          Invite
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
      <Section title="People" count={rows.length}>
        <div className={styles.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Title</th>
                <th>Team</th>
                <th>Role</th>
                <th>Last active</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((person) => {
                const role = roles[person.name];
                return (
                  <tr key={person.name}>
                    <td>
                      <span className={ui.person}>
                        <Avatar name={person.name} size="sm" />
                        <span className={ui.cellText}>
                          <span>{person.name}</span>
                          <span className={ui.muted}>{person.email}</span>
                        </span>
                      </span>
                    </td>
                    <td>{person.title}</td>
                    <td>{person.team}</td>
                    <td>
                      {role === "Owner" ? (
                        <span className={styles.roleFixed}>Owner</span>
                      ) : (
                        <Menu>
                          <MenuTrigger asChild>
                            <button
                              type="button"
                              className={styles.roleButton}
                              aria-label={`${person.name}'s role: ${role}`}
                            >
                              {role}
                              <ChevronDown aria-hidden="true" />
                            </button>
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
                    <td>
                      {person.invited ? (
                        <Badge size="sm" tone="info">
                          Invited
                        </Badge>
                      ) : (
                        <span className={person.lastActive === "Now" ? styles.now : undefined}>
                          {person.lastActive}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 ? <p className={ui.empty}>No one matches these filters.</p> : null}
        </div>
      </Section>

      <Section title="Roles" meta="What each role can do">
        <div className={styles.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th>Permission</th>
                {ROLES.map((role) => (
                  <th key={role} className={styles.roleColumn}>
                    {role}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERMISSIONS.map(([permission, holders]) => (
                <tr key={permission}>
                  <td>{permission}</td>
                  {ROLES.map((role) => (
                    <td key={role} className={styles.roleColumn}>
                      {holders.includes(role) ? (
                        <Check aria-label={`${role} can`} className={styles.allowed} />
                      ) : (
                        <span className={ui.muted} aria-label={`${role} cannot`}>
                          –
                        </span>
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
