# Our Space — v2 Update & Deploy Guide 🤍

This is the **second version** of the site. All the work lives in the new
`our-space2` folder — your original `our-space` folder is untouched, so you
always have the old version as a backup.

> The original `SETUP.md` (in the `our-space` folder) is left exactly as it was.
> This file is the only guide you need for the new version.

---

## What's new in this version

- 🌙 **Dark mode** — a slider in the sidebar, the mobile menu, and Settings.
  The site remembers your choice on each device (it starts light).
- 🖼️ **Gallery** — a whole new section for shared photo albums. Give an album a
  title, add as many photos as you like, click a photo to enlarge it, and
  collapse/expand albums by tapping their title. Each album has a pencil to edit
  its title and description.
- 👤 **Profile pictures** — set a photo in Settings; it shows up everywhere you
  appear (sidebar, and next to anything you add).
- 📅 **Calendar** — each event can be assigned to **Kinga**, **Dávid**, or
  **Both**, with a colour to match, plus a filter at the top to show just one
  person's events. The calendar also got a visual refresh.
- 🛒 **Shopping** — categories are now **your own**: create the ones you want
  (with a colour) and pick them from the dropdown.
- 📝 **Notes** — fixed the bug where typing kicked you out, and added a pencil
  icon to edit a note.
- ✨ Fixed the layout overlaps on phones/tablets (including the meal star
  ratings) and the settings button's hover area, and refreshed the menu so
  **Notes** and **Gallery** are their own items on the home page and sidebar.

Your existing data (events, meals, notes, lists, goals, savings) is **kept**.

---

# Part 1 — Update your LIVE website

There are two steps: update the database, then put the new code online.

## Step 1 — Update the database (2 minutes, keeps all your data)

1. Go to **https://supabase.com** → open your existing **our-space** project.
2. In the left sidebar open **SQL Editor** → **+ New snippet**.
3. Open the file **`our-space2/supabase/migration-v2.sql`**, copy **everything**
   in it, paste it in, and press **Run**.
4. You should see *“Success. No rows returned.”* ✅

That's it for the database. This only **adds** the new features (event owners,
custom shopping categories, profile pictures, and the gallery). Nothing you
already have is deleted. It's safe to run more than once.

> Note: your old shopping items that used the built-in categories will simply
> appear under **“Uncategorised”** until you pop them into one of your new
> categories. Nothing is lost.

## Step 2 — Put the new code online

Your site is built from a GitHub repository that Vercel deploys. We'll point it
at the new `our-space2` folder. Pick whichever option feels easier — the result
is the same.

### Option A (recommended): reuse your existing Vercel project

1. **Publish the new folder to GitHub** (using GitHub Desktop, like last time):
   - **File → Add local repository →** choose the **`our-space2`** folder.
   - If it says it isn't a repository yet, click **create a repository**, then
     **Publish repository** — keep **Private** ticked. Name it `our-space2`.
2. **Point Vercel at it:**
   - Go to **https://vercel.com** → open your existing **our-space** project.
   - **Settings → Git →** *Connect Git Repository* (or *Disconnect* then connect)
     → choose the new **`our-space2`** repo.
   - Still in **Settings → General → Root Directory**: make sure it's **empty**
     (the new repo's root already *is* the app). If it says `our-space`, clear it.
   - Your two Environment Variables and your **domain stay exactly as they are** —
     you don't need to change them.
3. Go to **Deployments → ⋯ → Redeploy** (or just push once from GitHub Desktop).
   In a minute your normal web address shows the new version. 🎉

### Option B: brand-new Vercel project, then move your domain

1. Publish `our-space2` to GitHub as in Option A, step 1.
2. In Vercel: **Add New… → Project →** import the **`our-space2`** repo.
3. Add the same two **Environment Variables** (from Supabase → Settings → API):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. **Deploy**, and check the temporary `...vercel.app` link works.
5. Move your domain: in the **old** project **Settings → Domains** remove your
   domain, then in the **new** project **Settings → Domains** add it back.

---

# Part 2 — Deploy from scratch (a fresh install)

If you ever want to set the new version up completely fresh (new Supabase +
new Vercel), follow the original **`our-space/SETUP.md`** steps, with two small
differences:

1. Use the **`our-space2`** folder everywhere it says `our-space`.
2. In **Part 1** of that guide, paste **`our-space2/supabase/schema.sql`**
   instead of the old schema. This single file already creates **everything** —
   all tables, security, live-sync, and the three photo storage buckets
   (`meal-photos`, `gallery-photos`, `avatars`).

Everything else (creating your two logins, turning off public sign-ups,
deploying to Vercel, connecting your domain) is exactly the same.

---

## If something isn't working

- **Gallery or profile photos won't upload** → re-run
  `our-space2/supabase/migration-v2.sql` (Part 1, Step 1). It creates the photo
  storage buckets. Running it again is always safe.
- **New shopping categories don't save**, or **calendar owner tags don't stick**
  → same fix: re-run the migration; it adds those pieces.
- **The site can't connect / shows the login but won't sign in** → in Vercel,
  double-check the two Environment Variables match your Supabase **Project URL**
  and **anon public** key, then **Redeploy**.
- **I want to go back to the old version** → your untouched `our-space` folder is
  still there; you can redeploy it any time.

Enjoy the new bits. 🤍
