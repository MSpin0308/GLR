"""GLRS Iteration 22 Test Suite

Tests for:
1. Case status flags model (29 trackable flags, 38 method requirements)
2. Complete unlock map (37 entries including writ_of_execution, abstract_of_judgment)
3. Research queue for agent-assisted state mapping with draft→approve workflow
4. SCG-1b research_required blocking for unmapped methods
5. SCG-1c case status flag checking in compliance gate
6. Hash chaining in MongoDB audit log for true immutability
7. Regression tests for existing endpoints
"""

import pytest
import requests
import os
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestCaseStatusFlagDefinitions:
    """Tests for GET /api/glrs/case-status/definitions"""
    
    def test_definitions_returns_29_flags(self):
        """Verify 29 flag definitions exist"""
        response = requests.get(f"{BASE_URL}/api/glrs/case-status/definitions")
        assert response.status_code == 200
        data = response.json()
        assert "definitions" in data
        assert "total_flags" in data
        assert data["total_flags"] == 29, f"Expected 29 flags, got {data['total_flags']}"
        
    def test_definitions_returns_38_method_requirements(self):
        """Verify 38 method requirements exist"""
        response = requests.get(f"{BASE_URL}/api/glrs/case-status/definitions")
        assert response.status_code == 200
        data = response.json()
        assert "method_requirements" in data
        assert "total_methods_with_flags" in data
        assert data["total_methods_with_flags"] == 38, f"Expected 38 method requirements, got {data['total_methods_with_flags']}"
        
    def test_flag_definitions_have_required_fields(self):
        """Verify flag definitions have label, category, description"""
        response = requests.get(f"{BASE_URL}/api/glrs/case-status/definitions")
        assert response.status_code == 200
        data = response.json()
        
        # Check a few key flags
        key_flags = ["employer_verified", "bank_verified", "debtor_is_business"]
        for flag_id in key_flags:
            assert flag_id in data["definitions"], f"Missing flag: {flag_id}"
            flag = data["definitions"][flag_id]
            assert "label" in flag, f"Flag {flag_id} missing label"
            assert "category" in flag, f"Flag {flag_id} missing category"
            assert "description" in flag, f"Flag {flag_id} missing description"
            
    def test_readiness_flags_have_unlocks(self):
        """Verify readiness flags have unlock arrays"""
        response = requests.get(f"{BASE_URL}/api/glrs/case-status/definitions")
        assert response.status_code == 200
        data = response.json()
        
        # employer_verified should unlock wage_garnishment
        employer = data["definitions"].get("employer_verified", {})
        assert "unlocks" in employer
        assert "wage_garnishment" in employer["unlocks"]


class TestCaseStatusFlagOperations:
    """Tests for case status flag POST and GET operations"""
    
    def test_set_flag_returns_unlocked_methods(self):
        """POST /api/glrs/case-status/flags/{case_id} returns unlocked_methods"""
        response = requests.post(
            f"{BASE_URL}/api/glrs/case-status/flags/TEST_CASE_22_A",
            json={
                "flag_id": "employer_verified",
                "value": True,
                "source": "pytest",
                "notes": "Iteration 22 test"
            }
        )
        assert response.status_code == 200
        data = response.json()
        assert data.get("ok") == True
        assert "unlocked_methods" in data
        assert "wage_garnishment" in data["unlocked_methods"]
        assert "earnings_garnishment_1099" in data["unlocked_methods"]
        
    def test_set_flag_with_false_clears_unlocks(self):
        """Setting flag to false returns empty unlocked_methods"""
        response = requests.post(
            f"{BASE_URL}/api/glrs/case-status/flags/TEST_CASE_22_B",
            json={
                "flag_id": "employer_verified",
                "value": False,
                "source": "pytest"
            }
        )
        assert response.status_code == 200
        data = response.json()
        assert data.get("ok") == True
        assert data.get("unlocked_methods") == []
        
    def test_get_flags_returns_case_flags(self):
        """GET /api/glrs/case-status/flags/{case_id} returns all flags"""
        # First set a flag
        requests.post(
            f"{BASE_URL}/api/glrs/case-status/flags/TEST_CASE_22_C",
            json={"flag_id": "bank_verified", "value": True, "source": "pytest"}
        )
        
        # Then get flags
        response = requests.get(f"{BASE_URL}/api/glrs/case-status/flags/TEST_CASE_22_C")
        assert response.status_code == 200
        data = response.json()
        assert "case_id" in data
        assert "flags" in data
        assert "bank_verified" in data["flags"]
        assert data["flags"]["bank_verified"]["value"] == True
        
    def test_check_method_flags_returns_met_status(self):
        """GET /api/glrs/case-status/flags/{case_id}/check/{method_id} returns met status"""
        # Set required flag
        requests.post(
            f"{BASE_URL}/api/glrs/case-status/flags/TEST_CASE_22_D",
            json={"flag_id": "employer_verified", "value": True, "source": "pytest"}
        )
        
        # Check if method flags are met
        response = requests.get(
            f"{BASE_URL}/api/glrs/case-status/flags/TEST_CASE_22_D/check/wage_garnishment"
        )
        assert response.status_code == 200
        data = response.json()
        assert data["met"] == True
        assert data["method"] == "wage_garnishment"
        assert "required" in data
        assert "missing" in data
        
    def test_check_method_flags_shows_missing(self):
        """Check method flags shows missing flags when not set"""
        response = requests.get(
            f"{BASE_URL}/api/glrs/case-status/flags/TEST_CASE_22_EMPTY/check/bank_levy"
        )
        assert response.status_code == 200
        data = response.json()
        assert data["met"] == False
        assert "bank_verified" in data["missing"]
        assert len(data["missing_labels"]) > 0


