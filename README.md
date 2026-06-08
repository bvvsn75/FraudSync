# FraudOps Sentinel

FraudOps Sentinel is a financial fraud operations agent system built for the Elastic partner track.

It detects suspicious payments, indexes fraud signals into Elasticsearch, and prepares the foundation for a Gemini-powered investigation agent using Elastic Agent Builder and MCP.

## Phase 1 Features

- FastAPI backend
- Elasticsearch data layer
- Transaction simulator
- Fraud scoring engine
- Fraud alerts API
- Timeline API
- Mock action APIs
- Audit logs
- Fraud case creation

## Run Phase 1

Start Elasticsearch from the project root:

```bash
docker compose up -d
```

Start the backend in a second terminal:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Initialize demo data:

```bash
curl -X POST http://localhost:8000/setup/init
```

Simulate a normal transaction:

```bash
curl -X POST http://localhost:8000/transactions/simulate-normal
```

Simulate a fraud transaction:

```bash
curl -X POST http://localhost:8000/transactions/simulate-fraud
```

View fraud alerts:

```bash
curl http://localhost:8000/fraud/alerts
```

View a transaction timeline:

```bash
curl http://localhost:8000/transactions/TXN_ID/timeline
```

Approve recommended actions for a fraud transaction.

Replace `TXN_ID` with the `transaction.transaction_id` value returned by `/transactions/simulate-fraud`.

```bash
curl -X POST http://localhost:8000/actions/approve-recommended \
  -H "Content-Type: application/json" \
  -d '{"transaction_id":"TXN_ID","approved_by":"demo_analyst"}'
```

View created fraud cases:

```bash
curl http://localhost:8000/fraud/cases
```

View audit logs for a transaction:

```bash
curl http://localhost:8000/fraud/audit/TXN_ID
```

Open the API docs:

```text
http://localhost:8000/docs
```

## Run Phase 2 Frontend

Install and start the Next.js dashboard:

```bash
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

Open the dashboard:

```text
http://localhost:3000/dashboard
```

Phase 2 includes:

- Live transactions dashboard
- Fraud and critical alert queues
- Risk score badges
- Transaction investigation timeline
- Supervised analyst action panel
- Fraud cases page
- Audit logs on transaction detail pages
- Latency metrics page

## Troubleshooting

If an endpoint returns `503 Service Unavailable` or the server logs show `ConnectionRefusedError` for `localhost:9200`, Elasticsearch is not running or is still starting.

From the project root, run:

```bash
docker compose up -d
```

Then wait for Elasticsearch to become available and initialize the demo indexes:

```bash
curl -X POST http://localhost:8000/setup/init
```

## What Phase 1 Gives You

After this, you will have a working backend where:

- Normal transactions get low risk.
- Fraud transactions get high or critical risk.
- Suspicious transactions are stored in Elasticsearch.
- Fraud alerts can be searched.
- Transaction timelines can be viewed.
- Recommended actions can be approved.
- Fraud cases and audit logs are created.
