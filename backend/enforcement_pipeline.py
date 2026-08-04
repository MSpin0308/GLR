"""Enforcement Document Pipeline — Fetches court forms, fills them, generates supplementary docs.
This is the core engine that turns a case + enforcement method into a ready-to-file document package."""

import os
import json
import asyncio
import httpx
import logging
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from enforcement_registry import get_method, get_required_documents, get_available_methods_for_state, get_methods_by_category, ENFORCEMENT_CATEGORIES
from pdf_engine import get_court_forms_for_method, download_pdf, get_pdf_form_fields, fill_pdf_form, map_case_data_to_form_fields

logger = logging.getLogger(__name__)

enforcement_pipeline = APIRouter(prefix="/api/glrs/enforcement")

FORMS_CACHE = "/root/clawd/vault-data/forms-library"
CASES_ROOT = "/root/clawd/vault-data/cases"
CLAWDBOT_WRAPPER = "/root/run_clawdbot.sh"


class EnforcementPackageRequest(BaseModel):
    case_id: str
    method_id: str  # e.g., "wage_garnishment"
    state: str
    county: str = ""
    case_data: dict = {}  # debtor info, employer info, judgment details, etc.


async def _call_agent(message: str, agent: str, timeout: int = 45):
    cmd = [CLAWDBOT_WRAPPER, "agent", "--message", message, "--agent", agent, "--thinking", "off", "--json"]
    try:
        process = await asyncio.create_subprocess_exec(
            *cmd, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE,
            env={**os.environ, "NO_COLOR": "1"})
        stdout, _ = await asyncio.wait_for(process.communicate(), timeout=timeout)
        text = stdout.decode('utf-8', errors='ignore').strip()
        start = text.find('{')
        end = text.rfind('}') + 1
        if start >= 0:
            result = json.loads(text[start:end])
            payloads = result.get("payloads", [])
            if payloads:
                return "\n".join(p.get("text", "") for p in payloads if p.get("text"))
        return text if not text.startswith('{') else ""
    except Exception:
        return ""


async def _fetch_court_form_urls(state: str, county: str, method_id: str):
    """Use CourtOps to find the official court form URLs"""
    cache_dir = os.path.join(FORMS_CACHE, state, county, method_id)
    cache_file = os.path.join(cache_dir, "index.json")

    # Check cache first
    if os.path.exists(cache_file):
        with open(cache_file, 'r') as f:
            cached = json.load(f)
        age_days = (datetime.now(timezone.utc) - datetime.fromisoformat(
            cached.get("cached_at", "2020-01-01T00:00:00+00:00").replace("Z", "+00:00")
        )).days
        if age_days < 90:
            return {"cached": True, **cached}

    # Cache miss — ask CourtOps
    method = get_method(method_id)
    method_name = method["name"] if method else method_id

    prompt = f"""Find ALL official court forms required for '{method_name}' in {county} County, {state}.

Search the official state court website and county court website.
For each form found, provide:
- form_name
- form_number (if any)
- source_url (direct link to PDF or form page)
- source_type: "official" or "secondary"
- purpose: what this form is for
- filing_location: where to file this form

Also list the requirements checklist:
- What information must be filled in
- Filing fees (if known)
- Service requirements
- Timing/deadline rules

Output as JSON."""

    result = await _call_agent(prompt, "courtops", timeout=45)

    # Cache result
    os.makedirs(cache_dir, exist_ok=True)
    cache_data = {
        "state": state, "county": county, "method": method_id,
        "method_name": method_name, "forms_data": result,
        "cached_at": datetime.now(timezone.utc).isoformat()
    }
    with open(cache_file, 'w') as f:
        json.dump(cache_data, f, indent=2)

    return {"cached": False, **cache_data}


