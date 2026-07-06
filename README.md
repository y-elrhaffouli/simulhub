# SimulHub — Conference Interpreting Training Hub

A training platform for conference interpreting students and professors.

Demo accounts (any password works, login is by email only):
- student@interpret.edu
- professor@interpret.edu
- admin@interpret.edu

## Deploy for free, no credit card — step by step

### Part 1: Put this code on GitHub
1. Go to github.com and sign up (free).
2. Click **+** (top right) → **New repository**. Name it `simulhub`, keep it Public,
   click **Create repository**.
3. On the new repo page, click **"uploading an existing file"**.
4. Select every file/folder in this project and drag them into the browser window.
5. Click **Commit changes**.

### Part 2: Deploy on Render
1. Go to render.com → **Get Started** → **Sign up with GitHub**.
2. **New +** → **Web Service** → **Connect** next to your `simulhub` repo.
3. Fill in:
   - Runtime: **Node**
   - Build Command: `npm install && npm run build`
   - Start Command: `npm start`
   - Instance Type: **Free**
4. Click **Create Web Service** and wait for it to say **"Live"**.
5. Your app URL will be shown at the top, like `https://simulhub.onrender.com`.

### Part 3: Keep it from sleeping (UptimeRobot, free)
1. Go to uptimerobot.com → **Register** (free).
2. **+ Add New Monitor** → Type: `HTTP(s)` → paste your Render URL → Interval: `5 minutes`.
3. **Create Monitor**.

This pings your app every 5 minutes so Render never puts it to sleep — visitors
get an instantly-loaded app instead of a 30-60s wake-up delay. Note: pushing new
code to GitHub still triggers a fresh rebuild and resets the demo data back to
the seed accounts; normal visitor traffic does not.

## Run it on your own computer (optional)
```bash
npm install
npm run dev
```
Then open http://localhost:3000

## Other deploy options included in this folder
- `Dockerfile` + `fly.toml` — for deploying to Fly.io instead (requires adding a
  card for identity verification, even though it stays within the free usage
  allowance). Only needed if you want an always-on demo without the UptimeRobot
  workaround.
