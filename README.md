# PT Repo Manager 🚀

A production-quality, intern-scale repository management system designed for **Tech Leads** and **Engineering Managers** to automate the governance, retention lifecycle, access control, in-app warning notifications, and tamper-evident audit logging of candidate practical test repositories.

---

## 🎯 Purpose & Scope

The application manages GitHub repositories created for candidate practical tests.
- **Naming Convention**: `pt-<role>-<candidate-name>` (e.g., `pt-react-john-doe`).
- **Strict Scope**: Only manages repositories starting with prefix `pt-` (or custom configured prefix) belonging to the configured GitHub organization or account. All other repositories are ignored.
- **Live Data**: Repository metadata is fetched live from GitHub via the official Octokit SDK without duplicating repository data in PostgreSQL.

---

## ✨ Features & PRD Compliance Highlights

1. **In-App Warning Notifications**:
   - Automated daily scheduler detects repositories within `7` days of expiry (or configured warning threshold).
   - Generates in-app warning alerts displayed via an interactive bell dropdown in the navigation bar.
2. **Access Status**:
   - Computed dynamically by inspecting GitHub collaborator lists.
   - States: `Active Outside Access` (outside collaborators present), `Clean / Revoked` (outside access revoked), or `Internal Only`.
3. **Repo Status**:
   - Calculated dynamically: `Live` (active), `Archived` (`archived: true`), or `Pending Deletion` (within warning period scheduled for deletion).
4. **Tamper-Evident Audit Log (SHA-256 Hash Chain)**:
   - Every user and automated action is logged with actor, action, repository, UTC timestamp, and client IP address.
   - Cryptographically linked using a blockchain-style SHA-256 Merkle hash chain (`hash` & `previousHash`).
   - Includes real-time chain integrity verification (`/audit/verify`) with UI verification shield.
5. **Secure Environment-Based OAuth**:
   - OAuth Client Secret is never stored in DB or exposed to the frontend.

---

## 🏗 System Architecture

```mermaid
graph TD
    Client[React + Vite Frontend] -->|HTTP / Cookies| Nest[NestJS Backend API]
    Nest -->|Prisma ORM| Postgres[(PostgreSQL DB)]
    Nest -->|Octokit REST API| GitHub[GitHub API]
    Nest -->|@nestjs/schedule| Cron[Automated Cron Scheduler]
    Cron -->|In-App Alerts| Notifications[Notification System]
    Nest -->|SHA-256 Chain| Audit[Tamper-Evident Audit Log]
```

---

## 📁 Repository Structure

```
repo-manager/
├── apps/
│   ├── backend/             # NestJS REST API, Octokit Service, Scheduler & Prisma ORM
│   └── frontend/            # React + Vite + Tailwind CSS Dashboard
├── packages/
│   └── shared/              # Shared DTOs, TypeScript interfaces, and Constants
├── click-to-run.bat         # One-click Windows startup script
├── docker-compose.yml       # Production stack (Postgres + Backend + Frontend)
├── .env.example             # Environment variable template
├── pnpm-workspace.yaml      # Monorepo configuration
└── README.md
```

---

## 🔑 GitHub OAuth Setup

To enable GitHub Authentication:

