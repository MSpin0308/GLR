"""Court Record Lookup Tool — Server-side web scraping for public court records.
This is the TOOL that agents call. Agents don't browse the web themselves —
this function does the actual HTTP requests and returns structured data.

Authorized agents: Research, CourtOps, Wednesday (via delegation)
Data: Public court records only. No FCRA-restricted data.
"""

import os
import json
import httpx
import logging
import re
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

logger = logging.getLogger(__name__)

court_tools_router = APIRouter(prefix="/api/tools/court")

CACHE_DIR = "/root/clawd/vault-data/court-cache"
os.makedirs(CACHE_DIR, exist_ok=True)

# State court lookup URLs (centralized public search portals)
STATE_COURT_SYSTEMS = {
    "MI": {
        "name": "Michigan Courts",
        "search_url": "https://micourt.courts.michigan.gov/case-search/court-cases",
        "api_url": "https://micourt.courts.michigan.gov/api/case-search",
        "type": "centralized",
        "notes": "Free public access. Covers all MI courts."
    },
    "IN": {
        "name": "Indiana MyCase",
        "search_url": "https://public.courts.in.gov/mycase",
        "api_url": "https://public.courts.in.gov/mycase/api",
        "type": "centralized",
        "notes": "Free public access. Covers all IN courts."
    },
    "WI": {
        "name": "Wisconsin CCAP/WCCA",
        "search_url": "https://wcca.wicourts.gov/advanced.html",
        "api_url": "https://wcca.wicourts.gov/jsonPost/advancedCaseSearch",
        "type": "centralized",
        "notes": "Free public access. Covers all WI courts."
    },
    "MN": {
        "name": "Minnesota Public Access",
        "search_url": "https://publicaccess.courts.state.mn.us/",
        "api_url": "https://publicaccess.courts.state.mn.us/",
        "type": "centralized",
        "notes": "Free public access. Covers most MN courts."
    },
    "IL": {
        "name": "Illinois (County-Based)",
        "type": "county_based",
        "counties": {
            "Cook": {"search_url": "https://casesearch.cookcountyclerkofcourt.org/", "notes": "Cook County Clerk"},
            "DuPage": {"search_url": "https://www.dupageco.org/Courts/", "notes": "DuPage County"},
            "Lake": {"search_url": "https://www.lakecountyil.gov/2988/Court-Records", "notes": "Lake County"},
            "Will": {"search_url": "https://www.willcountyclerk.com/", "notes": "Will County"},
            "Kane": {"search_url": "https://www.kanecountyil.gov/Pages/Court-Records.aspx", "notes": "Kane County"},
        },
        "notes": "Illinois does not have a centralized system. Each county has its own portal."
    }
}


class CourtLookupRequest(BaseModel):
    state: str
    county: str
    case_number: str
    requesting_agent: str = "research"  # Who's asking


class CourtLookupResult(BaseModel):
    state: str
    county: str
    case_number: str
    lookup_url: str
    status: str  # found, not_found, manual_check_needed, error
    judgment_data: Optional[dict] = None
    cached: bool = False
    legal_note: str = "Public court record — no FCRA data used"


def _get_cache_key(state: str, county: str, case_number: str) -> str:
    safe = re.sub(r'[^a-zA-Z0-9_-]', '_', f"{state}_{county}_{case_number}")
    return os.path.join(CACHE_DIR, f"{safe}.json")


def _check_cache(state: str, county: str, case_number: str) -> Optional[dict]:
    cache_file = _get_cache_key(state, county, case_number)
    if os.path.exists(cache_file):
        try:
            with open(cache_file, 'r') as f:
                cached = json.load(f)
            # Cache valid for 30 days
            cached_at = cached.get("cached_at", "")
            if cached_at:
                from datetime import timedelta
                cached_dt = datetime.fromisoformat(cached_at.replace("Z", "+00:00"))
                if (datetime.now(timezone.utc) - cached_dt).days < 30:
                    return cached
        except:
            pass
    return None


def _save_cache(state: str, county: str, case_number: str, data: dict):
    cache_file = _get_cache_key(state, county, case_number)
    data["cached_at"] = datetime.now(timezone.utc).isoformat()
    with open(cache_file, 'w') as f:
        json.dump(data, f, indent=2)


async def _lookup_michigan(county: str, case_number: str) -> dict:
    """Attempt to look up a case in Michigan's court system"""
    url = STATE_COURT_SYSTEMS["MI"]["search_url"]
    try:
        async with httpx.AsyncClient(timeout=15, follow_redirects=True, verify=False) as client:
            # Try the search page to verify it's accessible
            resp = await client.get(url)
            if resp.status_code == 200:
                return {
                    "status": "manual_check_needed",
                    "lookup_url": f"{url}?caseNumber={case_number}",
                    "message": f"Michigan court search is accessible. Search manually at: {url}",
                    "court_system": "Michigan Courts - micourt.courts.michigan.gov",
                    "instructions": f"Search for case number '{case_number}' in {county} County"
                }
            else:
                return {"status": "error", "message": f"Court website returned {resp.status_code}"}
    except Exception as e:
        return {"status": "error", "message": f"Could not reach Michigan courts: {str(e)}"}


