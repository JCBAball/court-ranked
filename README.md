# Court Ranked — live basketball power rankings

This is a deployable React + Supabase app. It preserves the current 20-player list and their current scores, supports unlimited UP/DOWN taps, and streams leaderboard changes to everyone who has the page open.

## 1. Create the Supabase database

1. Create a project at https://supabase.com.
2. Open **SQL Editor → New query**.
3. Paste and run the full `supabase/schema.sql` file from this project.
4. In **Project Settings → API**, copy the Project URL and the public anon/publishable key.

The SQL creates the `players` table, safe atomic voting function, public read/add/remove policies, realtime updates, and seeds the existing 20 players only if the table is empty.

## 2. Configure the app

1. Install Node.js (LTS) from https://nodejs.org.
2. In this folder, copy `.env.example` to `.env`.
3. Fill in your Supabase values:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY
```

Use only the public anon/publishable key in the browser. **Never put a Supabase service-role key in this app.**

## 3. Run it

```bash
npm install
npm run dev
```

Open the local URL Vite prints (usually http://localhost:5173).

## 4. Publish it for your group

1. Push this folder to a GitHub repository.
2. Create a project at https://vercel.com and import that repository.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel → Project Settings → Environment Variables.
4. Deploy. Send the resulting public URL to your group.

## Voting and access

- Anyone with the URL can view the leaderboard, add/remove players, and vote.
- Every UP click adds one point; every DOWN click subtracts one point. There is no one-vote limit.
- Votes are atomic database updates, so simultaneous taps do not overwrite each other.
- Supabase Realtime broadcasts player changes to connected browsers.

## Important public-link tradeoff

This is intentionally an open group leaderboard: anyone with the link can vote, add players, or remove players. There is no account sign-in or per-person vote limit, so people can vote repeatedly and visitors could also spam or remove entries. If you want public viewing but only invited people editing/deleting, add authentication and stricter policies before sharing widely.
