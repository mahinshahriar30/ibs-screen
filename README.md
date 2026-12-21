# IBS-Screen

## 1. TiDB
Create a free Starter instance, open **Connect**, and note host, port, user and password.

## 2. Render (backend)
Push this folder to GitHub. New Web Service: root directory `backend`, build `npm install`, start `npm start`.
Environment variables: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` (`test`), `ADMIN_PASSWORD` (long), `ALLOWED_ORIGIN` (your Vercel URL, no trailing slash).

## 3. Vercel (frontend)
New project: root directory `frontend`, preset Vite. Set `VITE_API_URL` to the Render URL (no trailing slash), then deploy.
Data download: `https://<your-site>/#admin`

## 4. Keep-awake
The server pings itself every 10 minutes. That cannot wake it after a restart or crash, so also add a free monitor
(cron-job.org or UptimeRobot) calling `https://<render-url>/health` every 10 minutes.
One always-on service fits Render's 750 free hours a month only if it is your only free service in that workspace.

## Before real data
- Check the Bangla text (`frontend/src/text.js`) by forward-backward translation.
- Add your information sheet; the consent box refers to one.
- Obtain ethics approval.
- Laxative use (item B3) is not asked, so interpret subtypes with that limitation.

## Mobile app later
Use Capacitor. The PDF button uses browser printing, which will need a PDF plugin there.
