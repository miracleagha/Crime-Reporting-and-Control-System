"""Crime report document model."""

from datetime import date, datetime
from typing import List, Optional

from beanie import Document, Indexed, PydanticObjectId
from pydantic import BaseModel, Field


class MediaFile(BaseModel):
    """Embedded subdocument for media files."""

    file_name: str
    file_path: str
    file_type: str = Field(pattern="^(image|video)$")
    mime_type: str
    file_size: int
    uploaded_at: datetime = Field(default_factory=datetime.utcnow)


class CrimeReport(Document):
    """Crime report document stored in MongoDB."""

    reporter_id: Indexed(PydanticObjectId)
    reporter_email: str
    reporter_name: str
    crime_type: str = Field(pattern="^(violence|non_violence)$")
    description: str
    incident_date: date
    incident_time: str
    location: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    status: str = Field(
        default="unseen",
        pattern="^(unseen|viewed|under_review|resolved)$",
    )
    admin_notes: Optional[str] = None
    judgment_report: Optional[str] = None
    lessons_learned: Optional[str] = None
    reviewed_by: Optional[PydanticObjectId] = None
    reviewed_by_name: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    media_files: List[MediaFile] = Field(default_factory=list)
    is_active: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "crime_reports"
        indexes = [
            "reporter_id",
            "status",
            "crime_type",
            "incident_date",
            [("location", "text")],
        ]
