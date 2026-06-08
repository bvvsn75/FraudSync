from __future__ import annotations

import time
from datetime import datetime, timezone
from statistics import median
from uuid import uuid4
from typing import Any

from app.elastic_client import search, index_document


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def timed_tool(tool_name: str, func, *args, **kwargs) -> dict:
    start_ns = time.perf_counter_ns()

    try:
        output = func(*args, **kwargs)
        status = "ok"
        error = None
    except Exception as exc:
        output = None
        status = "error"
        error = str(exc)

    end_ns = time.perf_counter_ns()

    return {
        "tool_name": tool_name,
        "status": status,
        "latency_ms": round((end_ns - start_ns) / 1_000_000, 3),
        "output": output,
        "error": error,
        "output_summary": summarize_tool_output(tool_name, output, error),
    }


def summarize_tool_output(tool_name: str, output: Any, error: str | None) -> str:
    if error:
        return f"{tool_name} failed: {error}"

    if output is None:
        return f"{tool_name} returned no data"

    if tool_name == "get_transaction_context":
        return (
            f"Transaction {output.get('transaction_id')} has risk "
            f"{output.get('risk_score')} / {output.get('risk_level')}"
        )

    if tool_name == "analyze_user_behavior":
        return (
            f"User median amount {output.get('median_amount')}, "
            f"current amount ratio {output.get('amount_ratio')}x"
        )

    if tool_name == "check_recent_login_risk":
        return (
            f"Found {output.get('total_recent_logins')} recent login events, "
            f"{output.get('risky_login_count')} risky"
        )

    if tool_name == "check_device_reputation":
        return (
            f"Device score {output.get('device_reputation_score')}, "
            f"linked cases {len(output.get('linked_fraud_cases', []))}"
        )

    if tool_name == "check_beneficiary_mule_pattern":
        return (
            f"Beneficiary mule score {output.get('mule_score')}, "
            f"received from {output.get('received_from_users_30min')} users in 30 min"
        )

    if tool_name == "search_prior_fraud_memory":
        return f"Found {len(output.get('matches', []))} similar prior memory/case records"

    if tool_name == "write_investigation_summary":
        return f"Saved investigation summary {output.get('summary_id')}"

    return f"{tool_name} completed"


def get_transaction_context(transaction_id: str) -> dict:
    docs = search(
        index="transactions",
        query={"term": {"transaction_id": transaction_id}},
        size=1,
    )

    if not docs:
        raise ValueError(f"Transaction {transaction_id} not found")

    return docs[0]


def analyze_user_behavior(transaction: dict) -> dict:
    user_id = transaction["user_id"]

    user_transactions = search(
        index="transactions",
        query={"term": {"user_id": user_id}},
        size=100,
        sort=[{"timestamp": {"order": "desc"}}],
    )

    historical_amounts = [
        tx["amount"]
        for tx in user_transactions
        if tx.get("transaction_id") != transaction["transaction_id"]
        and isinstance(tx.get("amount"), (int, float))
    ]

    if not historical_amounts:
        return {
            "user_id": user_id,
            "history_count": 0,
            "median_amount": None,
            "average_amount": None,
            "current_amount": transaction["amount"],
            "amount_ratio": None,
            "is_amount_anomaly": False,
            "known_devices": [],
            "known_beneficiaries": [],
            "known_locations": [],
        }

    median_amount = float(median(historical_amounts))
    average_amount = sum(historical_amounts) / len(historical_amounts)

    amount_ratio = (
        round(transaction["amount"] / median_amount, 2)
        if median_amount > 0
        else None
    )

    known_devices = sorted(
        {
            tx["device_id"]
            for tx in user_transactions
            if tx.get("device_id")
            and tx.get("transaction_id") != transaction["transaction_id"]
        }
    )

    known_beneficiaries = sorted(
        {
            tx["beneficiary_id"]
            for tx in user_transactions
            if tx.get("beneficiary_id")
            and tx.get("transaction_id") != transaction["transaction_id"]
        }
    )

    known_locations = sorted(
        {
            tx["location"]
            for tx in user_transactions
            if tx.get("location")
            and tx.get("transaction_id") != transaction["transaction_id"]
        }
    )

    return {
        "user_id": user_id,
        "history_count": len(historical_amounts),
        "median_amount": round(median_amount, 2),
        "average_amount": round(average_amount, 2),
        "current_amount": transaction["amount"],
        "amount_ratio": amount_ratio,
        "is_amount_anomaly": amount_ratio is not None and amount_ratio >= 10,
        "known_devices": known_devices,
        "known_beneficiaries": known_beneficiaries,
        "known_locations": known_locations,
        "is_new_device": transaction["device_id"] not in known_devices,
        "is_new_beneficiary": transaction["beneficiary_id"] not in known_beneficiaries,
        "is_unusual_location": transaction["location"] not in known_locations,
    }


