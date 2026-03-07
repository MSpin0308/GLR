"""Document Storage API — Stores generated enforcement documents in MongoDB.
No Supabase dependency. All documents accessible via REST API.
Supports: generated docs, uploaded court responses, PDF forms."""

import os
import logging
import base64
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from pydantic import BaseModel
from motor.motor_asyncio import AsyncIOMotorClient

logger = logging.getLogger(__name__)

doc_storage_api = APIRouter(prefix="/api/glrs/docs")

_db = None

def _get_db():
    global _db
    if _db is None:
        mongo_url = os.environ.get('MONGO_URL')
        db_name = os.environ.get('DB_NAME', 'glrs')
        if mongo_url:
            _db = AsyncIOMotorClient(mongo_url)[db_name]
    return _db


# ============================================================
# SAVE GENERATED DOCUMENTS
# ============================================================

class SaveDocumentRequest(BaseModel):
    case_id: str
    method_id: str = ""
    step_num: int = 0
    doc_type: str  # "court_form" | "cover_letter" | "proof_of_service" | "motion" | "court_response" | "other"
    title: str
    content: str = ""  # Text content for drafted documents
    file_path: str = ""  # Local file path for PDFs
    source: str = "enforcement_workflow"  # "enforcement_workflow" | "agent" | "manual_upload" | "court_response"
    status: str = "draft"  # "draft" | "verified" | "filed" | "received"
    data_sources: dict = {}  # Where each field came from


@doc_storage_api.post("/save")
async def save_document(req: SaveDocumentRequest):
    """Save a generated or uploaded document to MongoDB"""
    db = _get_db()
    if db is None:
        raise HTTPException(status_code=500, detail="Database not available")

    doc = {
        "case_id": req.case_id,
        "method_id": req.method_id,
        "step_num": req.step_num,
        "doc_type": req.doc_type,
        "title": req.title,
        "content": req.content,
        "file_path": req.file_path,
        "source": req.source,
        "status": req.status,
        "data_sources": req.data_sources,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }

    result = await db.enforcement_documents.insert_one(doc)
    doc_id = str(result.inserted_id)

    return {"ok": True, "doc_id": doc_id, "title": req.title, "status": req.status}


@doc_storage_api.get("/case/{case_id}")
async def get_case_documents(case_id: str):
    """Get all enforcement documents for a case"""
    db = _get_db()
    if db is None:
        return {"documents": [], "total": 0}

    cursor = db.enforcement_documents.find(
        {"case_id": case_id}, {"_id": 0}
    ).sort("created_at", -1)
    docs = await cursor.to_list(length=100)

    return {"documents": docs, "total": len(docs), "case_id": case_id}


@doc_storage_api.get("/case/{case_id}/method/{method_id}")
async def get_method_documents(case_id: str, method_id: str):
    """Get documents for a specific enforcement method on a case"""
    db = _get_db()
    if db is None:
        return {"documents": [], "total": 0}

    cursor = db.enforcement_documents.find(
        {"case_id": case_id, "method_id": method_id}, {"_id": 0}
    ).sort("created_at", -1)
    docs = await cursor.to_list(length=50)

    return {"documents": docs, "total": len(docs)}


# ============================================================
# SAVE ENFORCEMENT PACKAGE (batch save from generate-package)
# ============================================================

@doc_storage_api.post("/save-package")
async def save_enforcement_package(package: dict):
    """Save an entire enforcement document package (from generate-package endpoint)"""
    db = _get_db()
    if db is None:
        raise HTTPException(status_code=500, detail="Database not available")

    case_id = package.get("case_id", "")
    method_id = package.get("method", "")
    saved = []

    for doc in package.get("documents", []):
        entry = {
            "case_id": case_id,
            "method_id": method_id,
            "doc_type": doc.get("type", "unknown"),
            "title": doc.get("form_name") or doc.get("type", "").replace("_", " ").title(),
            "content": doc.get("content", ""),
            "file_path": doc.get("filled_pdf") or doc.get("pdf_path") or "",
            "source_url": doc.get("source_url", ""),
            "form_id": doc.get("form_id", ""),
            "source": "enforcement_pipeline",
            "status": doc.get("status", "draft"),
            "fields_filled": doc.get("fields_filled", 0),
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        result = await db.enforcement_documents.insert_one(entry)
        saved.append({"doc_id": str(result.inserted_id), "title": entry["title"], "status": entry["status"]})

    return {"ok": True, "saved": len(saved), "documents": saved}


# ============================================================
# UPLOAD COURT RESPONSE
# ============================================================

@doc_storage_api.post("/upload-court-response/{case_id}")
async def upload_court_response(
    case_id: str,
    method_id: str = Form(""),
    step_num: int = Form(0),
    title: str = Form("Court Response"),
    notes: str = Form(""),
    file: UploadFile = File(...)
):
    """Upload a document received from the court (signed order, stamped copy, etc.)"""
    db = _get_db()
    if db is None:
        raise HTTPException(status_code=500, detail="Database not available")

    # Save file to local storage
    upload_dir = f"/root/clawd/vault-data/cases/CASE-{case_id}/court_responses"
    os.makedirs(upload_dir, exist_ok=True)
    file_path = os.path.join(upload_dir, file.filename)

    content = await file.read()
    with open(file_path, 'wb') as f:
        f.write(content)

    # Save metadata to MongoDB
    doc = {
        "case_id": case_id,
        "method_id": method_id,
        "step_num": step_num,
        "doc_type": "court_response",
        "title": title,
        "content": "",
        "file_path": file_path,
        "file_name": file.filename,
        "file_size": len(content),
        "mime_type": file.content_type,
        "source": "court_response_upload",
        "status": "received",
        "notes": notes,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    result = await db.enforcement_documents.insert_one(doc)

    return {
        "ok": True,
        "doc_id": str(result.inserted_id),
        "file_name": file.filename,
        "file_size": len(content),
        "status": "received",
    }


# ============================================================
# ENFORCEMENT COSTS (MongoDB-backed, no Supabase dependency)
# ============================================================

@doc_storage_api.post("/log-cost")
async def log_enforcement_cost(cost: dict):
    """Log an enforcement cost to MongoDB"""
    db = _get_db()
    if db is None:
        raise HTTPException(status_code=500, detail="Database not available")

    entry = {
        "case_id": cost.get("case_id", ""),
        "method_id": cost.get("method_id", ""),
        "step_num": cost.get("step_num", 0),
        "cost_type": cost.get("cost_type", "Other"),
        "vendor": cost.get("vendor", "internal"),
        "description": cost.get("description", ""),
        "amount": float(cost.get("amount", 0)),
        "billable_to_client": cost.get("billable_to_client", True),
        "recoverable": cost.get("recoverable", True),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    result = await db.enforcement_costs.insert_one(entry)

    return {"ok": True, "cost_id": str(result.inserted_id), "amount": entry["amount"]}


@doc_storage_api.get("/costs/{case_id}")
async def get_case_costs(case_id: str):
    """Get all enforcement costs for a case"""
    db = _get_db()
    if db is None:
        return {"costs": [], "total": 0, "total_amount": 0}

    cursor = db.enforcement_costs.find(
        {"case_id": case_id}, {"_id": 0}
    ).sort("created_at", -1)
    costs = await cursor.to_list(length=200)

    total_amount = sum(c.get("amount", 0) for c in costs)
    recoverable = sum(c.get("amount", 0) for c in costs if c.get("recoverable"))

    return {
        "costs": costs,
        "total": len(costs),
        "total_amount": round(total_amount, 2),
        "recoverable_amount": round(recoverable, 2),
        "case_id": case_id,
    }
