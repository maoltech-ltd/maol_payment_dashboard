"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { useSession } from "@/components/session";
import { Button, Confirm, Dialog, Empty, ErrorNote, Field, Guard, PageHeader, Panel, useAction } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { count } from "@/lib/format";
import type { Permission, Role } from "@/lib/types";

const grouped = (permissions: Permission[]) =>
  [...new Set(permissions.map((permission) => permission.group))].map((group) => ({ group, items: permissions.filter((permission) => permission.group === group) }));

function RoleForm({ role, permissions, onClose, onDone }: { role?: Role; permissions: Permission[]; onClose: () => void; onDone: () => void }) {
  const { can } = useSession();
  const { busy, error, run } = useAction();
  return (
    <Dialog title={role ? `Edit ${role.name}` : "New role"} onClose={onClose}>
      <form onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const body = { name: form.get("name"), description: form.get("description"), permissions: form.getAll("permission") };
        run(async () => { await api(role ? `roles/${role.id}` : "roles", { method: role ? "PUT" : "POST", body }); onDone(); });
      }}>
        <Field title="Name"><input name="name" required maxLength={100} defaultValue={role?.name} className="control w-full" /></Field>
        <Field title="Description"><input name="description" maxLength={255} defaultValue={role?.description} className="control w-full" /></Field>
        <div className="mb-4 max-h-[45vh] space-y-4 overflow-y-auto rounded-md border border-line p-4">
          {grouped(permissions).map(({ group, items }) => (
            <fieldset key={group}>
              <legend className="mb-1 font-medium">{group}</legend>
              {items.map((permission) => (
                <label key={permission.key} className="flex items-start gap-3 py-1.5">
                  <input type="checkbox" name="permission" value={permission.key} defaultChecked={role?.permissions.includes(permission.key)} disabled={!can(permission.key)} className="mt-1 size-4 accent-[var(--brand)]" />
                  <span>{permission.label}<span className="block text-[13px] text-muted">{can(permission.key) ? permission.description : "You do not have this yourself"}</span></span>
                </label>
              ))}
            </fieldset>
          ))}
        </div>
        {error && <ErrorNote message={error} />}
        <div className="flex justify-end gap-2"><Button onClick={onClose}>Cancel</Button><Button type="submit" kind="primary" busy={busy}>{role ? "Save changes" : "Create role"}</Button></div>
      </form>
    </Dialog>
  );
}

function Roles() {
  const { can } = useSession();
  const { data, error, reload } = useApi<{ content: Role[]; permissions: Permission[] }>("roles");
  const [form, setForm] = useState<{ role?: Role }>();
  const [removing, setRemoving] = useState<Role>();
  const manage = can("roles.manage");
  return (
    <>
      <PageHeader title="Roles">{manage && data && <Button kind="primary" onClick={() => setForm({})}><Plus size={16} aria-hidden />New role</Button>}</PageHeader>
      {error && <ErrorNote message={error} retry={reload} />}
      {!data ? !error && <Empty>Loading…</Empty> : (
        <div className="grid gap-5 lg:grid-cols-2">
          {data.content.map((role) => (
            <Panel key={role.id} title={role.name} note={role.description} action={<span className="text-[13px] text-muted">{role.staffCount === 1 ? "1 person" : `${count(role.staffCount)} people`}</span>}>
              {role.permissions.length === data.permissions.length ? <p>Every permission</p> : (
                <dl className="space-y-1.5">
                  {grouped(data.permissions.filter((permission) => role.permissions.includes(permission.key))).map(({ group, items }) => (
                    <div key={group} className="grid gap-x-4 sm:grid-cols-[8.5rem_1fr]"><dt className="text-muted">{group}</dt><dd>{items.map((item) => item.label).join(", ")}</dd></div>
                  ))}
                </dl>
              )}
              {manage && !role.system && role.assignable && <div className="mt-4 flex gap-2"><Button onClick={() => setForm({ role })}>Edit</Button><Button kind="danger" onClick={() => setRemoving(role)}>Delete</Button></div>}
              {role.system && <p className="mt-3 text-[13px] text-muted">Built in, so it cannot be changed</p>}
            </Panel>
          ))}
        </div>
      )}
      {form && data && <RoleForm role={form.role} permissions={data.permissions} onClose={() => setForm(undefined)} onDone={() => { setForm(undefined); reload(); }} />}
      {removing && (
        <Confirm title={`Delete ${removing.name}?`} action="Delete role" danger onClose={() => setRemoving(undefined)} onConfirm={async () => { await api(`roles/${removing.id}`, { method: "DELETE" }); setRemoving(undefined); reload(); }}>
          This cannot be undone. A role that people still have cannot be deleted.
        </Confirm>
      )}
    </>
  );
}

export default function RolesPage() {
  return <Guard permission="roles.view"><Roles /></Guard>;
}
