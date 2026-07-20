"""Admin router for dashboard, user management, and crime control measures."""

from datetime import date, datetime
from typing import List, Optional

from beanie import PydanticObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.dependencies.auth import require_admin
from app.models.crime_report import CrimeReport
from app.models.crime_control_measure import CrimeControlMeasure
from app.models.user import User
from app.schemas.crime_control import (
    CrimeControlCreate,
    CrimeControlUpdate,
    CrimeControlResponse,
    DashboardStats,
)
from app.schemas.report import ReportListResponse
from app.services.report_service import _report_to_list_item

router = APIRouter(prefix="/api/v1/admin", tags=["Admin"])


def _measure_to_response(m: CrimeControlMeasure) -> CrimeControlResponse:
    """Serialize a CrimeControlMeasure document to its response schema."""
    return CrimeControlResponse(
        id=str(m.id),
        title=m.title,
        description=m.description,
        implemented_date=m.implemented_date,
        effectiveness_notes=m.effectiveness_notes,
        report_id=str(m.report_id) if m.report_id else None,
        report_summary=m.report_summary,
        created_by=str(m.created_by),
        created_by_name=m.created_by_name,
        created_at=m.created_at,
    )


async def _resolve_report_reference(report_id: str) -> tuple[PydanticObjectId, str]:
    """Validate a report id and build a short display summary.

    Returns (report_oid, summary). Raises 400/404 if invalid or missing.
    """
    try:
        oid = PydanticObjectId(report_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid report_id",
        )

    report = await CrimeReport.get(oid)
    if not report or not report.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Referenced report not found",
        )

    crime_type_display = report.crime_type.replace("_", "-")
    summary = f"{crime_type_display} · {report.location} · {report.incident_date.isoformat()}"
    return oid, summary


@router.get(
    "/dashboard-stats",
    response_model=DashboardStats,
    summary="Get dashboard statistics",
    description="Aggregation pipeline for report and user counts.",
)
async def get_dashboard_stats(admin: User = Depends(require_admin)):
    """Get dashboard statistics using MongoDB aggregation."""
    # Total reports
    total_reports = await CrimeReport.find(CrimeReport.is_active == True).count()

    # Reports by status
    unseen = await CrimeReport.find(
        CrimeReport.is_active == True, CrimeReport.status == "unseen"
    ).count()
    viewed = await CrimeReport.find(
        CrimeReport.is_active == True, CrimeReport.status == "viewed"
    ).count()
    under_review = await CrimeReport.find(
        CrimeReport.is_active == True, CrimeReport.status == "under_review"
    ).count()
    resolved = await CrimeReport.find(
        CrimeReport.is_active == True, CrimeReport.status == "resolved"
    ).count()

    # Total users
    total_users = await User.find(User.is_active == True).count()

    # Reports this month
    now = datetime.utcnow()
    first_of_month = datetime(now.year, now.month, 1)
    reports_this_month = await CrimeReport.find(
        CrimeReport.is_active == True,
        CrimeReport.created_at >= first_of_month,
    ).count()

    return DashboardStats(
        total_reports=total_reports,
        unseen_reports=unseen,
        viewed_reports=viewed,
        under_review_reports=under_review,
        resolved_reports=resolved,
        total_users=total_users,
        reports_this_month=reports_this_month,
    )


@router.get(
    "/users",
    summary="List all users (admin only)",
    description="Paginated list of all users.",
)
async def list_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    admin: User = Depends(require_admin),
):
    """List all users with pagination."""
    skip = (page - 1) * page_size
    total = await User.find().count()
    users = await User.find().skip(skip).limit(page_size).sort("-created_at").to_list()

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "users": [
            {
                "id": str(u.id),
                "email": u.email,
                "full_name": u.full_name,
                "role": u.role,
                "phone_number": u.phone_number,
                "department": u.department,
                "is_active": u.is_active,
                "created_at": u.created_at,
                "updated_at": u.updated_at,
            }
            for u in users
        ],
    }


