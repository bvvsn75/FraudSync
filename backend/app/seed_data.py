from datetime import datetime, timezone, timedelta
from app.elastic_client import index_document
from app.fraud_engine import score_transaction


def iso_minutes_ago(minutes: int) -> str:
    return (datetime.now(timezone.utc) - timedelta(minutes=minutes)).isoformat()


def seed_demo_data() -> None:
    normal_transactions = [
        {
            "transaction_id": "TXN-SEED-001",
            "user_id": "USR-221",
            "amount": 500.0,
            "currency": "INR",
            "payment_type": "UPI",
            "beneficiary_id": "BEN-FAMILY-1",
            "device_id": "DEV-A11",
            "ip": "103.44.21.10",
            "location": "Lucknow",
            "merchant_category": "P2P_TRANSFER",
            "timestamp": iso_minutes_ago(300)
        },
        {
            "transaction_id": "TXN-SEED-002",
            "user_id": "USR-221",
            "amount": 1200.0,
            "currency": "INR",
            "payment_type": "UPI",
            "beneficiary_id": "BEN-SHOP-1",
            "device_id": "DEV-A11",
            "ip": "103.44.21.10",
            "location": "Lucknow",
            "merchant_category": "SHOPPING",
            "timestamp": iso_minutes_ago(240)
        },
        {
            "transaction_id": "TXN-SEED-003",
            "user_id": "USR-221",
            "amount": 1800.0,
            "currency": "INR",
            "payment_type": "UPI",
            "beneficiary_id": "BEN-RENT-1",
            "device_id": "DEV-A11",
            "ip": "103.44.21.10",
            "location": "Lucknow",
            "merchant_category": "RENT",
            "timestamp": iso_minutes_ago(180)
        }
    ]

    for tx in normal_transactions:
        score = score_transaction(tx)
        tx.update(score)
        index_document("transactions", tx["transaction_id"], tx)

    login_events = [
        {
            "event_id": "LOGIN-SEED-001",
            "user_id": "USR-221",
            "device_id": "DEV-A11",
            "ip": "103.44.21.10",
            "success": True,
            "location": "Lucknow",
            "is_new_device": False,
            "timestamp": iso_minutes_ago(400)
        }
    ]

    for login in login_events:
        index_document("login_events", login["event_id"], login)

    risky_device = {
        "device_id": "DEV-X92",
        "first_seen": iso_minutes_ago(20),
        "linked_users": ["USR-221", "USR-492", "USR-888"],
        "linked_fraud_cases": ["CASE-OLD-77", "CASE-OLD-81"],
        "risk_tag": "SUSPICIOUS",
        "device_reputation_score": 86
    }

    index_document("device_events", risky_device["device_id"], risky_device)

    risky_beneficiary = {
        "beneficiary_id": "BEN-9001",
        "received_from_users_30min": 11,
        "total_received_30min": 390000.0,
        "high_risk_sources": 6,
        "linked_cases": ["CASE-OLD-45", "CASE-OLD-78"],
        "mule_score": 88,
        "last_activity": iso_minutes_ago(2)
    }

    index_document("beneficiary_events", risky_beneficiary["beneficiary_id"], risky_beneficiary)

    old_case = {
        "case_id": "CASE-OLD-45",
        "transaction_id": "TXN-OLD-001",
        "user_id": "USR-492",
        "risk_level": "CRITICAL",
        "evidence": [
            "Beneficiary received funds from multiple unrelated users",
            "Device linked to multiple accounts",
            "Money split into smaller outbound transfers"
        ],
        "status": "CONFIRMED_FRAUD",
        "created_by": "seed_data",
        "created_at": iso_minutes_ago(5000)
    }

    index_document("fraud_cases", old_case["case_id"], old_case)