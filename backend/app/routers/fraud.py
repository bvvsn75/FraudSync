from fastapi import APIRouter, HTTPException
from app.elastic_client import search

router = APIRouter(prefix="/fraud", tags=["Fraud"])


@router.get("/alerts")
def get_fraud_alerts(size: int = 20):
    return search(
        index="transactions",
        query={
            "bool": {
                "should": [
                    {"term": {"risk_level": "HIGH"}},
                    {"term": {"risk_level": "CRITICAL"}}
                ],
                "minimum_should_match": 1
            }
        },
        size=size,
        sort=[{"timestamp": {"order": "desc"}}]
    )


@router.get("/critical")
def get_critical_alerts(size: int = 20):
    return search(
        index="transactions",
        query={"term": {"risk_level": "CRITICAL"}},
        size=size,
        sort=[{"timestamp": {"order": "desc"}}]
    )


@router.get("/cases")
def list_cases(size: int = 20):
    return search(
        index="fraud_cases",
        query={"match_all": {}},
        size=size,
        sort=[{"created_at": {"order": "desc"}}]
    )


@router.get("/audit/{transaction_id}")
def get_audit_logs(transaction_id: str):
    return search(
        index="audit_logs",
        query={"term": {"transaction_id": transaction_id}},
        size=50,
        sort=[{"timestamp": {"order": "desc"}}]
    )