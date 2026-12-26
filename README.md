# jryati

[فتح موقع جريتي · Open Jryati](https://oualidbhd.github.io/jryati/)

A browser-based running journal in Moroccan Darija. The public edition starts with an empty journal. It includes a 5 km pace calculator, editable sessions, training goals, comparison charts, JSON backup and restore, and Apple Health running-summary imports.

## Run locally

Use Node.js 22 or later. Run `npm ci`, `npm run build`, then `npm start` and open http://127.0.0.1:8080. For a type check, run `npx tsc --noEmit` after installing dependencies.

## GitHub Pages

Pages serves the root of gh-pages. Pushes to main run the type check and production build. The Publish Jryati workflow syncs the generated site to gh-pages and requests a Pages build. Edit main only. To publish again, run Publish Jryati from Actions on main.

## Accounts and data

The static client loads a sign-in screen. Supabase Auth validates passwords. The email typed in the form is a login identifier only. It is converted to a deterministic internal alias in the browser. No mailbox verification or password recovery is provided. Do not rely on these identifiers as proof of email ownership. Use a password manager.

Sessions live in memory only. Reloading, leaving the page or reaching token expiry requires signing in again. Each account owns a separate journal in Supabase Postgres with row-level security. Version checks prevent stale edits from overwriting newer saves. The public repository contains only public client configuration. The service key stays in the Edge Function environment.

Apple Health files are parsed on the device. Saved running summaries, notes, goals and any injury information are stored in the account. No GPS tracks are uploaded. Shortcut URLs may remain in browser history. Pair shortcuts again for each account and device.

Use Settings to export or restore a private JSON backup. A restore replaces the signed-in account's journal. Older device-only journals have no verified owner and are never automatically attached to accounts. Keep backups private.

## Backend

The database migration and the signup function are under supabase/. The signup endpoint permits the production Pages origin. Use a separate Supabase project and configure that origin and the public keys for a development environment. The Pages workflow never deploys backend changes.

The 5 km estimate is a descriptive summary of up to three recent tests or races. It is not a medical assessment or a prediction guarantee.

Font notices are in `public/Inter.txt` and `public/Noto.txt`.
