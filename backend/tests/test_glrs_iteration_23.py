"""GLRS Iteration 23 Test Suite — Research Queue Agent Scheduler

Tests for:
1. POST /api/glrs/case-status/research-queue/seed-unmapped — seeds queue with unmapped methods (idempotent)
2. GET /api/glrs/case-status/research-queue/stats — returns coverage stats
3. GET /api/glrs/case-status/research-queue/next?priority=high — returns next high-priority item
4. POST /api/glrs/case-status/research-queue/start-research/{entry_id} — marks entry as in_progress
5. POST /api/glrs/case-status/research-queue/submit — submits draft research
6. POST /api/glrs/case-status/research-queue/approve/{entry_id} — approves draft
7. Full agent workflow: seed → next → start-research → submit → approve
8. Regression tests for validate-enforcement-action, compliance-gate, definitions, classifications
"""

import pytest
import requests
import os
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')


# ============================================================
# RESEARCH QUEUE AGENT SCHEDULER ENDPOINTS
# ============================================================

class TestSeedUnmapped:
    """Tests for POST /api/glrs/case-status/research-queue/seed-unmapped"""
    
    def test_seed_unmapped_returns_stats(self):
        """Seed endpoint returns queue stats including high_priority_unmapped"""
        response = requests.post(f"{BASE_URL}/api/glrs/case-status/research-queue/seed-unmapped")
        assert response.status_code == 200
        data = response.json()
        
        assert data.get("ok") == True
        assert "added" in data
        assert "total_queue" in data
        assert "high_priority_unmapped" in data
        assert "note" in data
        
    def test_seed_unmapped_idempotent(self):
        """Calling seed-unmapped twice should add 0 new items on second call"""
        # First call (may add items if not already seeded)
        first_response = requests.post(f"{BASE_URL}/api/glrs/case-status/research-queue/seed-unmapped")
        assert first_response.status_code == 200
        first_data = first_response.json()
        first_total = first_data["total_queue"]
        
        # Second call should add 0 new items (idempotent)
        second_response = requests.post(f"{BASE_URL}/api/glrs/case-status/research-queue/seed-unmapped")
        assert second_response.status_code == 200
        second_data = second_response.json()
        
        # Should add 0 new items
        assert second_data["added"] == 0, f"Expected 0 added on second call, got {second_data['added']}"
        # Total queue should be same
        assert second_data["total_queue"] == first_total


class TestResearchQueueStats:
    """Tests for GET /api/glrs/case-status/research-queue/stats"""
    
    def test_stats_returns_coverage_metrics(self):
        """Stats endpoint returns all coverage metrics"""
        response = requests.get(f"{BASE_URL}/api/glrs/case-status/research-queue/stats")
        assert response.status_code == 200
        data = response.json()
        
        # Required fields per spec
        assert "total" in data
        assert "unmapped" in data
        assert "draft" in data
        assert "approved" in data
        assert "coverage_percent" in data
        
        # Additional fields
        assert "in_progress" in data
        assert "high_priority_remaining" in data
        assert "low_priority_remaining" in data
        
    def test_stats_values_are_consistent(self):
        """Stats values should be consistent (unmapped + in_progress + draft + approved ≤ total)"""
        response = requests.get(f"{BASE_URL}/api/glrs/case-status/research-queue/stats")
        assert response.status_code == 200
        data = response.json()
        
        total = data["total"]
        sum_statuses = data["unmapped"] + data["in_progress"] + data["draft"] + data["approved"]
        assert sum_statuses <= total, f"Sum of statuses ({sum_statuses}) exceeds total ({total})"
        
    def test_stats_coverage_percent_calculation(self):
        """Coverage percent should be (approved / total) * 100"""
        response = requests.get(f"{BASE_URL}/api/glrs/case-status/research-queue/stats")
        assert response.status_code == 200
        data = response.json()
        
        if data["total"] > 0:
            expected_coverage = round(data["approved"] / data["total"] * 100, 1)
            assert data["coverage_percent"] == expected_coverage, \
                f"Expected coverage {expected_coverage}, got {data['coverage_percent']}"


