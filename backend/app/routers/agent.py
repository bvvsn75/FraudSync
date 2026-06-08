from fastapi import APIRouter, HTTPException

from app.services.agent_tools import (
    investigate_transaction,
    list_available_tools,
    list_investigation_memory,
)

router = APIRouter(prefix="/agent", tags=["Agent Investigation"])


@router.get("/tools")
def get_tools():
    return {
        "status": "ok",
        "tools": list_available_tools(),
        "note": "These are Elastic-style tools. In Phase 4, Gemini will call equivalent tools through Elastic MCP.",
    }


@router.post("/investigate/{transaction_id}")
def investigate(transaction_id: str):
    try:
        result = investigate_transaction(transaction_id)
        return result
    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error))


@router.get("/memory")
def get_agent_memory(size: int = 20):
    return list_investigation_memory(size=size)