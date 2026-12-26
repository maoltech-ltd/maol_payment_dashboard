"use client";

import { UserPlus } from "lucide-react";
import { useState } from "react";
import { useSession } from "@/components/session";
import { Button, Confirm, CopyValue, Dialog, ErrorNote, Field, Guard, PageHeader, Panel, Status, Table, useAction } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { ago } from "@/lib/format";
import type { Role, StaffUser } from "@/lib/types";

function StaffForm({ person, roles, onClose, onDone }: { person?: StaffUser; roles: Role[]; onClose: () => void; onDone: (password?: string, email?: string) => void }) {
  const { busy, error, run } = useAction();
  const options = roles.filter((role) => role.assignable);
  return (
    <Dialog title={person ? `Edit ${person.name}` : "Add staff"} onClose={onClose}>
      <form onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const body = { name: form.get("name"), roleId: Number(form.get("roleId")), ...(person ? {} : { email: form.get("email") }) };
        run(async () => {
          if (person) { await api(`staff/${person.id}`, { method: "PATCH", body }); onDone(); }
          else { const result = await api<{ user: StaffUser; temporaryPassword: string }>("staff", { method: "POST", body }); onDone(result.temporaryPassword, result.user.email); }
        });
      }}>
        <Field title="Name"><input name="name" required maxLength={150} defaultValue={person?.name} className="control w-full" /></Field>
        {!person && <Field title="Email"><input name="email" type="email" required className="control w-full" /></Field>}
        <Field title="Role" hint="You can only give roles with no more access than your own.">
          <select name="roleId" required defaultValue={person?.roleId ?? ""} className="control w-full">
            <option value="" disabled>Choose a role</option>
            {options.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
          </select>
        </Field>
        {error && <ErrorNote message={error} />}
        <div className="flex justify-end gap-2"><Button onClick={onClose}>Cancel</Button><Button type="submit" kind="primary" busy={busy}>{person ? "Save changes" : "Add staff"}</Button></div>
      </form>
    </Dialog>
  );
}

function Staff() {
  const { can, user } = useSession();
  const { data, error, loading, reload } = useApi<{ content: StaffUser[] }>("staff");
  const { data: roles } = useApi<{ content: Role[] }>(can("staff.manage") && can("roles.view") ? "roles" : null);
  const [form, setForm] = useState<{ person?: StaffUser }>();
  const [confirm, setConfirm] = useState<{ person: StaffUser; kind: "status" | "password" }>();
  const [password, setPassword] = useState<{ email: string; value: string }>();
  const disabling = confirm?.person.status === "active";
  return (
    <>
      <PageHeader title="Staff">{can("staff.manage") && roles && <Button kind="primary" onClick={() => setForm({})}><UserPlus size={16} aria-hidden />Add staff</Button>}</PageHeader>
      {can("staff.manage") && !can("roles.view") && <p className="mb-3 text-muted">To add people or change roles, your role also needs “View roles”.</p>}
      {error && <ErrorNote message={error} retry={reload} />}
      <Panel flush>
        <Table caption="Console staff" rows={data?.content} loading={loading} rowKey={(row) => row.id}
          columns={[
            { head: "Name", cell: (row) => <><div className="font-medium">{row.name}{row.id === user.id && " (you)"}</div><div className="text-[13px] text-muted">{row.email}</div></> },
            { head: "Role", cell: (row) => row.roleName },
            { head: "Status", cell: (row) => <><Status value={row.status} />{row.mustChangePassword && <span className="block text-[13px] text-muted">Has a temporary password</span>}</> },
            { head: "Last sign-in", cell: (row) => ago(row.lastLoginAt) },
            ...(can("staff.manage") ? [{ head: "Actions", right: true, cell: (row: StaffUser) => row.editable ? (
              <span className="flex justify-end gap-2">
                {roles && <Button onClick={() => setForm({ person: row })}>Edit</Button>}
                <Button onClick={() => setConfirm({ person: row, kind: "password" })}>Reset password</Button>
                <Button kind={row.status === "active" ? "danger" : "plain"} onClick={() => setConfirm({ person: row, kind: "status" })}>{row.status === "active" ? "Disable" : "Enable"}</Button>
              </span>) : "–" }] : []),
          ]} />
      </Panel>
      {form && roles && <StaffForm person={form.person} roles={roles.content} onClose={() => setForm(undefined)} onDone={(value, email) => { setForm(undefined); if (value && email) setPassword({ email, value }); reload(); }} />}
      {confirm?.kind === "status" && (
        <Confirm title={`${disabling ? "Disable" : "Enable"} ${confirm.person.name}?`} action={disabling ? "Disable account" : "Enable account"} danger={disabling} onClose={() => setConfirm(undefined)}
          onConfirm={async () => { await api(`staff/${confirm.person.id}`, { method: "PATCH", body: { status: disabling ? "disabled" : "active" } }); setConfirm(undefined); reload(); }}>
          {disabling ? "They are signed out everywhere and cannot sign in again until you enable the account." : "They can sign in again with their existing password."}
        </Confirm>
      )}
      {confirm?.kind === "password" && (
        <Confirm title={`Reset password for ${confirm.person.name}?`} action="Reset password" onClose={() => setConfirm(undefined)}
          onConfirm={async () => { const result = await api<{ temporaryPassword: string }>(`staff/${confirm.person.id}/reset-password`, { method: "POST" }); setPassword({ email: confirm.person.email, value: result.temporaryPassword }); setConfirm(undefined); reload(); }}>
          They are signed out everywhere. You get a temporary password to pass on.
        </Confirm>
      )}
      {password && (
        <Dialog title="Temporary password" onClose={() => setPassword(undefined)}>
          <p className="mb-4">Send this to {password.email} privately. It is shown once, and they choose their own password when they sign in.</p>
          <CopyValue title="Temporary password" value={password.value} />
          <div className="mt-4 flex justify-end"><Button kind="primary" onClick={() => setPassword(undefined)}>Done</Button></div>
        </Dialog>
      )}
    </>
  );
}

export default function StaffPage() {
  return <Guard permission="staff.view"><Staff /></Guard>;
}
