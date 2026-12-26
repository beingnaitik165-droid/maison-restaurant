import Link from "next/link";
import type { ReactNode } from "react";
import { signIn, signOut } from "@/app/staff/actions";
import { Wordmark } from "@/components/site/Wordmark";
import { ADMIN_LINKS, can, ROLES, STAFF_LINKS } from "@/lib/staff/roles";
import { getMe } from "@/lib/server/staff";
import { isConnected } from "@/lib/server/supabase";
import { ActionForm, Field } from "./forms";
import { Live } from "./Live";
import { ShellNav } from "./ShellNav";

/** Everything under /staff and /admin. Without a session it shows the sign-in form instead of the page. */
export async function StaffShell({ children }: { children: ReactNode }) {
  const who = await getMe();
  if (!("me" in who)) {
    return (
      <main id="main" className="surface-ink grid min-h-svh content-center px-[var(--spacing-gutter)] py-16">
        <div className="mx-auto w-full max-w-md">
          <Link href="/" aria-label="MAISON, home page" className="text-gold-300">
            <Wordmark className="h-8 w-auto" />
          </Link>
          <h1 className="type-h2 mb-10 mt-12">Staff sign-in</h1>
          {!isConnected ? (
            <p className="text-body-lg">The database isn&rsquo;t connected yet. Follow supabase/README.md to set it up.</p>
          ) : (
            <>
              {who.problem && <p role="alert" className="mb-8 text-body text-[#f0b5ad]">{who.problem.message}</p>}
              <ActionForm action={signIn} submit="Sign in" busy="Signing in…" className="grid gap-6">
                <Field label="Email">
                  <input name="email" type="email" autoComplete="username" required className="staff-input" />
                </Field>
                <Field label="Password">
                  <input name="password" type="password" autoComplete="current-password" required className="staff-input" />
                </Field>
              </ActionForm>
            </>
          )}
        </div>
      </main>
    );
  }

  const { me } = who;
  const links = STAFF_LINKS.filter((link) => !link.need || can(me.role, link.need));
  return (
    <div className="staff-area surface-ink min-h-svh lg:grid lg:grid-cols-[14rem_1fr]">
      <header className="staff-chrome border-b border-ivory-100/12 lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-4 px-5 py-4 lg:block lg:px-7 lg:pb-8 lg:pt-8">
          <Link href="/staff" aria-label="MAISON, staff home" className="text-gold-300">
            <Wordmark className="h-6 w-auto" />
          </Link>
          <div className="lg:mt-6">
            <Live />
          </div>
        </div>
        <ShellNav links={links} admin={can(me.role, "manage") ? ADMIN_LINKS : []} />
        <div className="flex items-center justify-between gap-3 px-5 pb-4 text-sm lg:mt-auto lg:block lg:px-7 lg:pb-8">
          <p>
            <Link href="/staff/account" className="underline decoration-gold-300/60 underline-offset-4">{me.name}</Link>
            <span className="text-ivory-100/60"> · {ROLES[me.role]}</span>
          </p>
          <form action={signOut} className="lg:mt-3">
            <button className="min-h-11 text-ivory-100/70 underline underline-offset-4 hover:text-ivory-100">Sign out</button>
          </form>
        </div>
      </header>
      <main id="main" className="min-w-0 px-5 pb-20 pt-6 lg:px-10 lg:pt-9">{children}</main>
    </div>
  );
}

export function PageHead({ title, note, children }: { title: string; note?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div>
        <h1 className="font-display text-4xl font-light leading-tight lg:text-5xl">{title}</h1>
        {note && <p className="mt-1 text-body text-ivory-100/70">{note}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function NotForYou() {
  return <PageHead title="Not available" note="Your role doesn't include this page. Ask the owner or a manager if you need it." />;
}

export function Problem({ message }: { message: string }) {
  return <p role="alert" className="border-l-2 border-[var(--status-reserved)] pl-4 text-body-lg">{message}</p>;
}

/** Previous / today / next, for pages that show one day. */
export function DayPicker({ base, date, today, previous, next }: { base: string; date: string; today: string; previous: string; next: string }) {
  return (
    <>
      <Link className="area-chip" href={`${base}?date=${previous}`}>Previous day</Link>
      {date !== today && <Link className="area-chip" href={base}>Today</Link>}
      <Link className="area-chip" href={`${base}?date=${next}`}>Next day</Link>
    </>
  );
}