def check_recent_login_risk(transaction: dict) -> dict:
    user_id = transaction["user_id"]

    login_events = search(
        index="login_events",
        query={
            "bool": {
                "must": [
                    {"term": {"user_id": user_id}},
                    {"range": {"timestamp": {"gte": "now-24h"}}},
                ]
            }
        },
        size=20,
        sort=[{"timestamp": {"order": "desc"}}],
    )

    risky_events = [
        event
        for event in login_events
        if event.get("is_new_device") is True or event.get("success") is False
    ]

    return {
        "user_id": user_id,
        "total_recent_logins": len(login_events),
        "risky_login_count": len(risky_events),
        "has_recent_risky_login": len(risky_events) > 0,
        "events": login_events,
    }


def check_device_reputation(transaction: dict) -> dict:
    device_id = transaction["device_id"]

    docs = search(
        index="device_events",
        query={"term": {"device_id": device_id}},
        size=1,
    )

    if not docs:
        return {
            "device_id": device_id,
            "found": False,
            "device_reputation_score": 0,
            "risk_tag": "UNKNOWN",
            "linked_users": [],
            "linked_fraud_cases": [],
            "is_risky_device": False,
        }

    doc = docs[0]
    score = doc.get("device_reputation_score", 0)

    return {
        "device_id": device_id,
        "found": True,
        "device_reputation_score": score,
        "risk_tag": doc.get("risk_tag", "UNKNOWN"),
        "linked_users": doc.get("linked_users", []),
        "linked_fraud_cases": doc.get("linked_fraud_cases", []),
        "is_risky_device": score >= 75 or len(doc.get("linked_fraud_cases", [])) > 0,
    }


def check_beneficiary_mule_pattern(transaction: dict) -> dict:
    beneficiary_id = transaction["beneficiary_id"]

    docs = search(
        index="beneficiary_events",
        query={"term": {"beneficiary_id": beneficiary_id}},
        size=1,
    )

    if not docs:
        return {
            "beneficiary_id": beneficiary_id,
            "found": False,
            "mule_score": 0,
            "received_from_users_30min": 0,
            "total_received_30min": 0,
            "high_risk_sources": 0,
            "linked_cases": [],
            "is_likely_mule": False,
        }

    doc = docs[0]
    mule_score = doc.get("mule_score", 0)
    received_from_users = doc.get("received_from_users_30min", 0)
    linked_cases = doc.get("linked_cases", [])

    return {
        "beneficiary_id": beneficiary_id,
        "found": True,
        "mule_score": mule_score,
        "received_from_users_30min": received_from_users,
        "total_received_30min": doc.get("total_received_30min", 0),
        "high_risk_sources": doc.get("high_risk_sources", 0),
        "linked_cases": linked_cases,
        "last_activity": doc.get("last_activity"),
        "is_likely_mule": mule_score >= 80
        or received_from_users >= 5
        or len(linked_cases) > 0,
    }


