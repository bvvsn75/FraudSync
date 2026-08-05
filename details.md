# FraudOps Sentinel Details

## Project overview

FraudOps Sentinel is a full-stack fraud operations dashboard for monitoring risky digital payments. It combines FastAPI, Elasticsearch, and a Next.js analyst interface so suspicious transactions can be scored, investigated, reviewed, and audited from one place.

## Problem it solves

Fraud teams often lose time switching between payment logs, login history, device reputation, beneficiary activity, AI summaries, and manual approval tools. That makes urgent fraud decisions slower and harder to explain later.

FraudOps Sentinel solves this by giving analysts a single investigation workspace that:

- Scores transactions with transparent fraud rules.
- Groups related transaction, login, device, and beneficiary evidence.
- Creates audit logs for human and automated actions.
- Supports supervised actions such as holding payments, releasing payments, creating cases, requesting verification, and running approved workflows.
- Adds analyst notes so human context stays attached to the transaction record.

## Main features

- Real-time fraud scoring for simulated payment transactions.
- Risk levels for low, medium, high, and critical alerts.
- Elasticsearch-backed storage for transactions, cases, notes, audit logs, agent summaries, workflow runs, notifications, and escalations.
- Transaction timeline that connects the payment to related login, device, and beneficiary signals.
- AI-assisted investigation panels with local fallback behavior when external AI configuration is missing.
- Human approval flow before sensitive workflow actions execute.
- Analyst notes for recording investigation context and next steps.
- Docker Compose setup for Elasticsearch and Kibana.

## How the system works

1. A transaction enters the FastAPI backend.
2. The fraud engine calculates a risk score and triggered rules.
3. The transaction and related signals are saved in Elasticsearch.
4. High-risk activity appears in the dashboard.
5. An analyst opens the transaction detail page to review evidence, AI reasoning, audit logs, and notes.
6. The analyst can approve actions, run a workflow, create a case, or add investigation notes.
7. Every important action is written to the audit log.

## Architecture

- `backend/app/main.py` starts the FastAPI application and registers API routers.
- `backend/app/fraud_engine.py` contains the scoring rules.
- `backend/app/routers/` exposes transaction, fraud, action, workflow, setup, and AI investigation endpoints.
- `backend/app/services/actions.py` contains the business actions and audit logging helpers.
- `backend/app/elastic_client.py` owns Elasticsearch indexes and data access helpers.
- `frontend/src/app/` contains the Next.js pages.
- `frontend/src/components/` contains dashboard panels and reusable UI components.
- `frontend/src/lib/api.ts` keeps frontend API calls in one readable client.
- `frontend/src/types.ts` defines shared frontend data shapes.

## Key API areas

- `POST /setup/init` creates indexes and seeds demo data.
- `POST /transactions/simulate-normal` creates a normal demo transaction.
- `POST /transactions/simulate-fraud` creates a suspicious demo transaction.
- `GET /fraud/alerts` returns high and critical transactions.
- `GET /transactions/{transaction_id}/timeline` returns investigation evidence.
- `GET /fraud/audit/{transaction_id}` returns audit history.
- `GET /fraud/notes/{transaction_id}` returns analyst notes.
- `POST /fraud/notes` saves a new analyst note.
- `POST /workflow/execute` runs approved investigation actions.

## Local setup

Start Elasticsearch and Kibana:

```powershell
docker compose up -d elasticsearch kibana
```

Run the backend:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Seed demo data:

```powershell
Invoke-RestMethod -Method Post http://localhost:8000/setup/init
Invoke-RestMethod -Method Post http://localhost:8000/transactions/simulate-fraud
```

Run the frontend:

```powershell
cd frontend
npm install
npm run dev
```

Open the dashboard at `http://localhost:3000`.

## Why it is useful

The project demonstrates a practical fraud operations flow instead of only showing a fraud score. It connects detection, investigation, human approval, automated action, documentation, and auditability. That makes it useful as a portfolio project, prototype, or learning reference for fraud analytics and operations tooling.

## Notes and limitations

- The current data is demo-oriented and should not be treated as production fraud intelligence.
- Rule scoring is intentionally readable, so it is easy to explain and modify.
- Production use would require authentication, authorization, secure secrets, stronger validation, observability, and deployment hardening.
