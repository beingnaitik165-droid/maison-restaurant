# Setting up the MAISON database

The website runs without this, but nobody can book, order or sign in until it is done. Allow about 40 minutes.

Never paste a key or password into a chat, a screenshot, or a file that goes to GitHub.
Keys belong only in `.env.local` (which Git ignores) and in your host's settings.

## 1. Run the three files, in this order

In Supabase, open **SQL Editor**, start a new query, paste one whole file, press **Run**, then do the next.

| File in `supabase/migrations` | What it does |
|---|---|
| `20261226000000_reservations.sql` | Tables and reservations. **Skip it if you have run it before.** To check: **Table Editor** already shows `reservations`. |
| `20261226100000_operations.sql` | Roles, orders, kitchen, bills, payments, shifts, history, security rules |
| `20261226110000_menu.sql` | 8 categories and 72 dishes |

The second and third files are all-or-nothing: if one fails, nothing from it is kept. They delete no tables and no data.
Take a backup first if there are real reservations (**Database > Backups**, or export the `reservations` table as CSV).

**Check:** `menu_items` has 72 rows, and `restaurant_tables` has 22 with a new `state` column.

## 2. Keys

Copy `env.example` to `.env.local` if you don't have one, and fill in:

| Name | Where in Supabase |
|---|---|
| `SUPABASE_URL` | **Connect** button, project URL |
| `SUPABASE_SECRET_KEY` | **Settings > API Keys**, starts with `sb_secret_` |
| `SUPABASE_PUBLISHABLE_KEY` | **Settings > API Keys**, starts with `sb_publishable_` |

No name may start with `NEXT_PUBLIC_`. If a secret key is in one, the build stops and says so.
Add the same three in Vercel (**Settings > Environment Variables**) and redeploy.

If the secret key ever leaks, make a new one in Supabase, replace it in both places, then delete the old one.

## 3. The first owner

Everyone else is added from the website, but the first owner has to be added here.

1. **Authentication > Users > Add user**. Enter your email and a strong password, and confirm the email automatically.
2. In **SQL Editor**, run this with your own name and email:

   ```sql
   insert into public.staff (user_id, full_name, role, email)
   select id, 'Your Name', 'owner', email from auth.users where email = 'you@example.com'
   on conflict (user_id) do update set full_name = excluded.full_name, role = 'owner', active = true;
   ```

3. **Authentication > Sign In / Providers**: turn off new sign-ups. Guests never need an account.
4. Sign in at `/staff`. Add the team under **Team**.

People who were on the staff list before the second file was run become owners. Check them under **Team**.

## 4. Live updates

Staff screens show **Live** when they are connected. If they show **Every 20 s**, they still work but check on a timer:

- Is `SUPABASE_PUBLISHABLE_KEY` set, in Vercel too?
- In Supabase, **Realtime > Settings**: is Realtime on?

## 5. Before opening to guests

- **Settings:** business name, address, GSTIN and GST rate. Ask an accountant to confirm the rate and the bill format.
- **Menu:** check every price. The allergens are only what each dish typically contains. Open each dish, check the list
  against the real recipe with the kitchen, and tick the box. Check the vegetarian marks too.
- **Service charge:** it is off. In India it must be voluntary and can't be added by default. If you switch it on, the cashier
  ticks it only when the guests agree.
- **Payments:** the till records payments. It does not take them. Staff must see the money arrive first.
- Do one full practice evening: book, arrive, seat, order, cook, serve, bill, pay, clean.

## 6. Confirmation emails (optional)

Create an account at https://resend.com, verify a domain you own, and fill in `RESEND_API_KEY` and `RESERVATION_EMAIL_FROM`.
Without them, guests see their reference on screen and are told that no email was sent.

## Who can do what

The database enforces this, not the website.

| | Owner | Manager | Reception | Waiter | Kitchen | Cashier |
|---|---|---|---|---|---|---|
| Reservations with contact details | yes | yes | yes | | | |
| Seat guests | yes | yes | yes | yes | | |
| Take orders, serve | yes | yes | | yes | | |
| Accept, cook, mark ready | yes | yes | | | yes | |
| Bills and payments | yes | yes | | | | yes |
| Large discounts, refunds, cancel a bill | yes | yes | | | | |
| Menu, tables, settings, reports, history | yes | yes | | | | |
| Team | everyone | not owners or managers | | | | |

## Changing the rules

- Online booking times, how far ahead guests can book, and how long they keep a table are in both `restaurant_settings`
  and `lib/reservations/config.ts`. Change both.
- Seats, table closures, prices and tax are changed in the admin area. No code needed.
