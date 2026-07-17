"""Authentication service - business logic for auth operations."""

from datetime import datetime

from fastapi import HTTPException, status

from app.dependencies.auth import get_password_hash, verify_password, create_access_token
from app.models.user import User
from app.schemas.user import UserSignup, UserLogin, UserResponse, TokenResponse


def _user_to_response(user: User) -> UserResponse:
    """Convert User document to UserResponse schema."""
    return UserResponse(
        id=str(user.id),
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        phone_number=user.phone_number,
        department=user.department,
        is_active=user.is_active,
        created_at=user.created_at,
        updated_at=user.updated_at,
    )


async def signup_user(data: UserSignup) -> TokenResponse:
    """Register a new user."""
    # Check if email already exists
    existing = await User.find_one(User.email == data.email)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    # Create user (always role=user)
    user = User(
        email=data.email,
        full_name=data.full_name,
        hashed_password=get_password_hash(data.password),
        role="user",
        phone_number=data.phone_number,
        department=data.department,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    await user.insert()

    # Generate token
    token = create_access_token(data={"sub": str(user.id)})
    return TokenResponse(
        access_token=token,
        user=_user_to_response(user),
    )


async def login_user(data: UserLogin) -> TokenResponse:
    """Authenticate user and return token."""
    user = await User.find_one(User.email == data.email)
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated",
        )

    token = create_access_token(data={"sub": str(user.id)})
    return TokenResponse(
        access_token=token,
        user=_user_to_response(user),
    )
