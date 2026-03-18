# Gavel 2.0

Upgraded hackathon judging system.

## Stack
- Frontend: Next.js 14 + Tailwind CSS -> Vercel
- Backend: FastAPI + asyncpg -> Railway / Render
- Database: Neon Postgres (serverless)
- Algorithm: Crowd-BT pairwise + multi-criteria hybrid ranker

## Quick start

### Backend
```powershell
cd apps\api
copy .env.example .env
# Edit .env: set DATABASE_URL, SECRET_KEY, ADMIN_PASSWORD
pip install -r requirements.txt
alembic upgrade head
uvicorn main:app --reload --port 8000
```
Docs at http://localhost:8000/docs

### Frontend
```powershell
cd apps\web
copy .env.local.example .env.local
npm install
npm run dev
```
App at http://localhost:3000

## Deploy
- Backend -> Railway: set root to apps/api, add env vars
- Frontend -> Vercel: set NEXT_PUBLIC_API_URL to Railway URL, update vercel.json rewrite

## Tracks (optional)
Create tracks to scope judges+projects and configure per-track scoring criteria and hybrid weights.

## Algorithm
final_score = pairwise_weight * BT_mu_normalized + criteria_weight * mean_criteria_normalized