def search_prior_fraud_memory(transaction: dict) -> dict:
    query_text = " ".join(
        [
            transaction.get("transaction_id", ""),
            transaction.get("user_id", ""),
            transaction.get("device_id", ""),
            transaction.get("beneficiary_id", ""),
            transaction.get("ip", ""),
            "mule fraud new device high amount suspicious transaction",
        ]
    )

    case_matches = search(
        index="fraud_cases",
        query={
            "multi_match": {
                "query": query_text,
                "fields": [
                    "transaction_id^3",
                    "user_id^2",
                    "evidence",
                    "status",
                    "risk_level",
                ],
                "type": "best_fields",
            }
        },
        size=5,
    )

    memory_matches = search(
        index="agent_investigation_summaries",
        query={
            "multi_match": {
                "query": query_text,
                "fields": [
                    "transaction_id^3",
                    "agent_summary",
                    "recommended_actions",
                ],
                "type": "best_fields",
            }
        },
        size=5,
    )

    matches = []

    for item in case_matches:
        matches.append(
            {
                "source": "fraud_cases",
                "id": item.get("case_id"),
                "summary": " | ".join(item.get("evidence", []))
                if isinstance(item.get("evidence"), list)
                else str(item.get("evidence", "")),
                "status": item.get("status"),
                "risk_level": item.get("risk_level"),
            }
        )

    for item in memory_matches:
        matches.append(
            {
                "source": "agent_investigation_summaries",
                "id": item.get("summary_id"),
                "summary": item.get("agent_summary"),
                "confidence": item.get("confidence"),
            }
        )

    return {
        "query": query_text,
        "matches": matches,
    }


def build_evidence(
    transaction: dict,
    user_behavior: dict,
    login_risk: dict,
    device_reputation: dict,
    beneficiary_pattern: dict,
    prior_memory: dict,
) -> list[str]:
    evidence: list[str] = []

    if user_behavior.get("is_amount_anomaly"):
        evidence.append(
            f"Transaction amount ₹{transaction['amount']:,.0f} is "
            f"{user_behavior.get('amount_ratio')}x higher than the user's median payment."
        )

    if user_behavior.get("is_new_device"):
        evidence.append(
            f"Payment was initiated from a new device {transaction['device_id']}."
        )

    if user_behavior.get("is_new_beneficiary"):
        evidence.append(
            f"Beneficiary {transaction['beneficiary_id']} is new for this user."
        )

    if user_behavior.get("is_unusual_location"):
        evidence.append(
            f"Transaction location {transaction['location']} is unusual for this user."
        )

    if login_risk.get("has_recent_risky_login"):
        evidence.append(
            f"Recent risky login activity detected before the payment "
            f"({login_risk.get('risky_login_count')} risky events)."
        )

    if device_reputation.get("is_risky_device"):
        evidence.append(
            f"Device {transaction['device_id']} has risky reputation score "
            f"{device_reputation.get('device_reputation_score')} and is linked to "
            f"{len(device_reputation.get('linked_fraud_cases', []))} prior fraud cases."
        )

    if beneficiary_pattern.get("is_likely_mule"):
        evidence.append(
            f"Beneficiary {transaction['beneficiary_id']} shows mule-account behavior: "
            f"mule score {beneficiary_pattern.get('mule_score')}, received from "
            f"{beneficiary_pattern.get('received_from_users_30min')} users in 30 minutes."
        )

    if prior_memory.get("matches"):
        evidence.append(
            f"Found {len(prior_memory.get('matches', []))} similar prior fraud records or investigation memories."
        )

    if not evidence:
        evidence.append("No strong fraud evidence found beyond the base risk score.")

    return evidence


