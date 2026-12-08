# Deployment Guide – Project Narmada (RiverSentry AI)

> **Important:** GitHub Pages hosts static frontend files (`HTML`/`CSS`/`JS`) only—it cannot execute Python FastAPI servers or host PostgreSQL/SQLite databases. To run RiverSentry AI as a live public web app, deploy the **FastAPI backend** to a Python/Docker host (such as Render) and connect the **React frontend** (on Render or GitHub Pages).

## Option 1: One-Click Full-Stack Deployment on Render (Recommended)

This repository includes a `render.yaml` Blueprint that provisions:
1. **PostgreSQL** (`riversentry-postgres`)
2. **FastAPI Backend** (`riversentry-api` via `backend/Dockerfile`)
3. **React Static Frontend** (`riversentry-web`) wired to `VITE_API_URL` automatically

Steps:
1. Sign in to [Render](https://dashboard.render.com/) with your `Arpit-SB` GitHub account.
2. Click **New + → Blueprint** and select `Arpit-SB/project-narmada`.
3. Click **Apply** to deploy PostgreSQL, the FastAPI backend, and the React web app.

## Option 2: GitHub Pages (Frontend) + Hosted FastAPI Backend

This repository includes `.github/workflows/deploy.yml`, which automatically runs `pytest`, builds the React app, and deploys it to GitHub Pages (`https://arpit-sb.github.io/project-narmada/`).

Steps:
1. Deploy the backend (e.g., `backend/Dockerfile` on Render/Railway/Fly.io) and note its public HTTPS URL (e.g., `https://riversentry-api.onrender.com`).
2. Ensure `CORS_ORIGINS` on the backend includes `https://arpit-sb.github.io`.
3. In GitHub: go to **Settings → Secrets and variables → Actions → Variables** and add:
   - `VITE_API_URL` = your backend HTTPS URL
4. In GitHub: go to **Settings → Pages → Source**, select **GitHub Actions**, and re-run the workflow.
