from __future__ import annotations

import json
import re
import time
from typing import Any

from app.config import settings
from app.services.agent_tools import investigate_transaction


def _extract_json(text: str) -> dict:
    """
    Gemini usually returns clean JSON because we request JSON mode.
    This fallback extracts JSON if the model wraps it in markdown.
    """
    text = text.strip()

    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    fenced = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, re.DOTALL)
    if fenced:
        return json.loads(fenced.group(1))

    raw = re.search(r"(\{.*\})", text, re.DOTALL)
    if raw:
        return json.loads(raw.group(1))

    raise ValueError("Gemini response was not valid JSON")


def _fallback_ai_response(phase3_result: dict) -> dict:
    """
    Used when GEMINI_API_KEY is missing or Gemini SDK/API fails.
    This keeps demo working locally.
    """
    evidence = phase3_result.get("evidence", [])
    actions = phase3_result.get("recommended_actions", [])

    return {
        "mode": "fallback_without_gemini",
        "executive_summary": phase3_result.get("verdict"),
        "fraud_story": (
            "The transaction was flagged by the deterministic fraud engine and "
            "investigated using Elastic-backed tool outputs. Evidence indicates "
            "a high probability of mule-account or account-takeover fraud."
        ),
        "analyst_reasoning": evidence,
        "customer_safe_message": (
            "We noticed unusual activity on your account. Please verify whether "
            "you initiated this payment. Your payment may be temporarily held for security."
        ),
        "recommended_actions": actions,
        "human_approval_required": True,
        "risk_confidence": phase3_result.get("confidence", 0.0),
        "elastic_mcp_mapping": [
            {
                "phase3_tool": "get_transaction_context",
                "elastic_mcp_tool": "get_transaction_context",
                "purpose": "Retrieve transaction context from Elasticsearch.",
            },
            {
                "phase3_tool": "analyze_user_behavior",
                "elastic_mcp_tool": "analyze_user_behavior",
                "purpose": "Compare transaction with user's historical behavior.",
            },
            {
                "phase3_tool": "check_recent_login_risk",
                "elastic_mcp_tool": "check_recent_login_risk",
                "purpose": "Inspect login/device anomalies before payment.",
            },
            {
                "phase3_tool": "check_device_reputation",
                "elastic_mcp_tool": "check_device_reputation",
                "purpose": "Check device reputation and prior linked cases.",
            },
            {
                "phase3_tool": "check_beneficiary_mule_pattern",
                "elastic_mcp_tool": "check_beneficiary_mule_pattern",
                "purpose": "Detect beneficiary mule-account behavior.",
            },
            {
                "phase3_tool": "search_prior_fraud_memory",
                "elastic_mcp_tool": "search_prior_fraud_memory",
                "purpose": "Search previous fraud cases and investigation memory.",
            },
            {
                "phase3_tool": "write_investigation_summary",
                "elastic_mcp_tool": "write_investigation_summary",
                "purpose": "Persist investigation summary back into Elasticsearch.",
            },
        ],
        "demo_note": (
            "This is fallback mode because GEMINI_API_KEY is missing or Gemini call failed. "
            "Add GEMINI_API_KEY to enable live Gemini reasoning."
        ),
    }


def build_gemini_prompt(phase3_result: dict) -> str:
    compact_context = {
        "transaction_id": phase3_result.get("transaction_id"),
        "risk_score": phase3_result.get("risk_score"),
        "risk_level": phase3_result.get("risk_level"),
        "status": phase3_result.get("status"),
        "phase3_verdict": phase3_result.get("verdict"),
        "confidence": phase3_result.get("confidence"),
        "evidence": phase3_result.get("evidence"),
        "recommended_actions": phase3_result.get("recommended_actions"),
        "elastic_tools_used": phase3_result.get("elastic_tools_used"),
        "raw_tool_outputs": phase3_result.get("raw_tool_outputs"),
    }

    return f"""
You are FraudOps Sentinel, a financial fraud investigation agent.

You are helping a fraud analyst investigate a suspicious payment.
You are not allowed to permanently block a customer or beneficiary without human approval.
You must produce a clear, auditable, analyst-friendly investigation result.

You have already received outputs from Elastic-backed investigation tools.
In the final hackathon version, these tools are exposed to Gemini through Elastic Agent Builder MCP.
For this local development version, the tool outputs are passed to you as JSON context.

Return ONLY valid JSON with this exact schema:

{{
  "mode": "gemini_live",
  "executive_summary": "short summary for fraud analyst",
  "fraud_story": "human-readable timeline and explanation",
  "analyst_reasoning": [
    "reason 1",
    "reason 2"
  ],
  "customer_safe_message": "short safe message that can be sent to customer",
  "recommended_actions": [
    "HOLD_PAYMENT",
    "REQUEST_CUSTOMER_VERIFICATION",
    "CREATE_FRAUD_CASE",
    "ESCALATE_TO_ANALYST",
    "WRITE_AUDIT_LOG"
  ],
  "human_approval_required": true,
  "risk_confidence": 0.0,
  "elastic_mcp_mapping": [
    {{
      "phase3_tool": "tool name used locally",
      "elastic_mcp_tool": "same tool name in Elastic Agent Builder MCP",
      "purpose": "why this tool matters"
    }}
  ],
  "demo_note": "short note explaining how this uses Elastic MCP in final deployment"
}}

Rules:
- Do not invent facts.
- Use only the provided Elastic tool output.
- Keep reasoning concise but strong.
- Emphasize human approval.
- Mention mule-account behavior if beneficiary evidence supports it.
- Mention account takeover only if login/device evidence supports it.
- recommended_actions must be selected from the provided recommended actions.
- risk_confidence must be a number between 0 and 1.

Elastic tool context:
{json.dumps(compact_context, indent=2)}
"""


def call_gemini(prompt: str) -> dict:
    if not settings.gemini_api_key:
        raise RuntimeError("GEMINI_API_KEY is missing")

    try:
        from google import genai
        from google.genai import types
    except Exception as exc:
        raise RuntimeError(
            "google-genai package is not installed. Run: pip install google-genai"
        ) from exc

    client = genai.Client(api_key=settings.gemini_api_key)

    response = client.models.generate_content(
        model=settings.gemini_model,
        contents=prompt,
        config=types.GenerateContentConfig(
            temperature=0.2,
            response_mime_type="application/json",
            system_instruction=(
                "You are FraudOps Sentinel, a financial fraud investigation agent. "
                "Return only valid JSON. Never execute irreversible actions without human approval."
            ),
        ),
    )

    if not response.text:
        raise RuntimeError("Gemini returned empty response")

    return _extract_json(response.text)


def run_gemini_investigation(transaction_id: str) -> dict:
    start_ns = time.perf_counter_ns()

    phase3_result = investigate_transaction(transaction_id)

    try:
        prompt = build_gemini_prompt(phase3_result)
        ai_result = call_gemini(prompt)
        gemini_status = "live"
        gemini_error = None
    except Exception as exc:
        ai_result = _fallback_ai_response(phase3_result)
        gemini_status = "fallback"
        gemini_error = str(exc)

    end_ns = time.perf_counter_ns()

    return {
        "transaction_id": transaction_id,
        "gemini_status": gemini_status,
        "gemini_error": gemini_error,
        "model": settings.gemini_model,
        "latency_ms": round((end_ns - start_ns) / 1_000_000, 3),
        "phase3_elastic_investigation": phase3_result,
        "gemini_agent_result": ai_result,
    }