# Budgy — Family Budget Tracker

A responsive React + Vite budgeting app with a local demo mode and an optional shared cloud backend (Supabase/PostgreSQL). The interface follows the supplied purple Budgy concept.

## Requirements
- Node.js 20 LTS or newer
- Git
- A GitHub account
- Optional: Supabase account for shared cloud data

## Run on your Mac
```bash
npm install
cp .env.example .env
npm run dev
```
Open the local URL printed by Vite (usually http://localhost:5173). Without Supabase credentials the app runs in Demo Mode and stores sample changes in this browser only.

## Enable shared accounts
1. Create a project at https://supabase.com.
2. Open SQL Editor and run all of `supabase/schema.sql`.
3. In Project Settings > API, copy Project URL and anon/public key.
4. Put them in `.env` as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
5. Restart `npm run dev`, register an account, create a family, then share its invite code.
6. Never put a Supabase `service_role` key in frontend code or commit `.env`.

## Build and deploy
```bash
npm run build
```
Deploy the repository to Vercel as a Vite project. Add the two `VITE_SUPABASE_*` environment variables in Vercel Project Settings, then redeploy. Share the deployed HTTPS URL; on supported phones use the browser's Add to Home Screen / Install option.

## Features
- Responsive dashboard and mobile bottom navigation
- Income and expense entries
- Category budgets and overspending warnings
- Spending reports and charts
- Family creation and invite-code joining in cloud mode
- Local demo mode for classroom demonstration

## Important scope notes
- Demo mode is local to one browser and does not synchronize between devices.
- Cloud mode requires a configured Supabase project and deployed frontend.
- AI-powered recommendations, native App Store / Google Play packages, bank integrations, notifications and production security review are not included in this starter version.
- Before real financial use, review database policies, add tests, backups, rate limits and privacy documentation.
# Buddy
