"""PDF Form Fetcher & Filler — Downloads court PDFs and auto-fills form fields with case data."""

import os
import json
import httpx
import subprocess
import logging
import tempfile
import shutil
from datetime import datetime, timezone
from typing import Optional, Dict
from pathlib import Path

logger = logging.getLogger(__name__)

FORMS_CACHE = "/root/clawd/vault-data/forms-library"
PDF_CACHE = os.path.join(FORMS_CACHE, "_pdf_cache")
os.makedirs(PDF_CACHE, exist_ok=True)

# Wisconsin court form URLs (known, verified)
WI_COURT_FORMS = {
    "wage_garnishment": [
        {"form_id": "CV-421", "name": "Earnings Garnishment Notice",
         "url": "https://www.wicourts.gov/forms/CV-421.PDF", "type": "notice"},
        {"form_id": "CV-422", "name": "Earnings Garnishment",
         "url": "https://www.wicourts.gov/forms/CV-422.PDF", "type": "garnishment"},
        {"form_id": "CV-424", "name": "Earnings Garnishment — Debtor's Answer",
         "url": "https://www.wicourts.gov/forms/CV-424.PDF", "type": "answer"},
        {"form_id": "GF-106", "name": "Earnings Garnishment Order to Garnishee / Release",
         "url": "https://www.wicourts.gov/forms/GF-106.PDF", "type": "order"},
    ],
    "bank_levy": [
        {"form_id": "CV-425", "name": "Non-Earnings Garnishment Notice",
         "url": "https://www.wicourts.gov/forms/CV-425.PDF", "type": "notice"},
        {"form_id": "CV-426", "name": "Non-Earnings Garnishment",
         "url": "https://www.wicourts.gov/forms/CV-426.PDF", "type": "garnishment"},
    ],
    "writ_of_execution": [
        {"form_id": "CV-401", "name": "Writ of Execution",
         "url": "https://www.wicourts.gov/forms/CV-401.PDF", "type": "writ"},
    ],
    "debtor_examination": [
        {"form_id": "CUSTOM-MOTION", "name": "Motion for Supplementary Examination (custom draft)",
         "url": "", "type": "motion", "note": "No standard form — DocForge generates this document"},
    ],
    "judgment_renewal": [
        {"form_id": "CV-406", "name": "Renewal of Judgment",
         "url": "https://www.wicourts.gov/forms/CV-406.PDF", "type": "petition"},
    ],
}

MI_COURT_FORMS = {
    "wage_garnishment": [
        {"form_id": "MC-12", "name": "Request and Writ of Garnishment (Periodic)",
         "url": "https://www.courts.michigan.gov/siteassets/forms/scao/mc12.pdf", "type": "writ"},
        {"form_id": "MC-13", "name": "Garnishee Disclosure",
         "url": "https://www.courts.michigan.gov/siteassets/forms/scao/mc13.pdf", "type": "disclosure"},
        {"form_id": "MC-14", "name": "Objection to Garnishment / Claim of Exemption",
         "url": "https://www.courts.michigan.gov/siteassets/forms/scao/mc14.pdf", "type": "exemption"},
    ],
    "bank_levy": [
        {"form_id": "MC-12", "name": "Request and Writ of Garnishment (Non-Periodic)",
         "url": "https://www.courts.michigan.gov/siteassets/forms/scao/mc12.pdf", "type": "writ"},
    ],
    "writ_of_execution": [
        {"form_id": "MC-09", "name": "Writ of Execution",
         "url": "https://www.courts.michigan.gov/siteassets/forms/scao/mc09.pdf", "type": "writ"},
    ],
    "debtor_examination": [
        {"form_id": "MC-30", "name": "Order for Discovery Subpoena",
         "url": "https://www.courts.michigan.gov/siteassets/forms/scao/mc30.pdf", "type": "order"},
    ],
}

IN_COURT_FORMS = {
    "wage_garnishment": [
        {"form_id": "IN-GARN", "name": "Proceedings Supplemental and Garnishment Order",
         "url": "https://www.in.gov/courts/files/form-garnishment-order.pdf", "type": "order"},
    ],
    "writ_of_execution": [
        {"form_id": "IN-EXEC", "name": "Praecipe for Writ of Execution",
         "url": "https://www.in.gov/courts/files/form-writ-execution.pdf", "type": "writ"},
    ],
}

MN_COURT_FORMS = {
    "wage_garnishment": [
        {"form_id": "GAR101", "name": "Garnishment Summons — Earnings",
         "url": "https://www.mncourts.gov/GetForms.aspx?c=15&f=304", "type": "summons"},
        {"form_id": "GAR102", "name": "Garnishment Disclosure — Earnings",
         "url": "https://www.mncourts.gov/GetForms.aspx?c=15&f=305", "type": "disclosure"},
    ],
}

IL_COURT_FORMS = {
    "wage_garnishment": [
        {"form_id": "IL-GARN", "name": "Wage Deduction Summons",
         "url": "https://www.illinoiscourts.gov/documents-and-forms/approved-forms/", "type": "summons",
         "note": "IL forms vary by county — check county clerk website"},
    ],
}

STATE_FORM_REGISTRY = {
    "WI": WI_COURT_FORMS,
    "MI": MI_COURT_FORMS,
    "IN": IN_COURT_FORMS,
    "MN": MN_COURT_FORMS,
    "IL": IL_COURT_FORMS,
}


