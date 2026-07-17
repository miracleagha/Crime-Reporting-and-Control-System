"""Test configuration and fixtures."""

import asyncio
from datetime import datetime
from typing import AsyncGenerator

import pytest
import pytest_asyncio
from beanie import init_beanie
from httpx import AsyncClient, ASGITransport
from mongomock_motor import AsyncMongoMockClient

from app.config import get_settings
from app.dependencies.auth import create_access_token, get_password_hash
from app.main import app
from app.models.audit_log import AuditLog
from app.models.crime_control_measure import CrimeControlMeasure
from app.models.crime_report import CrimeReport
from app.models.user import User


@pytest.fixture(scope="session")
def event_loop():
    """Create event loop for tests."""
    loop = asyncio.new_event_loop()
    yield loop
    loop.close()


@pytest_asyncio.fixture(autouse=True)
async def setup_db():
    """Initialize test database with mongomock."""
    client = AsyncMongoMockClient()
    database = client["test_crime_reporting_db"]

    await init_beanie(
        database=database,
        document_models=[User, CrimeReport, CrimeControlMeasure, AuditLog],
    )

    yield

    # Cleanup
    await User.delete_all()
    await CrimeReport.delete_all()
    await CrimeControlMeasure.delete_all()
    await AuditLog.delete_all()


@pytest_asyncio.fixture
async def test_user() -> User:
    """Create a test user."""
    user = User(
        email="testuser@example.com",
        full_name="Test User",
        hashed_password=get_password_hash("TestPass1"),
        role="user",
        phone_number="1234567890",
        department="Engineering",
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    await user.insert()
    return user


@pytest_asyncio.fixture
async def admin_user() -> User:
    """Create a test admin user."""
    user = User(
        email="admin@test.com",
        full_name="Test Admin",
        hashed_password=get_password_hash("AdminPass1"),
        role="admin",
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    await user.insert()
    return user


@pytest_asyncio.fixture
async def user_token(test_user: User) -> str:
    """Generate JWT token for test user."""
    return create_access_token(data={"sub": str(test_user.id)})


@pytest_asyncio.fixture
async def admin_token(admin_user: User) -> str:
    """Generate JWT token for admin user."""
    return create_access_token(data={"sub": str(admin_user.id)})


@pytest_asyncio.fixture
async def client() -> AsyncGenerator[AsyncClient, None]:
    """Create async test client."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest_asyncio.fixture
async def auth_client(client: AsyncClient, user_token: str) -> AsyncClient:
    """Client with user auth headers."""
    client.headers["Authorization"] = f"Bearer {user_token}"
    return client


@pytest_asyncio.fixture
async def admin_client(client: AsyncClient, admin_token: str) -> AsyncClient:
    """Client with admin auth headers."""
    client.headers["Authorization"] = f"Bearer {admin_token}"
    return client
