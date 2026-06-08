import time
from statistics import median
from app.config import settings
from app.elastic_client import search


def get_user_transactions(user_id: str) -> list[dict]:
    return search(
        index="transactions",
        query={"term": {"user_id": user_id}},
        size=100,
        sort=[{"timestamp": {"order": "desc"}}]
    )


def get_device_reputation(device_id: str) -> dict | None:
    docs = search(
        index="device_events",
        query={"term": {"device_id": device_id}},
        size=1
    )

    return docs[0] if docs else None


def get_beneficiary_behavior(beneficiary_id: str) -> dict | None:
    docs = search(
        index="beneficiary_events",
        query={"term": {"beneficiary_id": beneficiary_id}},
        size=1
    )

    return docs[0] if docs else None


def get_recent_logins(user_id: str) -> list[dict]:
    return search(
        index="login_events",
        query={
            "bool": {
                "must": [
                    {"term": {"user_id": user_id}},
                    {"range": {"timestamp": {"gte": "now-24h"}}}
                ]
            }
        },
        size=20,
        sort=[{"timestamp": {"order": "desc"}}]
    )


def score_transaction(transaction: dict) -> dict:
    start_ns = time.perf_counter_ns()

    score = 0
    triggered_rules: list[str] = []

    user_id = transaction["user_id"]
    amount = transaction["amount"]
    device_id = transaction["device_id"]
    beneficiary_id = transaction["beneficiary_id"]
    location = transaction["location"]

    user_transactions = get_user_transactions(user_id)
    known_devices = {tx["device_id"] for tx in user_transactions}
    known_beneficiaries = {tx["beneficiary_id"] for tx in user_transactions}
    user_amounts = [tx["amount"] for tx in user_transactions if tx.get("amount")]

    if device_id not in known_devices and user_transactions:
        score += 25
        triggered_rules.append("NEW_DEVICE")

    if beneficiary_id not in known_beneficiaries and user_transactions:
        score += 20
        triggered_rules.append("NEW_BENEFICIARY")

    if user_amounts:
        normal_median = median(user_amounts)
        if normal_median > 0 and amount >= normal_median * 10:
            score += 25
            triggered_rules.append("AMOUNT_10X_USER_MEDIAN")

    recent_logins = get_recent_logins(user_id)
    risky_login = any(
        login.get("is_new_device") is True or login.get("success") is False
        for login in recent_logins
    )

    if risky_login:
        score += 15
        triggered_rules.append("RECENT_RISKY_LOGIN")

    user_locations = {tx["location"] for tx in user_transactions}
    if location not in user_locations and user_transactions:
        score += 10
        triggered_rules.append("UNUSUAL_LOCATION")

    device_rep = get_device_reputation(device_id)
    if device_rep and device_rep.get("device_reputation_score", 0) >= 75:
        score += 20
        triggered_rules.append("RISKY_DEVICE_REPUTATION")

    beneficiary = get_beneficiary_behavior(beneficiary_id)
    if beneficiary:
        if beneficiary.get("mule_score", 0) >= 80:
            score += 25
            triggered_rules.append("HIGH_MULE_SCORE")

        if beneficiary.get("received_from_users_30min", 0) >= 5:
            score += 15
            triggered_rules.append("BENEFICIARY_VELOCITY_SPIKE")

        if beneficiary.get("linked_cases"):
            score += 20
            triggered_rules.append("BENEFICIARY_LINKED_TO_PRIOR_CASES")

    score = min(score, 100)

    if score >= settings.fraud_critical_risk_threshold:
        risk_level = "CRITICAL"
        status = "HELD_FOR_REVIEW"
    elif score >= settings.fraud_high_risk_threshold:
        risk_level = "HIGH"
        status = "REVIEW"
    elif score >= 40:
        risk_level = "MEDIUM"
        status = "ALLOW_WITH_MONITORING"
    else:
        risk_level = "LOW"
        status = "ALLOWED"

    end_ns = time.perf_counter_ns()
    latency_ms = (end_ns - start_ns) / 1_000_000

    return {
        "risk_score": score,
        "risk_level": risk_level,
        "status": status,
        "triggered_rules": triggered_rules,
        "scoring_latency_ms": round(latency_ms, 3)
    }