1. Go to **GitHub Settings** ➔ **Developer Settings** ➔ **OAuth Apps** ➔ **New OAuth App** (or open [https://github.com/settings/developers](https://github.com/settings/developers)).
2. Fill in the application fields:
   - **Application Name**: `PT Repo Manager`
   - **Homepage URL**: `http://localhost:5173`
   - **Authorization Callback URL**: `http://localhost:3000/auth/callback` *(Must match exactly!)*
3. Copy the generated **Client ID** and **Client Secret** into your `.env` file:
   ```env
   GITHUB_CLIENT_ID=your_client_id
   GITHUB_CLIENT_SECRET=your_client_secret
   ```

> [!IMPORTANT]
> The **Authorization Callback URL** MUST be set to `http://localhost:3000/auth/callback`. If set incorrectly, GitHub will show an `Invalid Redirect URI` error screen upon login.

---

## ⚙️ Environment Variables (`.env`)

| Variable | Description | Default |
| :--- | :--- | :--- |
| `PORT` | Backend HTTP Port | `3000` |
| `FRONTEND_URL` | Frontend URL for CORS | `http://localhost:5173` |
| `BACKEND_URL` | Backend public base URL | `http://localhost:3000` |
| `DATABASE_URL` | PostgreSQL Connection String | `postgresql://postgres:password@localhost:5432/repo_manager` |
| `GITHUB_CLIENT_ID` | GitHub OAuth Client ID | *(Required)* |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth Client Secret | *(Required)* |
| `GITHUB_ORG` | Target GitHub Organization | *(Optional, defaults to user repos)* |
| `SESSION_SECRET` | Secret key for HTTP-only cookie encryption | *(Min 32 characters)* |
| `RETENTION_DAYS` | Default days before repo expiry | `90` |
| `WARNING_DAYS` | Threshold days for warning badge & notifications | `7` |
| `DEFAULT_EXPIRY_ACTION` | Expiry action (`delete` or `archive`) | `delete` |

---

## 🚀 Quick Start & Running the Application

### Option A: One-Click Startup on Windows (Easiest)

Simply double-click [`click-to-run.bat`](file:///d:/MyFiles/GitHub%20Repo%20Manager%20System/click-to-run.bat) (or run it from terminal):
```cmd
click-to-run.bat
```
This script automatically:
1. Verifies `.env` files.
2. Starts PostgreSQL in Docker (`localhost:5432`).
3. Pushes Prisma database schema.
4. Starts Backend (`http://localhost:3000`) & Frontend (`http://localhost:5173`) concurrently.
5. Automatically opens `http://localhost:5173` in your default web browser!

---

### Option B: Running Development Mode via Terminal

1. **Ensure PostgreSQL is running in Docker**:
   ```bash
   docker compose up postgres -d
   ```
2. **Push Prisma database schema**:
   ```bash
   pnpm db:push
   ```
3. **Start backend and frontend dev servers**:
   ```bash
   pnpm dev
   ```
4. Access the web dashboard at `http://localhost:5173`.

---

### Option C: Running Full Production Stack via Docker Compose

```bash
docker compose up --build
```
- **Frontend**: [http://localhost:5173](http://localhost:5173)
- **Backend**: [http://localhost:3000](http://localhost:3000)

---

## 🧪 Recommended Testing Guide & Checklist

### Test 1: GitHub OAuth Login & Session Security
- Navigate to `http://localhost:5173/login` and click **Sign In with GitHub**.
- Verify successful authentication and redirection to `/dashboard`.
- Open DevTools ➔ Application ➔ Cookies and verify `pt_session` cookie is marked `HttpOnly`.

### Test 2: Repository Scope & Candidate Parsing
- Ensure target GitHub account has repositories starting with `pt-` (e.g., `pt-react-john-doe`).
- Check that non-`pt-` repositories are completely excluded from the dashboard.
- Verify `candidateName` (`John Doe`) and `role` (`react`) are parsed correctly.

### Test 3: Access Status & Collaborator Revocation
- Open a repository modal with an outside collaborator.
- Verify Access Status displays `Active Outside Access`.
- Click **Revoke Access** or **Remove All Outside**.
- Refresh UI and confirm Access Status updates to `Clean / Revoked`.

### Test 4: Repository Lifecycle Actions (Archive & Delete)
- Click **Archive Repository**, confirm dialog, and verify repo status becomes `Archived`.
- Click **Delete Repository**, type exact repository name, and confirm permanent deletion.

### Test 5: Retention Override & Scheduler Execution
- In the repository details modal, pick a date 5 days in the future as a retention override.
- Go to `/settings` and click **Test Scheduler Execution**.
- Check the bell icon in the navbar to verify an in-app warning notification was generated!

### Test 6: Tamper-Evident Audit Log & Hash Chain Verification
- Go to `/audit` and inspect recorded actions (actor, action, repo, IP address, SHA-256 Hash).
- Verify the green **SHA-256 Hash Chain Verified** banner displays.
- Click **Export CSV** to download the audit trail file.

---

## 🔮 Future Improvements
- Multi-organization dropdown switcher.
- Real-time GitHub Webhooks integration.
- Email/Slack alert integration for expiring repositories.
