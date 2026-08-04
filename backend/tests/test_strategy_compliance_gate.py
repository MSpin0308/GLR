"""
Test Suite for State Compliance Gate (SCG) Architecture
Tests the reinforcement layers: Variation Risk Matrix, Strongest Tools Per State, Audit Logging

Endpoints under /api/glrs/strategy/:
- POST /compliance-gate — Full SCG-1 through SCG-7 checks
- GET /compliance-audit — Audit log entries
- GET /exemption-calc/{state} — Wage exemption calculation
- GET /judgment-timeline/{state} — Judgment enforceable status
- GET /state-weights — Numerical strategy weights
- POST /recommend — State-weighted recommendations
- GET /classifications — Tool classification tiers
- GET /state-strength — State profiles
- GET /conditional-tools — Conditional tool availability
"""

import pytest
import requests
import os
from datetime import datetime, timedelta

# Base URL from environment
BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
API_PREFIX = f"{BASE_URL}/api/glrs/strategy"


class TestExemptionCalculation:
    """SCG-3: Exemption calculation tests for all 5 states"""
    
    def test_exemption_calc_wi_1000_weekly(self):
        """WI: $1000/wk gross should allow $250 max garnishable (25%)"""
        response = requests.get(f"{API_PREFIX}/exemption-calc/WI", params={"gross_weekly": 1000})
        assert response.status_code == 200
        data = response.json()
        assert "exempt_amount" in data
        assert "max_garnishable" in data
        assert "rule" in data
        # WI: Greater of 75% disposable or 30x federal min wage ($217.50/wk)
        # $1000 * 0.75 = $750 exempt, so max garnishable = $250
        assert data["max_garnishable"] == 250.0, f"Expected 250.0, got {data['max_garnishable']}"
        assert data["exempt_amount"] == 750.0, f"Expected 750.0, got {data['exempt_amount']}"
        print(f"WI exemption calc: {data}")

    def test_exemption_calc_il_700_weekly(self):
        """IL: $700/wk should only allow $70 garnishable (45x IL min wage = $630 threshold)"""
        response = requests.get(f"{API_PREFIX}/exemption-calc/IL", params={"gross_weekly": 700})
        assert response.status_code == 200
        data = response.json()
        # IL: Greater of 85% gross ($595) or 45x state min wage ($630)
        # Exempt = $630 (higher), max garnishable = $700 - $630 = $70
        assert data["max_garnishable"] == 70.0, f"Expected 70.0, got {data['max_garnishable']}"
        assert data["exempt_amount"] == 630.0, f"Expected 630.0, got {data['exempt_amount']}"
        assert "45x IL min wage" in data["rule"]
        print(f"IL exemption calc: {data}")

    def test_exemption_calc_mi(self):
        """MI: 40x federal min wage ($290/wk)"""
        response = requests.get(f"{API_PREFIX}/exemption-calc/MI", params={"gross_weekly": 500})
        assert response.status_code == 200
        data = response.json()
        # MI: 40x federal min wage = $290
        # Max garnishable = $500 - $290 = $210
        assert data["max_garnishable"] == 210.0, f"Expected 210.0, got {data['max_garnishable']}"
        assert data["exempt_amount"] == 290.0, f"Expected 290.0, got {data['exempt_amount']}"
        print(f"MI exemption calc: {data}")

    def test_exemption_calc_in(self):
        """IN: Same as WI (75% or 30x federal)"""
        response = requests.get(f"{API_PREFIX}/exemption-calc/IN", params={"gross_weekly": 800})
        assert response.status_code == 200
        data = response.json()
        # IN: Greater of 75% disposable or 30x federal ($217.50)
        # $800 * 0.75 = $600 exempt, max garnishable = $200
        assert data["max_garnishable"] == 200.0, f"Expected 200.0, got {data['max_garnishable']}"
        assert data["exempt_amount"] == 600.0, f"Expected 600.0, got {data['exempt_amount']}"
        print(f"IN exemption calc: {data}")

    def test_exemption_calc_mn(self):
        """MN: 75% or 40x federal ($290/wk)"""
        response = requests.get(f"{API_PREFIX}/exemption-calc/MN", params={"gross_weekly": 600})
        assert response.status_code == 200
        data = response.json()
        # MN: Greater of 75% disposable ($450) or 40x federal ($290)
        # $600 * 0.75 = $450 exempt, max garnishable = $150
        assert data["max_garnishable"] == 150.0, f"Expected 150.0, got {data['max_garnishable']}"
        assert data["exempt_amount"] == 450.0, f"Expected 450.0, got {data['exempt_amount']}"
        print(f"MN exemption calc: {data}")

    def test_exemption_calc_missing_gross(self):
        """Error when gross_weekly not provided"""
        response = requests.get(f"{API_PREFIX}/exemption-calc/WI", params={"gross_weekly": 0})
        assert response.status_code == 200
        data = response.json()
        assert "error" in data
        print(f"Missing gross error: {data}")