async def download_pdf(url: str, state: str, form_id: str) -> Optional[str]:
    """Download a PDF from a court website and cache it locally"""
    cache_path = os.path.join(PDF_CACHE, state, f"{form_id}.pdf")
    os.makedirs(os.path.dirname(cache_path), exist_ok=True)

    # Check if already cached
    if os.path.exists(cache_path) and os.path.getsize(cache_path) > 100:
        return cache_path

    # Use subprocess curl as it handles court site TLS better than Python HTTP libs
    try:
        import subprocess
        result = subprocess.run(
            ["curl", "-sL", "-o", cache_path, "-w", "%{size_download}",
             "-H", "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0",
             "--max-time", "20", url],
            capture_output=True, text=True, timeout=25
        )
        size = int(result.stdout.strip() or "0")
        if size > 100:
            logger.info(f"Downloaded PDF: {form_id} from {state} ({size} bytes)")
            return cache_path
        else:
            # Remove empty file
            if os.path.exists(cache_path):
                os.remove(cache_path)
            logger.warning(f"PDF download empty: {form_id} from {url}")
            return None
    except Exception as e:
        logger.error(f"PDF download error: {url} -> {e}")
        if os.path.exists(cache_path) and os.path.getsize(cache_path) == 0:
            os.remove(cache_path)
        return None


def get_pdf_form_fields(pdf_path: str) -> list:
    """Extract form field names from a PDF using pdftk"""
    try:
        result = subprocess.run(
            ["pdftk", pdf_path, "dump_data_fields"],
            capture_output=True, text=True, timeout=10
        )
        fields = []
        current_field = {}
        for line in result.stdout.split('\n'):
            if line.startswith('---'):
                if current_field:
                    fields.append(current_field)
                current_field = {}
            elif ': ' in line:
                key, val = line.split(': ', 1)
                current_field[key.strip()] = val.strip()
        if current_field:
            fields.append(current_field)
        return [f for f in fields if f.get('FieldName')]
    except Exception as e:
        logger.error(f"Failed to read PDF fields: {e}")
        return []


def fill_pdf_form(pdf_path: str, field_data: Dict[str, str], output_path: str) -> bool:
    """Fill a PDF form using pdftk"""
    try:
        # Create FDF data file
        fdf_content = "%FDF-1.2\n1 0 obj\n<< /FDF << /Fields [\n"
        for field_name, value in field_data.items():
            escaped = value.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
            fdf_content += f"<< /T ({field_name}) /V ({escaped}) >>\n"
        fdf_content += "] >> >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF"

        with tempfile.NamedTemporaryFile(mode='w', suffix='.fdf', delete=False) as fdf_file:
            fdf_file.write(fdf_content)
            fdf_path = fdf_file.name

        result = subprocess.run(
            ["pdftk", pdf_path, "fill_form", fdf_path, "output", output_path, "flatten"],
            capture_output=True, text=True, timeout=15
        )
        os.unlink(fdf_path)

        if result.returncode == 0 and os.path.exists(output_path):
            logger.info(f"Filled PDF: {output_path}")
            return True
        else:
            logger.error(f"pdftk fill failed: {result.stderr}")
            return False
    except Exception as e:
        logger.error(f"PDF fill error: {e}")
        return False


# Standard field mapping: case data keys -> common PDF field names
FIELD_MAPPINGS = {
    "debtor_name": ["Defendant", "Debtor", "DefendantName", "Judgment Debtor", "debtor_name"],
    "creditor_name": ["Plaintiff", "Creditor", "PlaintiffName", "Judgment Creditor", "plaintiff_name"],
    "case_number": ["CaseNo", "Case Number", "CaseNumber", "case_no", "Court Case Number"],
    "court_name": ["Court", "CourtName", "court_name", "Court Name"],
    "county": ["County", "county", "CountyName"],
    "judgment_amount": ["JudgmentAmount", "Judgment Amount", "Amount", "judgment_amount"],
    "judgment_date": ["JudgmentDate", "Judgment Date", "Date of Judgment", "judgment_date"],
    "employer_name": ["Garnishee", "Employer", "GarnisheeName", "employer_name"],
    "employer_address": ["GarnisheeAddress", "Employer Address", "employer_address"],
    "debtor_address": ["DefendantAddress", "Debtor Address", "debtor_address"],
    "filing_date": ["FilingDate", "Date Filed", "Date"],
    "attorney_name": ["Attorney", "AttorneyName", "Authorized Agent"],
}


def map_case_data_to_form_fields(case_data: dict, pdf_fields: list) -> dict:
    """Map case data to PDF form field names using the mapping table"""
    field_data = {}
    pdf_field_names = [f.get("FieldName", "") for f in pdf_fields]

    for data_key, possible_names in FIELD_MAPPINGS.items():
        if data_key in case_data and case_data[data_key]:
            for pdf_name in possible_names:
                if pdf_name in pdf_field_names:
                    field_data[pdf_name] = str(case_data[data_key])
                    break

    # Also set GLRS as the creditor/plaintiff if not already set
    if "creditor_name" not in case_data:
        for name in FIELD_MAPPINGS["creditor_name"]:
            if name in pdf_field_names:
                field_data[name] = "Great Lakes Recovery Services"
                break

    return field_data


def get_court_forms_for_method(state: str, method_id: str) -> list:
    """Get the known court form URLs for a state + method"""
    state_forms = STATE_FORM_REGISTRY.get(state, {})
    return state_forms.get(method_id, [])
