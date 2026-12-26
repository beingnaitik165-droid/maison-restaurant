import { ActionForm, Field } from "@/components/staff/forms";
import { PageHead } from "@/components/staff/StaffShell";
import { ROLES } from "@/lib/staff/roles";
import { allowed } from "@/lib/server/staff";
import { changePassword } from "../actions";

export default async function AccountPage() {
  const me = await allowed();
  if (!me) return null;
  return (
    <>
      <PageHead title={me.name} note={`${ROLES[me.role]}, ${me.email}`} />
      <section className="max-w-md">
        <h2 className="staff-heading">Change your password</h2>
        <ActionForm action={changePassword} submit="Change password" reset>
          <Field label="New password" hint="At least 10 characters. Three or four random words work well."><input name="password" type="password" autoComplete="new-password" minLength={10} required className="staff-input" /></Field>
          <Field label="New password again"><input name="repeat" type="password" autoComplete="new-password" minLength={10} required className="staff-input" /></Field>
        </ActionForm>
      </section>
    </>
  );
}