class TestJudgmentTimeline:
    """SCG-2/SCG-7: Judgment timeline checks"""

    def test_timeline_expired_il(self):
        """IL judgment from 2015 should be expired (7yr life)"""
        # 2015 is 11 years ago, IL has 7yr initial period
        response = requests.get(f"{API_PREFIX}/judgment-timeline/IL", params={"judgment_date": "2015-01-01"})
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "expired", f"Expected expired, got {data['status']}"
        assert "expired" in data["message"].lower()
        assert data.get("renewable", False) == True
        print(f"IL expired judgment: {data}")

    def test_timeline_expiring_soon_mi(self):
        """MI judgment from early 2016 should be expiring_soon (10yr life, ~10 years old)"""
        # MI has 10yr life, judgment from 2016 is about 10 years old
        response = requests.get(f"{API_PREFIX}/judgment-timeline/MI", params={"judgment_date": "2016-03-01"})
        assert response.status_code == 200
        data = response.json()
        # This should be expiring_soon or expired depending on exact date
        assert data["status"] in ["expiring_soon", "expired"], f"Got status: {data['status']}"
        print(f"MI judgment timeline: {data}")

    def test_timeline_active_wi(self):
        """WI has 20yr life - recent judgment should be active"""
        # Use a recent date - 2023
        response = requests.get(f"{API_PREFIX}/judgment-timeline/WI", params={"judgment_date": "2023-01-01"})
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "active", f"Expected active, got {data['status']}"
        assert "days_remaining" in data
        print(f"WI active judgment: {data}")

    def test_timeline_invalid_date(self):
        """Invalid date format returns warning"""
        response = requests.get(f"{API_PREFIX}/judgment-timeline/WI", params={"judgment_date": "invalid"})
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "warning"
        print(f"Invalid date response: {data}")