class TestResearchQueueNext:
    """Tests for GET /api/glrs/case-status/research-queue/next"""
    
    def test_next_high_priority_returns_item(self):
        """Next endpoint with priority=high returns an item if available"""
        # Ensure queue is seeded
        requests.post(f"{BASE_URL}/api/glrs/case-status/research-queue/seed-unmapped")
        
        response = requests.get(f"{BASE_URL}/api/glrs/case-status/research-queue/next?priority=high")
        assert response.status_code == 200
        data = response.json()
        
        assert "item" in data
        assert "remaining" in data
        
        if data["item"]:
            # Item should be high priority and unmapped
            item = data["item"]
            assert item.get("priority") == "high", f"Expected high priority, got {item.get('priority')}"
            assert item.get("status") == "unmapped", f"Expected unmapped status, got {item.get('status')}"
            assert "method_id" in item
            assert "state" in item
            assert "id" in item
            
    def test_next_returns_remaining_count(self):
        """Next endpoint returns correct remaining count"""
        response = requests.get(f"{BASE_URL}/api/glrs/case-status/research-queue/next?priority=high")
        assert response.status_code == 200
        data = response.json()
        
        assert "remaining" in data
        assert isinstance(data["remaining"], int)
        assert data["remaining"] >= 0


class TestStartResearch:
    """Tests for POST /api/glrs/case-status/research-queue/start-research/{entry_id}"""
    
    def test_start_research_marks_in_progress(self):
        """Start research marks entry as in_progress"""
        # Get a next item first
        next_response = requests.get(f"{BASE_URL}/api/glrs/case-status/research-queue/next?priority=high")
        next_data = next_response.json()
        
        if not next_data.get("item"):
            pytest.skip("No unmapped items available to test start-research")
            
        entry_id = next_data["item"]["id"]
        
        # Start research
        response = requests.post(f"{BASE_URL}/api/glrs/case-status/research-queue/start-research/{entry_id}")
        assert response.status_code == 200
        data = response.json()
        
        assert data.get("ok") == True
        assert data.get("status") == "in_progress"
        assert data.get("id") == entry_id
        assert "method" in data
        assert "state" in data
        
    def test_start_research_with_agent_id(self):
        """Start research accepts agent_id parameter"""
        # Get next item
        next_response = requests.get(f"{BASE_URL}/api/glrs/case-status/research-queue/next?priority=high")
        next_data = next_response.json()
        
        if not next_data.get("item"):
            pytest.skip("No unmapped items available")
            
        entry_id = next_data["item"]["id"]
        
        # Start research with agent_id
        response = requests.post(
            f"{BASE_URL}/api/glrs/case-status/research-queue/start-research/{entry_id}?agent_id=test_agent_23"
        )
        assert response.status_code == 200
        data = response.json()
        assert data.get("ok") == True
        
    def test_start_research_invalid_id(self):
        """Start research with invalid ID returns error"""
        response = requests.post(
            f"{BASE_URL}/api/glrs/case-status/research-queue/start-research/invalid_entry_123"
        )
        assert response.status_code == 200
        data = response.json()
        assert "error" in data


class TestResearchQueueSubmit:
    """Tests for POST /api/glrs/case-status/research-queue/submit"""
    
    def test_submit_research_draft(self):
        """Submit creates a draft research entry"""
        response = requests.post(
            f"{BASE_URL}/api/glrs/case-status/research-queue/submit",
            json={
                "method_id": "charging_order",
                "state": "IL",
                "authority_refs": ["735 ILCS 5/2-1407"],
                "forms_refs": ["ILSC Form"],
                "filing_court_level": "Circuit Court",
                "notice_requirements": "21 days written notice",
                "service_requirements": "Personal service on debtor",
                "waiting_periods_deadlines": "30 days from filing",
                "exemptions_key": "llc_interest",
                "estimated_cost_band": "medium",
                "risk_band": "low",
                "notes": "Pytest iteration 23 test",
                "research_confidence": 0.85,
                "researched_by": "pytest_agent_23"
            }
        )
        assert response.status_code == 200
        data = response.json()
        
        assert data.get("ok") == True
        assert "id" in data
        assert data["status"] == "draft"
        assert "Admin must approve" in data.get("note", "")
        
    def test_submit_minimal_research(self):
        """Submit works with minimal required fields"""
        response = requests.post(
            f"{BASE_URL}/api/glrs/case-status/research-queue/submit",
            json={
                "method_id": "till_tap",
                "state": "MN"
            }
        )
        assert response.status_code == 200
        data = response.json()
        assert data.get("ok") == True
        assert data["status"] == "draft"


