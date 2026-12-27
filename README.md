# Gym Manager

One website for many gyms. You are the **super admin**: you add gyms, give each gym its logins, and keep track of who has paid for the software. Each gym only ever sees its own data.

Each gym gets:

- admission form (details, photo, plan)
- plan prices with a discount on each sale
- expiry reminders on the home screen
- one-tap renewals with payment recording
- WhatsApp reminders and receipts, sent from the gym's own WhatsApp
- fees-due tracking
- payment reports with CSV export
- change a running plan: add days, cut days, pause it, or move to another plan
- attendance (optional, off until the owner turns it on in Settings) with a list of who has stopped coming
- enquiries: people who asked about joining, with the day to call them
- expenses, and a Reports page with profit, renewals, plans sold and busy hours

Members are identified by their phone number, inside each gym. The same person can be a member of two gyms.

It is made for phones first: bottom tabs, large buttons, a save bar that stays on screen, and it can be added to the home screen like an app. It also works on a computer.

Built with Next.js 15 (App Router, server actions), Tailwind and Supabase (database + private photo storage). It is made to run on Vercel.

---

## 1. Try it on your computer (no Supabase needed)

Without Supabase keys, the app keeps its data in `.data/gym.json` and photos in `.data/photos`. This is only for trying it out.

```bash
npm install
cp .env.example .env.local      # then set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD
npm run seed                    # optional: 3 demo gyms so every screen has something to show
npm run dev                     # open http://localhost:3000
```

Sign in with `SUPER_ADMIN_EMAIL` and `SUPER_ADMIN_PASSWORD`. The demo gyms' logins are listed at the top of [`scripts/seed.mjs`](scripts/seed.mjs).

`npm run seed` replaces `.data/gym.json`. It refuses to run when Supabase keys are set, so it can never touch real data.

## 2. Set up Supabase (the real database)

1. Create a project at supabase.com. The Mumbai (ap-south-1) region is closest for India.
2. Open **SQL Editor**, paste all of [`supabase/schema.sql`](supabase/schema.sql) and run it.
   - It creates the `gyms`, `gym_users` and `gym_*` tables, the `gym_stats` view and the private `gym-member-photos` storage bucket.
   - It is safe to run again after an update. **Run it again whenever this file changes**, or new screens will show an error.
3. Open **Project Settings → API** and copy:
   - **Project URL** → `SUPABASE_URL`
   - **service_role key** → `SUPABASE_SERVICE_ROLE_KEY`

   The service_role key is a secret. It is only used on the server. Never put it in a `NEXT_PUBLIC_` variable or share it.

Row Level Security is on with no policies, so the tables can't be reached with the public anon key. Only this app's server, using the service key, can read them. Every query the app makes is limited to the signed-in gym.

## 3. Put it online with Vercel

1. Push this folder to a GitHub repository. `.env.local` and `.data/` are already in `.gitignore`.
2. In Vercel, choose **Add New → Project**, import the repository, and keep the default Next.js settings.
3. Under **Environment Variables**, add:

| Name | Value |
| --- | --- |
| `SUPER_ADMIN_EMAIL` | your email address (you sign in with it) |
| `SUPER_ADMIN_PASSWORD` | your password (use a long one) |
| `SESSION_SECRET` | required: a random value of 32+ characters, e.g. from `openssl rand -hex 32` |
| `SUPABASE_URL` | from step 2 |
| `SUPABASE_SERVICE_ROLE_KEY` | from step 2 |

4. Deploy. Open the site and sign in as the super admin.

On Vercel the Supabase keys are required, because Vercel's disk is not kept between requests.

Online, sign-in is refused until `SESSION_SECRET` is set (the sign-in page says what is missing). Changing it signs everyone out. Changing `SUPER_ADMIN_PASSWORD` signs only you out.

## 4. Adding a gym (super admin)

1. Press **Add gym**. Fill in:
   - the gym's name, city and address
   - the **WhatsApp number** the gym sends messages from (required; only you can change it)
   - the owner's name, login mobile number and password (a password is suggested for you)
   - how long the gym has paid for the software (1 month by default)
2. Save, then press **Send on WhatsApp** to send the owner their login details.
3. Press **Open gym** to set up its plans for them, or let the owner do it. A dark bar shows you are inside a gym; **All gyms** takes you back.

On a gym's page you can:

- **Subscription:** press +1, +3, +6 or +12 months when the gym pays you. Months are added from the paid-till date (or from today if it has passed). The owner sees a notice from 7 days before the end; nothing is blocked.
- **Details:** edit the gym's details and WhatsApp number, call or WhatsApp the gym.
- **Logins:** add more logins, each an *owner* or a *manager* (see below), set a new password, turn a login off, or remove one. Each login needs its own mobile number. A new password or turning a login off signs that person out everywhere.
- **Pause:** a paused gym can't sign in (anyone signed in is sent out on their next tap). Its data is kept. **Turn back on** lets them in again.
- **Delete:** removes the gym and all its members, payments and photos. You must type the gym's exact name first.

The gym list shows each gym's active members and this month's collection, with filters for *Renewal due* and *Paused*, and search by name, city, owner or phone.

## 5. Signing in

