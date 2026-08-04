"""GLRS Test Data Seeder v2 — Uses correct column names from actual schema"""

import httpx
import json
import uuid
from datetime import datetime, timedelta, timezone

SUPABASE_URL = "https://kerfusnospodehqeswla.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtlcmZ1c25vc3BvZGVocWVzd2xhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEwNzE5OTAsImV4cCI6MjA3NjY0Nzk5MH0.pG77nbkG3Rbgk3k3TFOVMR-wwtTn4jchuiRJt2pF9cc"
ADMIN_EMAIL = "myport0308@gmail.com"
ADMIN_PASSWORD = "MyRetire0308"
ADMIN_USER_ID = "f3f89186-860f-48c1-8a91-998a3b7c2507"

def get_token():
    r = httpx.post(f"{SUPABASE_URL}/auth/v1/token?grant_type=password",
                   headers={"apikey": SUPABASE_KEY, "Content-Type": "application/json"},
                   json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    return r.json()["access_token"]

def api(method, table, data=None, params="", token=None):
    headers = {"apikey": SUPABASE_KEY, "Authorization": f"Bearer {token}",
               "Content-Type": "application/json", "Prefer": "return=representation"}
    url = f"{SUPABASE_URL}/rest/v1/{table}{params}"
    if method == "POST":
        return httpx.post(url, headers=headers, json=data, timeout=15)
    elif method == "DELETE":
        return httpx.delete(url, headers=headers, timeout=15)
    elif method == "GET":
        return httpx.get(url, headers=headers, timeout=15)

def main():
    token = get_token()
    now = datetime.now(timezone.utc)
    print("Authenticated")

    # ========== STEP 1: CREATE ORGANIZATIONS ==========
    print("\n=== ORGANIZATIONS ===")
    orgs = [
        {"name": "Johnson Property Management", "is_individual": False,
         "contact_email": "sarah@johnsonpm.com", "contact_phone": "313-555-0101",
         "address_line1": "456 Main St", "city": "Detroit", "state": "MI", "zip_code": "48201",
         "account_status": "active", "industry_type": "property_management", "source_type": "website"},
        {"name": "Midwest Auto Lending", "is_individual": False,
         "contact_email": "mark@midwestauto.com", "contact_phone": "414-555-0202",
         "address_line1": "789 Commerce Dr", "city": "Milwaukee", "state": "WI", "zip_code": "53202",
         "account_status": "active", "industry_type": "auto_lending", "source_type": "referral"},
        {"name": "Patricia Williams", "is_individual": True,
         "contact_email": "pwilliams@email.com", "contact_phone": "317-555-0303",
         "address_line1": "123 Oak Lane", "city": "Indianapolis", "state": "IN", "zip_code": "46201",
         "account_status": "active", "source_type": "website"},
    ]
    org_ids = []
    for org in orgs:
        r = api("POST", "organizations", org, token=token)
        if r.status_code in (200, 201):
            oid = r.json()[0]["id"] if isinstance(r.json(), list) else r.json()["id"]
            org_ids.append(oid)
            print(f"  OK: {org['name']} ({oid[:8]})")
        else:
            print(f"  FAIL {org['name']}: {r.status_code} {r.text[:150]}")
            org_ids.append(None)

    # Link admin to first org
    if org_ids[0]:
        api("POST", "organization_members", {"organization_id": org_ids[0], "user_id": ADMIN_USER_ID, "role": "owner"}, token=token)

    # ========== STEP 2: CREATE LEADS ==========
    print("\n=== LEADS ===")
    leads = [
        {"full_name": "David Kim", "email": "dkim@email.com", "phone": "313-555-1001",
         "state": "MI", "county": "Wayne", "judgment_amount": "12500", "debtor_name": "Robert Chen",
         "status": "new", "lead_score": 85,
         "knows_debtor_address": "yes", "knows_debtor_employer": "yes", "debtor_bankruptcy_status": "no"},
        {"full_name": "Maria Garcia", "email": "mgarcia@email.com", "phone": "414-555-1002",
         "state": "WI", "county": "Milwaukee", "judgment_amount": "8200", "debtor_name": "James Wilson",
         "status": "new", "lead_score": 62,
         "knows_debtor_address": "unsure", "knows_debtor_employer": "no", "debtor_bankruptcy_status": "unknown"},
        {"full_name": "Thomas Anderson", "email": "tanderson@email.com", "phone": "312-555-1003",
         "state": "IL", "county": "Cook", "judgment_amount": "45000", "debtor_name": "Michael Brown LLC",
         "status": "qualified", "lead_score": 92,
         "knows_debtor_address": "yes", "knows_debtor_employer": "yes", "debtor_bankruptcy_status": "no"},
        {"full_name": "Jennifer Lee", "email": "jlee@email.com", "phone": "612-555-1004",
         "state": "MN", "county": "Hennepin", "judgment_amount": "3200", "debtor_name": "Steven Davis",
         "status": "contacted", "lead_score": 45,
         "knows_debtor_address": "no", "knows_debtor_employer": "no", "debtor_bankruptcy_status": "no"},
        {"full_name": "Robert Taylor", "email": "rtaylor@email.com", "phone": "219-555-1005",
         "state": "IN", "county": "Lake", "judgment_amount": "800", "debtor_name": "Lisa Martinez",
         "status": "rejected", "lead_score": 15,
         "knows_debtor_address": "yes", "knows_debtor_employer": "no", "debtor_bankruptcy_status": "yes",
         "rejection_reason": "Debtor has active bankruptcy. Amount below $1,000 minimum."},
        {"full_name": "Lakeside Property Group", "email": "legal@lakesidepg.com", "phone": "313-555-1006",
         "state": "MI", "county": "Oakland", "judgment_amount": "125000", "debtor_name": "Multiple Debtors (8 cases)",
         "status": "new", "lead_score": 78, "client_type": "bulk",
         "knows_debtor_address": "yes", "knows_debtor_employer": "unsure", "debtor_bankruptcy_status": "no"},
    ]
    for lead in leads:
        r = api("POST", "leads", lead, token=token)
        print(f"  {'OK' if r.status_code in (200,201) else 'FAIL'}: {lead['full_name']} ({lead['status']}) -> {r.status_code}")

    # ========== STEP 3: CREATE CASES ==========
    print("\n=== CASES ===")
    cases = [
        # Case Review
        {"organization_id": org_ids[0], "creditor_id": ADMIN_USER_ID,
         "debtor_first_name": "Robert", "debtor_last_name": "Chen", "debtor_name": "Robert Chen",
         "judgment_state": "MI", "judgment_county": "Wayne", "court_name": "Wayne County District Court",
         "court_case_number": "2024-SC-44821", "original_judgment_amount": 12500,
         "status": "new", "onboarding_stage": "case_review", "assignment_type": "contingency"},
        # Contract Sent
        {"organization_id": org_ids[0], "creditor_id": ADMIN_USER_ID,
         "debtor_first_name": "James", "debtor_last_name": "Wilson", "debtor_name": "James Wilson",
         "judgment_state": "WI", "judgment_county": "Milwaukee", "court_name": "Milwaukee County Circuit Court",
         "court_case_number": "2024SC007821", "original_judgment_amount": 8200,
         "status": "screening", "onboarding_stage": "contract_sent", "assignment_type": "contingency"},
        # Acknowledgment Sent
        {"organization_id": org_ids[1], "creditor_id": ADMIN_USER_ID,
         "debtor_first_name": "Angela", "debtor_last_name": "Thompson", "debtor_name": "Angela Thompson",
         "judgment_state": "IN", "judgment_county": "Lake", "court_name": "Lake County Superior Court",
         "court_case_number": "45D01-2023-SC-004521", "original_judgment_amount": 6800,
         "status": "qualified", "onboarding_stage": "acknowledgment_sent", "assignment_type": "contingency"},
        # Active - enforcement
        {"organization_id": org_ids[2], "creditor_id": ADMIN_USER_ID,
         "debtor_first_name": "Kevin", "debtor_last_name": "Martinez", "debtor_name": "Kevin Martinez",
         "judgment_state": "MI", "judgment_county": "Oakland", "court_name": "Oakland County Circuit Court",
         "court_case_number": "2023-SC-98765", "original_judgment_amount": 22000,
         "status": "active", "onboarding_stage": "activated", "assignment_type": "contingency",
         "commission_rate_snapshot": 35, "employer_name": "ABC Manufacturing", "employer_phone": "248-555-9999",
         "debtor_address_line1": "1234 Maple Ave", "debtor_city": "Troy", "debtor_state": "MI", "debtor_zip_code": "48084"},
        # Active - collecting
        {"organization_id": org_ids[0], "creditor_id": ADMIN_USER_ID,
         "debtor_first_name": "Michelle", "debtor_last_name": "Lee", "debtor_name": "Michelle Lee",
         "judgment_state": "IL", "judgment_county": "Cook", "court_name": "Cook County Circuit Court",
         "court_case_number": "2023-L-045678", "original_judgment_amount": 15500,
         "status": "active", "onboarding_stage": "activated", "assignment_type": "contingency",
         "commission_rate_snapshot": 35},
        # Closed - satisfied
        {"organization_id": org_ids[2], "creditor_id": ADMIN_USER_ID,
         "debtor_first_name": "Daniel", "debtor_last_name": "White", "debtor_name": "Daniel White",
         "judgment_state": "MN", "judgment_county": "Hennepin", "court_name": "Hennepin County District Court",
         "court_case_number": "27-CV-22-11234", "original_judgment_amount": 5600,
         "status": "closed", "onboarding_stage": "activated", "assignment_type": "contingency",
         "commission_rate_snapshot": 40},
        # Rejected - bankruptcy
        {"organization_id": org_ids[0], "creditor_id": ADMIN_USER_ID,
         "debtor_first_name": "Lisa", "debtor_last_name": "Martinez", "debtor_name": "Lisa Martinez",
         "judgment_state": "IN", "judgment_county": "Lake", "court_name": "Lake County Small Claims",
         "court_case_number": "45D01-2024-SC-001111", "original_judgment_amount": 800,
         "status": "rejected", "onboarding_stage": "case_review", "assignment_type": "contingency",
         "has_bankruptcy_filing": True, "bankruptcy_chapter": "7",
         "rejection_notes": "Debtor in active Chapter 7. Amount below minimum.", "was_previously_rejected": True},
        # On Hold - deceased debtor
        {"organization_id": org_ids[1], "creditor_id": ADMIN_USER_ID,
         "debtor_first_name": "Harold", "debtor_last_name": "Johnson", "debtor_name": "Harold Johnson",
         "judgment_state": "MI", "judgment_county": "Washtenaw", "court_name": "Washtenaw County Circuit Court",
         "court_case_number": "2022-SC-33456", "original_judgment_amount": 18000,
         "status": "on_hold", "onboarding_stage": "case_review", "assignment_type": "contingency",
         "notes": "Debtor reported deceased. Investigating estate. May pursue probate claim."},
    ]
    for case in cases:
        if case.get("organization_id") is None:
            case.pop("organization_id", None)
        r = api("POST", "cases", case, token=token)
        status = 'OK' if r.status_code in (200, 201) else 'FAIL'
        extra = ""
        if r.status_code not in (200, 201):
            extra = f" | {r.text[:100]}"
        print(f"  {status}: {case['debtor_name']} ({case['status']}/{case['onboarding_stage']}){extra}")

    # ========== STEP 4: PARTNER APPLICATIONS ==========
    print("\n=== PARTNERS ===")
    # Check actual columns first
    partners = [
        {"full_name": "Anderson Law Offices", "email": "intake@andersonlaw.com", "phone": "312-555-2001",
         "company_name": "Anderson Law Offices", "partner_type": "referral",
         "state": "IL", "status": "pending",
         "notes": "Family law firm with judgment clients needing recovery"},
        {"full_name": "Great Lakes Collections LLC", "email": "admin@glcollections.com", "phone": "414-555-2002",
         "company_name": "Great Lakes Collections LLC", "partner_type": "bulk_provider",
         "state": "WI", "status": "approved",
         "notes": "Collection agency offloading judgment enforcement"},
        {"full_name": "Metro Realty Group", "email": "legal@metrorealty.com", "phone": "317-555-2003",
         "company_name": "Metro Realty Group", "partner_type": "referral",
         "state": "IN", "status": "rejected",
         "notes": "Unable to verify business license"},
    ]
    for p in partners:
        r = api("POST", "partner_applications", p, token=token)
        print(f"  {'OK' if r.status_code in (200,201) else 'FAIL'}: {p['full_name']} ({p['status']}) -> {r.status_code}")
        if r.status_code not in (200, 201):
            print(f"    {r.text[:150]}")

    print("\n=== SEED COMPLETE ===")

if __name__ == "__main__":
    main()