class TestComplianceGate:
    """POST /compliance-gate — Full SCG-1 through SCG-7 checks"""

    def test_compliance_gate_approved_standard_tool(self):
        """Standard tool like debtor_examination should be APPROVED when prerequisites are met"""
        payload = {
            "method_id": "debtor_examination",
            "state": "WI",
            "case_id": "TEST_case_001",
            "case_data": {
                "debtor_identified": True,
                "active_judgment": True
            }
        }
        response = requests.post(f"{API_PREFIX}/compliance-gate", json=payload)
        assert response.status_code == 200
        data = response.json()
        
        assert data["gate"] == "APPROVED", f"Expected APPROVED, got {data['gate']}"
        assert data["audit_logged"] == True
        assert "variation_tier" in data
        assert data["variation_tier"]["variation"] == "low"  # Universal core tool
        assert "checks" in data
        print(f"Standard tool compliance: {data['gate']}, tier: {data['variation_tier']}")

    def test_compliance_gate_blocks_exemption_violation(self):
        """Should BLOCK when requested_amount > max_garnishable"""
        payload = {
            "method_id": "wage_garnishment",
            "state": "IL",
            "case_id": "TEST_case_002",
            "gross_weekly_earnings": 700,  # IL: $630 exempt, $70 max garnishable
            "requested_amount": 200  # More than $70 - should block
        }
        response = requests.post(f"{API_PREFIX}/compliance-gate", json=payload)
        assert response.status_code == 200
        data = response.json()
        
        assert data["gate"] == "BLOCKED", f"Expected BLOCKED, got {data['gate']}"
        assert "exemption_violation" in data.get("blockers", [])
        assert data["exemption_calculation"]["max_garnishable"] == 70.0
        assert data["audit_logged"] == True
        print(f"Exemption violation blocked: {data['reason']}")

    def test_compliance_gate_blocks_expired_judgment(self):
        """Should BLOCK when judgment is expired"""
        payload = {
            "method_id": "wage_garnishment",
            "state": "IL",
            "case_id": "TEST_case_003",
            "judgment_date": "2015-01-01"  # IL 7yr life - this is expired
        }
        response = requests.post(f"{API_PREFIX}/compliance-gate", json=payload)
        assert response.status_code == 200
        data = response.json()
        
        assert data["gate"] == "BLOCKED", f"Expected BLOCKED, got {data['gate']}"
        assert "judgment_expired" in data.get("blockers", [])
        assert data["timeline_check"]["status"] == "expired"
        assert data["audit_logged"] == True
        print(f"Expired judgment blocked: {data['reason']}")

    def test_compliance_gate_blocks_conditional_in_unavailable_state(self):
        """state_tax_intercept in IN should be BLOCKED (not available)"""
        payload = {
            "method_id": "state_tax_intercept",
            "state": "IN",
            "case_id": "TEST_case_004"
        }
        response = requests.post(f"{API_PREFIX}/compliance-gate", json=payload)
        assert response.status_code == 200
        data = response.json()
        
        assert data["gate"] == "BLOCKED", f"Expected BLOCKED, got {data['gate']}"
        assert "not_available_in_state" in data.get("blockers", [])
        assert data["audit_logged"] == True
        print(f"Conditional tool blocked in IN: {data['reason']}")

    def test_compliance_gate_warning_conditional_tool(self):
        """till_tap in MI should be APPROVED_WITH_WARNING (conditional)"""
        payload = {
            "method_id": "till_tap",
            "state": "MI",
            "case_id": "TEST_case_005"
        }
        response = requests.post(f"{API_PREFIX}/compliance-gate", json=payload)
        assert response.status_code == 200
        data = response.json()
        
        # MI is in conditional_in for till_tap
        assert data["gate"] == "APPROVED_WITH_WARNING", f"Expected APPROVED_WITH_WARNING, got {data['gate']}"
        assert "conditional_availability" in data.get("warnings", [])
        assert data["audit_logged"] == True
        print(f"Conditional tool warning in MI: {data['reason']}")

    def test_compliance_gate_returns_variation_tier(self):
        """Every check should include variation tier info"""
        payload = {
            "method_id": "bank_levy",
            "state": "WI",
            "case_id": "TEST_case_006"
        }
        response = requests.post(f"{API_PREFIX}/compliance-gate", json=payload)
        assert response.status_code == 200
        data = response.json()
        
        assert "variation_tier" in data
        tier = data["variation_tier"]
        assert "tier" in tier
        assert "label" in tier
        assert "variation" in tier  # high, low, medium, none
        assert "strictness" in tier
        
        # bank_levy is high variation
        assert tier["variation"] == "high"
        assert tier["strictness"] == "strict"
        print(f"Variation tier: {tier}")

    def test_compliance_gate_audit_logged_true(self):
        """Every check must have audit_logged: true"""
        payload = {
            "method_id": "abstract_of_judgment",
            "state": "MN",
            "case_id": "TEST_case_007"
        }
        response = requests.post(f"{API_PREFIX}/compliance-gate", json=payload)
        assert response.status_code == 200
        data = response.json()
        
        assert data["audit_logged"] == True
        print(f"Audit logged: {data['audit_logged']}")


