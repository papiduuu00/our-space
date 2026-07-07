# Our Space — Setup & Deploy Guide 🤍

This is a private website just for the two of you. Nothing shows until you log
in, and only the two accounts you create can get in.

You don't need to write any code. Just follow these steps in order. Take your
time — it's about 20–30 minutes, once.

There are three free accounts involved:

| Service | What it does | Link |
|--------|--------------|------|
| **Supabase** | Your login + database + photo storage | https://supabase.com |
| **GitHub** | Stores the code so Vercel can deploy it | https://github.com |
| **Vercel** | Puts the site online and connects your domain | https://vercel.com |

All three are free for something this size.

---

## Part 1 — Create the database (Supabase)

1. Go to **https://supabase.com** and click **Start your project** → sign in
   with GitHub or email.
2. Click **New project**.
   - **Name:** `our-space`
   - **Database Password:** click *Generate a password* and **save it somewhere**
     (you won't need it often, but keep it).
   - **Region:** pick the one closest to you (e.g. *Central EU (Frankfurt)*).
   - Click **Create new project** and wait ~2 minutes for it to finish.

3. In the left sidebar open **SQL Editor** → click **+ New snippet**.
4. Open the file **`supabase/schema.sql`** from this project, copy **everything**
   in it, paste it into the editor, and click **Run** (bottom right).
   You should see *“Success. No rows returned.”* — that means it worked. ✅

### Create your two logins

5. In the sidebar go to **Authentication → Users → Add user → Create new user**.
   - Enter **Kinga's** email + a password.
   - ✅ Tick **Auto Confirm User** (so she can log in right away).
   - Click **Create user**.
6. Do the same again for **Dávid**.
7. Now lock the door: go to **Authentication → Sign In / Providers**
   (or **Providers → Email**) and **turn OFF “Allow new users to sign up.”**
   From now on, only your two accounts exist. Nobody can register.

### Copy your two keys

8. Go to **Project Settings (gear icon) → API**. Keep this tab open — you'll need:
   - **Project URL** (looks like `https://abcxyz.supabase.co`)
   - **anon public** key (a long string, under *Project API keys*)

---

## Part 2 — Put the code on GitHub

If you already know Git, just push this `our-space` folder to a new repo and skip
to Part 3. Otherwise, the easy way:

1. Go to **https://github.com/new** and create a repository named `our-space`
   (set it to **Private**). Don't add a README.
2. Install **GitHub Desktop** (https://desktop.github.com) — it's the no-terminal way.
3. In GitHub Desktop: **File → Add local repository** → choose this `our-space`
   folder → **create a repository** → **Publish repository** (keep *Private* ticked).

That's it — your code now lives safely in your private GitHub repo.

---

## Part 3 — Put the site online (Vercel)

1. Go to **https://vercel.com** → **Sign up** with your GitHub account.
2. Click **Add New… → Project**, find your `our-space` repo, click **Import**.
3. **Important settings** before deploying:
   - **Root Directory:** if the code is inside an `our-space` subfolder, click
     *Edit* and select `our-space`. (If your repo's root already contains
     `package.json`, leave it as is.)
   - **Framework Preset:** Next.js (it detects this automatically).
   - Expand **Environment Variables** and add these two (from Part 1, step 8):

     | Name | Value |
     |------|-------|
     | `NEXT_PUBLIC_SUPABASE_URL` | your Project URL |
     | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your anon public key |

4. Click **Deploy** and wait ~1–2 minutes. 🎉
5. Vercel gives you a link like `our-space-xxxx.vercel.app`. Open it — you should
   see the **Our Space** login screen. Sign in with one of the accounts you made.

---

## Part 4 — Connect your own domain

1. In your Vercel project go to **Settings → Domains**.
2. Type your domain (e.g. `ourspace.com` or `us.yourname.com`) and click **Add**.
3. Vercel shows you a DNS record to add. Log in to wherever you bought the domain
   and add the record it shows (usually an **A record** or **CNAME**).
4. Wait a few minutes — Vercel will show a green check when it's live and give you
   a free HTTPS padlock automatically.

Done! Your private space now lives at your own address.

---

## Everyday use

- Open your domain on **any phone or laptop**, log in, and you both see the same
  live data. Add a shopping item on your phone and it appears on the other's
  screen within a second.
- Change your display name, colour, or your **“Together since”** date any time in
  **Settings** (gear icon / *More* on mobile).
- You can even **“Add to Home Screen”** on your phones so it feels like an app.

---

## If something isn't working

- **“That email and password don't match.”** — Make sure you created the user in
  Supabase (Part 1) *and* ticked **Auto Confirm User**. You can reset a password in
  Supabase → Authentication → Users → (⋯) → *Send password recovery* / edit user.
- **Photos won't upload** — re-run `supabase/schema.sql` (Part 1, step 4); it
  creates the photo storage bucket. Running it again is safe.
- **Changes don't appear live on the other phone** — re-run the schema; the last
  section turns on real-time sync.
- **The site says it can't connect** — double-check the two Environment Variables
  in Vercel exactly match your Supabase URL and anon key, then **Redeploy**
  (Vercel → Deployments → ⋯ → Redeploy).

---

## Running it on your own computer (optional, for tinkering)

1. Install **Node.js 20+** from https://nodejs.org
2. In this folder, create a file named **`.env.local`** (copy `.env.local.example`)
   and fill in the same two Supabase values.
3. In a terminal here, run:
   ```bash
   npm install
   npm run dev
   ```
4. Open **http://localhost:3000**.

Enjoy your little corner of the internet. 🤍
