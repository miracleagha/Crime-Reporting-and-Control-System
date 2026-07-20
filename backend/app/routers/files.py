"""File serving router with streaming support."""

import os

from beanie import PydanticObjectId
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.responses import FileResponse, StreamingResponse

from app.dependencies.auth import get_current_user_from_token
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


async def _resolve_media_file(
    report_id: str,
    file_name: str,
    current_user: User,
):
    """Look up the report/media file and verify access. Shared by GET and HEAD."""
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

    return media_file, file_path


def _parse_range_header(range_header: str, file_size: int) -> tuple:
    """Parse a single-range 'bytes=start-end' header. Returns (start, end) or None if invalid."""
    try:
        range_str = range_header.replace("bytes=", "").strip()
        # Only support a single range; ignore extra ranges after a comma.
        first_range = range_str.split(",")[0]
        range_parts = first_range.split("-")
        start_str, end_str = range_parts[0].strip(), range_parts[1].strip()

        if start_str == "":
            # Suffix range like "bytes=-500" (last 500 bytes)
            suffix_len = int(end_str)
            start = max(file_size - suffix_len, 0)
            end = file_size - 1
        else:
            start = int(start_str)
            end = int(end_str) if end_str else file_size - 1

        end = min(end, file_size - 1)
        if start < 0 or start >= file_size or start > end:
            return None
        return start, end
    except (ValueError, IndexError):
        return None


@router.head(
    "/{report_id}/{file_name}",
    summary="Check file metadata (headers only)",
    description="Same as GET but without a response body. Used by browsers/video players to probe file size and range support.",
)
async def head_file(
    report_id: str,
    file_name: str,
    current_user: User = Depends(get_current_user_from_token),
):
    """HEAD variant of serve_file — returns headers only, no body."""
    media_file, file_path = await _resolve_media_file(report_id, file_name, current_user)
    file_size = os.path.getsize(file_path)

    return Response(
        headers={
            "Content-Type": media_file.mime_type,
            "Content-Length": str(file_size),
            "Accept-Ranges": "bytes",
        },
    )


@router.get(
    "/{report_id}/{file_name}",
    summary="Serve uploaded files",
    description="Serve uploaded media files. Supports range requests for video streaming. Auth via header or ?token= query param.",
)
async def serve_file(
    report_id: str,
    file_name: str,
    request: Request,
    current_user: User = Depends(get_current_user_from_token),
):
    """Serve uploaded files with ownership verification and video streaming."""
    media_file, file_path = await _resolve_media_file(report_id, file_name, current_user)
    mime_type = media_file.mime_type

    # Video streaming with range request support
    if _is_video(file_name):
        file_size = os.path.getsize(file_path)
        range_header = request.headers.get("range")

        if range_header:
            parsed = _parse_range_header(range_header, file_size)
            if parsed is None:
                raise HTTPException(
                    status_code=status.HTTP_416_REQUESTED_RANGE_NOT_SATISFIABLE,
                    detail="Range not satisfiable",
                    headers={"Content-Range": f"bytes */{file_size}"},
                )

            start, end = parsed
            chunk_size = end - start + 1

            def iterfile():
                with open(file_path, "rb") as f:
                    f.seek(start)
                    remaining = chunk_size
                    while remaining > 0:
                        read_size = min(65536, remaining)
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