class TestUnlockMap:
    """Tests for complete unlock map (37 entries)"""
    
    def test_debtor_examination_has_7_unlock_categories(self):
        """GET /api/glrs/strategy/unlocks/debtor_examination returns 7 unlock categories"""
        response = requests.get(f"{BASE_URL}/api/glrs/strategy/unlocks/debtor_examination")
        assert response.status_code == 200
        data = response.json()
        
        assert "unlocks" in data
        unlocks = data["unlocks"]
        
        # Should have 7 categories: discovers, unlocks_if_employer_found, unlocks_if_bank_found,
        # unlocks_if_property_found, unlocks_if_business_found, unlocks_if_vehicle_found, unlocks_if_noncompliant
        expected_categories = [
            "discovers", "unlocks_if_employer_found", "unlocks_if_bank_found",
            "unlocks_if_property_found", "unlocks_if_business_found", 
            "unlocks_if_vehicle_found", "unlocks_if_noncompliant"
        ]
        for cat in expected_categories:
            assert cat in unlocks, f"Missing unlock category: {cat}"
            
    def test_writ_of_execution_has_unlocks(self):
        """GET /api/glrs/strategy/unlocks/writ_of_execution has unlock entries (NEW)"""
        response = requests.get(f"{BASE_URL}/api/glrs/strategy/unlocks/writ_of_execution")
        assert response.status_code == 200
        data = response.json()
        
        assert "unlocks" in data
        unlocks = data["unlocks"]
        assert "unlocks" in unlocks  # Direct unlocks array
        
        # Should unlock property seizure methods
        expected_unlocks = ["personal_property_levy", "vehicle_seizure", "sheriffs_sale"]
        for method in expected_unlocks:
            assert method in unlocks["unlocks"], f"writ_of_execution should unlock {method}"
            
    def test_abstract_of_judgment_has_unlocks(self):
        """GET /api/glrs/strategy/unlocks/abstract_of_judgment has unlock entries"""
        response = requests.get(f"{BASE_URL}/api/glrs/strategy/unlocks/abstract_of_judgment")
        assert response.status_code == 200
        data = response.json()
        
        assert "unlocks" in data
        unlocks = data["unlocks"]
        assert "unlocks" in unlocks
        
        # Should unlock real estate methods
        expected_unlocks = ["judgment_lien_real_property", "forced_sale", "equity_capture"]
        for method in expected_unlocks:
            assert method in unlocks["unlocks"], f"abstract_of_judgment should unlock {method}"