async def _lookup_indiana(county: str, case_number: str) -> dict:
    """Attempt to look up a case in Indiana's MyCase system"""
    url = STATE_COURT_SYSTEMS["IN"]["search_url"]
    try:
        async with httpx.AsyncClient(timeout=15, follow_redirects=True, verify=False) as client:
            resp = await client.get(url)
            if resp.status_code == 200:
                return {
                    "status": "manual_check_needed",
                    "lookup_url": f"{url}/#/vw/SearchResults/0/0/false?searchText={case_number}",
                    "message": f"Indiana MyCase is accessible. Search manually at the provided URL.",
                    "court_system": "Indiana MyCase - public.courts.in.gov",
                    "instructions": f"Search for case number '{case_number}' in {county} County"
                }
            else:
                return {"status": "error", "message": f"Court website returned {resp.status_code}"}
    except Exception as e:
        return {"status": "error", "message": f"Could not reach Indiana courts: {str(e)}"}


async def _lookup_wisconsin(county: str, case_number: str) -> dict:
    """Attempt to look up a case in Wisconsin's WCCA system"""
    url = "https://wcca.wicourts.gov/advanced.html"
    try:
        async with httpx.AsyncClient(timeout=15, follow_redirects=True, verify=False) as client:
            resp = await client.get(url)
            if resp.status_code == 200:
                return {
                    "status": "manual_check_needed",
                    "lookup_url": f"https://wcca.wicourts.gov/caseDetail.html?caseNo={case_number}",
                    "message": f"Wisconsin WCCA is accessible. Search at the provided URL.",
                    "court_system": "Wisconsin CCAP/WCCA - wcca.wicourts.gov",
                    "instructions": f"Search for case number '{case_number}' in {county} County"
                }
            else:
                return {"status": "error", "message": f"Court website returned {resp.status_code}"}
    except Exception as e:
        return {"status": "error", "message": f"Could not reach Wisconsin courts: {str(e)}"}


async def _lookup_minnesota(county: str, case_number: str) -> dict:
    """Attempt to look up a case in Minnesota's Public Access system"""
    url = "https://publicaccess.courts.state.mn.us/"
    try:
        async with httpx.AsyncClient(timeout=15, follow_redirects=True, verify=False) as client:
            resp = await client.get(url)
            if resp.status_code == 200:
                return {
                    "status": "manual_check_needed",
                    "lookup_url": url,
                    "message": f"Minnesota Public Access is accessible. Search manually.",
                    "court_system": "Minnesota Public Access - publicaccess.courts.state.mn.us",
                    "instructions": f"Search for case number '{case_number}' in {county} County"
                }
            else:
                return {"status": "error", "message": f"Court website returned {resp.status_code}"}
    except Exception as e:
        return {"status": "error", "message": f"Could not reach Minnesota courts: {str(e)}"}


async def _lookup_illinois(county: str, case_number: str) -> dict:
    """Illinois is county-based — provide the right county portal"""
    county_info = STATE_COURT_SYSTEMS["IL"]["counties"].get(county)
    if county_info:
        try:
            async with httpx.AsyncClient(timeout=15, follow_redirects=True, verify=False) as client:
                resp = await client.get(county_info["search_url"])
                status = "manual_check_needed" if resp.status_code == 200 else "error"
        except:
            status = "error"
        return {
            "status": status,
            "lookup_url": county_info["search_url"],
            "message": f"{county} County, IL portal {'is accessible' if status == 'manual_check_needed' else 'could not be reached'}.",
            "court_system": f"{county} County, Illinois",
            "instructions": f"Search for case number '{case_number}' at {county_info['search_url']}"
        }
    else:
        return {
            "status": "manual_check_needed",
            "lookup_url": f"https://www.google.com/search?q={county}+county+illinois+court+case+search",
            "message": f"{county} County IL not in our directory yet. Google search link provided.",
            "court_system": f"{county} County, Illinois (not indexed)",
            "instructions": f"Find {county} County IL court website and search for case '{case_number}'"
        }


@court_tools_router.post("/lookup")
async def court_record_lookup(req: CourtLookupRequest):
    """Look up a court case in public records. Returns structured data + URL for manual verification."""

    # Authorization check
    allowed_agents = {"research", "courtops", "main", "wednesday", "system"}
    if req.requesting_agent not in allowed_agents:
        raise HTTPException(status_code=403, detail=f"Agent '{req.requesting_agent}' not authorized for court lookups")

    # Check cache
    cached = _check_cache(req.state, req.county, req.case_number)
    if cached:
        return {**cached, "cached": True}

    # Route to correct state lookup
    state = req.state.upper()
    lookup_fn = {
        "MI": _lookup_michigan,
        "IN": _lookup_indiana,
        "WI": _lookup_wisconsin,
        "MN": _lookup_minnesota,
        "IL": _lookup_illinois,
    }.get(state)

    if not lookup_fn:
        raise HTTPException(status_code=400, detail=f"State '{state}' not supported")

    result = await lookup_fn(req.county, req.case_number)
    result["state"] = state
    result["county"] = req.county
    result["case_number"] = req.case_number
    result["requested_by"] = req.requesting_agent
    result["looked_up_at"] = datetime.now(timezone.utc).isoformat()
    result["legal_note"] = "Public court record — no FCRA data used"
    result["cached"] = False

    # Cache the result
    _save_cache(state, req.county, req.case_number, result)

    return result


@court_tools_router.get("/systems")
async def list_court_systems():
    """List all known court search systems per state"""
    return {"systems": STATE_COURT_SYSTEMS}


@court_tools_router.get("/systems/{state}")
async def get_state_court_system(state: str):
    """Get court system info for a specific state"""
    state = state.upper()
    if state not in STATE_COURT_SYSTEMS:
        raise HTTPException(status_code=404, detail=f"State '{state}' not found")
    return STATE_COURT_SYSTEMS[state]