def build_timeline(
    transaction: dict,
    login_risk: dict,
    device_reputation: dict,
    beneficiary_pattern: dict,
) -> list[dict]:
    timeline: list[dict] = []

    for event in login_risk.get("events", []):
        timeline.append(
            {
                "type": "login_event",
                "title": "Login event before transaction",
                "timestamp": event.get("timestamp"),
                "description": (
                    f"Device {event.get('device_id')} from {event.get('location')} "
                    f"with IP {event.get('ip')}. Success={event.get('success')}, "
                    f"new_device={event.get('is_new_device')}."
                ),
                "severity": "high"
                if event.get("is_new_device") or event.get("success") is False
                else "low",
            }
        )

    timeline.append(
        {
            "type": "transaction",
            "title": "Suspicious payment initiated",
            "timestamp": transaction.get("timestamp"),
            "description": (
                f"{transaction.get('user_id')} initiated ₹{transaction.get('amount'):,.0f} "
                f"to {transaction.get('beneficiary_id')} from {transaction.get('location')}."
            ),
            "severity": "high"
            if transaction.get("risk_level") in ["HIGH", "CRITICAL"]
            else "medium",
        }
    )

    if device_reputation.get("found"):
        timeline.append(
            {
                "type": "device_reputation",
                "title": "Device reputation checked",
                "timestamp": transaction.get("timestamp"),
                "description": (
                    f"Device score {device_reputation.get('device_reputation_score')}; "
                    f"linked cases: {device_reputation.get('linked_fraud_cases')}."
                ),
                "severity": "high"
                if device_reputation.get("is_risky_device")
                else "low",
            }
        )

    if beneficiary_pattern.get("found"):
        timeline.append(
            {
                "type": "beneficiary_pattern",
                "title": "Beneficiary mule-pattern checked",
                "timestamp": beneficiary_pattern.get("last_activity")
                or transaction.get("timestamp"),
                "description": (
                    f"Beneficiary mule score {beneficiary_pattern.get('mule_score')}; "
                    f"received from {beneficiary_pattern.get('received_from_users_30min')} "
                    f"users in 30 minutes."
                ),
                "severity": "critical"
                if beneficiary_pattern.get("is_likely_mule")
                else "medium",
            }
        )

    return sorted(timeline, key=lambda item: item.get("timestamp") or "")


def recommend_actions(transaction: dict, evidence: list[str]) -> list[str]:
    risk_level = transaction.get("risk_level")
    risk_score = transaction.get("risk_score", 0)

    if risk_level == "CRITICAL" or risk_score >= 85:
        return [
            "HOLD_PAYMENT",
            "REQUEST_CUSTOMER_VERIFICATION",
            "CREATE_FRAUD_CASE",
            "ESCALATE_TO_ANALYST",
            "WRITE_AUDIT_LOG",
        ]

    if risk_level == "HIGH" or risk_score >= 70:
        return [
            "REQUEST_CUSTOMER_VERIFICATION",
            "CREATE_FRAUD_CASE",
            "ESCALATE_TO_ANALYST",
            "WRITE_AUDIT_LOG",
        ]

    if risk_level == "MEDIUM" or risk_score >= 40:
        return [
            "ALLOW_WITH_MONITORING",
            "WRITE_AUDIT_LOG",
        ]

    return [
        "ALLOW",
        "WRITE_AUDIT_LOG",
    ]


def build_verdict(transaction: dict, evidence: list[str]) -> tuple[str, float]:
    risk_score = transaction.get("risk_score", 0)
    risk_level = transaction.get("risk_level", "UNKNOWN")

    evidence_count = len(evidence)

    confidence = min(0.98, 0.45 + (risk_score / 100) * 0.35 + evidence_count * 0.04)

    if risk_level == "CRITICAL":
        verdict = "Likely account-takeover or mule-account fraud. Immediate supervised action recommended."
    elif risk_level == "HIGH":
        verdict = "High-risk suspicious transaction. Analyst review and step-up verification recommended."
    elif risk_level == "MEDIUM":
        verdict = "Moderate-risk transaction. Allow with monitoring or request verification."
    else:
        verdict = "Low-risk transaction. No immediate fraud action required."

    return verdict, round(confidence, 2)


def write_investigation_summary(
    transaction: dict,
    verdict: str,
    evidence: list[str],
    recommended_actions: list[str],
    confidence: float,
) -> dict:
    summary_id = f"SUM-{uuid4().hex[:8].upper()}"

    summary = {
        "summary_id": summary_id,
        "transaction_id": transaction["transaction_id"],
        "entities": {
            "user_id": transaction.get("user_id"),
            "device_id": transaction.get("device_id"),
            "beneficiary_id": transaction.get("beneficiary_id"),
            "ip": transaction.get("ip"),
        },
        "agent_summary": f"{verdict} Evidence: {' '.join(evidence)}",
        "recommended_actions": recommended_actions,
        "confidence": confidence,
        "created_at": now_iso(),
    }

    index_document("agent_investigation_summaries", summary_id, summary)

    return summary


