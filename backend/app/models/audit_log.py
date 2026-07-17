"""Audit log document model."""

from datetime import datetime
from typing import Optional

from beanie import Document, PydanticObjectId
from pydantic import Field


class AuditLog(Document):
    """Audit log document for tracking admin actions."""

    action: str
    performed_by: PydanticObjectId
    target_report: Optional[PydanticObjectId] = None
    details: dict = Field(default_factory=dict)
    timestamp: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "audit_logs"
