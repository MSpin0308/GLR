"""PACER Bankruptcy Search Tool — Checks federal bankruptcy database.
Deduplicates searches, caches results, logs costs."""

import os
import json
import httpx
import logging
from datetime import datetime, timezone, timedelta
from typing import Optional
from fastapi import APIRouter

logger = logging.getLogger(__name__)

pacer_router = APIRouter(prefix="/api/tools/pacer")

PACER_AUTH_URL = "https://pacer.login.uscourts.gov/services/cso-auth"
PACER_SEARCH_URL = "https://pcl.uscourts.gov/pcl-public-api/rest/parties/find"
PACER_CREDENTIALS = {"loginId": "Spin0308", "password": "+3nup2YZLYC%E4S"}

PACER_CACHE_FILE = os.path.expanduser("~/.clawdbot/pacer_cache.json")
COST_LEDGER_FILE = os.path.expanduser("~/.clawdbot/case_costs.json")

# Cache validity: 90 days (bankruptcy status can change)
CACHE_DAYS = 90

# Cost: $0.10 actual, $1.00 client charge
OUR_COST = 0.10
CLIENT_CHARGE = 1.00


def _load_cache():
    if not os.path.exists(PACER_CACHE_FILE):
        return {}
    with open(PACER_CACHE_FILE, 'r') as f:
        return json.load(f)


def _save_cache(cache):
    os.makedirs(os.path.dirname(PACER_CACHE_FILE), exist_ok=True)
    with open(PACER_CACHE_FILE, 'w') as f:
        json.dump(cache, f, indent=2)


def _cache_key(last_name: str, first_name: str, state: str = "") -> str:
    return f"{last_name.strip().lower()}|{first_name.strip().lower()}|{state.strip().upper()}"


def _check_cache(last_name: str, first_name: str, state: str = "") -> Optional[dict]:
    cache = _load_cache()
    key = _cache_key(last_name, first_name, state)
    entry = cache.get(key)
    if entry:
        try:
            cached_at = datetime.fromisoformat(entry["searched_at"].replace("Z", "+00:00"))
            if (datetime.now(timezone.utc) - cached_at).days < CACHE_DAYS:
                return {**entry, "from_cache": True}
        except:
            pass
    return None


def _save_to_cache(last_name: str, first_name: str, state: str, result: dict):
    cache = _load_cache()
    key = _cache_key(last_name, first_name, state)
    cache[key] = {
        **result,
        "cache_key": key,
        "searched_at": datetime.now(timezone.utc).isoformat(),
    }
    _save_cache(cache)


