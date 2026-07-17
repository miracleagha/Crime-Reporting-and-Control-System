"""File upload utilities."""

import os
import uuid
from datetime import datetime
from typing import List, Tuple

import magic
from fastapi import HTTPException, UploadFile, status

from app.config import get_settings
from app.models.crime_report import MediaFile

ALLOWED_IMAGE_TYPES = {
    "image/jpeg": [".jpg", ".jpeg"],
    "image/png": [".png"],
    "image/webp": [".webp"],
}

ALLOWED_VIDEO_TYPES = {
    "video/mp4": [".mp4"],
    "video/quicktime": [".mov"],
    "video/x-msvideo": [".avi"],
}

ALL_ALLOWED_TYPES = {**ALLOWED_IMAGE_TYPES, **ALLOWED_VIDEO_TYPES}

ALLOWED_EXTENSIONS = set()
for exts in ALL_ALLOWED_TYPES.values():
    ALLOWED_EXTENSIONS.update(exts)


def get_file_type(mime_type: str) -> str:
    """Determine if file is image or video based on MIME type."""
    if mime_type in ALLOWED_IMAGE_TYPES:
        return "image"
    elif mime_type in ALLOWED_VIDEO_TYPES:
        return "video"
    raise ValueError(f"Unsupported MIME type: {mime_type}")


def validate_file_extension(filename: str) -> bool:
    """Validate file has an allowed extension."""
    ext = os.path.splitext(filename)[1].lower()
    return ext in ALLOWED_EXTENSIONS


def sanitize_filename(filename: str) -> str:
    """Sanitize filename using UUID to prevent path traversal."""
    ext = os.path.splitext(filename)[1].lower()
    return f"{uuid.uuid4().hex}{ext}"


async def validate_and_save_files(
    files: List[UploadFile],
    report_id: str,
) -> List[MediaFile]:
    """Validate and save uploaded files, return MediaFile subdocuments."""
    settings = get_settings()

    if len(files) > 5:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Maximum 5 files per report",
        )

    total_size = 0
    media_files: List[MediaFile] = []

    # Create upload directory
    upload_dir = os.path.join(settings.UPLOAD_DIR, "reports", report_id)
    os.makedirs(upload_dir, exist_ok=True)

    for file in files:
        # Validate extension
        if not validate_file_extension(file.filename):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File type not allowed: {file.filename}. "
                f"Allowed: jpg, jpeg, png, webp, mp4, mov, avi",
            )

        # Read file content
        content = await file.read()
        file_size = len(content)
        total_size += file_size

        if total_size > settings.MAX_UPLOAD_SIZE:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Total file size exceeds {settings.MAX_UPLOAD_SIZE // (1024*1024)}MB limit",
            )

        # Validate MIME type by magic bytes
        detected_mime = magic.from_buffer(content, mime=True)
        if detected_mime not in ALL_ALLOWED_TYPES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File content type not allowed: {detected_mime} for {file.filename}",
            )

        # Sanitize filename and save
        safe_filename = sanitize_filename(file.filename)
        file_path = os.path.join(upload_dir, safe_filename)

        with open(file_path, "wb") as f:
            f.write(content)

        # Create MediaFile subdocument
        file_type = get_file_type(detected_mime)
        media_file = MediaFile(
            file_name=safe_filename,
            file_path=file_path,
            file_type=file_type,
            mime_type=detected_mime,
            file_size=file_size,
            uploaded_at=datetime.utcnow(),
        )
        media_files.append(media_file)

        # Reset file position
        await file.seek(0)

    return media_files
