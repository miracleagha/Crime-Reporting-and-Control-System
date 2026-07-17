"""Tests for admin endpoints."""

from datetime import date, datetime

import pytest
from httpx import AsyncClient

from app.models.crime_control_measure import CrimeControlMeasure
from app.models.user import User


@pytest.mark.asyncio
async def test_dashboard_stats(admin_client: AsyncClient):
    """Test getting dashboard statistics."""
    response = await admin_client.get("/api/v1/admin/dashboard-stats")
    assert response.status_code == 200
    data = response.json()
    assert "total_reports" in data
    assert "total_users" in data
    assert "reports_this_month" in data


@pytest.mark.asyncio
async def test_list_users(admin_client: AsyncClient):
    """Test listing all users."""
    response = await admin_client.get("/api/v1/admin/users")
    assert response.status_code == 200
    data = response.json()
    assert "total" in data
    assert "users" in data


@pytest.mark.asyncio
async def test_non_admin_denied(auth_client: AsyncClient):
    """Test that non-admin users are denied access."""
    response = await auth_client.get("/api/v1/admin/dashboard-stats")
    assert response.status_code == 403


@pytest.mark.asyncio
async def test_create_crime_control_measure(admin_client: AsyncClient):
    """Test creating a crime control measure."""
    response = await admin_client.post(
        "/api/v1/admin/crime-control",
        json={
            "title": "CCTV Installation",
            "description": "Install CCTV cameras in parking areas for better surveillance",
            "implemented_date": "2024-02-01",
            "effectiveness_notes": "Reduced parking theft by 40%",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "CCTV Installation"


@pytest.mark.asyncio
async def test_list_crime_control_measures(admin_client: AsyncClient, admin_user: User):
    """Test listing crime control measures."""
    # Create a measure first
    measure = CrimeControlMeasure(
        title="Security Patrols",
        description="Increase security patrol frequency in campus at night",
        implemented_date=date(2024, 1, 1),
        created_by=admin_user.id,
        created_by_name=admin_user.full_name,
        created_at=datetime.utcnow(),
    )
    await measure.insert()

    response = await admin_client.get("/api/v1/admin/crime-control")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 1


@pytest.mark.asyncio
async def test_update_crime_control_measure(admin_client: AsyncClient, admin_user: User):
    """Test updating a crime control measure."""
    measure = CrimeControlMeasure(
        title="Original Title",
        description="Original description for the measure",
        implemented_date=date(2024, 1, 1),
        created_by=admin_user.id,
        created_by_name=admin_user.full_name,
        created_at=datetime.utcnow(),
    )
    await measure.insert()

    response = await admin_client.put(
        f"/api/v1/admin/crime-control/{str(measure.id)}",
        json={"title": "Updated Title"},
    )
    assert response.status_code == 200
    assert response.json()["title"] == "Updated Title"


@pytest.mark.asyncio
async def test_delete_crime_control_measure(admin_client: AsyncClient, admin_user: User):
    """Test deleting a crime control measure."""
    measure = CrimeControlMeasure(
        title="To Delete",
        description="This measure will be deleted from the system",
        implemented_date=date(2024, 1, 1),
        created_by=admin_user.id,
        created_by_name=admin_user.full_name,
        created_at=datetime.utcnow(),
    )
    await measure.insert()

    response = await admin_client.delete(f"/api/v1/admin/crime-control/{str(measure.id)}")
    assert response.status_code == 200

    # Verify deletion
    deleted = await CrimeControlMeasure.get(measure.id)
    assert deleted is None
