"""Tool-level AI policy checks, independent of any model provider."""

from __future__ import annotations

from enum import Enum

from app.shared.errors import DomainError


class ToolRisk(str, Enum):
    READ = "read"
    MUTATION = "mutation"
    CLINICAL_OR_FINANCIAL = "clinical_or_financial"


TOOL_RISK: dict[str, ToolRisk] = {
    "patient_lookup": ToolRisk.READ,
    "doctor_lookup": ToolRisk.READ,
    "availability": ToolRisk.READ,
    "medical_record_lookup": ToolRisk.READ,
    "analytics_query": ToolRisk.READ,
    "book_appointment": ToolRisk.MUTATION,
    "cancel_appointment": ToolRisk.MUTATION,
    "reschedule_appointment": ToolRisk.MUTATION,
    "prescription_generator": ToolRisk.CLINICAL_OR_FINANCIAL,
    "invoice_generator": ToolRisk.CLINICAL_OR_FINANCIAL,
    "subscription_lookup": ToolRisk.READ,
}


def require_tool_approval(tool_name: str, explicit_user_confirmation: bool) -> None:
    risk = TOOL_RISK.get(tool_name)
    if risk is None:
        raise DomainError("unknown_ai_tool", "This AI tool is not permitted.", 403)
    if risk is not ToolRisk.READ and not explicit_user_confirmation:
        raise DomainError("ai_confirmation_required", "Explicit user confirmation is required for this action.", 409)
