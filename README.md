# Student Task Manager

A full-stack student productivity web application for tracking assignments, exams, projects, and deadlines with an analytics dashboard, task filtering, and JWT authentication.

## Live Website Preview

https://task-manager-mx2dgdxk2-shreyash-bonde-275s-projects.vercel.app/

## Tech Stack

- **Frontend**: Vite, Vanilla JavaScript (ES Modules), Bootstrap 5, Bootstrap Icons
- **Backend**: Node.js, Express, Mongoose (MongoDB), JWT (`jsonwebtoken`), `bcryptjs`
- **Deployment**: GitHub + Vercel (Static Frontend + `/api` Express Serverless Function) + MongoDB Atlas

## Project Structure

```text
student-task-manager/
├── api/
│   └── index.js             # Vercel serverless entry point exporting Express app
├── client/
│   ├── index.html           # Vite HTML entry point
│   ├── public/favicon.svg   # App favicon
│   └── src/
│       ├── components/      # API client, auth helpers, layout shell, utilities
│       ├── page/            # Login, register, dashboard, tasks, forms, detail, 404
│       ├── main.js          # Hash router & app initialization
│       └── style.css        # Custom Bootstrap theme overrides
├── server/
│   ├── config/db.js         # Serverless-safe cached MongoDB connection
│   ├── controllers/         # Auth, dashboard, and task request handlers
│   ├── middleware/          # JWT auth & centralized error handler
│   ├── models/              # Mongoose User and Task schemas
│   ├── routes/              # Express API routers
│   ├── app.js               # Configured Express application
│   └── server.js            # Standalone HTTP server entry point
├── .env.example             # Environment variable template
├── vercel.json              # Vercel build and rewrite rules
└── vite.config.mjs          # Vite root, proxy, and build output config
```

---

## 1. Prerequisites

Before starting, make sure you have:

- **Node.js 22+** (`24.x` recommended) and `npm` — verify with `node --version`
- **Git** — verify with `git --version`
- **MongoDB**: either a local MongoDB server (`mongodb://localhost:27017`) for local development or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (required for Vercel deployment)
- A **GitHub** account and a **Vercel** account

---

## 2. How to Start Locally (Step by Step)

### Step 1: Install dependencies

Open a terminal in the project root (`student-task-manager`) and run:

```bash
npm install
```

### Step 2: Create and configure `.env`

Copy `.env.example` into a new `.env` file:

- **Windows (PowerShell)**:
  ```powershell
  Copy-Item .env.example .env
  ```
- **macOS / Linux**:
  ```bash
  cp .env.example .env
  ```

Generate a strong random `JWT_SECRET` using Node:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Open `.env` and fill in your values:

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/student-task-manager
JWT_SECRET=paste-your-generated-64-char-hex-secret-here
CLIENT_URL=http://localhost:5173
```

> **Note**: If you do not have MongoDB installed locally, follow [Section 3](#3-set-up-a-free-mongodb-atlas-database) first and paste your MongoDB Atlas `mongodb+srv://...` connection string into `MONGODB_URI`.

### Step 3: Run the app in development mode

Start both the Express API (`localhost:3000`) and Vite frontend (`localhost:5173`) together:

```bash
npm run dev:all
```

*(Alternatively, run `npm run dev:server` in one terminal and `npm run dev` in a second terminal.)*

Once running:
1. Open **`http://localhost:5173`** in your browser.
2. Verify the backend is responding at **`http://localhost:3000/api/health`** (returns `{"status":"ok",...}`).
3. Register a new account, log in, and create a task to confirm database connectivity.

### Step 4 (Optional): Test the production build locally

To test the exact compiled static bundle served by Express (without the Vite dev server):

```bash
npm run build
npm start
```

Then open **`http://localhost:3000`** in your browser.

---

## 3. Set Up a Free MongoDB Atlas Database

Vercel serverless functions cannot connect to `localhost`, so production requires a cloud database like MongoDB Atlas:

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/atlas) and click **Create** to provision a free **M0** shared cluster.
2. Go to **Security -> Database Access -> Add New Database User**, create a username and strong password (avoid special characters like `@`, `:`, `/` or URL-encode them), and grant **Read and write to any database**.
3. Go to **Security -> Network Access -> Add IP Address**, choose **Allow Access from Anywhere (`0.0.0.0/0`)** so Vercel's dynamic serverless IPs can connect, and click **Confirm**.
4. Go to **Database -> Connect -> Drivers**, copy your connection string, and insert the database name (`student-task-manager`) before the `?` query parameters:

   ```text
   mongodb+srv://<username>:<password>@<cluster-url>/student-task-manager?retryWrites=true&w=majority
   ```

