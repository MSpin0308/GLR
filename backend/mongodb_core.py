"""GLRS MongoDB Database Schema & Core API
Replaces Supabase — all data stored in MongoDB.
Phase 1: Auth + Core tables (organizations, profiles, cases, user_roles)
"""

import os
import json
import hashlib
import logging
from datetime import datetime, timezone, timedelta
from typing import Optional
from fastapi import APIRouter, HTTPException, Depends, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
import jwt
from motor.motor_asyncio import AsyncIOMotorClient

logger = logging.getLogger(__name__)

# ============================================================
# DATABASE CONNECTION
# ============================================================

_db = None

def get_db():
    global _db
    if _db is None:
        mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
        db_name = os.environ.get('DB_NAME', 'test_database')
        _db = AsyncIOMotorClient(mongo_url)[db_name]
    return _db

JWT_SECRET = os.environ.get('JWT_SECRET', 'glrs-jwt-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"
JWT_EXPIRY_HOURS = 24

security = HTTPBearer(auto_error=False)

# ============================================================
# AUTH SYSTEM
# ============================================================

auth_api = APIRouter(prefix="/api/glrs/auth")


def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def create_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRY_HOURS),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def verify_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


async def get_current_user(request: Request):
    auth_header = request.headers.get("authorization", "")
    if not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = auth_header.split("Bearer ")[1]
    return verify_token(token)


class SignUpRequest(BaseModel):
    email: str
    password: str
    full_name: str
    role: str = "creditor"  # "admin" | "staff" | "creditor" | "debtor"
    phone: str = ""
    organization_name: str = ""


class LoginRequest(BaseModel):
    email: str
    password: str


