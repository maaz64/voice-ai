import os
import mimetypes
import tempfile
import aiofiles
from pathlib import Path

from fastapi import UploadFile

ALLOWED_EXTENSIONS = {".mp3", ".wav", ".m4a", ".ogg", ".webm"}
ALLOWED_MIME_TYPES = {
    "audio/mpeg",
    "audio/wav",
    "audio/x-wav",
    "audio/mp4",
    "audio/x-m4a",
    "audio/ogg",
    "audio/webm",
    "video/webm",  # webm can report as video
    "application/octet-stream",  # fallback for some browsers
}

UPLOAD_CHUNK_BYTES = 1024 * 1024


class FileTooLargeError(Exception):
    """The upload is larger than the allowed limit."""


def validate_file_extension(filename: str) -> bool:
    """Check that the uploaded file has an allowed extension."""
    suffix = Path(filename).suffix.lower()
    return suffix in ALLOWED_EXTENSIONS


async def save_upload_to_temp(
    upload: UploadFile, suffix: str, max_mb: float = 25.0
) -> str:
    """
    Copy an upload to a temporary file in chunks and return its path.
    Raises FileTooLargeError as soon as the size limit is passed.
    """
    max_bytes = max_mb * 1024 * 1024

    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp_path = tmp.name

    try:
        written = 0
        async with aiofiles.open(tmp_path, "wb") as f:
            while chunk := await upload.read(UPLOAD_CHUNK_BYTES):
                written += len(chunk)
                if written > max_bytes:
                    raise FileTooLargeError
                await f.write(chunk)
    except BaseException:
        cleanup_temp_file(tmp_path)
        raise

    return tmp_path


def cleanup_temp_file(path: str) -> None:
    """Remove a temporary file if it exists."""
    try:
        if os.path.exists(path):
            os.remove(path)
    except Exception:
        pass  # Best-effort cleanup
