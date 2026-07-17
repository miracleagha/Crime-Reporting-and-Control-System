"""Crime reports router."""

import json
from datetime import date, datetime
from typing import List, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, UploadFile, status

from app.config import get_settings
from app.dependencies.auth import get_current_user, require_admin
from app.models.crime_report import CrimeReport
from app.models.user import User
from app.schemas.report import (
    ReportCreate,
    ReportResponse,
    ReportListResponse,
    StatusUpdate,
    JudgmentUpdate,
)
from app.services.report_service import (
    get_user_reports,
    get_report_detail,
    get_all_reports,
    update_report_status,
    add_judgment,
    soft_delete_report,
    _report_to_response,
)
from app.utils.email import (
    send_new_report_notification,
    send_status_update_notification,
    send_resolution_notification,
)
from app.utils.file_upload import validate_and_save_files

router = APIRouter(prefix="/api/v1/reports", tags=["Reports"])


@router.post(
    "/",
    response_model=ReportResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new crime report",
    description="Submit a new crime report with optional file attachments (max 5 files, 50MB total).",
)
async def create_report(
    background_tasks: BackgroundTasks,
    report_data: str = Form(..., description="JSON string of report data"),
    files: List[UploadFile] = File(default=[]),
    current_user: User = Depends(get_current_user),
):
    """Create a new crime report with optional media files."""
    # Parse report data from form
    try:
        report_dict = json.loads(report_data)
        report_schema = ReportCreate(**report_dict)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid report data: {str(e)}",
        )

    # Create the report document
    report = CrimeReport(
        reporter_id=current_user.id,
        reporter_email=current_user.email,
        reporter_name=current_user.full_name,
        crime_type=report_schema.crime_type,
        description=report_schema.description,
        incident_date=report_schema.incident_date,
        incident_time=report_schema.incident_time,
        location=report_schema.location,
        latitude=report_schema.latitude,
        longitude=report_schema.longitude,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    await report.insert()

    # Handle file uploads
    if files and files[0].filename:
        media_files = await validate_and_save_files(files, str(report.id))
        report.media_files = media_files
        await report.save()

    # Send notification to admin
    settings = get_settings()
    background_tasks.add_task(
        send_new_report_notification,
        admin_email=settings.ADMIN_EMAIL,
        reporter_name=current_user.full_name,
        crime_type=report_schema.crime_type,
        location=report_schema.location,
        incident_date=str(report_schema.incident_date),
    )

    return _report_to_response(report)


@router.get(
    "/my-reports",
    response_model=List[ReportListResponse],
    summary="List current user's reports",
    description="Get all reports submitted by the current user, sorted by newest first.",
)
async def list_my_reports(current_user: User = Depends(get_current_user)):
    """Get current user's reports."""
    return await get_user_reports(current_user.id)


@router.get(
    "/",
    response_model=List[ReportListResponse],
    summary="List all reports (admin only)",
    description="Get all reports with optional filtering. Admin access required.",
)
async def list_all_reports(
    status_filter: Optional[str] = None,
    crime_type: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    location: Optional[str] = None,
    admin: User = Depends(require_admin),
):
    """List all reports with filters (admin only)."""
    return await get_all_reports(status_filter, crime_type, date_from, date_to, location)


@router.get(
    "/{report_id}",
    response_model=ReportResponse,
    summary="Get report detail",
    description="Get full report details including media files. Must be reporter or admin.",
)
async def get_report(
    report_id: str,
    current_user: User = Depends(get_current_user),
):
    """Get single report detail."""
    return await get_report_detail(report_id, current_user)


@router.put(
    "/{report_id}/status",
    response_model=ReportResponse,
    summary="Update report status (admin only)",
    description="Update status with valid transitions: unseen→viewed, viewed→under_review, under_review→resolved.",
)
async def update_status(
    report_id: str,
    data: StatusUpdate,
    background_tasks: BackgroundTasks,
    admin: User = Depends(require_admin),
):
    """Update report status (admin only)."""
    result = await update_report_status(report_id, data, admin)

    # Send notification to reporter
    background_tasks.add_task(
        send_status_update_notification,
        reporter_email=result.reporter_email,
        reporter_name=result.reporter_name,
        report_id=str(result.id),
        new_status=data.status,
        admin_notes=data.admin_notes,
    )

    # If resolved, send resolution notification
    if data.status == "resolved":
        background_tasks.add_task(
            send_resolution_notification,
            reporter_email=result.reporter_email,
            reporter_name=result.reporter_name,
            report_id=str(result.id),
        )

    return result


@router.put(
    "/{report_id}/judgment",
    response_model=ReportResponse,
    summary="Add judgment report (admin only)",
    description="Add judgment report and lessons learned. Report must be in 'resolved' status.",
)
async def add_judgment_report(
    report_id: str,
    data: JudgmentUpdate,
    admin: User = Depends(require_admin),
):
    """Add judgment report (admin only)."""
    return await add_judgment(report_id, data, admin)


@router.delete(
    "/{report_id}",
    summary="Delete report (admin only)",
    description="Soft delete a report by setting is_active=False.",
)
async def delete_report(
    report_id: str,
    admin: User = Depends(require_admin),
):
    """Soft delete report (admin only)."""
    return await soft_delete_report(report_id, admin)
