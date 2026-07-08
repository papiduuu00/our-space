# Our Space 🤍 (v2)

A private, login-gated web app for two people (Kinga & Dávid) to share their
everyday life together. Nothing is visible until you sign in, and only two
accounts can ever exist.

> This is **version 2**. The original version lives in the sibling `our-space`
> folder and is left untouched as a backup.

## What's inside

- **Home** — a warm dashboard: greeting, days-together counter, a shared
  “note of the day”, and at-a-glance widgets for every section.
- **Calendar** — a shared month calendar; assign events to Kinga, Dávid or Both,
  colour-coded, with a per-person filter and an upcoming list.
- **Shopping list** — add items, sort them into **your own custom categories**,
  tick them off, clear the basket. See who added what.
- **Cookbook** — every meal you've cooked together, with photo uploads,
  a star rating, the date, and the recipe / notes.
- **Notes** — a shared notepad for the little things; pin and edit them.
- **Gallery** — shared photo albums you can collapse/expand, with a lightbox
  viewer, titles + descriptions, and unlimited photos per album.
- **Goals & savings** — log goals, plans, ideas and date ideas, and track
  savings goals with progress bars.
- **Dark mode** and **profile pictures**, set from Settings.

Everything syncs **live** between your devices in real time.

## 👉 To deploy the update (or set it up fresh)

Follow **[UPDATE.md](./UPDATE.md)** — how to push these changes to your live
site (keeping all your data) and how to deploy from scratch. The original
step-by-step install guide is in **[SETUP.md](./SETUP.md)**.

## Tech

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS v4** with a custom warm, clean-modern design system
- **Supabase** — auth, Postgres database, storage, and realtime
- **date-fns** and **lucide-react** icons

## Project structure

```
src/
  app/
    login/            Login screen (the gate)
    (app)/            Everything behind auth
      page.tsx        Home dashboard
      calendar/  shopping/  meals/  notes/  gallery/  goals/
  components/         Shell, modals, lightbox, theme toggle, shared UI
  hooks/              Session, theme, realtime table sync, couple settings
  lib/                Supabase clients, types, formatting, constants
  proxy.ts            Auth gate (Next.js 16 "proxy" = middleware)
supabase/schema.sql       Full one-click setup (fresh install)
supabase/migration-v2.sql Add v2 features to an existing v1 database
```

## Local development

Create `.env.local` from `.env.local.example`, fill in your Supabase URL and
anon key, then:

```bash
npm install
npm run dev
```
