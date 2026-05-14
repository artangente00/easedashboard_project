from __future__ import annotations

from typing import Optional

import boto3
from botocore.exceptions import ClientError
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel

from app.core.config import settings
from app.core.security import CurrentUser, get_current_user
from app.core.tenant import require_admin
from app.core.limiter import limiter

router = APIRouter(prefix="/auth", tags=["auth"])


def _cognito():
    return boto3.client("cognito-idp", region_name=settings.COGNITO_REGION)


@router.get("/me")
async def get_me(current_user: CurrentUser = Depends(get_current_user)):
    """Return the current authenticated user's profile from the JWT."""
    return {
        "sub": current_user.sub,
        "email": current_user.email,
        "groups": current_user.groups,
        "organization_id": current_user.organization_id,
        "is_admin": current_user.is_admin,
        "is_super_admin": current_user.is_super_admin,
    }


class CreateCognitoUserRequest(BaseModel):
    email: str
    password: str
    email_confirm: bool = True
    role: str
    client_id: Optional[str] = None
    user_metadata: Optional[dict] = None


@router.post("/users", status_code=201)
@limiter.limit("5/minute")
async def create_cognito_user(
    request: Request,
    body: CreateCognitoUserRequest,
    current_user: CurrentUser = Depends(require_admin),
):
    """Create a new Cognito user account and assign them to the correct group.

    Rate-limited to 5/minute per IP. Admin-only, but a compromised admin
    JWT shouldn't be able to mass-provision users; 5/min allows realistic
    admin onboarding cadence while capping the abuse window. Audit F-204
    / 2026-05-06 enterprise audit (#7).
    """
    cognito = _cognito()
    pool_id = settings.COGNITO_USER_POOL_ID

    # Build user attributes
    user_attrs = [
        {"Name": "email", "Value": body.email},
        {"Name": "email_verified", "Value": "true"},
    ]
    if body.client_id:
        user_attrs.append({"Name": "custom:organization_id", "Value": body.client_id})
        user_attrs.append({"Name": "custom:client_id", "Value": body.client_id})

    try:
        response = cognito.admin_create_user(
            UserPoolId=pool_id,
            Username=body.email,
            TemporaryPassword=body.password,
            UserAttributes=user_attrs,
            MessageAction="SUPPRESS",  # We send our own email via Resend
        )
    except ClientError as e:
        code = e.response["Error"]["Code"]
        msg = e.response["Error"]["Message"]
        if code == "UsernameExistsException":
            raise HTTPException(status_code=409, detail=f"User already exists: {msg}")
        if code in ("InvalidPasswordException", "InvalidParameterException"):
            raise HTTPException(status_code=400, detail=msg)
        raise HTTPException(status_code=500, detail=f"Cognito error: {msg}")

    # Extract the Cognito sub from the response
    cognito_sub = None
    for attr in response["User"]["Attributes"]:
        if attr["Name"] == "sub":
            cognito_sub = attr["Value"]
            break

    # Add user to the appropriate Cognito group (role)
    valid_roles = {"super_admin", "admin", "team_member", "client_admin", "client_viewer"}
    if body.role in valid_roles:
        try:
            cognito.admin_add_user_to_group(
                UserPoolId=pool_id,
                Username=body.email,
                GroupName=body.role,
            )
        except ClientError as e:
            # Group might not exist — log but don't fail user creation
            pass

    return {
        "user_id": cognito_sub,
        "email": body.email,
        "username": body.email,
    }
