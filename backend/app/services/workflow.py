from __future__ import annotations

import time
from datetime import datetime, timezone
from uuid import uuid4

from app.elastic_client import index_document, search
from app.services.actions import (
    hold_payment,
    request_verification,
    create_case,
    notify_customer,
    escalate_to_analyst,
    allow_with_monitoring,
    write_workflow_audit,
)
from app.services.gemini_agent import run_gemini_investigation


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


VALID_ACTIONS = {
    "HOLD_PAYMENT",
    "REQUEST_CUSTOMER_VERIFICATION",
    "CREATE_FRAUD_CASE",
    "ESCALATE_TO_ANALYST",
    "WRITE_AUDIT_LOG",
    "NOTIFY_CUSTOMER",
    "ALLOW_WITH_MONITORING",
    "ALLOW",
}


def normalize_actions(actions: list[str]) -> list[str]:
    cleaned: list[str] = []

    for action in actions:
        action = action.strip().upper()

        if action in VALID_ACTIONS and action not in cleaned:
            cleaned.append(action)

    return cleaned


def get_transaction(transaction_id: str) -> dict:
    docs = search(
        index="transactions",
        query={"term": {"transaction_id": transaction_id}},
        size=1,
    )

    if not docs:
        raise ValueError("Transaction not found")

    return docs[0]


def execute_agent_workflow(
    transaction_id: str,
    approved_by: str,
    actions: list[str] | None = None,
) -> dict:
    start_ns = time.perf_counter_ns()
    workflow_id = f"WF-{uuid4().hex[:8].upper()}"

    transaction = get_transaction(transaction_id)

    gemini_result = None

    if actions is None:
        gemini_result = run_gemini_investigation(transaction_id)
        actions = gemini_result["gemini_agent_result"].get("recommended_actions", [])

    requested_actions = normalize_actions(actions)

    executed_actions: list[str] = []
    failed_actions: list[str] = []
    details: dict = {
        "transaction": transaction,
        "action_results": [],
        "gemini_used": gemini_result is not None,
        "gemini_status": gemini_result.get("gemini_status") if gemini_result else None,
    }

    created_case_id: str | None = None

    for action in requested_actions:
        try:
            if action == "HOLD_PAYMENT":
                result = hold_payment(transaction_id, approved_by)

            elif action == "REQUEST_CUSTOMER_VERIFICATION":
                result = request_verification(transaction_id, approved_by)

            elif action == "CREATE_FRAUD_CASE":
                result = create_case(transaction_id, approved_by)
                created_case_id = result.get("case_id")

            elif action == "ESCALATE_TO_ANALYST":
                result = escalate_to_analyst(
                    transaction_id=transaction_id,
                    approved_by=approved_by,
                    case_id=created_case_id,
                    reason="Agent recommended analyst escalation after fraud investigation.",
                )

            elif action == "NOTIFY_CUSTOMER":
                result = notify_customer(transaction_id, approved_by)

            elif action == "ALLOW_WITH_MONITORING":
                result = allow_with_monitoring(transaction_id, approved_by)

            elif action == "ALLOW":
                result = write_workflow_audit(
                    transaction_id,
                    approved_by,
                    "Agent workflow decided to allow transaction.",
                )

            elif action == "WRITE_AUDIT_LOG":
                result = write_workflow_audit(
                    transaction_id,
                    approved_by,
                    "Agent workflow completed with human approval.",
                )

            else:
                raise ValueError(f"Unsupported action: {action}")

            executed_actions.append(action)

            details["action_results"].append(
                {
                    "action": action,
                    "status": "ok",
                    "result": result,
                }
            )

        except Exception as exc:
            failed_actions.append(action)

            details["action_results"].append(
                {
                    "action": action,
                    "status": "failed",
                    "error": str(exc),
                }
            )

    status = "COMPLETED" if not failed_actions else "PARTIAL_FAILURE"

    end_ns = time.perf_counter_ns()
    latency_ms = round((end_ns - start_ns) / 1_000_000, 3)

    workflow_run = {
        "workflow_id": workflow_id,
        "transaction_id": transaction_id,
        "approved_by": approved_by,
        "requested_actions": requested_actions,
        "executed_actions": executed_actions,
        "failed_actions": failed_actions,
        "status": status,
        "started_at": now_iso(),
        "completed_at": now_iso(),
        "latency_ms": latency_ms,
        "details": details,
    }

    index_document("workflow_runs", workflow_id, workflow_run)

    return workflow_run


def list_workflow_runs(size: int = 20) -> list[dict]:
    return search(
        index="workflow_runs",
        query={"match_all": {}},
        size=size,
        sort=[{"completed_at": {"order": "desc"}}],
    )


def get_workflow_runs_for_transaction(transaction_id: str) -> list[dict]:
    return search(
        index="workflow_runs",
        query={"term": {"transaction_id": transaction_id}},
        size=20,
        sort=[{"completed_at": {"order": "desc"}}],
    )