def investigate_transaction(transaction_id: str) -> dict:
    tool_calls: list[dict] = []

    tx_call = timed_tool("get_transaction_context", get_transaction_context, transaction_id)
    tool_calls.append(tx_call)

    if tx_call["status"] != "ok" or tx_call["output"] is None:
        raise ValueError(f"Transaction {transaction_id} not found")

    transaction = tx_call["output"]

    behavior_call = timed_tool("analyze_user_behavior", analyze_user_behavior, transaction)
    login_call = timed_tool("check_recent_login_risk", check_recent_login_risk, transaction)
    device_call = timed_tool("check_device_reputation", check_device_reputation, transaction)
    beneficiary_call = timed_tool(
        "check_beneficiary_mule_pattern",
        check_beneficiary_mule_pattern,
        transaction,
    )
    memory_call = timed_tool("search_prior_fraud_memory", search_prior_fraud_memory, transaction)

    tool_calls.extend(
        [
            behavior_call,
            login_call,
            device_call,
            beneficiary_call,
            memory_call,
        ]
    )

    user_behavior = behavior_call["output"] or {}
    login_risk = login_call["output"] or {}
    device_reputation = device_call["output"] or {}
    beneficiary_pattern = beneficiary_call["output"] or {}
    prior_memory = memory_call["output"] or {"matches": []}

    evidence = build_evidence(
        transaction,
        user_behavior,
        login_risk,
        device_reputation,
        beneficiary_pattern,
        prior_memory,
    )

    timeline = build_timeline(
        transaction,
        login_risk,
        device_reputation,
        beneficiary_pattern,
    )

    recommended_actions = recommend_actions(transaction, evidence)
    verdict, confidence = build_verdict(transaction, evidence)

    summary_call = timed_tool(
        "write_investigation_summary",
        write_investigation_summary,
        transaction,
        verdict,
        evidence,
        recommended_actions,
        confidence,
    )

    tool_calls.append(summary_call)

    summary = summary_call["output"]

    return {
        "transaction_id": transaction_id,
        "risk_score": transaction.get("risk_score"),
        "risk_level": transaction.get("risk_level"),
        "status": transaction.get("status"),
        "verdict": verdict,
        "confidence": confidence,
        "evidence": evidence,
        "timeline": timeline,
        "recommended_actions": recommended_actions,
        "elastic_tools_used": [
            {
                "tool_name": call["tool_name"],
                "status": call["status"],
                "latency_ms": call["latency_ms"],
                "output_summary": call["output_summary"],
                "error": call["error"],
            }
            for call in tool_calls
        ],
        "raw_tool_outputs": {
            "transaction": transaction,
            "user_behavior": user_behavior,
            "login_risk": login_risk,
            "device_reputation": device_reputation,
            "beneficiary_pattern": beneficiary_pattern,
            "prior_memory": prior_memory,
        },
        "summary_id": summary.get("summary_id") if summary else None,
        "summary_saved": summary_call["status"] == "ok",
    }


def list_investigation_memory(size: int = 20) -> list[dict]:
    return search(
        index="agent_investigation_summaries",
        query={"match_all": {}},
        size=size,
        sort=[{"created_at": {"order": "desc"}}],
    )


def list_available_tools() -> list[dict]:
    return [
        {
            "name": "get_transaction_context",
            "description": "Fetch suspicious transaction details from Elasticsearch.",
        },
        {
            "name": "analyze_user_behavior",
            "description": "Compare transaction with user's historical behavior.",
        },
        {
            "name": "check_recent_login_risk",
            "description": "Check recent login events for failed login or new device activity.",
        },
        {
            "name": "check_device_reputation",
            "description": "Check device reputation, linked users, and prior fraud cases.",
        },
        {
            "name": "check_beneficiary_mule_pattern",
            "description": "Detect mule-account behavior using beneficiary velocity and linked cases.",
        },
        {
            "name": "search_prior_fraud_memory",
            "description": "Search fraud cases and previous agent summaries for similar patterns.",
        },
        {
            "name": "write_investigation_summary",
            "description": "Write investigation summary back to Elasticsearch as fraud memory.",
        },
    ]