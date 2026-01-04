# TaskFlow — User & Developer Guide

Purpose: This guide explains how to install, run, configure, and use the entire TaskFlow project (backend + frontend + database). It also summarizes the main API endpoints, the WebSocket chatbot, and common troubleshooting steps.

Quick note: key workspace folders are `backend/`, `frontend/`, and `database/`.

Contents
- Overview
- Requirements
- Backend setup & run
- Frontend setup & run
- Database scripts
- Important environment variables
- API summary
- WebSocket chatbot
- Frontend features and usage
- Chat history storage
- Authentication & password flows (forgot/reset/change)
- Notifications & navigation
- Troubleshooting
- Contribution & development notes

---

Overview
TaskFlow is a project and task management application with a Python (FastAPI) backend and a React + Vite frontend. The backend uses SQLAlchemy and exposes REST endpoints and a WebSocket endpoint for the chatbot. Chat history is stored as files under `backend/chat_history/`.

Requirements
- Node.js (LTS) and `npm` (or `pnpm`) for the frontend
- Python 3.10+ (3.11 recommended) for the backend
- MySQL (or compatible RDBMS) for the database schema (scripts are in `database/`)
- Git (optional)

Backend setup & run
1. Create and activate a virtual environment in `backend/` (PowerShell example):

```powershell
cd backend
python -m venv .\venv
.\venv\Scripts\Activate.ps1
pip install -r ..\requirement.txt
```

2. Configure environment variables
- Create `backend/.env` if it doesn't exist. Important variables include `DATABASE_URL`, `GROQ_API_KEY` (when using Groq chat), and `SECRET_KEY`. Example:

```
DATABASE_URL=mysql+pymysql://user:pass@127.0.0.1:3306/taskflow
GROQ_API_KEY=your_groq_key_here
SECRET_KEY=some-secret-for-sessions
```

Do not include surrounding quotes in values. Keep this file secure.

3. Run SQL scripts to create schema
- The `database/` directory contains SQL scripts. Run `create.sql`, `create_message_attachment.sql`, `triggers.sql`, `view.sql`, and any other required scripts in the appropriate order.

4. Start the backend server

```powershell
# run inside backend virtual environment
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

The API will be available at `http://127.0.0.1:8000`.

Frontend setup & run
1. Install dependencies and start the dev server:

```bash
cd frontend
npm install
npm run dev
```

2. Open the Vite URL shown in the console (commonly `http://localhost:5173`).

If `npm run dev` fails (exit code 1), inspect the terminal output for missing packages, Node version issues, or build errors from Tailwind/ESBuild and share the log if you want help troubleshooting.

Database scripts
- All schema and seed scripts are in `database/`:
  - `create.sql` — main table creation
  - `create_message_attachment.sql` — junction table for messages and attachments
  - `triggers.sql`, `procedure.sql`, `view.sql` — triggers/procedures/views
  - `data.sql` — sample data

Run these scripts using MySQL CLI or a database GUI (MySQL Workbench, DBeaver, etc.).

Important environment variables
- `DATABASE_URL`: database connection string
- `GROQ_API_KEY`: Groq API key used by the chatbot (invalid key results in 401)
- `SECRET_KEY`: server secret used for sessions/tokens (dev/test use only)

API summary
Note: frontend HTTP calls are made to endpoints under `/api`. Consult the backend source for the full request/response models.

- Auth
  - `POST /api/auth/login` — login
  - `POST /api/auth/logout` — logout
  - `POST /api/auth/forgot` — create reset token (dev: token is logged/returned)
  - `POST /api/auth/reset` — reset password with token

- Users
  - `GET /api/user/me` — get current user (requires session cookie)
  - `PUT /api/user/me` — update profile (supports `avatar_url: null` to clear avatar)
  - `POST /api/user/me/change-password` — change password (requires current password)

- Uploads
  - `POST /api/upload/file` — multipart file upload, returns `file_url`

- Messages / Projects / Tasks
  - `POST /api/message` (or similar) — create message; backend detects `@Full Name` mentions to create notifications
  - Projects & Tasks: standard CRUD endpoints (see `projects.py`, `tasks.py`)

