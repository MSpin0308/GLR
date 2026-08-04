"""Vault Ledger API - Document access logging and audit trail"""

import os
import json
import logging
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter
from pydantic import BaseModel

logger = logging.getLogger(__name__)

vault_api = APIRouter(prefix="/api/mission/vault")

LEDGER_FILE = os.path.expanduser("~/.clawdbot/vault_ledger.json")


class VaultAccessLog(BaseModel):
    requester_agent: str
    case_id: str
    document_id: str
    access_tier: str  # redacted, restricted, denied
    reason: str = ""
    pii_detected: list = []
    classification: str = "internal"
    organization_id: str = ""
    batch_id: str = ""


def _load_ledger():
    if not os.path.exists(LEDGER_FILE):
        return []
    try:
        with open(LEDGER_FILE, 'r') as f:
            return json.load(f)
    except:
        return []


def _save_ledger(entries):
    os.makedirs(os.path.dirname(LEDGER_FILE), exist_ok=True)
    with open(LEDGER_FILE, 'w') as f:
        json.dump(entries[-500:], f, indent=2)


@vault_api.post("/log")
async def log_vault_access(entry: VaultAccessLog):
    """Log a document access decision"""
    entries = _load_ledger()
    record = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "requester_agent": entry.requester_agent,
        "case_id": entry.case_id,
        "document_id": entry.document_id,
        "access_tier": entry.access_tier,
        "reason": entry.reason,
        "pii_detected": entry.pii_detected,
        "classification": entry.classification,
        "organization_id": entry.organization_id,
        "batch_id": entry.batch_id
    }
    entries.append(record)
    _save_ledger(entries)
    return {"ok": True, "record": record}


@vault_api.get("/ledger")
async def get_vault_ledger(limit: int = 50, case_id: Optional[str] = None, requester: Optional[str] = None):
    """Get vault access ledger"""
    entries = _load_ledger()
    if case_id:
        entries = [e for e in entries if e.get("case_id") == case_id]
    if requester:
        entries = [e for e in entries if e.get("requester_agent") == requester]
    entries.sort(key=lambda x: x.get("timestamp", ""), reverse=True)

    by_tier = {}
    by_agent = {}
    for e in entries:
        t = e.get("access_tier", "unknown")
        by_tier[t] = by_tier.get(t, 0) + 1
        a = e.get("requester_agent", "unknown")
        by_agent[a] = by_agent.get(a, 0) + 1

    return {
        "entries": entries[:limit],
        "total": len(entries),
        "by_tier": by_tier,
        "by_agent": by_agent
    }
