"""Crime report service - business logic for report operations."""

from datetime import date, datetime
from typing import List, Optional

from beanie import PydanticObjectId
from fastapi import HTTPException, status

from app.models.crime_report import CrimeReport
from app.models.audit_log import AuditLog
from app.models.user import User
from app.schemas.report import (
    ReportResponse,
    ReportListResponse,
    MediaFileResponse,
    StatusUpdate,
    JudgmentUpdate,
)

# Valid status transitions
VALID_TRANSITIONS = {
    "unseen": "viewed",
    "viewed": "under_review",
    "under_review": "resolved",
}


def _report_to_response(report: CrimeReport) -> ReportResponse:
    """Convert CrimeReport document to ReportResponse schema."""
    return ReportResponse(
        id=str(report.id),
        reporter_id=str(report.reporter_id),
        reporter_email=report.reporter_email,
        reporter_name=report.reporter_name,
        crime_type=report.crime_type,
        description=report.description,
        incident_date=report.incident_date,
        incident_time=report.incident_time,
        location=report.location,
        latitude=report.latitude,
        longitude=report.longitude,
        status=report.status,
        admin_notes=report.admin_notes,
        judgment_report=report.judgment_report,
        lessons_learned=report.lessons_learned,
        reviewed_by=str(report.reviewed_by) if report.reviewed_by else None,
        reviewed_by_name=report.reviewed_by_name,
        reviewed_at=report.reviewed_at,
        media_files=[
            MediaFileResponse(
                file_name=mf.file_name,
                file_path=mf.file_path,
                file_type=mf.file_type,
                mime_type=mf.mime_type,
                file_size=mf.file_size,
                uploaded_at=mf.uploaded_at,
            )
            for mf in report.media_files
        ],
        created_at=report.created_at,
        updated_at=report.updated_at,
    )


def _report_to_list_item(report: CrimeReport) -> ReportListResponse:
    """Convert CrimeReport document to list item."""
    return ReportListResponse(
        id=str(report.id),
        crime_type=report.crime_type,
        description=report.description,
        incident_date=report.incident_date,
        location=report.location,
        status=report.status,
        reporter_name=report.reporter_name,
        created_at=report.created_at,
    )


async def get_user_reports(user_id: PydanticObjectId) -> List[ReportListResponse]:
    """Get all reports for a specific user."""
    reports = await CrimeReport.find(
        CrimeReport.reporter_id == user_id,
        CrimeReport.is_active == True,
    ).sort("-created_at").to_list()
    return [_report_to_list_item(r) for r in reports]


async def get_report_detail(report_id: str, user: User) -> ReportResponse:
    """Get single report detail (must be reporter or admin)."""
    try:
        oid = PydanticObjectId(report_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid report ID",
        )

    report = await CrimeReport.get(oid)
    if not report or not report.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found",
        )

    # Check ownership or admin access
    if user.role != "admin" and report.reporter_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied",
        )

    return _report_to_response(report)


async def get_all_reports(
    status_filter: Optional[str] = None,
    crime_type: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    location: Optional[str] = None,
) -> List[ReportListResponse]:
    """Get all reports with filters (admin only)."""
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

    reports = await CrimeReport.find(query).sort("-created_at").to_list()
    return [_report_to_list_item(r) for r in reports]


async def update_report_status(
    report_id: str,
    data: StatusUpdate,
    admin: User,
) -> ReportResponse:
    """Update report status (admin only)."""
    try:
        oid = PydanticObjectId(report_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid report ID",
        )

    report = await CrimeReport.get(oid)
    if not report or not report.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found",
        )

    # Validate status transition
    expected_next = VALID_TRANSITIONS.get(report.status)
    if data.status != expected_next:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid status transition from '{report.status}' to '{data.status}'. "
            f"Expected: '{expected_next}'",
        )

    # Update report
    report.status = data.status
    report.admin_notes = data.admin_notes or report.admin_notes
    report.reviewed_by = admin.id
    report.reviewed_by_name = admin.full_name
    report.reviewed_at = datetime.utcnow()
    report.updated_at = datetime.utcnow()
    await report.save()

    # Create audit log
    await AuditLog(
        action=f"status_update:{data.status}",
        performed_by=admin.id,
        target_report=report.id,
        details={
            "old_status": VALID_TRANSITIONS.get(report.status, report.status),
            "new_status": data.status,
            "admin_notes": data.admin_notes,
        },
    ).insert()

    return _report_to_response(report)


async def add_judgment(
    report_id: str,
    data: JudgmentUpdate,
    admin: User,
) -> ReportResponse:
    """Add judgment report (admin only, status must be resolved)."""
    try:
        oid = PydanticObjectId(report_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid report ID",
        )

    report = await CrimeReport.get(oid)
    if not report or not report.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found",
        )

    if report.status != "resolved":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Report must be resolved before adding judgment",
        )

    report.judgment_report = data.judgment_report
    report.lessons_learned = data.lessons_learned
    report.reviewed_by = admin.id
    report.reviewed_by_name = admin.full_name
    report.reviewed_at = datetime.utcnow()
    report.updated_at = datetime.utcnow()
    await report.save()

    # Create audit log
    await AuditLog(
        action="judgment_added",
        performed_by=admin.id,
        target_report=report.id,
        details={"judgment_report": data.judgment_report},
    ).insert()

    return _report_to_response(report)


async def soft_delete_report(report_id: str, admin: User) -> dict:
    """Soft delete a report (admin only)."""
    try:
        oid = PydanticObjectId(report_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid report ID",
        )

    report = await CrimeReport.get(oid)
    if not report or not report.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found",
        )

    report.is_active = False
    report.updated_at = datetime.utcnow()
    await report.save()

    # Create audit log
    await AuditLog(
        action="report_deleted",
        performed_by=admin.id,
        target_report=report.id,
        details={"soft_delete": True},
    ).insert()

    return {"message": "Report deleted successfully"}
