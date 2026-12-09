import type { TenantMembership } from "../lib/tenants";
import styles from "./workspace.module.css";

type WorkspaceListProps = {
  memberships: TenantMembership[];
  currentMembership?: TenantMembership;
};

/** List authorized workspaces and mark the current workspace when used as a switcher. */
export function WorkspaceList({ memberships, currentMembership }: WorkspaceListProps) {
  return (
    <ul className={styles.workspaces}>
      {memberships.map((membership) => {
        const { tenant, role } = membership;
        if (currentMembership?.tenant.id === tenant.id) {
          return (
            <li key={tenant.id}>
              <div className={styles.currentWorkspace} aria-current="page">
                <strong>{currentMembership.tenant.name}</strong>
                <span>{currentMembership.tenant.slug} · {currentMembership.role} · Current workspace</span>
              </div>
            </li>
          );
        }

        return (
          <li key={tenant.id}>
            {/* A document navigation runs a fresh authorization check and drops the previous workspace UI. */}
            <a href={`/dashboard/${encodeURIComponent(tenant.id)}`}>
              <strong>{tenant.name}</strong>
              <span>{tenant.slug} · {role}</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