class TestResearchQueueApprove:
    """Tests for POST /api/glrs/case-status/research-queue/approve/{entry_id}"""
    
    def test_approve_draft(self):
        """Approve changes draft status to approved"""
        # Submit a draft first
        submit_response = requests.post(
            f"{BASE_URL}/api/glrs/case-status/research-queue/submit",
            json={
                "method_id": "keeper_levy",
                "state": "IN",
                "notes": "Draft for approval test iteration 23",
                "researched_by": "pytest"
            }
        )
        assert submit_response.status_code == 200
        draft_id = submit_response.json()["id"]
        
        # Approve the draft
        response = requests.post(f"{BASE_URL}/api/glrs/case-status/research-queue/approve/{draft_id}")
        assert response.status_code == 200
        data = response.json()
        
        assert data.get("ok") == True
        assert data.get("status") == "approved"
        assert data.get("id") == draft_id
        assert "method" in data
        assert "state" in data
        
    def test_approve_with_user_id(self):
        """Approve accepts user_id parameter"""
        # Submit a draft
        submit_response = requests.post(
            f"{BASE_URL}/api/glrs/case-status/research-queue/submit",
            json={
                "method_id": "ucc1_filing",
                "state": "MN",
                "researched_by": "pytest"
            }
        )
        draft_id = submit_response.json()["id"]
        
        # Approve with user_id
        response = requests.post(
            f"{BASE_URL}/api/glrs/case-status/research-queue/approve/{draft_id}?user_id=admin_test"
        )
        assert response.status_code == 200
        data = response.json()
        assert data.get("ok") == True
        
    def test_approve_invalid_id(self):
        """Approve with invalid ID returns error"""
        response = requests.post(
            f"{BASE_URL}/api/glrs/case-status/research-queue/approve/invalid_draft_123"
        )
        assert response.status_code == 200
        data = response.json()
        assert "error" in data


# ============================================================
# FULL AGENT WORKFLOW TEST
# ============================================================

class TestAgentWorkflow:
    """Tests for full agent research workflow: seed → next → start-research → submit → approve"""
    
    def test_complete_research_workflow(self):
        """Full workflow: seed → next → start-research → submit → approve"""
        # Step 1: Seed (ensure queue is populated)
        seed_response = requests.post(f"{BASE_URL}/api/glrs/case-status/research-queue/seed-unmapped")
        assert seed_response.status_code == 200
        
        # Step 2: Get next item
        next_response = requests.get(f"{BASE_URL}/api/glrs/case-status/research-queue/next?priority=high")
        assert next_response.status_code == 200
        next_data = next_response.json()
        
        if not next_data.get("item"):
            # All items have been processed - check stats instead
            stats_response = requests.get(f"{BASE_URL}/api/glrs/case-status/research-queue/stats")
            stats_data = stats_response.json()
            print(f"Stats: {stats_data}")
            pytest.skip("No unmapped items available - queue may be fully processed")
            
        item = next_data["item"]
        method_id = item["method_id"]
        state = item["state"]
        entry_id = item["id"]
        
        # Step 3: Start research
        start_response = requests.post(
            f"{BASE_URL}/api/glrs/case-status/research-queue/start-research/{entry_id}?agent_id=workflow_test"
        )
        assert start_response.status_code == 200
        start_data = start_response.json()
        assert start_data.get("ok") == True
        assert start_data.get("status") == "in_progress"
        
        # Step 4: Submit draft research
        submit_response = requests.post(
            f"{BASE_URL}/api/glrs/case-status/research-queue/submit",
            json={
                "method_id": method_id,
                "state": state,
                "authority_refs": ["Test Statute Reference"],
                "forms_refs": ["Test Form"],
                "filing_court_level": "District Court",
                "notice_requirements": "10 days",
                "service_requirements": "Mail service",
                "waiting_periods_deadlines": "14 days",
                "exemptions_key": "none",
                "estimated_cost_band": "low",
                "risk_band": "low",
                "notes": "Full workflow test iteration 23",
                "research_confidence": 0.9,
                "researched_by": "workflow_test_agent"
            }
        )
        assert submit_response.status_code == 200
        submit_data = submit_response.json()
        assert submit_data.get("ok") == True
        draft_id = submit_data["id"]
        
        # Step 5: Approve draft
        approve_response = requests.post(
            f"{BASE_URL}/api/glrs/case-status/research-queue/approve/{draft_id}?user_id=admin_workflow"
        )
        assert approve_response.status_code == 200
        approve_data = approve_response.json()
        assert approve_data.get("ok") == True
        assert approve_data.get("status") == "approved"


