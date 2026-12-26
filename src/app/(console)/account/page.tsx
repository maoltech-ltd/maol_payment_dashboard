"use client";

import { useSession } from "@/components/session";
import { Button, ErrorNote, Field, PageHeader, Panel, useAction } from "@/components/ui";
import { api } from "@/lib/api";

export default function AccountPage() {
  const { user } = useSession();
  const { busy, error, run } = useAction();
  return (
    <div className="max-w-lg">
      <PageHeader title="Change password" />
      <Panel>
        <p className="mb-4">{user.mustChangePassword ? "You signed in with a temporary password. Choose your own to continue." : `Signed in as ${user.email}. Other browsers are signed out when you change your password.`}</p>
        <form onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          run(async () => {
            if (form.get("newPassword") !== form.get("repeat")) throw new Error("The new passwords do not match.");
            await api("auth/password", { method: "POST", body: { currentPassword: form.get("currentPassword"), newPassword: form.get("newPassword") } });
            window.location.assign("/");
          });
        }}>
          <input type="hidden" name="username" autoComplete="username" value={user.email} readOnly />
          <Field title={user.mustChangePassword ? "Temporary password" : "Current password"}><input name="currentPassword" type="password" autoComplete="current-password" required className="control w-full" /></Field>
          <Field title="New password" hint="At least 10 characters"><input name="newPassword" type="password" autoComplete="new-password" required minLength={10} maxLength={72} className="control w-full" /></Field>
          <Field title="Repeat new password"><input name="repeat" type="password" autoComplete="new-password" required className="control w-full" /></Field>
          {error && <ErrorNote message={error} />}
          <Button type="submit" kind="primary" busy={busy}>Change password</Button>
        </form>
      </Panel>
    </div>
  );
}
