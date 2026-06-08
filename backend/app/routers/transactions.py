from fastapi import APIRouter, HTTPException
from app.schemas import TransactionCreate
from app.elastic_client import index_document, search
from app.fraud_engine import score_transaction
from app.services.simulator import normal_transaction, fraud_transaction

router = APIRouter(prefix="/transactions", tags=["Transactions"])


@router.post("")
def create_transaction(payload: TransactionCreate):
    from app.services.simulator import generate_transaction_id, now_iso

    tx = payload.model_dump()
    tx["transaction_id"] = generate_transaction_id()
    tx["timestamp"] = now_iso()

    score = score_transaction(tx)
    tx.update(score)

    index_document("transactions", tx["transaction_id"], tx)

    return tx


@router.post("/simulate-normal")
def simulate_normal_transaction():
    tx = normal_transaction()
    score = score_transaction(tx)
    tx.update(score)

    index_document("transactions", tx["transaction_id"], tx)

    return tx


@router.post("/simulate-fraud")
def simulate_fraud_transaction():
    tx, login_event = fraud_transaction()

    index_document("login_events", login_event["event_id"], login_event)

    score = score_transaction(tx)
    tx.update(score)

    index_document("transactions", tx["transaction_id"], tx)

    return {
        "login_event": login_event,
        "transaction": tx
    }


@router.get("")
def list_transactions(size: int = 20):
    return search(
        index="transactions",
        query={"match_all": {}},
        size=size,
        sort=[{"timestamp": {"order": "desc"}}]
    )


@router.get("/{transaction_id}")
def get_transaction(transaction_id: str):
    docs = search(
        index="transactions",
        query={"term": {"transaction_id": transaction_id}},
        size=1
    )

    if not docs:
        raise HTTPException(status_code=404, detail="Transaction not found")

    return docs[0]


@router.get("/{transaction_id}/timeline")
def transaction_timeline(transaction_id: str):
    txs = search(
        index="transactions",
        query={"term": {"transaction_id": transaction_id}},
        size=1
    )

    if not txs:
        raise HTTPException(status_code=404, detail="Transaction not found")

    tx = txs[0]

    login_events = search(
        index="login_events",
        query={"term": {"user_id": tx["user_id"]}},
        size=10,
        sort=[{"timestamp": {"order": "desc"}}]
    )

    beneficiary_events = search(
        index="beneficiary_events",
        query={"term": {"beneficiary_id": tx["beneficiary_id"]}},
        size=1
    )

    device_events = search(
        index="device_events",
        query={"term": {"device_id": tx["device_id"]}},
        size=1
    )

    return {
        "transaction": tx,
        "login_events": login_events,
        "device_events": device_events,
        "beneficiary_events": beneficiary_events
    }
