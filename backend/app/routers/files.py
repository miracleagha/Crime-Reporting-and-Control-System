"""File serving router with streaming support."""

import os
from typing import Optional

from beanie import PydanticObjectId
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import FileResponse, StreamingResponse

from app.dependencies.auth import get_current_user
from app.models.crime_report import CrimeReport
from app.models.user import User
from app.config import get_settings

router = APIRouter(prefix="/api/v1/files", tags=["Files"])

# MIME type mapping
MIME_TYPES = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".mp4": "video/mp4",
    ".mov": "video/quicktime",
    ".avi": "video/x-msvideo",
}


def _get_mime_type(filename: str) -> str:
    """Get MIME type from filename extension."""
    ext = os.path.splitext(filename)[1].lower()
    return MIME_TYPES.get(ext, "application/octet-stream")


def _is_video(filename: str) -> bool:
    """Check if file is a video based on extension."""
    ext = os.path.splitext(filename)[1].lower()
    return ext in {".mp4", ".mov", ".avi"}


@router.get(
    "/{report_id}/{file_name}",
    summary="Serve uploaded files",
    description="Serve uploaded media files. Supports range requests for video streaming.",
)
async def serve_file(
    report_id: str,
    file_name: str,
    request: Request,
    current_user: User = Depends(get_current_user),
):
    """Serve uploaded files with ownership verification and video streaming."""
    try:
        oid = PydanticObjectId(report_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid report ID",
        )

    # Verify report exists and user has access
    report = await CrimeReport.get(oid)
    if not report or not report.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found",
        )

    # Check ownership or admin access
    if current_user.role != "admin" and report.reporter_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied",
        )

    # Find file in report's media_files
    media_file = None
    for mf in report.media_files:
        if mf.file_name == file_name:
            media_file = mf
            break

    if not media_file:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found",
        )

    file_path = media_file.file_path
    if not os.path.exists(file_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found on disk",
        )

    mime_type = media_file.mime_type

    # Video streaming with range request support
    if _is_video(file_name):
        file_size = os.path.getsize(file_path)
        range_header = request.headers.get("range")

        if range_header:
            # Parse range header
            range_str = range_header.replace("bytes=", "")
            range_parts = range_str.split("-")
            start = int(range_parts[0])
            end = int(range_parts[1]) if range_parts[1] else file_size - 1

            if start >= file_size:
                raise HTTPException(
                    status_code=status.HTTP_416_REQUESTED_RANGE_NOT_SATISFIABLE,
                    detail="Range not satisfiable",
                )

            chunk_size = end - start + 1

            def iterfile():
                with open(file_path, "rb") as f:
                    f.seek(start)
                    remaining = chunk_size
                    while remaining > 0:
                        read_size = min(8192, remaining)
                        data = f.read(read_size)
                        if not data:
                            break
                        remaining -= len(data)
                        yield data

            return StreamingResponse(
                iterfile(),
                status_code=206,
                media_type=mime_type,
                headers={
                    "Content-Range": f"bytes {start}-{end}/{file_size}",
                    "Accept-Ranges": "bytes",
                    "Content-Length": str(chunk_size),
                },
            )

        # No range header - serve full video
        return FileResponse(
            file_path,
            media_type=mime_type,
            headers={"Accept-Ranges": "bytes"},
        )

    # Serve images directly
    return FileResponse(file_path, media_type=mime_type)