async def _generate_supplementary_doc(doc_type: str, case_data: dict, state: str, county: str, method_name: str):
    """Use DocForge to generate a supplementary document — clean, professional output"""
    fields = "\n".join(f"- {k}: {v}" for k, v in case_data.items() if v)

    STATE_FULL = {"WI": "Wisconsin", "MI": "Michigan", "IN": "Indiana", "IL": "Illinois", "MN": "Minnesota"}.get(state, state)

    # State-specific proof of service methods
    SERVICE_METHODS = {
        "WI": "Personal service, substituted service, or certified mail with return receipt (Wis. Stat. § 801.11)",
        "MI": "Personal service or registered mail (MCR 2.105)",
        "IN": "Personal service, service by mail, or service on agent (Ind. Trial Rule 4.1)",
        "IL": "Personal service or abode service (735 ILCS 5/2-203). Wage deduction requires mail notice to debtor before filing.",
        "MN": "Personal service or first class mail (Minn. R. Civ. P. 4.03). Garnishment requires simultaneous service on debtor.",
    }
    service_method = SERVICE_METHODS.get(state, "Personal service or certified mail")

    if doc_type == "cover_letter":
        prompt = f"""Write a professional cover letter for filing a {method_name} in {county} County, {STATE_FULL}.

Case Information:
{fields}

Instructions:
- Address it to the Clerk of Court, {county} County Circuit Court, {STATE_FULL}
- Reference the case number and parties
- List the enclosed documents
- Request filing and issuance
- Include a signature block for "Great Lakes Recovery Services" as creditor's representative
- Do NOT include any notes, commentary, instructions, or metadata
- Do NOT include "DRAFT" labels or "Key Features" sections
- Output ONLY the letter text, ready to print and sign"""

    elif doc_type == "proof_of_service":
        prompt = f"""Write a Proof of Service / Affidavit of Service document for {method_name} in {county} County, {STATE_FULL}.

Case Information:
{fields}

Service Method for {STATE_FULL}: {service_method}

Instructions:
- Include the case caption ({STATE_FULL} format)
- Include blank fields for: date served, time served, person served, address served
- Include checkboxes for service method: [ ] Personal Service, [ ] Certified Mail (Return Receipt #___), [ ] Substituted Service
- Include the server's affidavit/declaration under penalty of perjury
- Include signature and notary lines
- Do NOT include any notes, commentary, or instructions
- Output ONLY the document text, ready to print"""

    elif doc_type == "motion_for_examination":
        prompt = f"""Write a Motion for Order to Appear for Supplementary Examination in {county} County, {STATE_FULL}.

Case Information:
{fields}

Instructions:
- Use {STATE_FULL} pleading format with proper case caption
- Cite the applicable statute (WI: § 816.03, MI: MCR 2.621, IN: IC 34-25-3, IL: 735 ILCS 5/2-1402, MN: § 550.011)
- State that judgment creditor requests the court order the judgment debtor to appear for examination
- Include a proposed Order to Appear with date/time blanks
- Include signature block for movant
- Do NOT include any notes, commentary, or "DRAFT" labels
- Output ONLY the motion text, ready to file"""

    elif doc_type == "proposed_order_to_appear":
        prompt = f"""Write a Proposed Order for Debtor to Appear for Supplementary Examination in {county} County, {STATE_FULL}.

Case Information:
{fields}

Instructions:
- Use {STATE_FULL} court order format
- Order the judgment debtor to appear at [DATE] at [TIME] at the {county} County Courthouse
- Include warning that failure to appear may result in contempt and bench warrant
- Include signature line for the Judge
- Do NOT include any notes or commentary
- Output ONLY the order text"""

    else:
        prompt = f"""Write a professional {doc_type.replace('_', ' ')} document for {method_name} in {county} County, {STATE_FULL}.

Case Information:
{fields}

Instructions:
- Use {STATE_FULL} legal document format
- Include all required statutory citations for {STATE_FULL}
- Leave blank lines for dates, signatures, and any unknown information
- Do NOT include any notes, commentary, instructions, or "DRAFT" labels
- Output ONLY the document text, ready to use"""

    content = await _call_agent(prompt, "docforge", timeout=45)

    # Post-process: strip any AI commentary that slipped through
    if content:
        import re
        # Remove common AI artifacts
        patterns = [
            r'\*\*DRAFT.*?\*\*\s*', r'\*\*Key Features:?\*\*[\s\S]*?(?=\n\n[A-Z]|\Z)',
            r'\*\*Missing (?:Fields|Information):?\*\*[\s\S]*?(?=\n\n[A-Z]|\Z)',
            r'\*\*Note:?\*\*[\s\S]*?(?=\n\n[A-Z]|\Z)', r'Would you like.*?\?',
            r'Here is the properly formatted.*?:\n+---\n+', r'\*\*Statutory Compliance:?\*\*[\s\S]*?(?=\n\n[A-Z]|\Z)',
            r'---\s*$', r'^\s*---\s*\n',
        ]
        for p in patterns:
            content = re.sub(p, '', content, flags=re.MULTILINE)
        content = content.strip()

    return content


