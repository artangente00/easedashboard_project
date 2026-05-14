"""
Storage endpoints — S3 presigned URL generation and file upload/delete.
Used by Next.js server-side API routes via storageClient.
"""
from __future__ import annotations

import ipaddress
import uuid
import logging
from typing import Optional
from urllib.parse import urlparse

import boto3
from botocore.exceptions import ClientError
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal
from app.services import audit_service

logger = logging.getLogger(__name__)
router = APIRouter()

# Maximum download size: 50 MB
_MAX_DOWNLOAD_BYTES = 50 * 1024 * 1024


def _validate_url_safe(url: str) -> None:
    """Reject URLs that could be used for SSRF attacks."""
    parsed = urlparse(url)

    # Must be HTTPS (or HTTP only for localhost in dev)
    if parsed.scheme not in ("https", "http"):
        raise HTTPException(status_code=400, detail="Only HTTPS URLs are allowed")
    if parsed.scheme == "http" and parsed.hostname not in ("localhost", "127.0.0.1"):
        raise HTTPException(status_code=400, detail="Only HTTPS URLs are allowed for remote hosts")

    if not parsed.hostname:
        raise HTTPException(status_code=400, detail="Invalid URL: missing hostname")

    # Block AWS metadata endpoint explicitly
    if parsed.hostname in ("169.254.169.254", "metadata.google.internal", "metadata"):
        raise HTTPException(status_code=400, detail="Access to cloud metadata endpoints is forbidden")

    # Resolve hostname and check for private/internal IPs
    try:
        import socket
        resolved_ips = socket.getaddrinfo(parsed.hostname, parsed.port or 443)
        for _family, _type, _proto, _canonname, sockaddr in resolved_ips:
            ip = ipaddress.ip_address(sockaddr[0])
            if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
                raise HTTPException(
                    status_code=400,
                    detail="URLs pointing to private/internal networks are forbidden",
                )
    except HTTPException:
        raise
    except Exception:
        # DNS resolution failure — reject
        raise HTTPException(status_code=400, detail="Could not resolve URL hostname")


def _s3():
    return boto3.client("s3", region_name=settings.S3_REGION)


class SignedUrlRequest(BaseModel):
    bucket: str
    path: str
    expires_in: int = 3600


class DeleteRequest(BaseModel):
    bucket: str
    paths: list[str]


class DownloadAndStoreRequest(BaseModel):
    source_url: str
    bucket: str
    path: str
    content_type: Optional[str] = None


