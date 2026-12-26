# Turning on real reservations

The website works without this, but nobody can book until it is done. Allow about 20 minutes.

Never paste a key or password into a chat, a screenshot, or a file that goes to GitHub.
They belong only in `.env.local`, which Git already ignores.

## 1. Create the database

1. Sign in at https://supabase.com and create a new project. Choose a region near your guests (Mumbai for India).
2. Save the database password it asks for in a password manager. The website does not need it.
3. Open **SQL Editor** and start a new query.
4. Copy everything in `supabase/migrations/20261226000000_reservations.sql`, paste it, and press **Run**.
   It should say it succeeded. Run it once only.
5. Open **Table Editor**. `restaurant_tables` should have 22 rows, T01 to T22.

## 2. Connect the website

1. In the project folder, make a copy of `env.example` and call the copy `.env.local`:

   ```bash
   cp env.example .env.local
   ```

2. In Supabase, press **Connect** to find the project URL. Put it after `SUPABASE_URL=`.
3. Go to **Settings > API Keys** and copy a **secret key** (it starts with `sb_secret_`).
   Put it after `SUPABASE_SECRET_KEY=`. Do not use the publishable key.
4. Save, stop the website (Ctrl + C) and start it again:

   ```bash
   npm run build
   npm run start
   ```

5. Open http://localhost:3000/reserve. Tables should have green rings, and the line above the plan
   should say how many suit you. Make a test reservation, then find it in the `reservations` table in Supabase.

The secret key can read and change everything in the database. If it ever leaks, delete it in Supabase and make a new one.

## 3. Create a staff login

The reservation book is at `/admin`. Having an account is not enough: the account must also be on the staff list.

1. In Supabase, open **Authentication > Users**, choose **Add user**, and enter your email and a strong password.
   Tick the option that confirms the email automatically.
2. In **SQL Editor**, run this with your own email:

   ```sql
   insert into public.staff (user_id)
   select id from auth.users where email = 'you@example.com';
   ```

3. In **Authentication > Sign In / Providers**, turn off new sign-ups. Guests never need an account.
4. Sign in at http://localhost:3000/admin. The sign-in lasts about an hour.

## 4. Confirmation emails (optional)

Without this, guests see their reference on screen, and the page tells them no email was sent.

1. Create an account at https://resend.com and verify a domain you own.
2. Fill in `RESEND_API_KEY` and `RESERVATION_EMAIL_FROM` (for example `MAISON <tables@your-domain.com>`) in `.env.local`.
3. Restart the website.

## 5. When you publish the site

`.env.local` stays on your computer, so add the same names and values in your host's settings
(on Vercel: **Project > Settings > Environment Variables**) and deploy again.

## Changing the rules

- Opening times, how far ahead guests can book, and how long they keep the table are set in both the SQL file and
  `lib/reservations/config.ts`. Change them in both places.
- Tables are listed in both the SQL file and `lib/reservations/layout.ts`. Keep the numbers and seats the same.
- To close a single table for a while, use the buttons at the bottom of `/admin`. No code needed.
