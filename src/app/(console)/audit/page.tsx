"use client";

import { ErrorNote, FilterRow, Guard, Json, PageHeader, Pager, Panel, Search, Table } from "@/components/ui";
import { useApi, useFilters } from "@/lib/api";
import { dateTime } from "@/lib/format";
import type { Page } from "@/lib/types";

interface Entry { id: number; createdAt: string; actorEmail: string; action: string; target: string; details: Record<string, unknown> | null; ipAddress: string }

const ACTIONS: Record<string, string> = {
  "auth.login": "Signed in", "auth.login_failed": "Wrong password entered", "auth.password_changed": "Changed their password",
  "staff.created": "Added staff", "staff.updated": "Changed staff", "staff.password_reset": "Reset a password",
  "role.created": "Created a role", "role.updated": "Changed a role", "role.deleted": "Deleted a role",
  "service.created": "Connected an app", "service.status_changed": "Changed an app's status", "service.keys_rotated": "Replaced an app's keys", "service.provider_changed": "Changed an app's provider",
  "transaction.verified": "Checked a payment", "transaction.retried": "Retried a payment", "transaction.flagged": "Flagged a payment", "transactions.exported": "Exported transactions",
};

function Audit() {
  const { query } = useFilters();
  const { data, error, loading, reload } = useApi<Page<Entry>>(`audit?${query(["search", "page"])}`);
  return (
    <>
      <PageHeader title="Audit log" />
      <FilterRow><Search placeholder="Email, action or target" /></FilterRow>
      {error && <ErrorNote message={error} retry={reload} />}
      <Panel flush>
        <Table caption="Audit log" rows={data?.content} loading={loading} rowKey={(row) => row.id} empty="No entries match."
          expand={(row) => <Json title="Details" value={row.details && Object.keys(row.details).length > 0 ? row.details : null} />}
          columns={[
            { head: "Who", cell: (row) => row.actorEmail },
            { head: "What", cell: (row) => ACTIONS[row.action] ?? row.action },
            { head: "Target", cell: (row) => row.target || "–" },
            { head: "From", cell: (row) => row.ipAddress || "–" },
            { head: "When", right: true, cell: (row) => dateTime(row.createdAt) },
          ]} />
        <Pager page={data} />
      </Panel>
    </>
  );
}

export default function AuditPage() {
  return <Guard permission="audit.view"><Audit /></Guard>;
}
