from datetime import datetime, timezone
from uuid import uuid4
from app.elastic_client import index_document, search, update_document


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def write_audit_log(transaction_id: str, action: str, actor: str, details: str) -> dict:
    audit = {
        "audit_id": f"AUD-{uuid4().hex[:8].upper()}",
        "actor": actor,
        "action": action,
        "transaction_id": transaction_id,
        "details": details,
        "timestamp": now_iso()
    }

    index_document("audit_logs", audit["audit_id"], audit)
    return audit


def update_transaction_status(transaction_id: str, status: str) -> None:
    docs = search(
        index="transactions",
        query={"term": {"transaction_id": transaction_id}},
        size=1
    )

    if not docs:
        raise ValueError("Transaction not found")

    update_document("transactions", transaction_id, {"status": status})


def hold_payment(transaction_id: str, approved_by: str) -> dict:
    update_transaction_status(transaction_id, "HELD")

    audit = write_audit_log(
        transaction_id=transaction_id,
        action="HOLD_PAYMENT",
        actor=approved_by,
        details="Payment held after fraud review approval."
    )

    return audit


def release_payment(transaction_id: str, approved_by: str) -> dict:
    update_transaction_status(transaction_id, "RELEASED")

    audit = write_audit_log(
        transaction_id=transaction_id,
        action="RELEASE_PAYMENT",
        actor=approved_by,
        details="Payment released after analyst approval."
    )

    return audit


def request_verification(transaction_id: str, approved_by: str) -> dict:
    audit = write_audit_log(
        transaction_id=transaction_id,
        action="REQUEST_CUSTOMER_VERIFICATION",
        actor=approved_by,
        details="Customer step-up verification requested."
    )

    return audit


def create_case(transaction_id: str, approved_by: str) -> dict:
    txs = search(
        index="transactions",
        query={"term": {"transaction_id": transaction_id}},
        size=1
    )

    if not txs:
        raise ValueError("Transaction not found")

    tx = txs[0]

    case = {
        "case_id": f"CASE-{uuid4().hex[:8].upper()}",
        "transaction_id": transaction_id,
        "user_id": tx["user_id"],
        "risk_level": tx.get("risk_level", "UNKNOWN"),
        "evidence": tx.get("triggered_rules", []),
        "status": "ESCALATED",
        "created_by": approved_by,
        "created_at": now_iso()
    }

    index_document("fraud_cases", case["case_id"], case)

    write_audit_log(
        transaction_id=transaction_id,
        action="CREATE_FRAUD_CASE",
        actor=approved_by,
        details=f"Fraud case {case['case_id']} created."
    )

    return case
def notify_customer(transaction_id: str, approved_by: str, message: str | None = None) -> dict:
    txs = search(
        index="transactions",
        query={"term": {"transaction_id": transaction_id}},
        size=1
    )

    if not txs:
        raise ValueError("Transaction not found")

    tx = txs[0]

    notification = {
        "notification_id": f"NOTIF-{uuid4().hex[:8].upper()}",
        "transaction_id": transaction_id,
        "user_id": tx["user_id"],
        "channel": "SMS_MOCK",
        "message": message
        or "We detected unusual activity on your account. Please verify this payment.",
        "status": "SENT_MOCK",
        "created_at": now_iso()
    }

    index_document(
        "customer_notifications",
        notification["notification_id"],
        notification
    )

    write_audit_log(
        transaction_id=transaction_id,
        action="NOTIFY_CUSTOMER",
        actor=approved_by,
        details="Mock customer notification sent."
    )

    return notification


def escalate_to_analyst(
    transaction_id: str,
    approved_by: str,
    case_id: str | None = None,
    reason: str | None = None
) -> dict:
    escalation = {
        "escalation_id": f"ESC-{uuid4().hex[:8].upper()}",
        "transaction_id": transaction_id,
        "case_id": case_id or "PENDING_CASE",
        "priority": "HIGH",
        "assigned_team": "fraud_operations",
        "reason": reason or "Critical fraud alert requires analyst review.",
        "status": "OPEN",
        "created_at": now_iso()
    }

    index_document(
        "analyst_escalations",
        escalation["escalation_id"],
        escalation
    )

    write_audit_log(
        transaction_id=transaction_id,
        action="ESCALATE_TO_ANALYST",
        actor=approved_by,
        details="Transaction escalated to fraud operations analyst queue."
    )

    return escalation


def allow_with_monitoring(transaction_id: str, approved_by: str) -> dict:
    update_transaction_status(transaction_id, "ALLOW_WITH_MONITORING")

    audit = write_audit_log(
        transaction_id=transaction_id,
        action="ALLOW_WITH_MONITORING",
        actor=approved_by,
        details="Transaction allowed with monitoring after workflow approval."
    )

    return audit


def write_workflow_audit(transaction_id: str, approved_by: str, details: str) -> dict:
    return write_audit_log(
        transaction_id=transaction_id,
        action="WRITE_AUDIT_LOG",
        actor=approved_by,
        details=details
    )