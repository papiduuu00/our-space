# Our Space 🤍

A private, login-gated web app for two people (Kinga & Dávid) to share their
everyday life together. Nothing is visible until you sign in, and only two
accounts can ever exist.

## What's inside

- **Home** — a warm dashboard: greeting, days-together counter, a shared
  “note of the day”, and at-a-glance widgets for everything below.
- **Calendar** — a shared month calendar; both of you add events and plans,
  colour-coded, with an upcoming list.
- **Shopping list** — add items, sort them into categories, tick them off,
  clear the basket. See who added what.
- **Cookbook** — every meal you've cooked together, with photo uploads,
  a star rating, the date, and the recipe / notes.
- **Notes** — a shared notepad for the little things; pin the important ones.
- **Goals & savings** — log goals, plans, ideas and date ideas, and track
  savings goals with progress bars.

Everything syncs **live** between your devices in real time.

## 👉 To set it up and put it online

Follow **[SETUP.md](./SETUP.md)** — a step-by-step, no-code guide
(Supabase + Vercel, both free).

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
      calendar/  shopping/  meals/  notes/  goals/
  components/         Shell, modals, toast, shared UI
  hooks/              Session, realtime table sync, couple settings
  lib/                Supabase clients, types, formatting, constants
  proxy.ts            Auth gate (Next.js 16 "proxy" = middleware)
supabase/schema.sql   One-click database + storage + realtime setup
```

## Local development

Create `.env.local` from `.env.local.example`, fill in your Supabase URL and
anon key, then:

```bash
npm install
npm run dev
```
