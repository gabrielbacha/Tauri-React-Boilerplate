import { Avatar } from "../avatar/avatar";
import styles from "./avatar-group.module.css";

export interface AvatarGroupMember { name: string; src?: string; status?: "online" | "offline"; }
export interface AvatarGroupProps { members: AvatarGroupMember[]; max?: number; size?: "sm" | "md" | "lg"; label?: string; }

/** Fork (MOTION.md): people join and leave at once (no slot width spring) and the overflow count changes without rolling. */
export function AvatarGroup({ members, max = 4, size = "md", label = "Team members" }: AvatarGroupProps) {
  const visible = members.slice(0, Math.max(0, max));
  const overflow = Math.max(0, members.length - visible.length);
  return <div className={[styles.group, styles[size]].join(" ")} role="group" aria-label={label}>
    {visible.map((member) => <span key={member.name} className={styles.slot}><span className={styles.lift}><Avatar className={styles.avatar} name={member.name} src={member.src} status={member.status} size={size} /><span className={styles.tip} aria-hidden="true">{member.name}</span></span></span>)}
    {overflow > 0 ? <span className={styles.slot}><span className={[styles.lift, styles.overflow, styles[size]].join(" ")} role="img" aria-label={`${overflow} more ${label.toLowerCase()}`}><span className={styles.count} aria-hidden="true">+{overflow}</span></span></span> : null}
  </div>;
}

export default AvatarGroup;