# ============================================================
# API ENDPOINTS
# ============================================================

@enforcement_pipeline.get("/methods")
async def list_enforcement_methods(state: Optional[str] = None):
    """List all enforcement methods, optionally filtered by state availability"""
    if state:
        methods = get_available_methods_for_state(state.upper())
    else:
        methods = get_methods_by_category()
    return {"methods": methods, "categories": ENFORCEMENT_CATEGORIES}


@enforcement_pipeline.get("/methods/{method_id}")
async def get_enforcement_method(method_id: str):
    """Get details for a specific enforcement method"""
    method = get_method(method_id)
    if not method:
        raise HTTPException(status_code=404, detail=f"Method '{method_id}' not found")
    return method


@enforcement_pipeline.get("/methods/{method_id}/documents")
async def get_required_documents_for_method(method_id: str, state: str):
    """Get list of required documents for a specific method + state"""
    docs = get_required_documents(method_id, state.upper())
    method = get_method(method_id)
    return {
        "method": method_id,
        "method_name": method["name"] if method else method_id,
        "state": state.upper(),
        "documents_required": docs,
        "total": len(docs)
    }


@enforcement_pipeline.post("/download-forms")
async def download_court_forms_only(request: Request):
    """Fast endpoint — downloads and fills court forms only (no agent calls)."""
    try:
        body = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON body")

    req = EnforcementPackageRequest(
        case_id=body.get("case_id", ""),
        method_id=body.get("method_id", ""),
        state=body.get("state", ""),
        county=body.get("county", ""),
        case_data=body.get("case_data") or {},
    )

    method = get_method(req.method_id)
    if not method:
        raise HTTPException(status_code=404, detail=f"Method '{req.method_id}' not found")

    state = req.state.upper()
    forms = []
    known_forms = get_court_forms_for_method(state, req.method_id)

    if known_forms:
        for form_info in known_forms:
            form_doc = {
                "form_id": form_info["form_id"],
                "form_name": form_info["name"],
                "source_url": form_info["url"],
                "status": "pending",
            }
            pdf_path = await download_pdf(form_info["url"], state, form_info["form_id"])
            if pdf_path:
                form_doc["status"] = "downloaded"
                form_doc["pdf_path"] = pdf_path
                form_doc["pdf_cached"] = True
                # Try to auto-fill
                fields = get_pdf_form_fields(pdf_path)
                if fields:
                    field_data = map_case_data_to_form_fields(req.case_data, fields)
                    if field_data:
                        filled_dir = os.path.join(CASES_ROOT, f"CASE-{req.case_id}", "05_enforcement", "filled_forms")
                        os.makedirs(filled_dir, exist_ok=True)
                        filled_path = os.path.join(filled_dir, f"{form_info['form_id']}_filled.pdf")
                        success = fill_pdf_form(pdf_path, field_data, filled_path)
                        if success:
                            form_doc["status"] = "filled"
                            form_doc["filled_pdf"] = filled_path
                            form_doc["fields_filled"] = len(field_data)
                        else:
                            form_doc["note"] = "Downloaded but auto-fill failed. Fill manually."
                    else:
                        form_doc["note"] = "Downloaded. No matching fields for auto-fill."
                else:
                    form_doc["note"] = "Not a fillable PDF. Print and hand-fill."
            else:
                form_doc["status"] = "download_failed"
                form_doc["note"] = f"Could not download. Get it from: {form_info['url']}"

            forms.append(form_doc)
    else:
        forms.append({"status": "no_forms_registered",
                      "note": f"No court forms registered for {req.method_id} in {state}. Check the court website."})

    return {
        "method": req.method_id,
        "state": state,
        "forms": forms,
        "total": len(forms),
        "downloaded": sum(1 for f in forms if f["status"] in ("downloaded", "filled")),
        "filled": sum(1 for f in forms if f["status"] == "filled"),
    }