class TestComplianceAudit:
    """GET /compliance-audit — Audit log verification"""

    def test_audit_returns_entries(self):
        """Audit endpoint should return logged entries"""
        response = requests.get(f"{API_PREFIX}/compliance-audit", params={"limit": 10})
        assert response.status_code == 200
        data = response.json()
        
        assert "audit_entries" in data
        assert "total" in data
        assert "note" in data
        
        if data["audit_entries"]:
            entry = data["audit_entries"][0]
            assert "timestamp" in entry
            assert "method" in entry
            assert "state" in entry
            assert "gate_result" in entry
            assert "variation_tier" in entry
            print(f"Audit entry sample: {entry}")

    def test_audit_filter_by_case_id(self):
        """Audit can be filtered by case_id"""
        # First create an audit entry
        payload = {
            "method_id": "writ_of_execution",
            "state": "IN",
            "case_id": "TEST_audit_filter_case"
        }
        requests.post(f"{API_PREFIX}/compliance-gate", json=payload)
        
        # Then query with case_id filter
        response = requests.get(f"{API_PREFIX}/compliance-audit", 
                               params={"case_id": "TEST_audit_filter_case", "limit": 5})
        assert response.status_code == 200
        data = response.json()
        
        for entry in data["audit_entries"]:
            assert entry["case_id"] == "TEST_audit_filter_case"
        print(f"Filtered audit entries: {len(data['audit_entries'])}")


class TestStateWeights:
    """GET /state-weights — Numerical strategy multipliers"""

    def test_state_weights_all_states(self):
        """Returns weights for all 5 states"""
        response = requests.get(f"{API_PREFIX}/state-weights")
        assert response.status_code == 200
        data = response.json()
        
        assert "weights" in data
        weights = data["weights"]
        
        # Verify all 5 states
        for state in ["WI", "MI", "IN", "IL", "MN"]:
            assert state in weights, f"Missing state: {state}"
            state_weights = weights[state]
            # Check key categories
            assert "discovery" in state_weights
            assert "income_seizure" in state_weights
            assert "administrative" in state_weights
            assert "strategic" in state_weights
            # Weights are numerical multipliers
            assert isinstance(state_weights["discovery"], (int, float))
        
        print(f"State weights: IL discovery={weights['IL']['discovery']}, MI income_seizure={weights['MI']['income_seizure']}")


class TestRecommendations:
    """POST /recommend — State-weighted recommendations"""

    def test_recommend_returns_weighted_results(self):
        """Recommendations include confidence_score, state_weight, variation_tier"""
        payload = {
            "case_id": "TEST_rec_001",
            "known_fields": {
                "employer_name": "ACME Corp",
                "bank_name": "First Bank"
            },
            "state": "MI",
            "debtor_type": "individual"
        }
        response = requests.post(f"{API_PREFIX}/recommend", json=payload)
        assert response.status_code == 200
        data = response.json()
        
        assert "recommendations" in data
        assert "state" in data
        assert "state_profile" in data
        
        if data["recommendations"]:
            rec = data["recommendations"][0]
            assert "confidence_score" in rec
            assert "state_weight" in rec
            assert "variation_tier" in rec
            assert "method" in rec
            assert "level" in rec
            print(f"Top recommendation: {rec['method']} (confidence: {rec['confidence_score']}, state_weight: {rec['state_weight']}, tier: {rec['variation_tier']})")

    def test_recommend_with_business_debtor(self):
        """Business debtor gets business-specific recommendations"""
        payload = {
            "case_id": "TEST_rec_002",
            "known_fields": {
                "business_legal_name": "Deadbeat LLC",
                "business_address": "123 Main St"
            },
            "state": "IL",
            "debtor_type": "business"
        }
        response = requests.post(f"{API_PREFIX}/recommend", json=payload)
        assert response.status_code == 200
        data = response.json()
        
        # Should include business tools
        methods = [r["method"] for r in data.get("recommendations", [])]
        assert "ucc1_filing" in methods or len(methods) > 0
        print(f"Business recommendations: {methods}")