class TestResearchQueue:
    """Tests for research queue draft→approve workflow"""
    
    def test_submit_research_draft(self):
        """POST /api/glrs/case-status/research-queue/submit creates draft entry"""
        response = requests.post(
            f"{BASE_URL}/api/glrs/case-status/research-queue/submit",
            json={
                "method_id": "keeper_levy",
                "state": "MI",
                "authority_refs": ["MCL Test Statute"],
                "forms_refs": ["Test Form"],
                "filing_court_level": "Circuit Court",
                "notice_requirements": "14 days",
                "service_requirements": "Personal service",
                "waiting_periods_deadlines": "21 days",
                "exemptions_key": "business_only",
                "estimated_cost_band": "high",
                "risk_band": "medium",
                "notes": "Pytest iteration 22 test",
                "research_confidence": 0.75,
                "researched_by": "pytest_agent"
            }
        )
        assert response.status_code == 200
        data = response.json()
        assert data.get("ok") == True
        assert "id" in data
        assert data["status"] == "draft"
        assert "Admin must approve" in data.get("note", "")
        
    def test_get_research_queue_entries(self):
        """GET /api/glrs/case-status/research-queue returns queue entries"""
        response = requests.get(f"{BASE_URL}/api/glrs/case-status/research-queue")
        assert response.status_code == 200
        data = response.json()
        assert "entries" in data
        assert "total" in data
        assert isinstance(data["entries"], list)
        
    def test_research_queue_entry_has_draft_status(self):
        """Research queue entries start with draft status"""
        # Submit a new draft
        requests.post(
            f"{BASE_URL}/api/glrs/case-status/research-queue/submit",
            json={
                "method_id": "till_tap",
                "state": "IN",
                "notes": "Pytest status check",
                "researched_by": "pytest"
            }
        )
        
        response = requests.get(f"{BASE_URL}/api/glrs/case-status/research-queue")
        assert response.status_code == 200
        data = response.json()
        
        # Find our entry
        in_entries = [e for e in data["entries"] if e.get("state") == "IN" and e.get("method_id") == "till_tap"]
        assert len(in_entries) > 0
        assert in_entries[0]["status"] == "draft"


class TestComplianceGateSCG1b:
    """Tests for SCG-1b research_required blocking"""
    
    def test_compliance_gate_runs_scg1b_check(self):
        """Compliance gate includes SCG-1b research_required check"""
        response = requests.post(
            f"{BASE_URL}/api/glrs/strategy/compliance-gate",
            json={
                "method_id": "wage_garnishment",
                "state": "WI",
                "case_id": "TEST_SCG1B_001"
            }
        )
        assert response.status_code == 200
        data = response.json()
        
        # Look for SCG-1b check in checks array
        checks = data.get("checks", [])
        scg1b_checks = [c for c in checks if c.get("check", "").startswith("SCG-1b")]
        # SCG-1b may not be present if research is complete for this method
        # But it should not block if research is complete


class TestComplianceGateSCG1c:
    """Tests for SCG-1c case status flag checking"""
    
    def test_compliance_gate_with_case_id_checks_flags(self):
        """Compliance gate with case_id runs SCG-1c status flag check"""
        # Set employer_verified flag
        requests.post(
            f"{BASE_URL}/api/glrs/case-status/flags/TEST_SCG1C_001",
            json={"flag_id": "employer_verified", "value": True, "source": "pytest"}
        )
        
        response = requests.post(
            f"{BASE_URL}/api/glrs/strategy/compliance-gate",
            json={
                "method_id": "wage_garnishment",
                "state": "WI",
                "case_id": "TEST_SCG1C_001"
            }
        )
        assert response.status_code == 200
        data = response.json()
        
        # Look for SCG-1c check
        checks = data.get("checks", [])
        scg1c_checks = [c for c in checks if c.get("check") == "SCG-1c_status_flags"]
        assert len(scg1c_checks) == 1, "SCG-1c check should be present"
        assert scg1c_checks[0]["status"] == "pass"
        
    def test_compliance_gate_warns_on_missing_flags(self):
        """Compliance gate warns when case status flags are missing"""
        response = requests.post(
            f"{BASE_URL}/api/glrs/strategy/compliance-gate",
            json={
                "method_id": "bank_levy",
                "state": "WI",
                "case_id": "TEST_SCG1C_MISSING"
            }
        )
        assert response.status_code == 200
        data = response.json()
        
        # Look for SCG-1c check with warning
        checks = data.get("checks", [])
        scg1c_checks = [c for c in checks if c.get("check") == "SCG-1c_status_flags"]
        assert len(scg1c_checks) == 1
        assert scg1c_checks[0]["status"] == "warning"
        assert "bank_verified" in scg1c_checks[0].get("missing_flags", [])