- The super admin signs in with **email + password**. Gym logins use **mobile number + password**.
- The super admin goes to the gym list; a gym login goes straight to its own gym.
- 5 wrong passwords block that phone, computer or internet address from that login for 15 minutes. A phone that has signed in before is counted by itself, so a stranger's wrong tries never block the owner's own phone.
- After 50 wrong tries in 15 minutes from devices that never signed in, all new devices have to wait. Setting a new password for a login (on the gym's page) lifts its blocks at once.
- **Sign out** ends that sign-in on the server too, so a copied login cookie stops working. Other phones stay signed in.
- Everyone can change their own password on **Settings**.
- **Owners** can do everything in their gym. **Managers** can't delete anything, or change the gym's settings and plans. They can still add members, renew, take payments, change a member's plan and mark attendance.
- Deleted payments are listed at the bottom of **Payments** for owners, with who deleted each one and when.
- **Speed:** `vercel.json` runs the website in Mumbai (`bom1`), where the Supabase project is. If the database is ever moved, change the region to match; far apart, every page takes seconds.
- **Updating from an older version:** run `supabase/schema.sql` again *before* deploying, or the site will not open until you do. Each gym's oldest login becomes its owner and the others become managers; change this on the gym's page.

## How the main rules work

- **Plan end date:** a 1-month plan from 5 Jan runs until 4 Feb. A plan starting 31 Jan ends on the last day of February.
- **Renewing early:** the new plan starts the day after the current one ends, so no days are lost. An expired member's renewal starts today.
- **Discount:** each plan sale saves the normal price (plan price × how many) and the price actually charged. The difference is shown as "₹X off" on the member page, receipt and reports.
- **Fees due:** price charged + admission fee − payments received. Part payments are allowed, and a payment can't go above what is due.
- **Changing a running plan** (member page, *Change plan*):
  - *Add days* and *Cut days* move the last day. Days already used can't be cut.
  - *Pause* adds the paused days to the end. *End pause* early takes the unused ones back. A pause that has not started has *Cancel pause* in the plan's list of changes. Days can't be cut until the pause is over, ended or cancelled.
  - *Other plan* keeps the start date and the money already paid; any difference shows as fees due. Free days given when the plan was sold are kept unless you untick them.
  - A renewal waiting behind the plan moves by the same number of days. Every change is listed on the member's page.
  - **Plans → Add days to everyone** is for days the gym was closed. If it stops partway, doing it again within an hour with the same days and reason finishes the rest.
- **Attendance** is off for a new gym. The owner turns it on in **Settings**. Turning it off hides it everywhere and keeps the days already marked. *Not coming* means 3 days or more without a visit on a running plan that is not paused.
- **Enquiries** move to *Joined* by themselves when that mobile number is admitted.
- **Reports:** profit is money collected less expenses entered. *Plans renewed* counts plans that ended in the period and were followed by another.
- **Status:**
  - *Active* or *Expiring* (7 days or fewer left)
  - *Expired*
  - *No plan*
  - *Left*: the owner marked them as having left. They are kept out of reminders and counts.
- **WhatsApp reminders and receipts:**
  - The **Reminders** page lists members whose plan ends within the set number of days (2 by default), and expired members for up to 30 days.
  - Pressing *Remind* or *Send on WhatsApp* opens WhatsApp with the message filled in; the person presses Send. Reminders are recorded, so the member leaves today's list. If their end date moves afterwards, they come back on the list near the new date.
  - It uses free `wa.me` links, so there is no cost and no API key. The message goes from whichever WhatsApp is open on that phone, so the screen shows "Send from the gym's WhatsApp: …" as a reminder. Fully automatic sending would need the paid WhatsApp Business API.
  - Messages are edited on **Settings**. `{gym_phone}` puts the gym's number in a message.
- **Receipt numbers** count up separately in each gym, and never go down, even if a payment is deleted.

## Add to home screen

On the phone, open the site in Chrome (Android) or Safari (iPhone), then choose **Add to Home screen**. It opens full screen with its own icon.

## Folder structure

```
supabase/schema.sql          database tables, stats view + photo bucket (run in Supabase)
scripts/seed.mjs             demo gyms for the local file store (logins listed at the top)
src/
  app/
    login/                   sign-in page (mobile number or email + password)
    admin/                   super admin: gym list, add gym, gym page (subscription, logins, pause, delete)
    (app)/                   one gym's screens, with the sidebar / phone tabs
      page.tsx               Home: tiles, reminders banner, renewals, fees due, latest payments
      members/               list + filters + CSV, new admission, member page
      attendance/            mark who came, who has not come (only when turned on)
      enquiries/             people who asked about joining
      expenses/              money spent
      reports/               profit, renewals, plans sold, busy hours
      reminders/             today's WhatsApp list and birthdays
      payments/              collections by date range + CSV
      plans/                 plans and prices
      settings/              gym details, reminder days, message templates, change password
    receipt/[id]/            printable receipt + send on WhatsApp
    api/photo/[id]/          member photos (signed-in gym only)
    api/export/[kind]/       CSV downloads (members, payments, expenses, attendance)
    manifest.ts, pwa-icon/   home-screen app icon and settings
  components/                shared UI: shell, dialogs, plan/payment fields, rows, photo picker
  lib/
    actions.ts               every gym save/delete (server actions, all check sign-in and gym)
    admin-actions.ts         the super admin's actions
    data.ts                  loads one gym and works out status, dues and the reminder list
    store.ts                 Supabase, or the local JSON file; gymStore() limits every query to one gym
    auth.ts                  sign-in, signed cookie, lockout, paused gyms
    login-limit.ts           wrong-password limits, per device
    checks.ts subscription.ts login-share.ts
    dates.ts money.ts phone.ts whatsapp.ts status.ts types.ts look.ts
```

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | run locally with live reload |
| `npm run build` then `npm start` | production build, run locally |
| `npm run typecheck` | TypeScript check |
| `npm run seed` | fill the local file with demo gyms |