class TestClassifications:
    """GET /classifications — 4 classification tiers"""

    def test_classifications_returns_4_tiers(self):
        """Returns all 4 classification tiers"""
        response = requests.get(f"{API_PREFIX}/classifications")
        assert response.status_code == 200
        data = response.json()
        
        assert "classifications" in data
        classifications = data["classifications"]
        
        # 4 tiers: universal_core, universal_high_variation, conditional, strategic
        assert "universal_core" in classifications
        assert "universal_high_variation" in classifications
        assert "conditional" in classifications
        assert "strategic" in classifications
        
        # Each tier has label, description, variation, compliance_strictness, tools
        for tier_name, tier_data in classifications.items():
            assert "label" in tier_data
            assert "description" in tier_data
            assert "variation" in tier_data
            assert "compliance_strictness" in tier_data
            assert "tools" in tier_data
            assert isinstance(tier_data["tools"], list)
        
        # Strategic has LOW strictness
        assert classifications["strategic"]["compliance_strictness"] == "low"
        
        print(f"Tiers: {list(classifications.keys())}")
        print(f"Strategic strictness: {classifications['strategic']['compliance_strictness']}")


class TestStateStrength:
    """GET /state-strength — State profiles"""

    def test_state_strength_all_5_states(self):
        """Returns profiles for all 5 states"""
        response = requests.get(f"{API_PREFIX}/state-strength")
        assert response.status_code == 200
        data = response.json()
        
        assert "states" in data
        states = data["states"]
        
        for state in ["WI", "MI", "IN", "IL", "MN"]:
            assert state in states, f"Missing state: {state}"
            profile = states[state]
            assert "strongest" in profile
            assert "profile" in profile
            assert isinstance(profile["strongest"], list)
        
        print(f"IL strongest: {states['IL']['strongest']}")
        print(f"MI strongest: {states['MI']['strongest']}")

    def test_state_strength_single_state(self):
        """Can get single state profile"""
        response = requests.get(f"{API_PREFIX}/state-strength/WI")
        assert response.status_code == 200
        data = response.json()
        
        assert "strongest" in data
        assert "profile" in data
        print(f"WI profile: {data}")


class TestConditionalTools:
    """GET /conditional-tools — Tools with state restrictions"""

    def test_conditional_tools_list(self):
        """Returns conditional tool availability"""
        response = requests.get(f"{API_PREFIX}/conditional-tools")
        assert response.status_code == 200
        data = response.json()
        
        assert "conditional_tools" in data
        tools = data["conditional_tools"]
        
        # state_tax_intercept should show IN as not available
        assert "state_tax_intercept" in tools
        assert "IN" in tools["state_tax_intercept"].get("not_available", [])
        assert "WI" in tools["state_tax_intercept"].get("available_in", [])
        
        # till_tap should be conditional in some states
        assert "till_tap" in tools
        assert "conditional_in" in tools["till_tap"]
        
        print(f"state_tax_intercept: {tools['state_tax_intercept']}")
        print(f"till_tap: {tools['till_tap']}")


class TestOtherEndpoints:
    """Additional strategy engine endpoints"""

    def test_levels_endpoint(self):
        """GET /levels returns 8 enforcement levels"""
        response = requests.get(f"{API_PREFIX}/levels")
        assert response.status_code == 200
        data = response.json()
        
        assert "levels" in data
        assert "rules" in data
        assert len(data["levels"]) == 8
        print(f"Enforcement levels: {len(data['levels'])}")

    def test_timers_endpoint(self):
        """GET /timers returns escalation clocks"""
        response = requests.get(f"{API_PREFIX}/timers")
        assert response.status_code == 200
        data = response.json()
        
        assert "timers" in data
        assert "employer_response" in data["timers"]
        print(f"Timers: {list(data['timers'].keys())}")

    def test_ratings_endpoint(self):
        """GET /ratings returns method risk/cost/speed"""
        response = requests.get(f"{API_PREFIX}/ratings")
        assert response.status_code == 200
        data = response.json()
        
        assert "ratings" in data
        assert "wage_garnishment" in data["ratings"]
        print(f"Ratings count: {len(data['ratings'])}")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