@enforcement_pipeline.post("/generate-package")
async def generate_enforcement_package(request: Request):
    """Generate the full document package for an enforcement action.
    This is the main pipeline: court forms + supplementary docs + case data fill."""
    # Parse request body manually to handle edge cases
    try:
        body = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON body")

    logger.info(f"generate-package received: {list(body.keys()) if isinstance(body, dict) else type(body)}")

    req = EnforcementPackageRequest(
        case_id=body.get("case_id", ""),
        method_id=body.get("method_id", ""),
        state=body.get("state", ""),
        county=body.get("county", ""),
        case_data=body.get("case_data") or {},
    )

    if not req.method_id:
        raise HTTPException(status_code=400, detail=f"method_id is required. Received keys: {list(body.keys())}")

    method = get_method(req.method_id)
    if not method:
        raise HTTPException(status_code=404, detail=f"Method '{req.method_id}' not found")

    state = req.state.upper()
    package = {
        "case_id": req.case_id,
        "method": req.method_id,
        "method_name": method["name"],
        "state": state,
        "county": req.county,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "documents": [],
        "status": "generating"
    }

    # Step 1: Fetch and fill court forms
    if method["requires_court_forms"]:
        known_forms = get_court_forms_for_method(state, req.method_id)

        if known_forms:
            for form_info in known_forms:
                form_doc = {
                    "type": "court_form",
                    "form_id": form_info["form_id"],
                    "form_name": form_info["name"],
                    "source": "court_website",
                    "source_url": form_info["url"],
                    "status": "pending"
                }

                # Download the PDF
                pdf_path = await download_pdf(form_info["url"], state, form_info["form_id"])
                if pdf_path:
                    form_doc["pdf_cached"] = True
                    form_doc["pdf_path"] = pdf_path

                    # Try to fill the form
                    fields = get_pdf_form_fields(pdf_path)
                    if fields:
                        field_data = map_case_data_to_form_fields(req.case_data, fields)
                        if field_data:
                            filled_dir = os.path.join(CASES_ROOT, f"CASE-{req.case_id}", "05_enforcement", "filled_forms")
                            os.makedirs(filled_dir, exist_ok=True)
                            filled_path = os.path.join(filled_dir, f"{form_info['form_id']}_filled.pdf")
                            success = fill_pdf_form(pdf_path, field_data, filled_path)
                            if success:
                                form_doc["filled_pdf"] = filled_path
                                form_doc["fields_filled"] = len(field_data)
                                form_doc["status"] = "filled"
                            else:
                                form_doc["status"] = "downloaded_unfilled"
                                form_doc["note"] = "PDF downloaded but auto-fill failed. Manual fill needed."
                        else:
                            form_doc["status"] = "downloaded_unfilled"
                            form_doc["note"] = "No matching form fields found. Manual fill needed."
                    else:
                        form_doc["status"] = "downloaded_no_fields"
                        form_doc["note"] = "PDF is not a fillable form. May need to print and hand-fill."
                else:
                    form_doc["status"] = "fetch_failed"
                    form_doc["note"] = f"Could not download from {form_info['url']}. Download manually."

                package["documents"].append(form_doc)
        else:
            # No known forms — ask CourtOps to find them
            forms_result = await _fetch_court_form_urls(state, req.county, req.method_id)
            package["documents"].append({
                "type": "court_forms_lookup",
                "source": "courtops",
                "cached": forms_result.get("cached", False),
                "data": forms_result.get("forms_data", ""),
                "status": "urls_found",
                "note": "Court forms found by CourtOps — URLs provided for manual download"
            })

    # Step 2: Generate supplementary documents
    for doc_type in method.get("supplementary_docs", []):
        doc_content = await _generate_supplementary_doc(
            doc_type, req.case_data, state, req.county, method["name"]
        )
        package["documents"].append({
            "type": doc_type,
            "source": "docforge",
            "content": doc_content[:3000],
            "status": "draft"
        })

    # Step 3: Save package to case folder
    case_dir = os.path.join(CASES_ROOT, f"CASE-{req.case_id}", "05_enforcement", "packages")
    os.makedirs(case_dir, exist_ok=True)
    date_str = datetime.now().strftime('%Y%m%d_%H%M%S')
    package_file = os.path.join(case_dir, f"{req.method_id}_{date_str}.json")
    with open(package_file, 'w') as f:
        json.dump(package, f, indent=2)

    package["status"] = "complete"
    package["package_file"] = package_file
    package["total_documents"] = len(package["documents"])

    # Step 4: Log cost
    cost_file = os.path.expanduser("~/.clawdbot/case_costs.json")
    costs = []
    if os.path.exists(cost_file):
        with open(cost_file, 'r') as f:
            costs = json.load(f)
    costs.append({
        "case_id": req.case_id,
        "cost_type": "ai_drafting",
        "amount": 2.00 + (1.00 * len(method.get("supplementary_docs", []))),
        "recoverable": True,
        "vendor": "internal_ai",
        "description": f"Enforcement package: {method['name']} ({len(package['documents'])} docs)",
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    with open(cost_file, 'w') as f:
        json.dump(costs[-1000:], f, indent=2)

    # Step 5: Save documents to MongoDB for persistence
    try:
        from doc_storage_api import _get_db
        db = _get_db()
        if db is not None:
            for doc in package["documents"]:
                await db.enforcement_documents.insert_one({
                    "case_id": req.case_id,
                    "method_id": req.method_id,
                    "doc_type": doc.get("type", "unknown"),
                    "title": doc.get("form_name") or doc.get("type", "").replace("_", " ").title(),
                    "content": doc.get("content", "")[:5000],
                    "file_path": doc.get("filled_pdf") or doc.get("pdf_path") or "",
                    "source_url": doc.get("source_url", ""),
                    "form_id": doc.get("form_id", ""),
                    "source": "enforcement_pipeline",
                    "status": doc.get("status", "draft"),
                    "fields_filled": doc.get("fields_filled", 0),
                    "note": doc.get("note", ""),
                    "created_at": datetime.now(timezone.utc).isoformat(),
                })
            # Also save cost to MongoDB
            await db.enforcement_costs.insert_one({
                "case_id": req.case_id,
                "method_id": req.method_id,
                "cost_type": "ai_drafting",
                "vendor": "internal_ai",
                "description": f"Enforcement package: {method['name']} ({len(package['documents'])} docs)",
                "amount": 2.00 + (1.00 * len(method.get("supplementary_docs", []))),
                "billable_to_client": True,
                "recoverable": True,
                "created_at": datetime.now(timezone.utc).isoformat(),
            })
            # Audit log entry for document generation
            await db.audit_log.insert_one({
                "entity_type": "enforcement",
                "entity_id": req.case_id,
                "action": "documents_generated",
                "details": {
                    "method": req.method_id,
                    "method_name": method["name"],
                    "state": req.state,
                    "documents_count": len(package["documents"]),
                    "cost": 2.00 + (1.00 * len(method.get("supplementary_docs", []))),
                },
                "created_at": datetime.now(timezone.utc).isoformat(),
            })
    except Exception as e:
        logger.warning(f"Failed to save docs/costs to MongoDB: {e}")

    return package


# ============================================================
# County Knowledge Base — Auto-accumulates contacts and info
# ============================================================

COUNTY_KB_FILE = "/root/clawd/vault-data/county-knowledge-base.json"


def _load_county_kb():
    if not os.path.exists(COUNTY_KB_FILE):
        return {}
    with open(COUNTY_KB_FILE, 'r') as f:
        return json.load(f)


def _save_county_kb(kb):
    os.makedirs(os.path.dirname(COUNTY_KB_FILE), exist_ok=True)
    with open(COUNTY_KB_FILE, 'w') as f:
        json.dump(kb, f, indent=2)


@enforcement_pipeline.get("/county-info/{state}/{county}")
async def get_county_info(state: str, county: str):
    """Get accumulated knowledge for a county"""
    kb = _load_county_kb()
    key = f"{state.upper()}_{county}"
    info = kb.get(key, {})
    if not info:
        # Auto-populate by asking Research agent
        prompt = f"""Find the following public information for {county} County, {state}:
1. Clerk of Court name and phone number
2. Sheriff's department phone and fax
3. Court address (main courthouse)
4. Filing hours
5. E-filing URL (if available)
6. Process server notes

Output as JSON with keys: clerk_phone, clerk_name, sheriff_phone, sheriff_fax,
court_address, filing_hours, efiling_url, process_server_notes."""

        result = await _call_agent(prompt, "research", timeout=30)
        info = {
            "state": state.upper(), "county": county,
            "data": result, "source": "research_agent",
            "fetched_at": datetime.now(timezone.utc).isoformat(),
            "verified": False
        }
        kb[key] = info
        _save_county_kb(kb)

    return info


@enforcement_pipeline.post("/county-info/{state}/{county}")
async def update_county_info(state: str, county: str, updates: dict):
    """Manually update or verify county knowledge"""
    kb = _load_county_kb()
    key = f"{state.upper()}_{county}"
    existing = kb.get(key, {"state": state.upper(), "county": county})
    existing.update(updates)
    existing["updated_at"] = datetime.now(timezone.utc).isoformat()
    kb[key] = existing
    _save_county_kb(kb)
    return {"ok": True, "county": key}


@enforcement_pipeline.get("/deadline-tracker/{case_id}")
async def get_enforcement_deadlines(case_id: str):
    """Get enforcement action deadlines for a case"""
    case_dir = os.path.join(CASES_ROOT, f"CASE-{case_id}", "05_enforcement", "packages")
    deadlines = []

    if os.path.exists(case_dir):
        for f in os.listdir(case_dir):
            if f.endswith('.json'):
                with open(os.path.join(case_dir, f), 'r') as fh:
                    pkg = json.load(fh)
                method = get_method(pkg.get("method", ""))
                if method:
                    state_info = method.get("states", {}).get(pkg.get("state", ""), {})
                    if state_info.get("renewal_required"):
                        deadlines.append({
                            "case_id": case_id,
                            "method": pkg.get("method"),
                            "method_name": pkg.get("method_name"),
                            "type": "renewal",
                            "interval_days": state_info.get("renewal_period_days"),
                            "generated_at": pkg.get("generated_at"),
                            "note": f"Must re-file every {state_info.get('renewal_period_days')} days"
                        })

    return {"case_id": case_id, "deadlines": deadlines}


# ============================================================
# Form Upload + Auto-Fill Cache
# ============================================================

from fastapi import UploadFile, File

BLANK_FORMS_DIR = "/root/clawd/vault-data/forms-library/_blank_forms"
os.makedirs(BLANK_FORMS_DIR, exist_ok=True)


@enforcement_pipeline.post("/forms/upload-blank")
async def upload_blank_form(state: str, method_id: str, form_id: str, file: UploadFile = File(...)):
    """Upload a blank court form PDF. The system stores it and auto-fills for all future cases."""
    form_dir = os.path.join(BLANK_FORMS_DIR, state.upper(), method_id)
    os.makedirs(form_dir, exist_ok=True)

    file_path = os.path.join(form_dir, f"{form_id}.pdf")
    content = await file.read()
    with open(file_path, 'wb') as f:
        f.write(content)

    # Analyze form fields
    from pdf_engine import get_pdf_form_fields
    fields = get_pdf_form_fields(file_path)
    field_names = [f.get("FieldName", "") for f in fields]

    # Save metadata
    meta = {
        "state": state.upper(), "method_id": method_id, "form_id": form_id,
        "file_name": file.filename, "file_size": len(content),
        "fillable": len(fields) > 0, "field_count": len(fields),
        "field_names": field_names,
        "uploaded_at": datetime.now(timezone.utc).isoformat()
    }
    with open(os.path.join(form_dir, f"{form_id}_meta.json"), 'w') as f:
        json.dump(meta, f, indent=2)

    return {
        "ok": True,
        "message": f"Form {form_id} uploaded for {state}/{method_id}",
        "fillable": len(fields) > 0,
        "fields_found": len(fields),
        "field_names": field_names[:20],
        "note": "This form will be auto-filled for all future cases in this state."
    }


@enforcement_pipeline.get("/forms/available")
async def list_available_forms():
    """List all blank forms that have been uploaded and are ready for auto-fill"""
    forms = []
    if os.path.exists(BLANK_FORMS_DIR):
        for state in os.listdir(BLANK_FORMS_DIR):
            state_dir = os.path.join(BLANK_FORMS_DIR, state)
            if os.path.isdir(state_dir):
                for method in os.listdir(state_dir):
                    method_dir = os.path.join(state_dir, method)
                    if os.path.isdir(method_dir):
                        for f in os.listdir(method_dir):
                            if f.endswith('_meta.json'):
                                with open(os.path.join(method_dir, f)) as fh:
                                    meta = json.load(fh)
                                    forms.append(meta)
    return {"forms": forms, "total": len(forms)}


@enforcement_pipeline.get("/forms/needed")
async def list_forms_needed():
    """List all court forms that are defined but not yet uploaded"""
    from pdf_engine import STATE_FORM_REGISTRY
    needed = []
    for state, methods in STATE_FORM_REGISTRY.items():
        for method_id, form_list in methods.items():
            for form in form_list:
                form_path = os.path.join(BLANK_FORMS_DIR, state, method_id, f"{form['form_id']}.pdf")
                if not os.path.exists(form_path):
                    needed.append({
                        "state": state, "method_id": method_id,
                        "form_id": form["form_id"], "form_name": form["name"],
                        "download_url": form["url"],
                        "note": form.get("note", "Download from court website and upload here")
                    })
    return {"needed": needed, "total": len(needed)}
