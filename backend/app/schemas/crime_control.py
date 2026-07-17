"""Crime control measure schemas."""

from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, Field


class CrimeControlCreate(BaseModel):
    """Schema for creating a crime control measure."""

    title: str = Field(min_length=3, max_length=200)
    description: str = Field(min_length=10, max_length=5000)
    implemented_date: date
    effectiveness_notes: Optional[str] = Field(None, max_length=2000)


class CrimeControlUpdate(BaseModel):
    """Schema for updating a crime control measure."""

    title: Optional[str] = Field(None, min_length=3, max_length=200)
    description: Optional[str] = Field(None, min_length=10, max_length=5000)
    implemented_date: Optional[date] = None
    effectiveness_notes: Optional[str] = Field(None, max_length=2000)


class CrimeControlResponse(BaseModel):
    """Schema for crime control measure response."""

    id: str
    title: str
    description: str
    implemented_date: date
    effectiveness_notes: Optional[str] = None
    created_by: str
    created_by_name: str
    created_at: datetime


class DashboardStats(BaseModel):
    """Schema for admin dashboard statistics."""

    total_reports: int
    unseen_reports: int
    viewed_reports: int
    under_review_reports: int
    resolved_reports: int
    total_users: int
    reports_this_month: int
