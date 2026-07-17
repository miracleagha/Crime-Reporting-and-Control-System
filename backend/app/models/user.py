"""User document model."""

from datetime import datetime
from typing import Optional

from beanie import Document, Indexed
from pydantic import EmailStr, Field


class User(Document):
    """User document stored in MongoDB."""

    email: Indexed(str, unique=True)
    full_name: str
    hashed_password: str
    role: str = Field(default="user", pattern="^(user|admin)$")
    phone_number: Optional[str] = None
    department: Optional[str] = None
    is_active: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "users"
        indexes = [
            "email",
            "role",
        ]
