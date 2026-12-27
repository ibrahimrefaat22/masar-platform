# Setup guide

What the owner does once, before the first release. Everything here is free and needs no bank card. The code was tested with local stand-ins for Supabase and Cloudflare, so steps 6 and 7 are the first test on the real services.

Never put a password or a secret key in a file, a chat or GitHub.

## 1. Supabase

1. Create a free account and a project. Choose a region in Europe. Keep the database password in a password manager.
2. **Authentication, Sign In / Providers:** turn off **Allow new users to sign up**. Only the owner adds accounts.
3. **SQL Editor:** run each file of `supabase/migrations/` in number order.
4. **Settings, API Keys:** note the project URL and the publishable key. The secret key is used only in step 4 below.

## 2. The first owner account

1. **Authentication, Users, Add user:** the email is the sign-in name followed by `@login.masar.invalid`. For the mobile number 01012345678 it is `01012345678@login.masar.invalid`. Choose a password of at least 10 characters and turn on **Auto Confirm User**.
2. **SQL Editor**, with your own name and the same sign-in name:

```sql
insert into app.staff (id, login, name, role)
select id, split_part(email, '@', 1), 'Owner name', 'owner'
from auth.users where email = '01012345678@login.masar.invalid';
```

The owner adds every other account from the Accounts page.

## 3. Cloudflare

1. Create a free account.
2. In the project folder, sign in and create the file store:

```bash
npx wrangler login
```

```bash
npx wrangler kv namespace create FILES
```

3. In `wrangler.jsonc`, replace the KV id with the one printed, and `SUPABASE_URL` with the project URL from Supabase.

## 4. First release

The WhatsApp number is written in international form, digits only. `VITE_SITE` is the public address: without it, a link sent on WhatsApp shows no picture.

```bash
VITE_WHATSAPP=201012345678 VITE_SITE=https://example.com npm run build
```

```bash
npx wrangler deploy
```

```bash
npx wrangler secret put SUPABASE_KEY
```

```bash
npx wrangler secret put SUPABASE_SECRET_KEY
```

The last two commands ask for the publishable key and the secret key, and store them encrypted at Cloudflare. The publishable key is not dangerous, but only the server uses it: in a public repository it would let anyone try passwords at Supabase without the limits of this site.

## 5. Content

1. Sign in, open Courses, and add the courses with real prices, ages and session counts. A course stays hidden until **Visible on the site** is on.
2. Send all lessons at once with the bulk upload in the [content guide](CONTENT.md), using the site's address. Single files can be added on the Content page.
3. Cloudflare's free plan accepts 1,000 stored files a day and 1 GB in all. The current content is about 850 files and 210 MB, so it fits in one day. The upload stops at 950 files in one day and continues when it is run on the next day.

## 6. Check after the first release

- Sign in as the owner, then as an instructor and a supervisor.
- Open a lesson, wait for "Ready", turn off the internet and teach it to the end.
- Open a slide link in a private window. It must say "not found".
- Stop a test account. It must lose access at once.
- Change the password of a test account that is signed in elsewhere. It must be signed out.
- Open the site on a mid-range phone on mobile data. The words and the main button should appear within 2.5 seconds.

If a new account answers "Another account uses this name" and the name is not in the accounts list, a failure left half of it behind: delete that user in Supabase under **Authentication, Users** and add the account again.

## 7. Backups

The free Supabase plan has no automatic backups. Until the weekly encrypted backup is set up in the private repository, export the database after every large change and try restoring it once:

```bash
npx supabase db dump --db-url "$DATABASE_URL" --data-only -f backup.sql
```

Backups hold names and mobile numbers. Never commit them. The original slides stay on the owner's computer.
