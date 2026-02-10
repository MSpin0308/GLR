"""GLRS Test Data Seeder — Cleans all data and creates fresh realistic scenarios"""

import httpx
import json
import uuid
import random
from datetime import datetime, timedelta, timezone

SUPABASE_URL = "https://kerfusnospodehqeswla.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtlcmZ1c25vc3BvZGVocWVzd2xhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEwNzE5OTAsImV4cCI6MjA3NjY0Nzk5MH0.pG77nbkG3Rbgk3k3TFOVMR-wwtTn4jchuiRJt2pF9cc"
ADMIN_EMAIL = "myport0308@gmail.com"
ADMIN_PASSWORD = "MyRetire0308"
ADMIN_USER_ID = "f3f89186-860f-48c1-8a91-998a3b7c2507"

# Auth
def get_token():
    r = httpx.post(f"{SUPABASE_URL}/auth/v1/token?grant_type=password",
                   headers={"apikey": SUPABASE_KEY, "Content-Type": "application/json"},
                   json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    return r.json()["access_token"]

def api(method, table, data=None, params="", token=None):
    headers = {"apikey": SUPABASE_KEY, "Authorization": f"Bearer {token}",
               "Content-Type": "application/json", "Prefer": "return=representation"}
    url = f"{SUPABASE_URL}/rest/v1/{table}{params}"
    if method == "GET":
        r = httpx.get(url, headers=headers, timeout=15)
    elif method == "POST":
        r = httpx.post(url, headers=headers, json=data, timeout=15)
    elif method == "DELETE":
        r = httpx.delete(url, headers=headers, timeout=15)
    elif method == "PATCH":
        r = httpx.patch(url, headers=headers, json=data, timeout=15)
    return r

def main():
    token = get_token()
    print("Authenticated as admin")

    # ==========================================
    # STEP 1: CLEAN (order matters for FK constraints)
    # ==========================================
    print("\n=== CLEANING DATA ===")
    # Delete in dependency order
    clean_tables = [
        "case_activity_log", "case_documents", "payments", "case_costs",
        "payouts", "balance_ledger", "enforcement_actions",
        "debtor_research_log", "case_batches", "cases",
        "organization_members", "organizations", "leads",
        "partner_applications"
    ]
    for table in clean_tables:
        try:
            r = api("DELETE", table, params="?id=neq.00000000-0000-0000-0000-000000000000", token=token)
            print(f"  Cleaned {table}: {r.status_code}")
        except Exception as e:
            print(f"  Skip {table}: {e}")

    # Clean profiles except admin
    try:
        api("DELETE", "user_roles", params=f"?user_id=neq.{ADMIN_USER_ID}", token=token)
        api("DELETE", "profiles", params=f"?id=neq.{ADMIN_USER_ID}", token=token)
        print("  Cleaned profiles + user_roles (kept admin)")
    except:
        print("  Skip profiles cleanup (RLS)")

    # ==========================================
    # STEP 2: CREATE ORGANIZATIONS
    # ==========================================
    print("\n=== CREATING ORGANIZATIONS ===")
    orgs = [
        {"id": str(uuid.uuid4()), "name": "Johnson Property Management", "organization_type": "business",
         "contact_email": "sarah@johnsonpm.com", "phone": "313-555-0101", "status": "active",
         "address_line1": "456 Main St", "city": "Detroit", "state": "MI", "zip_code": "48201"},
        {"id": str(uuid.uuid4()), "name": "Midwest Auto Lending", "organization_type": "business",
         "contact_email": "mark@midwestauto.com", "phone": "414-555-0202", "status": "active",
         "address_line1": "789 Commerce Dr", "city": "Milwaukee", "state": "WI", "zip_code": "53202"},
        {"id": str(uuid.uuid4()), "name": "Patricia Williams", "organization_type": "individual",
         "contact_email": "pwilliams@email.com", "phone": "317-555-0303", "status": "active",
         "address_line1": "123 Oak Lane", "city": "Indianapolis", "state": "IN", "zip_code": "46201"},
    ]
    for org in orgs:
        r = api("POST", "organizations", org, token=token)
        print(f"  Org: {org['name']} -> {r.status_code}")

    # Link admin to first org
    api("POST", "organization_members", {
        "organization_id": orgs[0]["id"], "user_id": ADMIN_USER_ID, "role": "owner"
    }, token=token)

    # ==========================================
    # STEP 3: CREATE LEADS (Various stages)
    # ==========================================
    print("\n=== CREATING LEADS ===")
    now = datetime.now(timezone.utc)
    leads = [
        # New lead - single, good prospect
        {"full_name": "David Kim", "email": "dkim@email.com", "phone": "313-555-1001",
         "state": "MI", "county": "Wayne", "judgment_amount": "12500", "debtor_name": "Robert Chen",
         "court_case_number": "2024-SC-44821", "status": "new", "source": "website",
         "knows_debtor_address": "yes", "knows_debtor_employer": "yes", "debtor_bankruptcy_status": "no",
         "trust_score": 85, "created_at": (now - timedelta(hours=2)).isoformat()},
        # New lead - needs review
        {"full_name": "Maria Garcia", "email": "mgarcia@email.com", "phone": "414-555-1002",
         "state": "WI", "county": "Milwaukee", "judgment_amount": "8200", "debtor_name": "James Wilson",
         "court_case_number": "2024SC007821", "status": "new", "source": "referral",
         "knows_debtor_address": "unsure", "knows_debtor_employer": "no", "debtor_bankruptcy_status": "unknown",
         "trust_score": 62, "created_at": (now - timedelta(hours=5)).isoformat()},
        # Qualified - ready to convert
        {"full_name": "Thomas Anderson", "email": "tanderson@email.com", "phone": "312-555-1003",
         "state": "IL", "county": "Cook", "judgment_amount": "45000", "debtor_name": "Michael Brown LLC",
         "court_case_number": "2024-L-012345", "status": "qualified", "source": "website",
         "knows_debtor_address": "yes", "knows_debtor_employer": "yes", "debtor_bankruptcy_status": "no",
         "trust_score": 92, "created_at": (now - timedelta(days=3)).isoformat()},
        # Contacted - follow up needed
        {"full_name": "Jennifer Lee", "email": "jlee@email.com", "phone": "612-555-1004",
         "state": "MN", "county": "Hennepin", "judgment_amount": "3200", "debtor_name": "Steven Davis",
         "status": "contacted", "source": "partner",
         "knows_debtor_address": "no", "knows_debtor_employer": "no", "debtor_bankruptcy_status": "no",
         "trust_score": 45, "created_at": (now - timedelta(days=7)).isoformat()},
        # Rejected - too small / bankruptcy
        {"full_name": "Robert Taylor", "email": "rtaylor@email.com", "phone": "219-555-1005",
         "state": "IN", "county": "Lake", "judgment_amount": "800", "debtor_name": "Lisa Martinez",
         "status": "rejected", "source": "website",
         "knows_debtor_address": "yes", "knows_debtor_employer": "no", "debtor_bankruptcy_status": "yes",
         "trust_score": 15, "rejection_reason": "Debtor has active bankruptcy filing. Judgment amount below minimum threshold.",
         "created_at": (now - timedelta(days=14)).isoformat()},
        # Bulk submission lead
        {"full_name": "Lakeside Property Group", "email": "legal@lakesidepg.com", "phone": "313-555-1006",
         "state": "MI", "county": "Oakland", "judgment_amount": "125000", "debtor_name": "Multiple Debtors",
         "status": "new", "source": "website", "is_bulk": True, "case_count": 8,
         "knows_debtor_address": "yes", "knows_debtor_employer": "unsure", "debtor_bankruptcy_status": "no",
         "trust_score": 78, "created_at": (now - timedelta(hours=8)).isoformat()},
    ]
    for lead in leads:
        r = api("POST", "leads", lead, token=token)
        print(f"  Lead: {lead['full_name']} ({lead['status']}) -> {r.status_code}")

    # ==========================================
    # STEP 4: CREATE CASES (All workflow stages)
    # ==========================================
    print("\n=== CREATING CASES ===")
    cases = [
        # Case Review stage
        {"organization_id": orgs[0]["id"], "creditor_id": ADMIN_USER_ID,
         "debtor_first_name": "Robert", "debtor_last_name": "Chen", "debtor_name": "Robert Chen",
         "judgment_state": "MI", "judgment_county": "Wayne", "court_name": "Wayne County District Court",
         "court_case_number": "2024-SC-44821", "original_judgment_amount": 12500,
         "status": "new", "onboarding_stage": "case_review",
         "assignment_type": "contingency", "commission_rate": 35},
        # Contract sent - waiting for client signature
        {"organization_id": orgs[0]["id"], "creditor_id": ADMIN_USER_ID,
         "debtor_first_name": "James", "debtor_last_name": "Wilson", "debtor_name": "James Wilson",
         "judgment_state": "WI", "judgment_county": "Milwaukee", "court_name": "Milwaukee County Circuit Court",
         "court_case_number": "2024SC007821", "original_judgment_amount": 8200,
         "status": "screening", "onboarding_stage": "contract_sent",
         "assignment_type": "contingency", "commission_rate": 35},
        # Contract signed - waiting for acknowledgment
        {"organization_id": orgs[1]["id"], "creditor_id": ADMIN_USER_ID,
         "debtor_first_name": "Angela", "debtor_last_name": "Thompson", "debtor_name": "Angela Thompson",
         "judgment_state": "IN", "judgment_county": "Lake", "court_name": "Lake County Superior Court",
         "court_case_number": "45D01-2023-SC-004521", "original_judgment_amount": 6800,
         "status": "qualified", "onboarding_stage": "acknowledgment_sent",
         "assignment_type": "contingency", "commission_rate": 40, "contract_signed": True},
        # Active - in enforcement
        {"organization_id": orgs[2]["id"], "creditor_id": ADMIN_USER_ID,
         "debtor_first_name": "Kevin", "debtor_last_name": "Martinez", "debtor_name": "Kevin Martinez",
         "judgment_state": "MI", "judgment_county": "Oakland", "court_name": "Oakland County Circuit Court",
         "court_case_number": "2023-SC-98765", "original_judgment_amount": 22000,
         "status": "active", "onboarding_stage": "activated",
         "assignment_type": "contingency", "commission_rate": 35, "contract_signed": True,
         "commission_rate_snapshot": 35},
        # Active - collecting payments
        {"organization_id": orgs[0]["id"], "creditor_id": ADMIN_USER_ID,
         "debtor_first_name": "Michelle", "debtor_last_name": "Lee", "debtor_name": "Michelle Lee",
         "judgment_state": "IL", "judgment_county": "Cook", "court_name": "Cook County Circuit Court",
         "court_case_number": "2023-L-045678", "original_judgment_amount": 15500,
         "status": "active", "onboarding_stage": "activated",
         "assignment_type": "contingency", "commission_rate": 35, "contract_signed": True,
         "commission_rate_snapshot": 35},
        # Closed - satisfied
        {"organization_id": orgs[2]["id"], "creditor_id": ADMIN_USER_ID,
         "debtor_first_name": "Daniel", "debtor_last_name": "White", "debtor_name": "Daniel White",
         "judgment_state": "MN", "judgment_county": "Hennepin", "court_name": "Hennepin County District Court",
         "court_case_number": "27-CV-22-11234", "original_judgment_amount": 5600,
         "status": "closed", "onboarding_stage": "activated",
         "assignment_type": "contingency", "commission_rate": 40, "contract_signed": True,
         "commission_rate_snapshot": 40},
        # Rejected/withdrawn
        {"organization_id": orgs[0]["id"], "creditor_id": ADMIN_USER_ID,
         "debtor_first_name": "Lisa", "debtor_last_name": "Martinez", "debtor_name": "Lisa Martinez",
         "judgment_state": "IN", "judgment_county": "Lake", "court_name": "Lake County Small Claims",
         "court_case_number": "45D01-2024-SC-001111", "original_judgment_amount": 800,
         "status": "rejected", "onboarding_stage": "case_review",
         "assignment_type": "contingency", "rejection_reason": "Debtor in active Chapter 7 bankruptcy. Judgment amount below $1,000 minimum."},
        # Deceased debtor
        {"organization_id": orgs[1]["id"], "creditor_id": ADMIN_USER_ID,
         "debtor_first_name": "Harold", "debtor_last_name": "Johnson", "debtor_name": "Harold Johnson",
         "judgment_state": "MI", "judgment_county": "Washtenaw", "court_name": "Washtenaw County Circuit Court",
         "court_case_number": "2022-SC-33456", "original_judgment_amount": 18000,
         "status": "on_hold", "onboarding_stage": "case_review",
         "assignment_type": "contingency", "hold_reason": "Debtor reported deceased. Investigating estate."},
    ]

    created_cases = []
    for case in cases:
        r = api("POST", "cases", case, token=token)
        if r.status_code in (200, 201):
            data = r.json()
            case_id = data[0]["id"] if isinstance(data, list) else data.get("id")
            created_cases.append({"id": case_id, **case})
            print(f"  Case: {case['debtor_name']} ({case['status']}/{case['onboarding_stage']}) -> OK")
        else:
            print(f"  Case: {case['debtor_name']} -> {r.status_code}: {r.text[:100]}")

    # ==========================================
    # STEP 5: CREATE PARTNER APPLICATIONS
    # ==========================================
    print("\n=== CREATING PARTNER APPLICATIONS ===")
    partners = [
        {"full_name": "Anderson Law Offices", "email": "intake@andersonlaw.com", "phone": "312-555-2001",
         "company_name": "Anderson Law Offices", "partner_type": "referral",
         "state": "IL", "status": "pending",
         "description": "Family law firm with judgment clients needing recovery services",
         "estimated_monthly_cases": 5},
        {"full_name": "Great Lakes Collections LLC", "email": "admin@glcollections.com", "phone": "414-555-2002",
         "company_name": "Great Lakes Collections LLC", "partner_type": "bulk_provider",
         "state": "WI", "status": "approved",
         "description": "Collection agency looking to offload judgment enforcement",
         "estimated_monthly_cases": 20},
        {"full_name": "Metro Realty Group", "email": "legal@metrorealty.com", "phone": "317-555-2003",
         "company_name": "Metro Realty Group", "partner_type": "referral",
         "state": "IN", "status": "rejected",
         "description": "Real estate company with tenant judgments",
         "estimated_monthly_cases": 3,
         "rejection_reason": "Unable to verify business license in Indiana."},
    ]
    for p in partners:
        r = api("POST", "partner_applications", p, token=token)
        print(f"  Partner: {p['full_name']} ({p['status']}) -> {r.status_code}")

    print("\n=== SEED COMPLETE ===")
    print(f"Created: {len(leads)} leads, {len(created_cases)} cases, {len(orgs)} orgs, {len(partners)} partners")

if __name__ == "__main__":
    main()