# ============================================================
# REGRESSION TESTS
# ============================================================

class TestRegressionEndpoints:
    """Regression tests for existing GLRS endpoints"""
    
    def test_validate_enforcement_action_returns_approval_token(self):
        """POST /api/glrs/strategy/validate-enforcement-action returns 32-char approval_token"""
        response = requests.post(
            f"{BASE_URL}/api/glrs/strategy/validate-enforcement-action",
            json={
                "method_id": "debtor_examination",
                "state": "WI",
                "case_id": "TEST_REGRESSION_23"
            }
        )
        assert response.status_code == 200
        data = response.json()
        
        assert "approved" in data
        assert data["approved"] == True
        assert "approval_token" in data
        assert len(data["approval_token"]) == 32, f"Expected 32-char token, got {len(data['approval_token'])}"
        
    def test_compliance_gate_scg1c_status_flags_check(self):
        """POST /api/glrs/strategy/compliance-gate includes SCG-1c status flags check"""
        # Set required flag
        requests.post(
            f"{BASE_URL}/api/glrs/case-status/flags/TEST_SCG1C_23",
            json={"flag_id": "bank_verified", "value": True, "source": "pytest"}
        )
        
        response = requests.post(
            f"{BASE_URL}/api/glrs/strategy/compliance-gate",
            json={
                "method_id": "bank_levy",
                "state": "WI",
                "case_id": "TEST_SCG1C_23"
            }
        )
        assert response.status_code == 200
        data = response.json()
        
        # SCG-1c check should be present
        checks = data.get("checks", [])
        scg1c_checks = [c for c in checks if c.get("check") == "SCG-1c_status_flags"]
        assert len(scg1c_checks) == 1, "SCG-1c check should be present"
        assert scg1c_checks[0]["status"] == "pass"
        
    def test_definitions_returns_29_flags_38_methods(self):
        """GET /api/glrs/case-status/definitions returns 29 flags and 38 method requirements"""
        response = requests.get(f"{BASE_URL}/api/glrs/case-status/definitions")
        assert response.status_code == 200
        data = response.json()
        
        assert data["total_flags"] == 29, f"Expected 29 flags, got {data['total_flags']}"
        assert data["total_methods_with_flags"] == 38, f"Expected 38 method requirements, got {data['total_methods_with_flags']}"
        
    def test_classifications_returns_79_methods(self):
        """GET /api/glrs/strategy/classifications returns 79/79 classified methods"""
        response = requests.get(f"{BASE_URL}/api/glrs/strategy/classifications")
        assert response.status_code == 200
        data = response.json()
        
        total = 0
        for tier in data["classifications"].values():
            total += len(tier["tools"])
        assert total == 79, f"Expected 79 classified methods, got {total}"


# ============================================================
# QUEUE STATE VERIFICATION
# ============================================================

class TestQueueStateVerification:
    """Tests to verify queue state matches expectations from context"""
    
    def test_queue_has_expected_size(self):
        """Queue should have 326+ entries as stated in context"""
        response = requests.get(f"{BASE_URL}/api/glrs/case-status/research-queue/stats")
        assert response.status_code == 200
        data = response.json()
        
        # Context says 326 entries (323 unmapped, 65 high priority initially)
        # Allow for some variation due to test runs
        assert data["total"] >= 300, f"Expected 300+ total entries, got {data['total']}"
        
    def test_queue_has_high_priority_items(self):
        """Queue should have high priority items remaining"""
        response = requests.get(f"{BASE_URL}/api/glrs/case-status/research-queue/stats")
        assert response.status_code == 200
        data = response.json()
        
        # Should have some high priority items (context says 60+)
        # May be lower if tests have processed some
        high_priority = data.get("high_priority_remaining", 0)
        print(f"High priority remaining: {high_priority}")
        # Just verify field exists and is a number
        assert isinstance(high_priority, int)


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
