# SimulHub — Conference Interpreting Training Hub

A training platform for conference interpreting students and professors: students
practice interpreting recorded/text prompts, submit renditions, and get rubric-based
feedback from professors; professors manage courses, materials, and grading; admins
manage users and the material database.

Stack: React 19 + Vite (frontend), Express (backend/API), a JSON file as the
database (`server-data/db.json`), local disk for uploaded audio (`server-data/uploads/`).
This is intentionally simple so it costs nothing to run — good for testing, not
intended for production-scale traffic.

## Run locally

```bash
npm install
npm run dev
```
Open http://localhost:3000. Demo accounts (any password, login is by email only):
- student@interpret.edu
- professor@interpret.edu
- admin@interpret.edu

## Deploy a live demo for free — Fly.io

Fly's free allowance (3 small shared-cpu VMs + 3GB persistent volume storage) is
enough to run this app always-on with no cold starts and with data that survives
restarts — good for an actual live demo, not just quick testing.

1. Install the CLI and sign up (no credit card required for the free allowance):
   ```bash
   curl -L https://fly.io/install.sh | sh
   fly auth signup
   ```
2. From this project folder, create the app (it will detect the included `fly.toml`):
   ```bash
   fly launch --no-deploy
   ```
   If it asks to overwrite `fly.toml`, say no — the one in this repo is already
   configured (always-on machine, persistent volume mount, correct port, Paris
   region for lower latency). Fly app names are globally unique, so if `simulhub`
   is taken it'll ask you to pick another — update the `app` line in `fly.toml`
   to match.
3. Create the persistent volume for the database/uploads (must match the volume
   name in `fly.toml`, `simulhub_data`, and the region in `primary_region`):
   ```bash
   fly volumes create simulhub_data --size 1 --region cdg
   ```
4. Deploy:
   ```bash
   fly deploy
   ```
5. Open it:
   ```bash
   fly open
   ```

This keeps one machine running continuously (`min_machines_running = 1`,
`auto_stop_machines = false`), so there's no 30-60s wake-up delay like a typical
free-tier "sleeps when idle" host. Data in `server-data/` (the JSON "database"
and uploaded audio) lives on the volume and survives restarts and redeploys.

To push updates later, just run `fly deploy` again from this folder — the volume
data is untouched by redeploys.

## Alternative — Render.com (simpler setup, but sleeps when idle)

If you'd rather not install a CLI, `render.yaml` is included for Render's free
web service tier. Push this repo to GitHub, then in the Render dashboard:
**New → Blueprint** → select the repo → deploy. Note: Render's free tier spins
down after ~15 min idle (slow wake-up) and its filesystem is not persistent
across redeploys, so it's better suited to casual testing than a live demo.


## Project structure
- `server.ts` — Express API + serves the built frontend in production
- `src/` — React frontend (dashboards for student/professor/admin)
- `server-data/` — generated at runtime, not committed to git
