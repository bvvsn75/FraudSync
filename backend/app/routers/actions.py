from fastapi import APIRouter, HTTPException
from app.schemas import ActionRequest
from app.services.actions import (
    hold_payment,
    release_payment,
    request_verification,
    create_case
)

router = APIRouter(prefix="/actions", tags=["Actions"])


@router.post("/hold-payment")
def hold_payment_action(payload: ActionRequest):
    try:
        audit = hold_payment(payload.transaction_id, payload.approved_by or "demo_analyst")

        return {
            "status": "ok",
            "action": "HOLD_PAYMENT",
            "transaction_id": payload.transaction_id,
            "audit": audit
        }
    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error))


@router.post("/release-payment")
def release_payment_action(payload: ActionRequest):
    try:
        audit = release_payment(payload.transaction_id, payload.approved_by or "demo_analyst")

        return {
            "status": "ok",
            "action": "RELEASE_PAYMENT",
            "transaction_id": payload.transaction_id,
            "audit": audit
        }
    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error))


@router.post("/request-verification")
def request_verification_action(payload: ActionRequest):
    audit = request_verification(payload.transaction_id, payload.approved_by or "demo_analyst")

    return {
        "status": "ok",
        "action": "REQUEST_CUSTOMER_VERIFICATION",
        "transaction_id": payload.transaction_id,
        "audit": audit
    }


@router.post("/create-case")
def create_case_action(payload: ActionRequest):
    try:
        case = create_case(payload.transaction_id, payload.approved_by or "demo_analyst")

        return {
            "status": "ok",
            "action": "CREATE_CASE",
            "transaction_id": payload.transaction_id,
            "case": case
        }
    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error))


@router.post("/approve-recommended")
def approve_recommended_actions(payload: ActionRequest):
    approved_by = payload.approved_by or "demo_analyst"

    hold = hold_payment(payload.transaction_id, approved_by)
    verification = request_verification(payload.transaction_id, approved_by)
    case = create_case(payload.transaction_id, approved_by)

    return {
        "status": "ok",
        "message": "Recommended fraud actions completed.",
        "transaction_id": payload.transaction_id,
        "actions_taken": [
            "HOLD_PAYMENT",
            "REQUEST_CUSTOMER_VERIFICATION",
            "CREATE_CASE"
        ],
        "audit": [hold, verification],
        "case": case
    }