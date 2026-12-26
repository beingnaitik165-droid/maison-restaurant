import { ActionForm, Field } from "@/components/staff/forms";
import { NotForYou, PageHead, Problem } from "@/components/staff/StaffShell";
import { plural } from "@/lib/staff/format";
import { ROLES, rolesManagedBy, type Role } from "@/lib/staff/roles";
import type { Member } from "@/lib/staff/types";
import { allowed, asStaff } from "@/lib/server/staff";
import { resetPassword, saveMember } from "../actions";
import { Check } from "../forms";

const WHAT: Record<Role, string> = {
  owner: "Everything, including the whole team.",
  manager: "Everything except managing owners and other managers.",
  receptionist: "Reservations with guest details, arrivals and seating.",
  waiter: "Seating, orders and serving. No guest contact details.",
  kitchen: "Kitchen tickets.",
  cashier: "Bills, payments and small discounts.",
};

export default async function TeamPage() {
  const me = await allowed("manage");
  if (!me) return <NotForYou />;
  const team = await asStaff<Member[]>("team");
  if (!team.ok) return <Problem message={team.message} />;
  const roles = rolesManagedBy(me.role);

  return (
    <>
      <PageHead title="Team" note={plural(team.data.filter((person) => person.active).length, "active member")} />
      <ul className="staff-list">
        {team.data.map((person) => (
          <li key={person.id}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-6">
              <p className={person.active ? "font-medium" : "opacity-60"}>{person.name}{!person.active && " · no access"}</p>
              <p>{ROLES[person.role]}</p>
            </div>
            <p className="text-sm text-ivory-100/65">{[person.email, person.phone].filter(Boolean).join(" · ")}</p>
            {roles.includes(person.role) && (
              <details className="staff-details text-body">
                <summary className="text-sm text-ivory-100/80">Edit</summary>
                <div className="grid gap-10 pb-4 pt-3 lg:grid-cols-2">
                  <ActionForm action={saveMember} hidden={{ id: person.id, email: person.email }} submit="Save">
                    <MemberFields person={person} roles={roles} />
                    <Check name="active" checked={person.active} label="Can sign in" />
                  </ActionForm>
                  <ActionForm action={resetPassword} hidden={{ id: person.id }} submit="Set new password" primary={false} reset>
                    <Field label="New password for them" hint="At least 10 characters. Tell them in person and ask them to change it.">
                      <input name="password" type="password" autoComplete="new-password" minLength={10} required className="staff-input" />
                    </Field>
                  </ActionForm>
                </div>
              </details>
            )}
          </li>
        ))}
      </ul>

      <section className="mt-14 max-w-xl">
        <h2 className="staff-heading">Add someone</h2>
        <ActionForm action={saveMember} submit="Create sign-in" busy="Creating…" reset>
          <MemberFields roles={roles} />
          <Field label="Email"><input name="email" type="email" required maxLength={254} autoComplete="off" className="staff-input" /></Field>
          <Field label="First password" hint="At least 10 characters. They can change it by pressing their name.">
            <input name="password" type="password" autoComplete="new-password" minLength={10} required className="staff-input" />
          </Field>
        </ActionForm>
        <dl className="mt-10 grid grid-cols-[7.5rem_1fr] gap-y-2 text-sm text-ivory-100/75">
          {(Object.keys(WHAT) as Role[]).map((role) => <div key={role} className="contents"><dt className="text-ivory-100">{ROLES[role]}</dt><dd>{WHAT[role]}</dd></div>)}
        </dl>
      </section>
    </>
  );
}

function MemberFields({ person, roles }: { person?: Member; roles: Role[] }) {
  return (
    <>
      <Field label="Name"><input name="name" defaultValue={person?.name} required minLength={2} maxLength={80} autoComplete="off" className="staff-input" /></Field>
      <Field label="Role"><select name="role" defaultValue={person?.role ?? "waiter"} className="staff-input">{roles.map((role) => <option key={role} value={role}>{ROLES[role]}</option>)}</select></Field>
      <Field label="Phone (optional)"><input name="phone" type="tel" defaultValue={person?.phone} maxLength={20} autoComplete="off" className="staff-input" /></Field>
    </>
  );
}