@auth_api.post("/signup")
async def signup(req: SignUpRequest):
    db = get_db()
    existing = await db.profiles.find_one({"email": req.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    now = datetime.now(timezone.utc).isoformat()
    user_id = hashlib.md5(f"{req.email}{now}".encode()).hexdigest()

    profile = {
        "id": user_id,
        "email": req.email.lower(),
        "password_hash": hash_password(req.password),
        "full_name": req.full_name,
        "phone": req.phone,
        "role": req.role,
        "avatar_url": "",
        "created_at": now,
        "updated_at": now,
    }
    await db.profiles.insert_one(profile)

    # Create organization if creditor
    org_id = None
    if req.role == "creditor" and req.organization_name:
        org_id = hashlib.md5(f"{req.organization_name}{now}".encode()).hexdigest()
        org = {
            "id": org_id,
            "name": req.organization_name,
            "contact_email": req.email.lower(),
            "contact_phone": req.phone,
            "account_status": "new_signup",
            "is_individual": not bool(req.organization_name),
            "is_partner": False,
            "created_at": now,
            "updated_at": now,
        }
        await db.organizations.insert_one(org)
        await db.organization_members.insert_one({
            "id": hashlib.md5(f"{user_id}{org_id}".encode()).hexdigest(),
            "user_id": user_id,
            "organization_id": org_id,
            "role": "owner",
            "created_at": now,
        })

    # Log audit
    await db.audit_log.insert_one({
        "entity_type": "user", "entity_id": user_id,
        "action": "signup", "user_id": user_id,
        "details": {"email": req.email, "role": req.role},
        "created_at": now,
    })

    token = create_token(user_id, req.email, req.role)
    return {"token": token, "user": {"id": user_id, "email": req.email, "role": req.role, "full_name": req.full_name}, "organization_id": org_id}


@auth_api.post("/login")
async def login(req: LoginRequest):
    db = get_db()
    user = await db.profiles.find_one({"email": req.email.lower()})
    if not user or user.get("password_hash") != hash_password(req.password):
        # Log failed attempt
        await db.login_attempts.insert_one({
            "email": req.email, "success": False,
            "ip_address": "", "created_at": datetime.now(timezone.utc).isoformat(),
        })
        raise HTTPException(status_code=401, detail="Invalid email or password")

    # Log successful login
    await db.login_attempts.insert_one({
        "email": req.email, "success": True, "user_id": user["id"],
        "ip_address": "", "created_at": datetime.now(timezone.utc).isoformat(),
    })
    await db.active_sessions.insert_one({
        "user_id": user["id"], "created_at": datetime.now(timezone.utc).isoformat(),
    })

    token = create_token(user["id"], user["email"], user.get("role", "creditor"))
    return {
        "token": token,
        "user": {"id": user["id"], "email": user["email"], "role": user.get("role"), "full_name": user.get("full_name")},
    }


@auth_api.get("/me")
async def get_me(user=Depends(get_current_user)):
    db = get_db()
    profile = await db.profiles.find_one({"id": user["user_id"]}, {"_id": 0, "password_hash": 0})
    if not profile:
        raise HTTPException(status_code=404, detail="User not found")

    # Get organization membership
    membership = await db.organization_members.find_one({"user_id": user["user_id"]}, {"_id": 0})
    org = None
    if membership:
        org = await db.organizations.find_one({"id": membership["organization_id"]}, {"_id": 0})

    return {"user": profile, "organization": org, "membership": membership}


@auth_api.post("/logout")
async def logout(user=Depends(get_current_user)):
    db = get_db()
    await db.active_sessions.delete_many({"user_id": user["user_id"]})
    return {"ok": True}


@auth_api.post("/reset-password")
async def reset_password(email: str):
    # In production, send email with reset link
    return {"ok": True, "message": "If the email exists, a reset link has been sent"}


# ============================================================
# CORE DATA API — Organizations, Profiles, Cases
# ============================================================

data_api = APIRouter(prefix="/api/data")


# ── Organizations ──

@data_api.get("/organizations")
async def list_organizations(status: Optional[str] = None, limit: int = 100):
    db = get_db()
    query = {}
    if status:
        query["account_status"] = status
    cursor = db.organizations.find(query, {"_id": 0}).sort("name", 1).limit(limit)
    orgs = await cursor.to_list(length=limit)
    return {"organizations": orgs, "total": len(orgs)}


@data_api.get("/organizations/{org_id}")
async def get_organization(org_id: str):
    db = get_db()
    org = await db.organizations.find_one({"id": org_id}, {"_id": 0})
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    # Get members
    members_cursor = db.organization_members.find({"organization_id": org_id}, {"_id": 0})
    members = await members_cursor.to_list(length=50)

    # Get cases
    cases_cursor = db.cases.find({"organization_id": org_id}, {"_id": 0}).sort("created_at", -1)
    cases = await cases_cursor.to_list(length=100)

    return {"organization": org, "members": members, "cases": cases}


@data_api.post("/organizations")
async def create_organization(org: dict):
    db = get_db()
    now = datetime.now(timezone.utc).isoformat()
    org_id = org.get("id") or hashlib.md5(f"{org.get('name','')}{now}".encode()).hexdigest()
    org["id"] = org_id
    org["created_at"] = org.get("created_at", now)
    org["updated_at"] = now
    # Defaults that Supabase had
    org.setdefault("account_status", "new_signup")
    org.setdefault("is_individual", False)
    org.setdefault("is_partner", False)
    org.setdefault("partner_type", None)
    await db.organizations.insert_one(org)
    # Return full object (needed for .insert().select().single() pattern)
    created = await db.organizations.find_one({"id": org_id}, {"_id": 0})
    return {"ok": True, "id": org_id, **(created or {})}


@data_api.patch("/organizations/{org_id}")
async def update_organization(org_id: str, updates: dict):
    db = get_db()
    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    updates.pop("_id", None)
    updates.pop("id", None)
    result = await db.organizations.update_one({"id": org_id}, {"$set": updates})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Organization not found")
    return {"ok": True}


# ── Profiles ──

@data_api.get("/profiles/{user_id}")
async def get_profile(user_id: str):
    db = get_db()
    profile = await db.profiles.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile


@data_api.patch("/profiles/{user_id}")
async def update_profile(user_id: str, updates: dict):
    db = get_db()
    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    updates.pop("_id", None)
    updates.pop("id", None)
    updates.pop("password_hash", None)
    await db.profiles.update_one({"id": user_id}, {"$set": updates})
    return {"ok": True}


# ── Cases ──

@data_api.get("/cases")
async def list_cases(status: Optional[str] = None, org_id: Optional[str] = None, limit: int = 100):
    db = get_db()
    query = {}
    if status:
        if "," in status:
            query["status"] = {"$in": status.split(",")}
        else:
            query["status"] = status
    if org_id:
        query["organization_id"] = org_id
    cursor = db.cases.find(query, {"_id": 0}).sort("created_at", -1).limit(limit)
    cases = await cursor.to_list(length=limit)
    return {"cases": cases, "total": len(cases)}


@data_api.get("/cases/{case_id}")
async def get_case(case_id: str):
    db = get_db()
    case = await db.cases.find_one({"id": case_id}, {"_id": 0})
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    return case


@data_api.post("/cases")
async def create_case(case: dict):
    db = get_db()
    now = datetime.now(timezone.utc).isoformat()
    case_id = case.get("id") or hashlib.md5(f"{case.get('case_number','')}{now}".encode()).hexdigest()
    case["id"] = case_id
    case["created_at"] = case.get("created_at", now)
    case["updated_at"] = now
    case["status"] = case.get("status", "pending_review")
    # Defaults
    case.setdefault("onboarding_stage", "case_review")
    case.setdefault("case_number", f"CASE-{case_id[:8].upper()}")
    await db.cases.insert_one(case)

    # Audit log
    await db.audit_log.insert_one({
        "entity_type": "case", "entity_id": case_id,
        "action": "case_created", "details": {"case_number": case.get("case_number"), "status": case["status"]},
        "created_at": now,
    })
    # Return full object for .insert().select().single() pattern
    created = await db.cases.find_one({"id": case_id}, {"_id": 0})
    return {"ok": True, "id": case_id, **(created or {})}


@data_api.patch("/cases/{case_id}")
async def update_case(case_id: str, updates: dict):
    db = get_db()
    now = datetime.now(timezone.utc).isoformat()
    old_case = await db.cases.find_one({"id": case_id}, {"_id": 0})
    updates["updated_at"] = now
    updates.pop("_id", None)
    updates.pop("id", None)
    result = await db.cases.update_one({"id": case_id}, {"$set": updates})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Case not found")

    # Audit log status changes
    if "status" in updates and old_case and updates["status"] != old_case.get("status"):
        await db.audit_log.insert_one({
            "entity_type": "case", "entity_id": case_id,
            "action": "status_changed",
            "details": {"from": old_case.get("status"), "to": updates["status"]},
            "created_at": now,
        })
    return {"ok": True}


@data_api.delete("/cases/{case_id}")
async def delete_case(case_id: str):
    db = get_db()
    await db.cases.delete_one({"id": case_id})
    await db.audit_log.insert_one({
        "entity_type": "case", "entity_id": case_id,
        "action": "case_deleted", "created_at": datetime.now(timezone.utc).isoformat(),
    })
    return {"ok": True}


# ── Generic collection endpoints (for all other tables) ──

ALLOWED_COLLECTIONS = [
    "documents", "case_activities", "debtor_assets", "debtor_intelligence_leads",
    "enforcement_actions", "debtor_verification_scores", "debtor_profiles",
    "debtor_candidates", "debtor_conflicts", "case_comments", "case_supplements",
    "service_attempts", "leads", "bulk_case_submissions", "case_batches",
    "case_resubmissions", "lead_invitations", "partner_applications",
    "partner_invitations", "partner_referrals", "cost_catalog", "case_costs",
    "payments", "balance_ledger", "payouts", "interest_rules",
    "enforcement_action_steps", "enforcement_procedures", "enforcement_forms",
    "state_enforcement_rules", "letter_campaigns", "letter_sequences",
    "discovery_requests", "garnishments", "property_liens", "bank_levies",
    "rolodex_organizations", "rolodex_jurisdictions", "rolodex_contacts",
    "rolodex_departments", "rolodex_contact_methods", "rolodex_org_roles",
    "rolodex_tags", "rolodex_tag_links", "county_sheriff_info",
    "document_templates", "blog_posts", "system_settings", "security_settings",
    "security_alerts", "ip_allowlist", "audit_log", "notifications",
    "team_invitations", "active_sessions", "login_attempts",
    "debtor_alerts", "debtor_monitoring_schedules", "debtor_research_log",
    "trace_runs", "workflow_steps", "collections", "comment_attachments",
    "payment_plans", "pricing_plans", "user_achievements", "user_roles",
    "organization_members", "case_documents", "comment_attachments",
    "debtor_research_log", "rolodex_sweep_logs", "mfa_secrets",
    "quiz_results", "contact_submissions", "page_views", "cta_events",
    "tracking_events", "recent_recoveries", "testimonials",
]


@data_api.get("/collection/{collection_name}")
async def list_collection(collection_name: str, request: Request, limit: int = 100,
                          case_id: Optional[str] = None, organization_id: Optional[str] = None,
                          status: Optional[str] = None, user_id: Optional[str] = None,
                          sort_by: str = "created_at", sort_dir: int = -1):
    if collection_name not in ALLOWED_COLLECTIONS:
        raise HTTPException(status_code=400, detail=f"Collection '{collection_name}' not allowed")
    db = get_db()
    query = {}
    if case_id:
        query["case_id"] = case_id
    if organization_id:
        query["organization_id"] = organization_id
    if user_id:
        query["user_id"] = user_id
    if status:
        if "," in status:
            query["status"] = {"$in": status.split(",")}
        else:
            query["status"] = status

    # Handle __in filters from query params
    for key, value in request.query_params.items():
        if key.endswith("__in") and value:
            field = key[:-4]
            query[field] = {"$in": value.split(",")}
        elif key not in ("limit", "case_id", "organization_id", "status", "user_id", "sort_by", "sort_dir"):
            if value and key not in query:
                query[key] = value

    cursor = db[collection_name].find(query, {"_id": 0}).sort(sort_by, sort_dir).limit(limit)
    docs = await cursor.to_list(length=limit)
    total = await db[collection_name].count_documents(query)
    return {"data": docs, "total": total, "collection": collection_name}


@data_api.get("/collection/{collection_name}/{doc_id}")
async def get_collection_doc(collection_name: str, doc_id: str):
    if collection_name not in ALLOWED_COLLECTIONS:
        raise HTTPException(status_code=400, detail=f"Collection '{collection_name}' not allowed")
    db = get_db()
    doc = await db[collection_name].find_one({"id": doc_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return doc


@data_api.post("/collection/{collection_name}")
async def create_collection_doc(collection_name: str, doc: dict):
    if collection_name not in ALLOWED_COLLECTIONS:
        raise HTTPException(status_code=400, detail=f"Collection '{collection_name}' not allowed")
    db = get_db()
    now = datetime.now(timezone.utc).isoformat()
    doc_id = doc.get("id") or hashlib.md5(f"{collection_name}{now}{json.dumps(doc, default=str)[:100]}".encode()).hexdigest()
    doc["id"] = doc_id
    doc["created_at"] = doc.get("created_at", now)
    await db[collection_name].insert_one(doc)
    # Return full object for .insert().select().single() pattern
    created = await db[collection_name].find_one({"id": doc_id}, {"_id": 0})
    return {"ok": True, "id": doc_id, **(created or {})}


@data_api.patch("/collection/{collection_name}/{doc_id}")
async def update_collection_doc(collection_name: str, doc_id: str, updates: dict):
    if collection_name not in ALLOWED_COLLECTIONS:
        raise HTTPException(status_code=400, detail=f"Collection '{collection_name}' not allowed")
    db = get_db()
    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    updates.pop("_id", None)
    updates.pop("id", None)
    result = await db[collection_name].update_one({"id": doc_id}, {"$set": updates})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Document not found")
    return {"ok": True}


@data_api.delete("/collection/{collection_name}/{doc_id}")
async def delete_collection_doc(collection_name: str, doc_id: str):
    if collection_name not in ALLOWED_COLLECTIONS:
        raise HTTPException(status_code=400, detail=f"Collection '{collection_name}' not allowed")
    db = get_db()
    await db[collection_name].delete_one({"id": doc_id})
    return {"ok": True}


# ── File Upload ──

@data_api.post("/upload/{case_id}")
async def upload_file(case_id: str, file_type: str = "document"):
    """Placeholder for file upload — will be implemented with local storage"""
    return {"ok": True, "note": "File upload endpoint ready"}


# ── Audit Log ──

@data_api.get("/audit-log")
async def get_audit_log(entity_type: Optional[str] = None, entity_id: Optional[str] = None, limit: int = 50):
    db = get_db()
    query = {}
    if entity_type:
        query["entity_type"] = entity_type
    if entity_id:
        query["entity_id"] = entity_id
    cursor = db.audit_log.find(query, {"_id": 0}).sort("created_at", -1).limit(limit)
    entries = await cursor.to_list(length=limit)
    return {"entries": entries, "total": len(entries)}


# ============================================================
# SEED ADMIN USER
# ============================================================

async def seed_admin_user():
    """Create the admin user if it doesn't exist"""
    db = get_db()
    admin = await db.profiles.find_one({"email": "myport0308@gmail.com"})
    if not admin:
        now = datetime.now(timezone.utc).isoformat()
        admin_id = hashlib.md5(f"admin{now}".encode()).hexdigest()
        await db.profiles.insert_one({
            "id": admin_id,
            "email": "myport0308@gmail.com",
            "password_hash": hash_password("MyRetire0308"),
            "full_name": "Admin",
            "role": "admin",
            "phone": "",
            "avatar_url": "",
            "created_at": now,
            "updated_at": now,
        })
        # Create GLRS organization
        org_id = hashlib.md5(f"glrs{now}".encode()).hexdigest()
        await db.organizations.insert_one({
            "id": org_id,
            "name": "Great Lakes Recovery Services",
            "contact_email": "myport0308@gmail.com",
            "account_status": "active",
            "is_individual": False,
            "is_partner": False,
            "created_at": now,
            "updated_at": now,
        })
        await db.organization_members.insert_one({
            "id": hashlib.md5(f"{admin_id}{org_id}".encode()).hexdigest(),
            "user_id": admin_id,
            "organization_id": org_id,
            "role": "owner",
            "created_at": now,
        })
        logger.info("Admin user seeded: myport0308@gmail.com")

    # Always ensure user_roles entry exists for admin
    if admin is None:
        admin = await db.profiles.find_one({"email": "myport0308@gmail.com"})
    if admin is not None:
        existing_role = await db.user_roles.find_one({"user_id": admin["id"]})
        if not existing_role:
            await db.user_roles.insert_one({
                "id": f"role_{admin['id'][:16]}",
                "user_id": admin["id"],
                "role": admin.get("role", "admin"),
                "created_at": datetime.now(timezone.utc).isoformat(),
            })
            logger.info("Admin user_roles entry created")


# ============================================================
# FILE STORAGE API
# ============================================================

import shutil
from fastapi import UploadFile, File, Form
from fastapi.responses import FileResponse as FastAPIFileResponse

FILE_STORAGE_ROOT = "/root/clawd/vault-data/file-storage"

@data_api.post("/storage/upload/{bucket}")
async def upload_file_to_storage(bucket: str, path: str = Form(""), file: UploadFile = File(...)):
    """Upload a file to local storage"""
    if not path:
        path = file.filename or "unnamed"
    
    storage_path = os.path.join(FILE_STORAGE_ROOT, bucket, path)
    os.makedirs(os.path.dirname(storage_path), exist_ok=True)
    
    content = await file.read()
    with open(storage_path, 'wb') as f:
        f.write(content)
    
    return {"path": path, "bucket": bucket, "size": len(content)}


@data_api.get("/storage/download/{bucket}/{path:path}")
async def download_file_from_storage(bucket: str, path: str):
    """Download a file from local storage"""
    storage_path = os.path.join(FILE_STORAGE_ROOT, bucket, path)
    if not os.path.exists(storage_path):
        raise HTTPException(status_code=404, detail="File not found")
    
    import mimetypes
    mime_type = mimetypes.guess_type(storage_path)[0] or "application/octet-stream"
    return FastAPIFileResponse(storage_path, media_type=mime_type,
                               filename=os.path.basename(path))


@data_api.get("/storage/url/{bucket}/{path:path}")
async def get_file_url(bucket: str, path: str):
    """Get a download URL for a file"""
    storage_path = os.path.join(FILE_STORAGE_ROOT, bucket, path)
    if not os.path.exists(storage_path):
        return {"signedUrl": "", "error": "File not found"}
    
    bridge_url = os.environ.get('REACT_APP_BACKEND_URL', '')
    url = f"{bridge_url}/api/data/storage/download/{bucket}/{path}" if bridge_url else f"/api/data/storage/download/{bucket}/{path}"
    return {"signedUrl": url}


# ============================================================
# EMAIL QUEUE — Stores outbound emails for sending
# ============================================================

@data_api.post("/email/queue")
async def queue_email(email_data: dict):
    """Queue an email for sending. Currently stores in MongoDB.
    Connect to SendGrid/Resend/SMTP to actually send."""
    db = get_db()
    now = datetime.now(timezone.utc).isoformat()
    
    entry = {
        "id": hashlib.md5(f"email{now}{email_data.get('to','')}".encode()).hexdigest(),
        "to": email_data.get("to", ""),
        "subject": email_data.get("subject", ""),
        "body": email_data.get("body", ""),
        "html": email_data.get("html", ""),
        "template": email_data.get("template", ""),
        "metadata": email_data.get("metadata", {}),
        "status": "queued",  # queued | sent | failed
        "created_at": now,
        "sent_at": None,
        "error": None,
    }
    await db.email_queue.insert_one(entry)
    
    return {"ok": True, "id": entry["id"], "status": "queued",
            "note": "Email queued. Connect email service to enable sending."}


@data_api.get("/email/queue")
async def get_email_queue(status: Optional[str] = None, limit: int = 50):
    """View queued emails"""
    db = get_db()
    query = {}
    if status:
        query["status"] = status
    cursor = db.email_queue.find(query, {"_id": 0}).sort("created_at", -1).limit(limit)
    emails = await cursor.to_list(length=limit)
    return {"emails": emails, "total": len(emails)}


# ============================================================
# ENHANCED AUDIT TRAIL — Log every significant action
# ============================================================

@data_api.post("/audit")
async def log_audit_action(entry: dict):
    """Log any action to the audit trail"""
    db = get_db()
    now = datetime.now(timezone.utc).isoformat()
    entry["id"] = entry.get("id") or hashlib.md5(f"audit{now}{json.dumps(entry, default=str)[:50]}".encode()).hexdigest()
    entry["created_at"] = entry.get("created_at", now)
    await db.audit_log.insert_one(entry)
    return {"ok": True, "id": entry["id"]}


# ============================================================
# PUBLIC CALCULATOR — Interest calculation
# ============================================================

@data_api.post("/calculator/interest")
async def calculate_interest(body: dict):
    """Calculate judgment interest for public calculator widget"""
    principal = float(body.get("principal", 0))
    judgment_date = body.get("judgment_date", "")
    state = (body.get("state") or body.get("jurisdiction") or "MI").upper()

    if not principal or not judgment_date:
        return {"error": "Principal and judgment date required"}

    # State interest rates
    RATES = {"WI": 12.0, "MI": 5.25, "IN": 6.0, "IL": 9.0, "MN": 10.0}
    rate = RATES.get(state, 5.0)

    from datetime import datetime, timezone
    try:
        jd = datetime.fromisoformat(judgment_date.replace("Z", "+00:00"))
        if jd.tzinfo is None:
            jd = jd.replace(tzinfo=timezone.utc)
        now = datetime.now(timezone.utc)
        days = (now - jd).days
        years = days / 365.25
        accrued_interest = round(principal * (rate / 100) * years, 2)
        total = round(principal + accrued_interest, 2)
        daily_rate = round(principal * (rate / 100) / 365.25, 2)
    except Exception:
        return {"error": "Invalid date format"}

    return {
        "principal": principal,
        "accrued_interest": accrued_interest,
        "total_balance": total,
        "interest_rate": rate,
        "days_since_judgment": days,
        "daily_interest": daily_rate,
        "state": state,
    }


# ============================================================
# COMMISSION CALCULATOR
# ============================================================

@data_api.post("/calculate-commission")
async def calculate_commission(body: dict):
    """Calculate commission for a case based on pricing tiers"""
    db = get_db()
    org_id = body.get("organization_id", "")
    judgment_amount = float(body.get("judgment_amount", 0))
    assignment_type = body.get("assignment_type", "contingency")
    
    # Get org's case count for volume tier
    case_count = await db.cases.count_documents({"organization_id": org_id, "status": {"$in": ["active", "enforcement"]}})
    
    # Find applicable pricing plan
    plans = await db.pricing_plans.find({"industry": {"$exists": False}}).sort("tier_min_cases", 1).to_list(length=10)
    
    rate = 50.0  # Default Base50
    plan_name = "Base50"
    for plan in plans:
        if plan.get("tier_min_cases", 0) <= case_count + 1:
            rate = plan.get("share_percent", 50.0)
            plan_name = plan.get("name", "Base50")
    
    commission_amount = round(judgment_amount * (rate / 100), 2)
    client_amount = round(judgment_amount - commission_amount, 2)
    
    return {
        "success": True,
        "commission_rate": rate,
        "commission_amount": commission_amount,
        "client_amount": client_amount,
        "plan_name": plan_name,
        "case_count": case_count,
        "assignment_type": assignment_type,
    }
