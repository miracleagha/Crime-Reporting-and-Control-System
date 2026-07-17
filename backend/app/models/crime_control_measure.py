"""Crime control measure document model."""

from datetime import date, datetime
from typing import Optional

from beanie import Document, Indexed, PydanticObjectId
from pydantic import Field


class CrimeControlMeasure(Document):
    """Crime control measure document stored in MongoDB."""

    title: str
    description: str
    implemented_date: Indexed(date)
    effectiveness_notes: Optional[str] = None
    created_by: PydanticObjectId
    created_by_name: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "crime_control_measures"
        indexes = [
            "implemented_date",
        ]
