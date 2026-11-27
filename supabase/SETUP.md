# Supabase setup

1. Create a Supabase project.
2. Open **SQL Editor**, paste all of `schema.sql`, and run it once. Then run `upgrade_progression_rematches.sql`, `upgrade_room_expiration.sql`, `upgrade_online_flip_stability.sql`, `upgrade_online_endgame_fix.sql`, `upgrade_configurable_rematches.sql`, and `upgrade_memory_rush_setup.sql` to enable progression, challenges, reconnection, configurable rematches, synchronized Memory Rush setup, reliable online turns, and the one-hour room lifetime.
3. Open **Authentication > URL Configuration** and add your local and production URLs.
4. Copy `.env.example` to `.env`.
5. Add the Project URL and public anon key from **Project Settings > API**.
6. Restart `npm run dev` after changing `.env`.

For immediate sign-up during development, disable email confirmation in **Authentication > Providers > Email**. For production, leave confirmation enabled and configure your Site URL and redirect URLs.

Never put the Supabase service-role key in this Vite project. The browser only needs the public anon key; Row Level Security and database functions protect game state.

## Upgrading an existing database

If you already ran an earlier version, run the latest `upgrade_card_categories.sql`, `upgrade_accounts_scores.sql`, `upgrade_public_profile_pictures.sql`, `upgrade_progression_rematches.sql`, `upgrade_room_expiration.sql`, `upgrade_online_flip_stability.sql`, `upgrade_online_endgame_fix.sql`, `upgrade_last_chance_7_lives.sql`, `upgrade_configurable_rematches.sql`, and `upgrade_memory_rush_setup.sql` once in the SQL Editor. Rerun the three deck-aware migrations (`upgrade_card_categories.sql`, `upgrade_last_chance_7_lives.sql`, and `upgrade_configurable_rematches.sql`) after updating to this 75-pair deck so new rooms and rematches use the revised card ranges. The category migration enables multi-category private rooms and automatic board sizing for the complete 75-pair collection. The profile-picture migration makes avatar images publicly readable while keeping uploads owner-only. The progression migration adds same-room rematches, reconnect recovery, levels, achievements, and daily/weekly challenges. The room-expiration migration prevents expired rooms from reconnecting and removes online rooms after one hour. The two online stability migrations prevent overlapping card actions and ensure the final pair can complete, record its leaderboard results, and show the winner screen. The configurable-rematch migration lets the host choose a new mode and category set before the next round. The Memory Rush migration synchronizes board adjustment and preview timing across devices.

For per-mode Top 3 leaderboards, also run the latest `upgrade_mode_leaderboards.sql`. It records authenticated local results and all online room results, returns the player identity needed to highlight only the signed-in player, and lets anonymous visitors read the ranked Top 3 without direct table access.

Password recovery redirects back to the current app address. Add both your local URL (for example `http://localhost:5173`) and deployed production URL under **Authentication > URL Configuration > Redirect URLs**.

## Resend email delivery

The project uses Resend in two secure server-side integrations:

1. **Supabase custom SMTP** delivers confirmation and password-reset emails.
2. **`send-room-invite` Edge Function** delivers branded private-room invitations.

First verify your sending domain in Resend and create an API key. In Supabase, open **Authentication > Email > SMTP Settings** and use:

- Host: `smtp.resend.com`
- Port: `465`
- Username: `resend`
- Password: your Resend API key
- Sender: an address on your verified domain, such as `hello@yourdomain.com`

Then install the Supabase CLI, link the project, and deploy the included function:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase secrets set \
  RESEND_API_KEY="re_your_key" \
  RESEND_FROM_EMAIL="Boricuir Memory <hello@yourdomain.com>" \
  GAME_URL="https://your-production-game-url.com"
npx supabase functions deploy send-room-invite
```

The branded confirmation template is included at `supabase/templates/confirm-signup.html`. Paste its complete contents into **Authentication > Email Templates > Confirm signup** and use `Confirm your Boricuir Memory account` as the subject.

The branded recovery template is included at `supabase/templates/reset-password.html`. Paste it into **Authentication > Email Templates > Reset password** and use `Reset your Boricuir Memory password` as the subject. Both templates load the public game logo from `https://boricuir.sexkul.com/brand/boricuir-clean-brand.png`; deploy the public assets before testing email delivery.

For local Edge Function testing, create `supabase/functions/.env` (it is ignored by git) with the same three values, then run:

```bash
npx supabase start
npx supabase functions serve send-room-invite --env-file supabase/functions/.env
```

`RESEND_API_KEY` must never be added to the Vite `.env` file or prefixed with `VITE_`. The React app invokes the function using the signed-in player's Supabase session. The function verifies that the caller belongs to the waiting room before it sends an invitation.

The Edge Function intentionally uses the Supabase Auth and REST endpoints through native `fetch`. It has no npm imports, so deployment does not depend on `registry.npmjs.org` and avoids DNS-related bundling failures in Codespaces.

`supabase/functions/edge-runtime.d.ts` supplies the local TypeScript declarations for `Deno.env` and `Deno.serve`. This keeps VS Code free of `Cannot find name 'Deno'` errors without downloading external type packages.
