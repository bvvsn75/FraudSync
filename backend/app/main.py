from fastapi import FastAPI
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.elastic_client import ElasticsearchUnavailableError
from app.routers import setup, transactions, fraud, actions, agent, gemini, workflow


app = FastAPI(
    title=settings.app_name,
    description="FraudOps Sentinel - Elastic-powered financial fraud operations agent backend",
    version="0.1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(setup.router)
app.include_router(transactions.router)
app.include_router(fraud.router)
app.include_router(actions.router)
app.include_router(agent.router)
app.include_router(gemini.router)
app.include_router(workflow.router)

@app.exception_handler(ElasticsearchUnavailableError)
def elasticsearch_unavailable_handler(_, exc: ElasticsearchUnavailableError):
    return JSONResponse(
        status_code=503,
        content={
            "detail": str(exc),
            "hint": "Start Elasticsearch with `docker compose up -d`, wait until port 9200 is ready, then call `POST /setup/init`."
        }
    )


@app.get("/")
def root():
    return {
        "app": settings.app_name,
        "status": "running",
        "message": "FraudOps Sentinel backend is live."
    }


@app.get("/health")
def health():
    return {
        "status": "ok"
    }