---

## 4. Push the Project to GitHub (Step by Step)

1. Go to [GitHub](https://github.com/new) and create a **new empty repository** (do **not** check "Add a README" or "Add .gitignore" — this project already has both).
2. In your project folder, initialize Git and check which files will be committed:

   ```bash
   git init
   git status
   ```

   **Important check**: Verify that `.env` and `node_modules` do **not** appear in `git status` (`.gitignore` already excludes them).
3. Stage, commit, and push to your GitHub repository:

   ```bash
   git add .
   git commit -m "Initial production-ready commit"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```

---

## 5. Deploy to Vercel (Step by Step)

1. Sign in to [Vercel](https://vercel.com/) and click **Add New... -> Project**.
2. Click **Import** next to your `student-task-manager` GitHub repository.
3. Confirm the **Build & Output Settings** (Vercel detects these automatically from `vercel.json` and `package.json`):
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Expand **Environment Variables** and add:

   | Name | Value |
   | --- | --- |
   | `MONGODB_URI` | Your MongoDB Atlas `mongodb+srv://...` connection string |
   | `JWT_SECRET` | A newly generated random 64-char hex string (do not reuse a weak dev secret) |
   | `CLIENT_URL` | `https://<your-vercel-project>.vercel.app` (or leave blank first and update after deploy) |

5. Click **Deploy** and wait for the build to complete.
6. Verify your live deployment:
   - Open `https://<your-vercel-project>.vercel.app/api/health` -> should return `{"status":"ok",...}`.
   - Open `https://<your-vercel-project>.vercel.app`, click **Create an account**, register a user, log in, and add a task to verify end-to-end MongoDB Atlas writes.
7. *(If you used a placeholder `CLIENT_URL` or connected a custom domain)* Update `CLIENT_URL` in **Vercel Project -> Settings -> Environment Variables** (comma-separated if multiple domains) and trigger a **Redeploy** from the **Deployments** tab.

---

## 6. Scripts & API Reference

### Available NPM Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Vite frontend dev server on port `5173` |
| `npm run dev:server` | Starts Express API server with Node `--watch` on port `3000` |
| `npm run dev:all` | Runs both backend and frontend dev servers concurrently |
| `npm run build` | Builds the production Vite frontend into `dist/` |
| `npm run preview` | Previews the built `dist/` bundle via Vite |
| `npm start` | Starts Express serving API + built `dist/` assets on `PORT` |

### Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection URI (`localhost` for dev, Atlas SRV URI for Vercel) |
| `JWT_SECRET` | Yes | Secret key for signing and verifying 7-day JWT auth tokens |
| `CLIENT_URL` | Optional | Comma-separated allowed CORS origins (same-origin requests work automatically) |
| `PORT` | Optional | Local Node port (defaults to `3000`; unused on Vercel) |

### API Endpoints

- `GET /api/health` — Server health status
- `POST /api/auth/register` — Register a new student account
- `POST /api/auth/login` — Authenticate and receive JWT token
- `GET /api/auth/me` — Verify token and fetch current user profile
- `GET /api/dashboard` — Task counts, completion rate, upcoming tasks, and 7-day trend
- `GET /api/tasks` — List/search/filter/paginate user tasks
- `POST /api/tasks` — Create a task
- `GET /api/tasks/:id` — Get task details
- `PUT /api/tasks/:id` — Update a task
- `PATCH /api/tasks/:id/status` — Update task status only
- `DELETE /api/tasks/:id` — Delete a task

---

## 7. Troubleshooting

- **`503 Database temporarily unavailable` or timeout on Vercel**: Check that `MONGODB_URI` is set in Vercel Environment Variables, your Atlas password has no unencoded special characters (`@`, `:`, `/`, `#`), and Atlas **Network Access** includes `0.0.0.0/0`.
- **`500 Server configuration error` on API requests**: Ensure both `MONGODB_URI` and `JWT_SECRET` are saved in Vercel **Settings -> Environment Variables** for the active environment (Production / Preview), then redeploy.
- **`403 Origin not allowed by CORS policy`**: Verify `CLIENT_URL` in Vercel matches your exact `https://...` URL (without a trailing slash).
- **Updating the live site after changes**: Commit and push to GitHub (`git add . && git commit -m "..." && git push`); Vercel automatically rebuilds and redeploys on every push to `main`.