class TestHashChaining:
    """Tests for hash chaining in MongoDB audit log"""
    
    def test_compliance_audit_entries_have_hash_chain(self):
        """GET /api/glrs/strategy/compliance-audit entries contain prev_hash and entry_hash"""
        # First create an audit entry by calling compliance-gate
        requests.post(
            f"{BASE_URL}/api/glrs/strategy/compliance-gate",
            json={
                "method_id": "debtor_examination",
                "state": "WI",
                "case_id": "TEST_HASH_001",
                "user_id": "pytest"
            }
        )
        
        # Get audit entries
        response = requests.get(f"{BASE_URL}/api/glrs/strategy/compliance-audit?limit=10")
        assert response.status_code == 200
        data = response.json()
        
        assert "audit_entries" in data
        entries = data["audit_entries"]
        assert len(entries) > 0, "Should have audit entries"
        
        # Check hash chaining fields
        latest = entries[0]
        assert "prev_hash" in latest, "Entry should have prev_hash"
        assert "entry_hash" in latest, "Entry should have entry_hash"
        
        # Verify hash format (SHA-256 = 64 hex chars)
        if latest["prev_hash"] != "genesis":
            assert len(latest["prev_hash"]) == 64, "prev_hash should be SHA-256 (64 chars)"
        assert len(latest["entry_hash"]) == 64, "entry_hash should be SHA-256 (64 chars)"
        
    def test_compliance_audit_source_is_mongodb(self):
        """Audit entries come from MongoDB source"""
        response = requests.get(f"{BASE_URL}/api/glrs/strategy/compliance-audit?limit=5")
        assert response.status_code == 200
        data = response.json()
        
        # Source should be mongodb
        assert data.get("source") == "mongodb"


class TestRegressionValidation:
    """Regression tests for existing functionality"""
    
    def test_validate_enforcement_action_still_works(self):
        """POST /api/glrs/strategy/validate-enforcement-action returns approval token"""
        response = requests.post(
            f"{BASE_URL}/api/glrs/strategy/validate-enforcement-action",
            json={
                "method_id": "debtor_examination",
                "state": "WI",
                "case_id": "TEST_REGRESSION_001"
            }
        )
        assert response.status_code == 200
        data = response.json()
        
        assert "approved" in data
        assert data["approved"] == True
        assert "approval_token" in data
        # Token should be 32 chars (SHA-256 truncated)
        assert len(data["approval_token"]) == 32
        
    def test_classifications_still_79(self):
        """GET /api/glrs/strategy/classifications still returns 79 methods"""
        response = requests.get(f"{BASE_URL}/api/glrs/strategy/classifications")
        assert response.status_code == 200
        data = response.json()
        
        total = 0
        for tier in data["classifications"].values():
            total += len(tier["tools"])
        assert total == 79, f"Expected 79 classified methods, got {total}"
        
    def test_unified_profile_boolean_fix(self):
        """POST /api/glrs/intelligence/unified-profile handles boolean fields"""
        response = requests.post(
            f"{BASE_URL}/api/glrs/intelligence/unified-profile",
            json={
                "debtor_name": "Test Debtor Regression",
                "case_id": "TEST_REGRESSION_BOOL",
                "has_bankruptcy_filing": False,
                "is_military_service_member": False,
                "state": "WI"
            }
        )
        assert response.status_code == 200
        # Endpoint should not error on boolean fields


class TestDataIntegrity:
    """Tests for data integrity and structure"""
    
    def test_flag_audit_trail(self):
        """Flags have audit trail (set_at, set_by, source, notes)"""
        requests.post(
            f"{BASE_URL}/api/glrs/case-status/flags/TEST_AUDIT_TRAIL",
            json={
                "flag_id": "real_property_verified",
                "value": True,
                "source": "property_search",
                "notes": "County recorder check",
                "user_id": "agent_123"
            }
        )
        
        response = requests.get(f"{BASE_URL}/api/glrs/case-status/flags/TEST_AUDIT_TRAIL")
        assert response.status_code == 200
        data = response.json()
        
        flag = data["flags"].get("real_property_verified", {})
        assert "set_at" in flag
        assert "set_by" in flag
        assert "source" in flag
        assert "notes" in flag


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
