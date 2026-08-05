from fastapi import APIRouter, HTTPException
from uuid import uuid4

from app.elastic_client import index_document, search
from app.schemas import AnalystNoteCreate
from app.services.actions import now_iso, write_audit_log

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


@router.get("/notes/{transaction_id}")
def get_analyst_notes(transaction_id: str, size: int = 50):
    return search(
        index="analyst_notes",
        query={"term": {"transaction_id": transaction_id}},
        size=size,
        sort=[{"created_at": {"order": "desc"}}]
    )


@router.post("/notes")
def add_analyst_note(note: AnalystNoteCreate):
    content = note.content.strip()
    if not content:
        raise HTTPException(status_code=400, detail="Note content cannot be empty")

    transaction = search(
        index="transactions",
        query={"term": {"transaction_id": note.transaction_id}},
        size=1
    )

    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")

    note_id = str(uuid4())
    saved_note = {
        "note_id": note_id,
        "transaction_id": note.transaction_id,
        "author": note.author,
        "content": content,
        "created_at": now_iso()
    }

    index_document("analyst_notes", note_id, saved_note)
    write_audit_log(
        actor=note.author,
        action="ADD_ANALYST_NOTE",
        transaction_id=note.transaction_id,
        details="Analyst note added to the investigation."
    )

    return saved_note
