import { useState } from "react";

import { AvatarGroup } from "@/components/arc/avatar-group/avatar-group";
import { Badge, type BadgeTone } from "@/components/arc/badge/badge";
import { Button } from "@/components/arc/button/button";
import { notify } from "@/utils/notify";

import { PROJECTS, type Project, type ProjectStatus } from "../data";
import { DemoFrame, DemoSearch, Progress, StatusGlyph, Tabs, matches, ui } from "../ui";

import styles from "./pages.module.css";

type View = "list" | "board";
const STATUSES: ProjectStatus[] = ["In progress", "In review", "Planned", "Shipped"];
const PRIORITY_TONE: Record<Project["priority"], BadgeTone> = {
  Urgent: "danger",
  High: "warning",
  Medium: "info",
  Low: "neutral",
};

function Team({ project }: { project: Project }) {
  return project.team.length > 0 ? (
    <AvatarGroup size="sm" max={3} label={`${project.name} team`} members={project.team.map((name) => ({ name }))} />
  ) : (
    <span className={ui.muted}>Unassigned</span>
  );
}

export default function Projects() {
  const [view, setView] = useState<View>("list");
  const [query, setQuery] = useState("");
  const rows = PROJECTS.filter((project) => matches(query, project.name, project.description, project.status));

  return (
    <DemoFrame
      actions={
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={() => notify.info("New projects are not part of the demo.")}
        >
          New project
        </Button>
      }
      below={
        <>
          <Tabs
            label="View"
            value={view}
            onValueChange={setView}
            options={[
              { value: "list", label: "List" },
              { value: "board", label: "Board" },
            ]}
          />
          <DemoSearch label="Search projects" value={query} onValueChange={setQuery} />
        </>
      }
    >
      {view === "list" ? (
        <div className={styles.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th>Project</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Progress</th>
                <th>Due</th>
                <th>Team</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((project) => (
                <tr key={project.name}>
                  <td className={styles.projectCell}>
                    <span className={styles.inline}>
                      <StatusGlyph status={project.status} progress={project.progress} />
                      <span className={ui.cellText}>
                        <span>{project.name}</span>
                        <span className={ui.muted}>{project.description}</span>
                      </span>
                    </span>
                  </td>
                  <td>{project.status}</td>
                  <td>
                    <Badge size="sm" tone={PRIORITY_TONE[project.priority]}>
                      {project.priority}
                    </Badge>
                  </td>
                  <td>
                    <span className={styles.inline}>
                      <Progress value={project.progress} />
                      <span className={ui.muted}>{project.progress}%</span>
                    </span>
                  </td>
                  <td>{project.due}</td>
                  <td>
                    <Team project={project} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 ? <p className={ui.empty}>No projects match “{query}”.</p> : null}
        </div>
      ) : (
        <div className={styles.board}>
          {STATUSES.map((status) => {
            const cards = rows.filter((project) => project.status === status);
            return (
              <section key={status} className={styles.column} aria-label={status}>
                <header className={styles.columnHead}>
                  <StatusGlyph status={status} progress={status === "In review" ? 80 : 50} />
                  <span>{status}</span>
                  <span className={ui.muted}>{cards.length}</span>
                </header>
                {cards.map((project) => (
                  <article key={project.name} className={styles.card}>
                    <div className={styles.cardTop}>
                      <span className={styles.cardTitle}>{project.name}</span>
                      <Badge size="sm" tone={PRIORITY_TONE[project.priority]}>
                        {project.priority}
                      </Badge>
                    </div>
                    <p className={ui.muted}>{project.description}</p>
                    <div className={styles.cardFoot}>
                      <span className={styles.inline}>
                        <Progress value={project.progress} width={48} />
                        <span className={ui.muted}>Due {project.due}</span>
                      </span>
                      <Team project={project} />
                    </div>
                  </article>
                ))}
              </section>
            );
          })}
        </div>
      )}
    </DemoFrame>
  );
}
