from pydantic import BaseModel, Field
from typing import List, Optional


class TransactionCreate(BaseModel):
    user_id: str
    amount: float
    currency: str = "INR"
    payment_type: str = "UPI"
    beneficiary_id: str
    device_id: str
    ip: str
    location: str
    merchant_category: str = "P2P_TRANSFER"


class TransactionOut(TransactionCreate):
    transaction_id: str
    risk_score: int
    risk_level: str
    status: str
    triggered_rules: List[str]
    scoring_latency_ms: float
    timestamp: str


class FraudScoreResult(BaseModel):
    transaction_id: str
    risk_score: int
    risk_level: str
    status: str
    triggered_rules: List[str]
    scoring_latency_ms: float


class ActionRequest(BaseModel):
    transaction_id: str
    approved_by: Optional[str] = "demo_analyst"


class ActionResponse(BaseModel):
    status: str
    transaction_id: str
    action: str
    message: str


class AnalystNoteCreate(BaseModel):
    transaction_id: str
    author: str = "demo_analyst"
    content: str = Field(min_length=1, max_length=1000)


class WorkflowApprovalRequest(BaseModel):
    transaction_id: str
    approved_by: str = "demo_analyst"
    actions: Optional[List[str]] = None


class WorkflowActionResult(BaseModel):
    action: str
    status: str
    message: str


class WorkflowExecutionResponse(BaseModel):
    workflow_id: str
    transaction_id: str
    approved_by: str
    status: str
    requested_actions: List[str]
    executed_actions: List[str]
    failed_actions: List[str]
    latency_ms: float
