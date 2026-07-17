"""Crime report request/response schemas."""

import re
from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, Field, field_validator


class ReportCreate(BaseModel):
    """Schema for creating a crime report."""

    crime_type: str = Field(pattern="^(violence|non_violence)$")
    description: str = Field(min_length=10, max_length=5000)
    incident_date: date
    incident_time: str
    location: str = Field(min_length=2, max_length=500)
    latitude: Optional[float] = None
    longitude: Optional[float] = None

    @field_validator("incident_date")
    @classmethod
    def validate_date_not_future(cls, v: date) -> date:
        """Date cannot be in the future."""
        if v > date.today():
            raise ValueError("Incident date cannot be in the future")
        return v

    @field_validator("incident_time")
    @classmethod
    def validate_time_format(cls, v: str) -> str:
        """Time must be in HH:MM format."""
        if not re.match(r"^([01]\d|2[0-3]):([0-5]\d)$", v):
            raise ValueError("Time must be in HH:MM format (24-hour)")
        return v


class StatusUpdate(BaseModel):
    """Schema for updating report status."""

    status: str = Field(pattern="^(unseen|viewed|under_review|resolved)$")
    admin_notes: Optional[str] = Field(None, max_length=2000)


class JudgmentUpdate(BaseModel):
    """Schema for adding judgment report."""

    judgment_report: str = Field(min_length=10, max_length=5000)
    lessons_learned: Optional[str] = Field(None, max_length=5000)


class MediaFileResponse(BaseModel):
    """Schema for media file in response."""

    file_name: str
    file_path: str
    file_type: str
    mime_type: str
    file_size: int
    uploaded_at: datetime


class ReportResponse(BaseModel):
    """Schema for crime report response."""

    id: str
    reporter_id: str
    reporter_email: str
    reporter_name: str
    crime_type: str
    description: str
    incident_date: date
    incident_time: str
    location: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    status: str
    admin_notes: Optional[str] = None
    judgment_report: Optional[str] = None
    lessons_learned: Optional[str] = None
    reviewed_by: Optional[str] = None
    reviewed_by_name: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    media_files: List[MediaFileResponse] = []
    created_at: datetime
    updated_at: datetime


class ReportListResponse(BaseModel):
    """Schema for report list item."""

    id: str
    crime_type: str
    description: str
    incident_date: date
    location: str
    status: str
    reporter_name: str
    created_at: datetime