def _log_cost(case_id: str, charged: bool):
    """Log the PACER search cost"""
    if not case_id:
        return
    costs = []
    if os.path.exists(COST_LEDGER_FILE):
        with open(COST_LEDGER_FILE, 'r') as f:
            costs = json.load(f)
    costs.append({
        "id": f"cost_{int(datetime.now().timestamp() * 1000)}",
        "case_id": case_id,
        "cost_type": "bankruptcy_verification",
        "amount": CLIENT_CHARGE if charged else 0,
        "our_cost": OUR_COST if charged else 0,
        "recoverable": False,  # This is a business cost, not added to debtor's judgment
        "billable_to_client": True,
        "vendor": "pacer",
        "description": f"PACER bankruptcy verification{' (cached — no charge)' if not charged else ''}",
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    with open(COST_LEDGER_FILE, 'w') as f:
        json.dump(costs[-1000:], f, indent=2)


async def _get_pacer_token() -> Optional[str]:
    """Authenticate with PACER and get token"""
    try:
        async with httpx.AsyncClient(verify=False, timeout=15) as client:
            resp = await client.post(PACER_AUTH_URL,
                json=PACER_CREDENTIALS,
                headers={"Content-Type": "application/json", "Accept": "application/json"})
            if resp.status_code == 200:
                data = resp.json()
                if data.get("loginResult") == "0":
                    token = data.get("nextGenCSO")
                    error = data.get("errorDescription", "")
                    if "inactivated" in error.lower():
                        logger.error(f"PACER search privileges inactivated: {error}")
                        return None
                    return token
        return None
    except Exception as e:
        logger.error(f"PACER auth failed: {e}")
        return None


async def _search_pacer(token: str, last_name: str, first_name: str = "") -> dict:
    """Search PACER for bankruptcy cases by debtor name"""
    try:
        body = {"lastName": last_name}
        if first_name:
            body["firstName"] = first_name

        async with httpx.AsyncClient(verify=False, timeout=20) as client:
            resp = await client.post(PACER_SEARCH_URL, json=body,
                headers={
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                    "X-NEXT-GEN-CSO": token,
                })

            if resp.status_code == 200:
                data = resp.json()
                content = data.get("content", [])
                return {
                    "found": len(content) > 0,
                    "count": len(content),
                    "cases": content[:10],  # Limit to first 10
                    "status": "searched",
                }
            elif resp.status_code == 401:
                return {"found": False, "status": "auth_failed",
                        "message": "PACER authentication failed or search privileges inactive"}
            else:
                return {"found": False, "status": "error",
                        "message": f"PACER returned {resp.status_code}: {resp.text[:200]}"}
    except Exception as e:
        return {"found": False, "status": "error", "message": str(e)}


@pacer_router.post("/bankruptcy-check")
async def check_bankruptcy(last_name: str, first_name: str = "", state: str = "",
                           case_id: str = "", requesting_agent: str = "research"):
    """Check if a debtor has federal bankruptcy filings.
    Deduplicates: won't re-search if we checked this debtor in the last 90 days.
    Logs cost to case if case_id provided."""

    # Authorization check
    allowed = {"research", "courtops", "main", "wednesday", "system", "prequalify"}
    if requesting_agent not in allowed:
        return {"error": f"Agent '{requesting_agent}' not authorized for PACER searches"}

    # Check cache first (deduplication)
    cached = _check_cache(last_name, first_name, state)
    if cached:
        _log_cost(case_id, charged=False)  # Log but don't charge — cached result
        return {
            "debtor": f"{first_name} {last_name}".strip(),
            "bankruptcy_found": cached.get("found", False),
            "result": cached,
            "from_cache": True,
            "cache_age_note": "Result from previous search (< 90 days old)",
            "cost_charged": False,
        }

    # Fresh search needed
    token = await _get_pacer_token()
    if not token:
        return {
            "debtor": f"{first_name} {last_name}".strip(),
            "bankruptcy_found": None,  # Unknown — couldn't check
            "status": "pacer_unavailable",
            "message": "PACER search unavailable — search privileges may need reactivation. Call (800) 676-6856.",
            "from_cache": False,
            "cost_charged": False,
        }

    # Execute search
    result = await _search_pacer(token, last_name, first_name)

    # Cache the result
    _save_to_cache(last_name, first_name, state, result)

    # Log cost (charged — fresh search)
    _log_cost(case_id, charged=True)

    # Parse bankruptcy details
    bankruptcy_active = False
    bankruptcy_details = []
    if result.get("found") and result.get("cases"):
        for case in result["cases"]:
            chapter = case.get("federalBankruptcyChapter", case.get("chapter", ""))
            status = case.get("caseStatus", case.get("status", ""))
            filed = case.get("dateFiled", "")
            discharged = case.get("dateDischarged", "")
            dismissed = case.get("dateDismissed", "")

            is_active = status.lower() in ("open", "active", "pending") if status else (not discharged and not dismissed)
            if is_active:
                bankruptcy_active = True

            bankruptcy_details.append({
                "chapter": chapter,
                "status": status,
                "filed": filed,
                "discharged": discharged,
                "dismissed": dismissed,
                "is_active": is_active,
                "court": case.get("courtName", case.get("court", "")),
                "case_number": case.get("caseNumberFull", case.get("caseNumber", "")),
            })

    return {
        "debtor": f"{first_name} {last_name}".strip(),
        "bankruptcy_found": result.get("found", False),
        "bankruptcy_active": bankruptcy_active,
        "bankruptcy_count": len(bankruptcy_details),
        "details": bankruptcy_details,
        "from_cache": False,
        "cost_charged": True,
        "cost_amount": CLIENT_CHARGE,
        "search_status": result.get("status"),
    }


@pacer_router.get("/cache-stats")
async def get_cache_stats():
    """Get PACER search cache statistics"""
    cache = _load_cache()
    now = datetime.now(timezone.utc)
    total = len(cache)
    active = 0
    with_bankruptcy = 0
    for entry in cache.values():
        try:
            age = (now - datetime.fromisoformat(entry["searched_at"].replace("Z", "+00:00"))).days
            if age < CACHE_DAYS:
                active += 1
            if entry.get("found"):
                with_bankruptcy += 1
        except:
            pass
    return {
        "total_searches": total,
        "active_cache_entries": active,
        "expired_entries": total - active,
        "debtors_with_bankruptcy": with_bankruptcy,
        "cache_validity_days": CACHE_DAYS,
    }
