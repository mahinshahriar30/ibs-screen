# IBS-Screen

A bilingual (English / Bangla) web application that screens university and medical college students for Irritable Bowel Syndrome (IBS) using the Rome IV criteria. It was built for a thesis study and can optionally collect anonymous responses for research.

> **IBS-Screen is a screening tool, not a diagnostic tool.** A result does not confirm or exclude IBS or any other condition.

---

## Table of contents

1. [Features](#features)
2. [How the screening works](#how-the-screening-works)
3. [Tech stack](#tech-stack)
4. [Project structure](#project-structure)
5. [Running locally](#running-locally)
6. [Database schema](#database-schema)
7. [Deployment](#deployment)
8. [Environment variables](#environment-variables)
9. [Collecting and exporting data](#collecting-and-exporting-data)
10. [Testing](#testing)
11. [Privacy and data handling](#privacy-and-data-handling)
12. [Before collecting real data](#before-collecting-real-data)
13. [Known limitations](#known-limitations)
14. [Roadmap](#roadmap)

---

## Features

- Rome IV-based IBS screening in about 3–5 minutes
- English and Bangla, switchable at any time from the top-right corner
- Respondent details screen (age, gender, university or medical college), restricted to ages 18 and over
- Safety check that gives a "see a clinician soon" result when a warning symptom is reported
- Bristol stool chart with pictures on the stool type screen
- IBS subtype result (IBS-C, IBS-D, IBS-M, IBS-U)
- Printable PDF summary of the result
- Optional, anonymous sharing of answers for research, only with the respondent's agreement
- Password-protected research data download (CSV)
- Screening logic kept separate from the interface, so it can be reused in a mobile app

## How the screening works

Every respondent answers all questions before a result is shown. The result is then calculated in this order:

| Order | Check                                                                                                                                                           | Outcome                                           |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| 1     | Any warning symptom reported (blood in stool, unintentional weight loss, night-time symptoms, fever with bowel symptoms, family history of bowel cancer or IBD) | **See a clinician soon**. No IBS result is shown. |
| 2     | Abdominal pain on fewer than 1 day per week                                                                                                                     | **Criteria not met**                              |
| 3     | Fewer than 2 of 3 linked features (relief or worsening after a bowel movement, change in frequency, change in stool appearance)                                 | **Criteria not met**                              |
| 4     | Symptoms not present in the last 3 months, or onset less than 6 months ago                                                                                      | **Criteria not met**                              |
| 5     | All criteria met                                                                                                                                                | **Screen positive**, with a likely subtype        |

**Subtype** is based on how often abnormal bowel movements were hard or lumpy (Bristol types 1–2) and loose or watery (types 6–7), where "a quarter or more of the time" counts as frequent:

| Hard or lumpy | Loose or watery | Subtype |
| ------------- | --------------- | ------- |
| Frequent      | Not frequent    | IBS-C   |
| Not frequent  | Frequent        | IBS-D   |
| Frequent      | Frequent        | IBS-M   |
| Not frequent  | Not frequent    | IBS-U   |

The rules are implemented in `frontend/src/rules.js`.

## Tech stack

| Layer     | Technology                            |
| --------- | ------------------------------------- |
| Front end | React 18, Vite                        |
| Back end  | Node.js (20.6 or later), Express      |
| Database  | TiDB Cloud Starter (MySQL compatible) |
| Hosting   | Vercel (front end), Render (back end) |

## Project structure

```
.
├── frontend/
│   ├── index.html
│   ├── package.json
│   └── src/
│       ├── main.jsx          # Screens and application flow
│       ├── Admin.jsx         # Research data download page
│       ├── rules.js          # Rome IV screening rules
│       ├── rules.test.js     # Tests for the screening rules
│       ├── text.js           # English and Bangla text
│       └── style.css
├── backend/
│   ├── package.json
│   └── server.js             # API, validation, CSV export
└── README.md
```

## Running locally

### Prerequisites

- Node.js 20.6 or later
- A TiDB Cloud Starter instance (the back end connects over TLS, so a local MySQL server without TLS will not work as is)

### 1. Clone the repository

```bash
git clone https://github.com/<your-username>/ibs-screen.git
cd ibs-screen
```

### 2. Start the back end

```bash
cd backend
npm install
```

Create `backend/.env` (see [Environment variables](#environment-variables)), then run:

```bash
node --env-file=.env server.js
```

The API runs on `http://localhost:4000`. The table is created automatically on first start.

### 3. Start the front end

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The app runs on `http://localhost:5173`. The research data page is at `http://localhost:5173/#admin`.

## Database schema

The back end creates this table automatically at startup. You only need to run it by hand if you want to prepare the database in advance.

```sql
CREATE DATABASE IF NOT EXISTS ibs_screen;
USE ibs_screen;

CREATE TABLE IF NOT EXISTS responses (
  id            VARCHAR(40) PRIMARY KEY,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  lang          VARCHAR(2),
  rules_version VARCHAR(10),
  age           INT,
  gender        VARCHAR(10),
  place         VARCHAR(20),
  safety        VARCHAR(100),
  pain          VARCHAR(10),
  features      VARCHAR(30),
  recent        VARCHAR(3),
  onset         VARCHAR(3),
  hard          VARCHAR(5),
  loose         VARCHAR(5),
  result        VARCHAR(10),
  subtype       VARCHAR(10)
);
```

The `id` is a random value created in the respondent's browser. It prevents duplicate rows if a submission is retried. Multiple answers (such as safety items) are stored as values separated by semicolons.

## Deployment

Deploy in this order: database, back end, front end.

### 1. Database (TiDB Cloud)

1. Create a free **Starter** instance and open **Connect**.
2. Generate a password and note the host, port, user and password.

### 2. Back end (Render)

1. Create a **New → Web Service** from this repository.
2. Use these settings:

   | Setting        | Value         |
   | -------------- | ------------- |
   | Root Directory | `backend`     |
   | Build Command  | `npm install` |
   | Start Command  | `npm start`   |
   | Instance Type  | Free          |

3. Add the [environment variables](#environment-variables) for the back end.
4. After deployment, open `https://<your-service>.onrender.com/health`. It should respond with `ok`.

### 3. Front end (Vercel)

1. Import this repository as a new project.
2. Set **Root Directory** to `frontend` (framework preset: Vite).
3. Add the environment variable `VITE_API_URL` with your Render address.
4. Deploy, then copy the site address into the back end's `ALLOWED_ORIGIN` variable on Render.

Vite reads `VITE_API_URL` at build time, so redeploy the front end whenever you change it.

### Keeping the free back end awake

Free Render services sleep after a period of inactivity, and waking one can take about a minute.

- The back end pings its own `/health` address every 10 minutes while it is running.
- A self-ping cannot wake a service that is already asleep or has restarted, so also create a free monitor (for example on cron-job.org or UptimeRobot) that requests `https://<your-service>.onrender.com/health` every 10 minutes.
- The front end also calls `/health` when it opens, so the back end starts waking while the respondent completes the screening.
- Render's free monthly hours are enough for one always-on service per workspace.

## Environment variables

### Back end (`backend/.env` locally, Render dashboard in production)

| Variable         | Description                                                                 |
| ---------------- | --------------------------------------------------------------------------- |
| `DB_HOST`        | TiDB host                                                                   |
| `DB_PORT`        | TiDB port (default `4000`)                                                  |
| `DB_USER`        | TiDB user, including its prefix                                             |
| `DB_PASSWORD`    | TiDB password                                                               |
| `DB_NAME`        | Database name (`ibs_screen`)                                                |
| `ADMIN_PASSWORD` | Password for the research data download. Use a long, unique value.          |
| `ALLOWED_ORIGIN` | Front end address, with no trailing slash (default `http://localhost:5173`) |
| `PORT`           | Set automatically by Render (default `4000`)                                |

### Front end (`frontend/.env` locally, Vercel dashboard in production)

| Variable       | Description                                                                |
| -------------- | -------------------------------------------------------------------------- |
| `VITE_API_URL` | Back end address, with no trailing slash (default `http://localhost:4000`) |

Never commit `.env` files or passwords to Git. `.gitignore` already excludes `.env`.

## Collecting and exporting data

Open `https://<your-site>/#admin`, enter the admin password and choose **Download spreadsheet**. The file `ibs-responses.csv` opens in Excel or Google Sheets and contains one row per shared response.

Only respondents who consent and choose to share are included, so the dataset is a self-selected sample and should be described that way in the thesis.

## Testing

The screening rules have automated tests covering every result and subtype:

```bash
cd frontend
npm test
```

After deploying, complete one screening with sharing ticked and confirm the response appears in the download. Delete test rows before real data collection starts:

```sql
DELETE FROM ibs_screen.responses;
```

This removes every row, so run it only before collection begins.

## Privacy and data handling

- Without the respondent's agreement, answers never leave their device. The result and PDF are produced in the browser.
- With agreement, the answers listed in the [schema](#database-schema) are sent to the back end. No name, email, phone number or other direct identifier is requested or stored.
- The back end validates every field and rejects submissions from respondents under 18.
- If sending fails, the response is kept in the browser and retried on the next visit.
- Hosting services may record technical details of a visit (such as the IP address) in their own logs. Consent text should not promise that nothing at all is recorded.
- The export endpoint requires the admin password.

## Before collecting real data

- [ ] Obtain ethics approval
- [ ] Prepare the participant information sheet referred to by the consent statement
- [ ] Have the Bangla text in `frontend/src/text.js` checked by forward-backward translation
- [ ] Choose a long, unique `ADMIN_PASSWORD`
- [ ] Delete test responses from the database
- [ ] Set up the uptime monitor for `/health`

## Known limitations

- Laxative use is not asked, so subtype results should be interpreted with that limitation.
- Age, gender and study place are asked before consent is given. They are kept only on the device unless the respondent consents and shares.
- Anyone with a link can submit data, so the dataset may contain responses from people outside the target group.
- The PDF summary uses the browser's print-to-PDF function.

## Roadmap

- Convert to an Android and iOS app (for example with Capacitor). The screening rules in `rules.js` are independent of the interface and can be reused as they are.
- Replace browser printing with a native PDF or share plugin in the mobile app.

---

## Disclaimer

IBS-Screen does not replace medical advice, diagnosis or treatment. Anyone with persistent or worrying bowel symptoms should see a qualified clinician.
