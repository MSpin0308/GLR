"""Multi-user access management API"""

import os
import logging
from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from motor.motor_asyncio import AsyncIOMotorClient

logger = logging.getLogger(__name__)

# Will be initialized in server.py
db = None

users_router = APIRouter(prefix="/api/mission/users")

ROLES = {
    "owner": {"level": 100, "label": "Owner", "permissions": ["*"]},
    "admin": {"level": 80, "label": "Admin", "permissions": ["read", "write", "agents", "config"]},
    "operator": {"level": 50, "label": "Operator", "permissions": ["read", "write", "agents"]},
    "viewer": {"level": 10, "label": "Viewer", "permissions": ["read"]}
}


def init_db(database):
    global db
    db = database


class InviteRequest(BaseModel):
    email: str
    role: str = "viewer"  # viewer, operator, admin


class UpdateRoleRequest(BaseModel):
    role: str


@users_router.get("/roles")
async def get_roles():
    """Get available roles and permissions"""
    return {"roles": {k: {"label": v["label"], "permissions": v["permissions"]} for k, v in ROLES.items()}}


@users_router.get("")
async def list_users():
    """List all users with access"""
    if db is None:
        return {"users": [], "invites": []}

    users = await db.users.find({}, {"_id": 0}).to_list(100)

    # Get ACL entries
    acl_entries = await db.user_acl.find({}, {"_id": 0}).to_list(100)
    acl_map = {e["email"]: e for e in acl_entries}

    # Get instance owner
    owner_doc = await db.instance_config.find_one({"_id": "instance_owner"})
    owner_email = owner_doc.get("email") if owner_doc else None

    result = []
    for user in users:
        email = user.get("email", "")
        acl = acl_map.get(email, {})
        role = "owner" if email == owner_email else acl.get("role", "viewer")
        result.append({
            "user_id": user.get("user_id"),
            "email": email,
            "name": user.get("name", ""),
            "picture": user.get("picture"),
            "role": role,
            "role_label": ROLES.get(role, {}).get("label", role),
            "added_at": acl.get("added_at", user.get("created_at", ""))
        })

    # Get pending invites (emails in ACL but not yet registered)
    registered_emails = {u.get("email") for u in users}
    pending = [
        {"email": e["email"], "role": e["role"], "invited_at": e.get("added_at", "")}
        for e in acl_entries if e["email"] not in registered_emails
    ]

    return {"users": result, "invites": pending}


@users_router.post("/invite")
async def invite_user(invite: InviteRequest):
    """Invite a user by email with a specific role"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database not available")

    if invite.role not in ROLES or invite.role == "owner":
        raise HTTPException(status_code=400, detail=f"Invalid role. Choose from: {', '.join(k for k in ROLES if k != 'owner')}")

    # Check if already in ACL
    existing = await db.user_acl.find_one({"email": invite.email})
    if existing:
        raise HTTPException(status_code=409, detail="User already has access")

    await db.user_acl.insert_one({
        "email": invite.email,
        "role": invite.role,
        "added_at": datetime.now(timezone.utc).isoformat()
    })

    return {"ok": True, "message": f"Invited {invite.email} as {invite.role}"}


@users_router.put("/{email}/role")
async def update_user_role(email: str, update: UpdateRoleRequest):
    """Update a user's role"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database not available")

    if update.role not in ROLES or update.role == "owner":
        raise HTTPException(status_code=400, detail="Invalid role")

    # Don't allow changing the owner's role
    owner_doc = await db.instance_config.find_one({"_id": "instance_owner"})
    if owner_doc and owner_doc.get("email") == email:
        raise HTTPException(status_code=403, detail="Cannot change owner's role")

    result = await db.user_acl.update_one(
        {"email": email},
        {"$set": {"role": update.role, "updated_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True
    )

    return {"ok": True, "message": f"Updated {email} to {update.role}"}


@users_router.delete("/{email}")
async def revoke_user_access(email: str):
    """Revoke a user's access"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database not available")

    owner_doc = await db.instance_config.find_one({"_id": "instance_owner"})
    if owner_doc and owner_doc.get("email") == email:
        raise HTTPException(status_code=403, detail="Cannot revoke owner access")

    await db.user_acl.delete_one({"email": email})
    return {"ok": True, "message": f"Revoked access for {email}"}