- Notifications
  - `GET /api/notification/unread-count` — unread count
  - `GET /api/notification` — list notifications
  - Endpoints to mark notifications read/unread (see `notifications.py`)

- Chatbot
  - `GET /api/chatbot/history/{project_id}` — load chat history for a project
  - WebSocket: `ws://127.0.0.1:8000/api/chatbot/ws/chat` — connect and send project context JSON as the first message

WebSocket chatbot
- After opening a WebSocket connection, the frontend should send a JSON object containing the project context as the first message. The backend reads `GROQ_API_KEY` at runtime (the code reloads `.env` at connection time) and calls the Groq chat completion API.
- Chat history files are stored under `backend/chat_history/project_{projectId}.json`.

Frontend features and usage
- Login / Register: sign in with email and password.
- Avatar upload: open `Profile`, click change avatar (file is uploaded to `/api/upload/file` and the returned `file_url` is applied immediately).
- Remove avatar: `Profile` contains a `Remove Avatar` button (visible in view mode and edit mode). The action calls `PUT /api/user/me` with `{ "avatar_url": null }`.
- Change password: in `Profile` (Edit) fill current password and new password, then use `/api/user/me/change-password`.
- Forgot / Reset password: use `POST /api/auth/forgot` to create a token (dev returns token), then `POST /api/auth/reset` to reset the password.
- Notifications: clicking a notification may set `localStorage.navigateProject` or `localStorage.navigateTask` so the frontend navigates to the relevant view.

Chat history storage
- Path: `backend/chat_history/`
- Format: JSON array of message objects. `GET /api/chatbot/history/{project_id}` returns `{ "messages": [...] }`.

Authentication & password flows
- Passwords are currently stored in plain-text in this dev codebase — this is not secure and must be replaced with bcrypt/argon2 in production. Always use HTTPS in production.
- The forgot/reset flow is implemented for development: the reset token is returned or logged. In production, integrate with an email provider to send tokens.

Notifications & navigation
- When a message contains `@Full Name`, the backend creates a `Notification` row for the matched user(s).
- The `Notifications` component in the frontend displays entries; clicking an entry sets localStorage keys used by `Projects`/`Tasks` to open the target item.

Troubleshooting
1. Icons or header logo are blank
  - Ensure the frontend dev server is running (`npm run dev`). If it exits with code 1, paste the console log here for help.
  - If SVG icons are present but not visible, inspect the element — styles (color/fill) may have been overridden. The header logo previously used `FolderKanban`; it was replaced with an inline SVG in `frontend/src/App.tsx` to avoid CSS overrides.

2. Groq chatbot returns 401
  - Verify `backend/.env` contains a valid `GROQ_API_KEY` without extra quotes and restart the backend (or reconnect WebSocket; the handler reloads `.env` at connection time).

3. Upload failing / `file_url` missing
  - Confirm `/api/upload/file` returns a `file_url` in its JSON response.
  - Check CORS and cookie credentials if the frontend is on a different origin.

4. Remove Avatar button not visible
  - The button exists in `Profile.tsx` for both view and edit modes. If you don't see it, reload the frontend and ensure the `Profile` component is mounted.

Testing & verification
- Use Postman/curl to exercise REST endpoints.
- Use `wscat` or the frontend UI to test the WebSocket chatbot.

Contributing & development notes
- Fork the repository, create a feature branch, and open a pull request.
- Important production improvements: password hashing, email provider for reset tokens, rate limiting, server-side input validation, external file storage (S3), and secret management.

Notes
- For more debugging, enable prints/logging in `backend/chatbot.py` and check the `uvicorn` console.
- See `README.md` at the repo root for the project overview.

---

Next options I can do for you:
- Generate a detailed English `API_REFERENCE.md` listing each endpoint (method, path, body, response).
- Create a concise `README-dev.md` with copy-paste commands for development and debugging.
- Expand the guide to include full request/response examples taken from the backend source.

Tell me which you'd like next and I'll add it.
