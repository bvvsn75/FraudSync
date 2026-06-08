from datetime import datetime, timezone
from uuid import uuid4
import random


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def generate_transaction_id() -> str:
    return f"TXN-{uuid4().hex[:8].upper()}"


def generate_login_event(user_id: str, device_id: str, ip: str, location: str, is_new_device: bool, success: bool = True) -> dict:
    return {
        "event_id": f"LOGIN-{uuid4().hex[:8].upper()}",
        "user_id": user_id,
        "device_id": device_id,
        "ip": ip,
        "success": success,
        "location": location,
        "is_new_device": is_new_device,
        "timestamp": now_iso()
    }


def normal_transaction() -> dict:
    user_id = random.choice(["USR-221", "USR-331", "USR-555"])
    device_id = {
        "USR-221": "DEV-A11",
        "USR-331": "DEV-B22",
        "USR-555": "DEV-C33"
    }[user_id]

    beneficiary_id = random.choice(["BEN-FAMILY-1", "BEN-SHOP-1", "BEN-RENT-1"])
    amount = random.choice([250, 499, 750, 1200, 1800, 2300])

    return {
        "transaction_id": generate_transaction_id(),
        "user_id": user_id,
        "amount": float(amount),
        "currency": "INR",
        "payment_type": "UPI",
        "beneficiary_id": beneficiary_id,
        "device_id": device_id,
        "ip": "103.44.21.10",
        "location": "Lucknow",
        "merchant_category": "P2P_TRANSFER",
        "timestamp": now_iso()
    }


def fraud_transaction() -> tuple[dict, dict]:
    user_id = "USR-221"
    device_id = "DEV-X92"
    beneficiary_id = "BEN-9001"
    ip = "103.44.21.9"
    location = "Delhi"

    login_event = generate_login_event(
        user_id=user_id,
        device_id=device_id,
        ip=ip,
        location=location,
        is_new_device=True,
        success=True
    )

    tx = {
        "transaction_id": generate_transaction_id(),
        "user_id": user_id,
        "amount": 48000.0,
        "currency": "INR",
        "payment_type": "UPI",
        "beneficiary_id": beneficiary_id,
        "device_id": device_id,
        "ip": ip,
        "location": location,
        "merchant_category": "P2P_TRANSFER",
        "timestamp": now_iso()
    }

    return tx, login_event