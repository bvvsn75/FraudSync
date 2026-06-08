from fastapi import APIRouter, HTTPException

from app.config import settings
from app.services.gemini_agent import run_gemini_investigation

router = APIRouter(prefix="/gemini", tags=["Gemini Agent"])


@router.get("/config")
def get_gemini_config():
    return {
        "status": "ok",
        "model": settings.gemini_model,
        "has_api_key": bool(settings.gemini_api_key),
        "note": (
            "If has_api_key is false, the backend will use fallback mode. "
            "Add GEMINI_API_KEY in backend/.env for live Gemini reasoning."
        ),
    }


@router.post("/investigate/{transaction_id}")
def gemini_investigate(transaction_id: str):
    try:
        return run_gemini_investigation(transaction_id)
    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error))
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))