@router.get(
    "/reports/filter",
    response_model=List[ReportListResponse],
    summary="Advanced report filtering (admin only)",
    description="Filter reports by date range, status, crime type, location, reporter name.",
)
async def filter_reports(
    status_filter: Optional[str] = None,
    crime_type: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    location: Optional[str] = None,
    reporter_name: Optional[str] = None,
    admin: User = Depends(require_admin),
):
    """Advanced filtering with MongoDB query builder."""
    query = {"is_active": True}

    if status_filter:
        query["status"] = status_filter
    if crime_type:
        query["crime_type"] = crime_type
    if date_from:
        query.setdefault("incident_date", {})["$gte"] = date_from
    if date_to:
        query.setdefault("incident_date", {})["$lte"] = date_to
    if location:
        query["$text"] = {"$search": location}
    if reporter_name:
        query["reporter_name"] = {"$regex": reporter_name, "$options": "i"}

    reports = await CrimeReport.find(query).sort("-created_at").to_list()
    return [_report_to_list_item(r) for r in reports]


# Crime Control Measures CRUD
@router.get(
    "/crime-control",
    response_model=List[CrimeControlResponse],
    summary="List crime control measures",
    description="Get all crime control measures, sorted by implemented date.",
)
async def list_crime_control_measures(admin: User = Depends(require_admin)):
    """List all crime control measures."""
    measures = await CrimeControlMeasure.find().sort("-implemented_date").to_list()
    return [_measure_to_response(m) for m in measures]


@router.post(
    "/crime-control",
    response_model=CrimeControlResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a crime control measure (admin only)",
)
async def create_crime_control_measure(
    data: CrimeControlCreate,
    admin: User = Depends(require_admin),
):
    """Create a new crime control measure."""
    report_oid: Optional[PydanticObjectId] = None
    report_summary: Optional[str] = None
    if data.report_id:
        report_oid, report_summary = await _resolve_report_reference(data.report_id)

    measure = CrimeControlMeasure(
        title=data.title,
        description=data.description,
        implemented_date=data.implemented_date,
        effectiveness_notes=data.effectiveness_notes,
        report_id=report_oid,
        report_summary=report_summary,
        created_by=admin.id,
        created_by_name=admin.full_name,
        created_at=datetime.utcnow(),
    )
    await measure.insert()

    return _measure_to_response(measure)


@router.put(
    "/crime-control/{measure_id}",
    response_model=CrimeControlResponse,
    summary="Update a crime control measure (admin only)",
)
async def update_crime_control_measure(
    measure_id: str,
    data: CrimeControlUpdate,
    admin: User = Depends(require_admin),
):
    """Update an existing crime control measure."""
    try:
        oid = PydanticObjectId(measure_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid measure ID",
        )

    measure = await CrimeControlMeasure.get(oid)
    if not measure:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Measure not found",
        )

    if data.title is not None:
        measure.title = data.title
    if data.description is not None:
        measure.description = data.description
    if data.implemented_date is not None:
        measure.implemented_date = data.implemented_date
    if data.effectiveness_notes is not None:
        measure.effectiveness_notes = data.effectiveness_notes

    # report_id: None → unchanged; empty string → clear; non-empty → set/replace.
    if data.report_id is not None:
        if data.report_id == "":
            measure.report_id = None
            measure.report_summary = None
        else:
            report_oid, report_summary = await _resolve_report_reference(data.report_id)
            measure.report_id = report_oid
            measure.report_summary = report_summary

    await measure.save()

    return _measure_to_response(measure)


@router.delete(
    "/crime-control/{measure_id}",
    summary="Delete a crime control measure (admin only)",
)
async def delete_crime_control_measure(
    measure_id: str,
    admin: User = Depends(require_admin),
):
    """Delete a crime control measure."""
    try:
        oid = PydanticObjectId(measure_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid measure ID",
        )

    measure = await CrimeControlMeasure.get(oid)
    if not measure:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Measure not found",
        )

    await measure.delete()
    return {"message": "Measure deleted successfully"}
