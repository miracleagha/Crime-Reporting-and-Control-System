"""Tests for crime report endpoints."""

import json
from datetime import date, datetime

import pytest
import pytest_asyncio
from beanie import PydanticObjectId
from httpx import AsyncClient

from app.models.crime_report import CrimeReport
from app.models.user import User


@pytest_asyncio.fixture
async def sample_report(test_user: User) -> CrimeReport:
    """Create a sample report for testing."""
    report = CrimeReport(
        reporter_id=test_user.id,
        reporter_email=test_user.email,
        reporter_name=test_user.full_name,
        crime_type="violence",
        description="A test crime report description that is long enough",
        incident_date=date(2024, 1, 15),
        incident_time="14:30",
        location="Test Location Campus",
        status="unseen",
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    await report.insert()
    return report


@pytest.mark.asyncio
async def test_create_report(auth_client: AsyncClient):
    """Test creating a new crime report."""
    report_data = {
        "crime_type": "non_violence",
        "description": "Theft of laptop from the library study area",
        "incident_date": "2024-01-10",
        "incident_time": "09:15",
        "location": "University Library",
    }
    response = await auth_client.post(
        "/api/v1/reports/",
        data={"report_data": json.dumps(report_data)},
    )
    assert response.status_code == 201
    data = response.json()
    assert data["crime_type"] == "non_violence"
    assert data["status"] == "unseen"
    assert data["location"] == "University Library"


@pytest.mark.asyncio
async def test_get_my_reports(auth_client: AsyncClient, sample_report):
    """Test listing user's own reports."""
    response = await auth_client.get("/api/v1/reports/my-reports")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 1
    assert data[0]["crime_type"] == "violence"


@pytest.mark.asyncio
async def test_get_report_detail(auth_client: AsyncClient, sample_report):
    """Test getting report detail."""
    response = await auth_client.get(f"/api/v1/reports/{str(sample_report.id)}")
    assert response.status_code == 200
    data = response.json()
    assert data["description"] == "A test crime report description that is long enough"


@pytest.mark.asyncio
async def test_get_report_forbidden(client: AsyncClient, admin_token, test_user):
    """Test that other users cannot access someone else's report."""
    # Create a report by a different user
    other_user = User(
        email="other@example.com",
        full_name="Other User",
        hashed_password="hashed",
        role="user",
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    await other_user.insert()

    report = CrimeReport(
        reporter_id=other_user.id,
        reporter_email=other_user.email,
        reporter_name=other_user.full_name,
        crime_type="violence",
        description="Other user's report description here",
        incident_date=date(2024, 1, 15),
        incident_time="10:00",
        location="Somewhere",
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    await report.insert()

    from app.dependencies.auth import create_access_token

    user_token = create_access_token(data={"sub": str(test_user.id)})
    client.headers["Authorization"] = f"Bearer {user_token}"
    response = await client.get(f"/api/v1/reports/{str(report.id)}")
    assert response.status_code == 403


@pytest.mark.asyncio
async def test_admin_list_all_reports(admin_client: AsyncClient, sample_report):
    """Test admin listing all reports."""
    response = await admin_client.get("/api/v1/reports/")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 1


@pytest.mark.asyncio
async def test_update_status(admin_client: AsyncClient, sample_report):
    """Test admin updating report status."""
    # unseen -> viewed
    response = await admin_client.put(
        f"/api/v1/reports/{str(sample_report.id)}/status",
        json={"status": "viewed", "admin_notes": "Reviewing this report"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "viewed"
    assert data["admin_notes"] == "Reviewing this report"


@pytest.mark.asyncio
async def test_invalid_status_transition(admin_client: AsyncClient, sample_report):
    """Test invalid status transition."""
    # unseen -> resolved (invalid, must go through viewed and under_review)
    response = await admin_client.put(
        f"/api/v1/reports/{str(sample_report.id)}/status",
        json={"status": "resolved"},
    )
    assert response.status_code == 400


@pytest.mark.asyncio
async def test_delete_report(admin_client: AsyncClient, sample_report):
    """Test soft deleting a report."""
    response = await admin_client.delete(f"/api/v1/reports/{str(sample_report.id)}")
    assert response.status_code == 200

    # Verify soft delete
    report = await CrimeReport.get(sample_report.id)
    assert report.is_active is False