@router.post("/signed-url")
async def create_signed_url(
    req: SignedUrlRequest,
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Generate a presigned S3 GET URL for a stored file."""
    s3_key = f"{req.bucket}/{req.path}" if not req.path.startswith(req.bucket) else req.path
    try:
        url = _s3().generate_presigned_url(
            "get_object",
            Params={"Bucket": settings.S3_BUCKET, "Key": s3_key},
            ExpiresIn=req.expires_in,
        )
        return {"url": url}
    except ClientError as e:
        logger.error("S3 presigned URL error: %s", e)
        raise HTTPException(status_code=500, detail="Failed to generate signed URL")


@router.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    bucket: str = Form(...),
    path: str = Form(...),
    content_type: Optional[str] = Form(None),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Upload a file directly to S3."""
    s3_key = f"{bucket}/{path}"
    ct = content_type or file.content_type or "application/octet-stream"
    try:
        contents = await file.read()
        _s3().put_object(
            Bucket=settings.S3_BUCKET,
            Key=s3_key,
            Body=contents,
            ContentType=ct,
        )
        # Return a presigned GET URL valid 1 hour
        url = _s3().generate_presigned_url(
            "get_object",
            Params={"Bucket": settings.S3_BUCKET, "Key": s3_key},
            ExpiresIn=3600,
        )
        try:
            await audit_service.log_activity(db, action="create", entity_type="storage_files", entity_id=s3_key, user_id=None, details={"path": path})
        except Exception:
            pass
        return {"path": path, "url": url}
    except ClientError as e:
        logger.error("S3 upload error: %s", e)
        raise HTTPException(status_code=500, detail="Upload failed")


@router.get("/list")
async def list_files(
    bucket: str,
    prefix: str = "",
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List files in an S3 prefix."""
    s3_prefix = f"{bucket}/{prefix}"
    try:
        resp = _s3().list_objects_v2(Bucket=settings.S3_BUCKET, Prefix=s3_prefix)
        files = [
            {"name": obj["Key"].replace(s3_prefix, ""), "size": obj["Size"], "last_modified": obj["LastModified"].isoformat()}
            for obj in resp.get("Contents", [])
        ]
        return files
    except ClientError as e:
        logger.error("S3 list error: %s", e)
        raise HTTPException(status_code=500, detail="List failed")


@router.post("/delete")
async def delete_files(
    req: DeleteRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Soft-delete (remove) files from S3."""
    keys = [{"Key": f"{req.bucket}/{p}"} for p in req.paths]
    try:
        _s3().delete_objects(Bucket=settings.S3_BUCKET, Delete={"Objects": keys})
        try:
            await audit_service.log_activity(db, action="delete", entity_type="storage_files", entity_id=req.bucket, user_id=None, details={"paths": req.paths})
        except Exception:
            pass
        return {"deleted": len(keys)}
    except ClientError as e:
        logger.error("S3 delete error: %s", e)
        raise HTTPException(status_code=500, detail="Delete failed")


@router.post("/download-and-store")
async def download_and_store(
    req: DownloadAndStoreRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Fetch a remote URL and store it in S3."""
    import httpx

    # SSRF protection: validate URL before fetching
    _validate_url_safe(req.source_url)

    s3_key = f"{req.bucket}/{req.path}"
    try:
        async with httpx.AsyncClient(max_redirects=3) as client:
            resp = await client.get(req.source_url, timeout=30)
            resp.raise_for_status()
            if len(resp.content) > _MAX_DOWNLOAD_BYTES:
                raise HTTPException(status_code=400, detail=f"File exceeds maximum size of {_MAX_DOWNLOAD_BYTES // (1024*1024)}MB")
        ct = req.content_type or resp.headers.get("content-type", "application/octet-stream")
        _s3().put_object(Bucket=settings.S3_BUCKET, Key=s3_key, Body=resp.content, ContentType=ct)
        url = _s3().generate_presigned_url(
            "get_object",
            Params={"Bucket": settings.S3_BUCKET, "Key": s3_key},
            ExpiresIn=3600,
        )
        try:
            await audit_service.log_activity(db, action="create", entity_type="storage_files", entity_id=s3_key, user_id=None, details={"source_url": req.source_url})
        except Exception:
            pass
        return {"path": req.path, "url": url}
    except HTTPException:
        raise
    except Exception as e:
        logger.error("download-and-store error: %s", e)
        raise HTTPException(status_code=500, detail="Failed to download and store file")


# ── Profile Picture Endpoints ─────────────────────────────────────────────────

_MAX_PROFILE_PIC_BYTES = 5 * 1024 * 1024  # 5 MB
_ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/gif", "image/webp"}


class DeleteProfilePictureRequest(BaseModel):
    user_id: str
    file_name: Optional[str] = None


_EXT_TO_MIME = {
    ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
    ".png": "image/png", ".gif": "image/gif", ".webp": "image/webp",
}


@router.post("/upload-profile-picture")
async def upload_profile_picture(
    file: UploadFile = File(...),
    user_id: str = Form(...),
    bucket: str = Form("profile-pictures"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Upload a profile picture to S3 and return a presigned URL."""
    ct = file.content_type or "application/octet-stream"
    # Fallback: infer content type from file extension when the MIME type
    # is generic (happens when Next.js forwards files server-to-server and
    # the original content-type header is lost in the multipart re-encoding).
    if ct not in _ALLOWED_IMAGE_TYPES and file.filename:
        ext = ("." + file.filename.rsplit(".", 1)[-1].lower()) if "." in file.filename else ""
        ct = _EXT_TO_MIME.get(ext, ct)
    if ct not in _ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail="File must be an image (JPEG, PNG, GIF, or WebP)")

    contents = await file.read()
    if len(contents) > _MAX_PROFILE_PIC_BYTES:
        raise HTTPException(status_code=400, detail="Image must be less than 5MB")

    ext = file.filename.rsplit(".", 1)[-1] if file.filename and "." in file.filename else "jpg"
    s3_key = f"profile-pictures/{user_id}/{uuid.uuid4()}.{ext}"

    try:
        _s3().put_object(
            Bucket=settings.S3_BUCKET,
            Key=s3_key,
            Body=contents,
            ContentType=ct,
        )
        url = _s3().generate_presigned_url(
            "get_object",
            Params={"Bucket": settings.S3_BUCKET, "Key": s3_key},
            ExpiresIn=3600,
        )
        return {"url": url}
    except ClientError as e:
        logger.error("S3 profile picture upload error: %s", e)
        raise HTTPException(status_code=500, detail="Failed to upload profile picture")


@router.get("/profile-picture-url")
async def get_profile_picture_url(
    user_id: str,
    file_name: Optional[str] = None,
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Get a presigned URL for a user's profile picture."""
    prefix = f"profile-pictures/{user_id}/"
    try:
        if file_name:
            s3_key = f"{prefix}{file_name}"
        else:
            resp = _s3().list_objects_v2(Bucket=settings.S3_BUCKET, Prefix=prefix)
            objects = resp.get("Contents", [])
            if not objects:
                return {"url": None}
            # Most recent file
            objects.sort(key=lambda o: o["LastModified"], reverse=True)
            s3_key = objects[0]["Key"]

        url = _s3().generate_presigned_url(
            "get_object",
            Params={"Bucket": settings.S3_BUCKET, "Key": s3_key},
            ExpiresIn=3600,
        )
        return {"url": url}
    except ClientError as e:
        logger.error("S3 profile picture URL error: %s", e)
        raise HTTPException(status_code=500, detail="Failed to get profile picture URL")


@router.post("/delete-profile-picture")
async def delete_profile_picture(
    req: DeleteProfilePictureRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Delete profile picture(s) for a user from S3."""
    prefix = f"profile-pictures/{req.user_id}/"
    try:
        if req.file_name:
            keys = [{"Key": f"{prefix}{req.file_name}"}]
        else:
            resp = _s3().list_objects_v2(Bucket=settings.S3_BUCKET, Prefix=prefix)
            objects = resp.get("Contents", [])
            if not objects:
                return {"deleted": 0}
            keys = [{"Key": obj["Key"]} for obj in objects]

        _s3().delete_objects(Bucket=settings.S3_BUCKET, Delete={"Objects": keys})
        return {"deleted": len(keys)}
    except ClientError as e:
        logger.error("S3 profile picture delete error: %s", e)
        raise HTTPException(status_code=500, detail="Failed to delete profile picture")
