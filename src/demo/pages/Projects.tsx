import Plus from "lucide-react/dist/esm/icons/plus.mjs";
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

const PRIORITY_BARS: Record<Project["priority"], number> = { Urgent: 3, High: 3, Medium: 2, Low: 1 };

/** Priority as signal bars and a word, as in Arc's demo; urgent bars are red. */
function PriorityLabel({ priority }: { priority: Project["priority"] }) {
  return (
    <span className={styles.glyph} data-urgent={priority === "Urgent" || undefined}>
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        {[
          [1, 9, 4],
          [5.5, 6, 7],
          [10, 3, 10],
        ].map(([x, y, height], index) => (
          <rect
            key={x}
            x={x}
            y={y}
            width="3"
            height={height}
            rx="1"
            className={index < PRIORITY_BARS[priority] ? styles.barOn : styles.barOff}
          />
        ))}
      </svg>
      <span>{priority}</span>
    </span>
  );
}

function StatusLabel({ status, progress }: { status: ProjectStatus; progress: number }) {
  return (
    <span className={styles.glyph}>
      <StatusGlyph status={status} progress={progress} />
      <span>{status}</span>
    </span>
  );
}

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
          <Plus aria-hidden="true" />
          <span className={ui.hideNarrow}>New project</span>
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
        <div className={ui.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th>Project</th>
                <th data-hide="sm" style={{ width: "14%" }}>
                  Status
                </th>
                <th data-hide="md" style={{ width: "11%" }}>
                  Priority
                </th>
                <th data-hide="md" style={{ width: "12%" }}>
                  Team
                </th>
                <th data-hide="sm" style={{ width: "15%" }}>
                  Progress
                </th>
                <th data-hide="sm" className={ui.end} style={{ width: "10%" }}>
                  Due
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((project) => (
                <tr key={project.name}>
                  <td>
                    <div className={ui.primaryCell}>
                      <span className={styles.projectName}>
                        <span>{project.name}</span>
                        <span className={styles.projectSummary}>{project.description}</span>
                      </span>
                      <div className={ui.mobileLine}>
                        <StatusLabel status={project.status} progress={project.progress} />
                        <span aria-hidden="true">·</span>
                        <span>{project.progress}%</span>
                        <span aria-hidden="true">·</span>
                        <span>Due {project.due}</span>
                      </div>
                    </div>
                  </td>
                  <td data-hide="sm">
                    <StatusLabel status={project.status} progress={project.progress} />
                  </td>
                  <td data-hide="md">
                    <PriorityLabel priority={project.priority} />
                  </td>
                  <td data-hide="md">
                    <Team project={project} />
                  </td>
                  <td data-hide="sm">
                    <span className={styles.projectProgress}>
                      <Progress value={project.progress} width="100%" />
                      <span>{project.progress}%</span>
                    </span>
                  </td>
                  <td data-hide="sm" className={ui.end}>
                    {project.due}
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
