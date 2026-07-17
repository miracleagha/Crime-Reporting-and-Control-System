"""Authentication router."""

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Request, status
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.dependencies.auth import get_current_user
from app.models.user import User
from app.schemas.user import (
    UserSignup,
    UserLogin,
    UserUpdate,
    UserResponse,
    TokenResponse,
)
from app.services.auth_service import signup_user, login_user, _user_to_response
from app.utils.email import send_welcome_email

limiter = Limiter(key_func=get_remote_address)
router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])


@router.post(
    "/signup",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user",
    description="Create a new user account. Role is always 'user'.",
)
@limiter.limit("5/minute")
async def signup(request: Request, data: UserSignup):
    """Register a new user (role always 'user')."""
    result = await signup_user(data)
    # Send welcome email in background
    await send_welcome_email(data.email, data.full_name)
    return result


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="User login",
    description="Authenticate with email and password, returns JWT access token.",
)
@limiter.limit("5/minute")
async def login(request: Request, data: UserLogin):
    """Authenticate user and return access token."""
    return await login_user(data)


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get current user profile",
)
async def get_me(current_user: User = Depends(get_current_user)):
    """Get current authenticated user's profile."""
    return _user_to_response(current_user)


@router.put(
    "/me",
    response_model=UserResponse,
    summary="Update current user profile",
)
async def update_me(
    data: UserUpdate,
    current_user: User = Depends(get_current_user),
):
    """Update the current user's profile."""
    if data.full_name is not None:
        current_user.full_name = data.full_name
    if data.phone_number is not None:
        current_user.phone_number = data.phone_number
    if data.department is not None:
        current_user.department = data.department

    current_user.updated_at = datetime.utcnow()
    await current_user.save()
    return _user_to_response(current_user)
