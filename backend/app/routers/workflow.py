from fastapi import APIRouter, HTTPException

from app.schemas import WorkflowApprovalRequest
from app.services.workflow import (
    execute_agent_workflow,
    list_workflow_runs,
    get_workflow_runs_for_transaction,
)

router = APIRouter(prefix="/workflow", tags=["Agent Workflow"])


@router.post("/execute")
def execute_workflow(payload: WorkflowApprovalRequest):
    try:
        return execute_agent_workflow(
            transaction_id=payload.transaction_id,
            approved_by=payload.approved_by,
            actions=payload.actions,
        )
    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error))
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/runs")
def get_runs(size: int = 20):
    return list_workflow_runs(size=size)


@router.get("/runs/{transaction_id}")
def get_runs_for_transaction(transaction_id: str):
    return get_workflow_runs_for_transaction(transaction_id)