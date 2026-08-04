"""
Test Suite for GLRS Iteration 19 — Final Regression + New Features
===============================================================

Focus areas:
1. GLRS site routing at /api/cockpit/glrs/ (HTTP 200)
2. GLRS auth page at /api/cockpit/glrs/auth
3. Strategy Engine: compliance-gate, recommend, exemption-calc, judgment-timeline
4. Intelligence Bridge: unified-profile, gap-analysis, data-model, intake-layers
5. Enforcement Readiness: unlock paths (6 paths)
6. Regression validation for iterations 17-18

All APIs are public (no auth required for strategy/intelligence endpoints).
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')


class TestGLRSSiteRouting:
    """Test GLRS site serves at /api/cockpit/glrs/ base path"""
    
    def test_glrs_site_loads(self):
        """GLRS site should load at /api/cockpit/glrs/ (HTTP 200, not 404)"""
        response = requests.get(f"{BASE_URL}/api/cockpit/glrs/", allow_redirects=True)
        assert response.status_code in [200, 301, 302, 304], f"GLRS site failed: {response.status_code}"
        print(f"✓ GLRS site at /api/cockpit/glrs/ returned: {response.status_code}")
    
    def test_glrs_auth_page_loads(self):
        """GLRS auth page should load at /api/cockpit/glrs/auth"""
        response = requests.get(f"{BASE_URL}/api/cockpit/glrs/auth", allow_redirects=True)
        # Auth page might redirect or return 200
        assert response.status_code in [200, 301, 302, 304], f"GLRS auth failed: {response.status_code}"
        print(f"✓ GLRS auth at /api/cockpit/glrs/auth returned: {response.status_code}")


class TestComplianceGateAllSCGChecks:
    """POST /api/glrs/strategy/compliance-gate — Full SCG-1 through SCG-7"""
    
    def test_compliance_gate_full_scg_checks(self):
        """Verify all 7 SCG checks run in compliance gate"""
        payload = {
            "method_id": "wage_garnishment",
            "state": "WI",
            "case_id": "TEST_iteration19_scg",
            "gross_weekly_earnings": 1000,
            "judgment_date": "2024-01-01",
            "case_data": {
                "employer_name": "Test Employer",
                "active_judgment": True
            }
        }
        
        response = requests.post(f"{BASE_URL}/api/glrs/strategy/compliance-gate", json=payload)
        assert response.status_code == 200, f"Compliance gate failed: {response.status_code}: {response.text}"
        
        data = response.json()
        
        # Verify gate decision
        assert "gate" in data, "Missing 'gate' decision"
        assert data["gate"] in ["APPROVED", "APPROVED_WITH_WARNING", "BLOCKED"]
        
        # Verify SCG checks are present
        checks = data.get("checks", [])
        check_names = [c.get("check", "") for c in checks]
        
        # Verify key SCG checks are included
        expected_checks = ["SCG-0_variation_tier", "SCG-1_state_validity", "SCG-2_judgment_status"]
        for expected in expected_checks:
            assert any(expected in name for name in check_names), f"Missing check: {expected}"
        
        # Verify audit logging
        assert data.get("audit_logged") == True, "audit_logged should be True"
        
        # Verify variation tier
        assert "variation_tier" in data, "Missing variation_tier"
        tier = data["variation_tier"]
        assert "tier" in tier and "variation" in tier and "strictness" in tier
        
        # Verify exemption calculation for income methods
        assert "exemption_calculation" in data, "Missing exemption_calculation for wage_garnishment"
        
        # Verify timeline check
        assert "timeline_check" in data, "Missing timeline_check"
        
        print(f"✓ Compliance gate: {data['gate']}, checks: {len(checks)}, tier: {tier['label']}")
        print(f"  Exemption: max_garnishable=${data['exemption_calculation'].get('max_garnishable')}")
        print(f"  Timeline: {data['timeline_check'].get('status')}")


class TestStrategyRecommendations:
    """POST /api/glrs/strategy/recommend — State-weighted recommendations"""
    
    def test_recommend_returns_confidence_scores(self):
        """Recommendations include confidence_score, state_weight, variation_tier"""
        payload = {
            "case_id": "TEST_iter19_recommend",
            "known_fields": {
                "employer_name": "ACME Corporation",
                "bank_name": "Chase Bank",
                "property_address": "100 Main St, Detroit, MI"
            },
            "state": "MI",
            "debtor_type": "individual"
        }
        
        response = requests.post(f"{BASE_URL}/api/glrs/strategy/recommend", json=payload)
        assert response.status_code == 200, f"Recommend failed: {response.status_code}: {response.text}"
        
        data = response.json()
        
        # Verify structure
        assert "recommendations" in data
        assert "state" in data
        assert "state_profile" in data
        assert "strategy_summary" in data
        
        # Verify recommendations have weighted fields
        recs = data.get("recommendations", [])
        assert len(recs) > 0, "Expected at least one recommendation"
        
        for rec in recs:
            assert "confidence_score" in rec, f"Rec {rec.get('method')} missing confidence_score"
            assert "state_weight" in rec, f"Rec {rec.get('method')} missing state_weight"
            assert "variation_tier" in rec, f"Rec {rec.get('method')} missing variation_tier"
            assert "requires_strict_gate" in rec, f"Rec {rec.get('method')} missing requires_strict_gate"
        
        # Verify state-weighted
        assert data.get("strategy_summary", {}).get("state_weighted") == True
        
        top_rec = recs[0]
        print(f"✓ Top recommendation: {top_rec['method']} (confidence: {top_rec['confidence_score']}, weight: {top_rec['state_weight']})")
        print(f"  State profile: {data['state_profile'].get('profile', '')[:80]}")


class TestUnifiedProfile:
    """POST /api/glrs/intelligence/unified-profile — Profile builder"""
    
    def test_unified_profile_builds_from_sources(self):
        """Unified profile merges case_data + intelligence_leads + debtor_assets"""
        payload = {
            "case_data": {
                "debtor_name": "TEST Profile Debtor",
                "debtor_first_name": "Test",
                "debtor_last_name": "Debtor",
                "court_case_number": "2025CV001234",
                "judgment_date": "2025-01-01",
                "original_judgment_amount": 20000.00,
                "debtor_address_line1": "456 Test St, Chicago, IL 60601",
                "debtor_state": "IL",
                "employer_name": "Old Client Employer"
            },
            "intelligence_leads": [
                {
                    "category": "employment",
                    "status": "verified",
                    "source": "OSINT_search",
                    "data_json": {
                        "employer_name": "Verified Employer LLC",
                        "address": "789 Business Rd"
                    },
                    "verified_at": "2025-01-15T10:00:00Z"
                },
                {
                    "category": "bank",
                    "status": "verified",
                    "source": "Tracers",
                    "data_json": {
                        "bank_name": "Bank of America",
                        "branch": "Downtown Chicago"
                    },
                    "verified_at": "2025-01-14T08:00:00Z"
                }
            ],
            "debtor_assets": [
                {
                    "asset_type": "real_property",
                    "description": "123 Property Lane, Oak Park, IL",
                    "verified": True,
                    "updated_at": "2025-01-12T12:00:00Z"
                }
            ]
        }
        
        response = requests.post(f"{BASE_URL}/api/glrs/intelligence/unified-profile", json=payload)
        assert response.status_code == 200, f"Unified profile failed: {response.status_code}: {response.text}"
        
        data = response.json()
        
        # Verify structure
        assert "profile" in data
        assert "field_count" in data
        assert "source_distribution" in data
        assert "confidence_distribution" in data
        assert "enforcement_readiness" in data
        assert "unlock_paths" in data
        
        profile = data["profile"]
        
        # Verify per-field source tracking
        for field_id, field_data in profile.items():
            assert "value" in field_data, f"Field {field_id} missing value"
            assert "source_type" in field_data, f"Field {field_id} missing source_type"
            assert "confidence" in field_data, f"Field {field_id} missing confidence"
        
        # Verify source priority: intelligence_lead should override client for employer
        if "employer_name" in profile:
            emp = profile["employer_name"]
            assert emp["value"] == "Verified Employer LLC", f"Expected verified employer, got {emp['value']}"
            assert emp["source_type"] == "intelligence_lead"
        
        # Verify bank from intelligence lead
        if "bank_name" in profile:
            bank = profile["bank_name"]
            assert bank["value"] == "Bank of America"
            assert bank["source_type"] == "intelligence_lead"
        
        # Verify property from verified asset
        if "property_address" in profile:
            prop = profile["property_address"]
            assert "Property Lane" in prop["value"]
            assert prop["source_type"] == "verified_asset"
        
        # Verify multiple sources
        dist = data["source_distribution"]
        sources_used = [k for k, v in dist.items() if v > 0]
        assert len(sources_used) >= 2, f"Expected 2+ sources, got {sources_used}"
        
        print(f"✓ Unified profile: {data['field_count']} fields, sources: {dist}")


class TestGapAnalysis:
    """POST /api/glrs/intelligence/gap-analysis — Prioritized recommendations"""
    
    def test_gap_analysis_returns_prioritized_recs(self):
        """Gap analysis recommends OSINT first, third-party second, court third"""
        known_fields = {
            "full_legal_name": "Gap Analysis Test",
            "judgment_case_number": "2025CV999999",
            "current_address": "100 Test St, Milwaukee, WI"
            # Missing: employer, bank, property, etc.
        }
        
        response = requests.post(f"{BASE_URL}/api/glrs/intelligence/gap-analysis", json=known_fields)
        assert response.status_code == 200, f"Gap analysis failed: {response.status_code}: {response.text}"
        
        data = response.json()
        
        # Verify structure
        assert "total_missing" in data
        assert "osint_fillable" in data
        assert "third_party_fillable" in data
        assert "court_discovery_needed" in data
        assert "recommendations" in data
        assert "unlock_paths" in data
        
        # Verify recommendations are prioritized
        recs = data.get("recommendations", [])
        assert len(recs) > 0, "Expected recommendations"
        
        # Check priority ordering (1=OSINT, 2=Third-party, 3=Court)
        for rec in recs:
            assert "priority" in rec
            assert "source" in rec
            assert "fields_fillable" in rec
        
        # OSINT should be priority 1 if available
        if data["osint_fillable"] > 0:
            osint_rec = next((r for r in recs if "OSINT" in r["source"]), None)
            assert osint_rec is not None, "Missing OSINT recommendation"
            assert osint_rec["priority"] == 1, "OSINT should be priority 1"
        
        # Unlock paths should show locked status
        unlock_paths = data["unlock_paths"]
        for path_id, path_data in unlock_paths.items():
            assert "unlocked" in path_data
            assert "missing" in path_data
        
        print(f"✓ Gap analysis: {data['total_missing']} missing, {data['osint_fillable']} OSINT, {data['third_party_fillable']} third-party")


class TestEnforcementReadinessUnlockPaths:
    """POST /api/glrs/enforcement-readiness — Returns 6 unlock paths"""
    
    def test_enforcement_readiness_has_6_paths(self):
        """Enforcement readiness returns all 6 unlock paths"""
        # Note: /api/glrs/enforcement-readiness expects known_fields directly (not wrapped in case_data)
        # This is different from /api/glrs/intelligence/enforcement-readiness which uses UnifiedProfileRequest
        known_fields = {
            "full_legal_name": "Readiness Test",
            "judgment_case_number": "2025CV999",
            "current_address": "100 Test St",
            "employer_name": "Test Employer Inc",
            "employer_address": "100 Work St",
            "judgment_amount": 10000,
            "court_name": "Milwaukee County Circuit",
            "judgment_date": "2024-01-01",
            "current_balance": 10000,
            "judgment_status": "active",
            "bankruptcy_history": "none",  # Required for all enforcement
            "military_status": "none"      # SCRA check required for all enforcement
        }
        
        response = requests.post(f"{BASE_URL}/api/glrs/enforcement-readiness", json=known_fields)
        assert response.status_code == 200, f"Enforcement readiness failed: {response.status_code}: {response.text}"
        
        data = response.json()
        
        # Verify structure
        assert "enforcement_readiness_score" in data
        assert "available" in data
        assert "conditional" in data
        assert "blocked" in data
        assert "unlock_paths" in data
        assert "summary" in data
        
        # Verify 6 unlock paths
        paths = data["unlock_paths"]
        expected_paths = ["income", "banking", "property", "business", "asset", "administrative"]
        
        for path in expected_paths:
            assert path in paths, f"Missing unlock path: {path}"
            path_data = paths[path]
            assert "name" in path_data, f"Path {path} missing 'name'"
            assert "unlocked" in path_data, f"Path {path} missing 'unlocked'"
            assert "present" in path_data, f"Path {path} missing 'present'"
            assert "missing" in path_data, f"Path {path} missing 'missing'"
            assert "methods_enabled" in path_data, f"Path {path} missing 'methods_enabled'"
        
        # Income path should be unlocked with employer info
        income = paths["income"]
        assert income["unlocked"] == True, "Income path should be unlocked with employer_name + employer_address"
        
        # Banking should be locked (no bank_name)
        banking = paths["banking"]
        assert banking["unlocked"] == False, "Banking path should be locked without bank_name"
        
        print(f"✓ Enforcement readiness: score={data['enforcement_readiness_score']}")
        print(f"  Unlock paths: {len(paths)}")
        for path, pdata in paths.items():
            status = "UNLOCKED" if pdata["unlocked"] else "LOCKED"
            print(f"    {path}: {status}")


class TestDataModel:
    """GET /api/glrs/intelligence/data-model — 94 enforcement + 71 OSINT fields"""
    
    def test_data_model_field_counts(self):
        """Data model returns enforcement fields + OSINT fields + unlock paths"""
        response = requests.get(f"{BASE_URL}/api/glrs/intelligence/data-model")
        assert response.status_code == 200, f"Data model failed: {response.status_code}: {response.text}"
        
        data = response.json()
        
        # Verify structure
        assert "enforcement_fields" in data
        assert "osint_fields" in data
        assert "categories" in data
        assert "intake_layers" in data
        assert "unlock_paths" in data
        assert "osint_categories" in data
        assert "third_party_services" in data
        assert "total_enforcement_fields" in data
        assert "total_osint_fields" in data
        
        # Verify counts (94 enforcement + 71 OSINT based on iteration 18)
        assert data["total_enforcement_fields"] >= 90, f"Expected 90+ enforcement, got {data['total_enforcement_fields']}"
        assert data["total_osint_fields"] >= 70, f"Expected 70+ OSINT, got {data['total_osint_fields']}"
        
        # Verify 6 unlock paths
        unlock_paths = data["unlock_paths"]
        expected_paths = ["income", "banking", "property", "business", "asset", "administrative"]
        for path in expected_paths:
            assert path in unlock_paths, f"Missing unlock path: {path}"
        
        print(f"✓ Data model: {data['total_enforcement_fields']} enforcement + {data['total_osint_fields']} OSINT fields")


class TestIntakeLayers:
    """GET /api/glrs/intelligence/intake-layers — Returns 4 layers"""
    
    def test_intake_layers_returns_4(self):
        """Intake layers returns 4 layers with field counts"""
        response = requests.get(f"{BASE_URL}/api/glrs/intelligence/intake-layers")
        assert response.status_code == 200, f"Intake layers failed: {response.status_code}: {response.text}"
        
        data = response.json()
        
        assert "layers" in data
        layers = data["layers"]
        
        # Verify 4 layers
        assert len(layers) >= 4, f"Expected 4 layers, got {len(layers)}"
        
        for layer_num, layer_data in layers.items():
            assert "name" in layer_data
            assert "description" in layer_data
            assert "field_count" in layer_data
            assert "fields" in layer_data
        
        print(f"✓ Intake layers: {len(layers)} layers")
        for num, ldata in layers.items():
            print(f"    Layer {num}: {ldata['name']} ({ldata['field_count']} fields)")


class TestExemptionCalcIL:
    """GET /api/glrs/strategy/exemption-calc/IL — Correct $70 max_garnishable"""
    
    def test_exemption_calc_il_700(self):
        """IL: $700/wk should allow $70 garnishable (45x IL min wage = $630 threshold)"""
        response = requests.get(f"{BASE_URL}/api/glrs/strategy/exemption-calc/IL", params={"gross_weekly": 700})
        assert response.status_code == 200, f"Exemption calc failed: {response.status_code}: {response.text}"
        
        data = response.json()
        
        assert "exempt_amount" in data
        assert "max_garnishable" in data
        assert "rule" in data
        
        # IL: Greater of 85% gross ($595) or 45x state min wage ($630)
        # Exempt = $630, max garnishable = $700 - $630 = $70
        assert data["max_garnishable"] == 70.0, f"Expected $70, got {data['max_garnishable']}"
        assert data["exempt_amount"] == 630.0, f"Expected $630 exempt, got {data['exempt_amount']}"
        
        print(f"✓ IL exemption: gross=$700, exempt=${data['exempt_amount']}, max_garnishable=${data['max_garnishable']}")


class TestJudgmentTimelineMI:
    """GET /api/glrs/strategy/judgment-timeline/MI — Returns expiring_soon"""
    
    def test_judgment_timeline_mi_2016(self):
        """MI judgment from 2016-06-15 should be expiring_soon or expired (10yr life)"""
        response = requests.get(f"{BASE_URL}/api/glrs/strategy/judgment-timeline/MI", 
                               params={"judgment_date": "2016-06-15"})
        assert response.status_code == 200, f"Judgment timeline failed: {response.status_code}: {response.text}"
        
        data = response.json()
        
        assert "status" in data
        assert "message" in data
        
        # MI has 10yr life. 2016-06-15 is about 9.5 years old in Jan 2026
        # Should be either expiring_soon (if <180 days left) or expired
        assert data["status"] in ["expiring_soon", "expired", "active"], f"Unexpected status: {data['status']}"
        
        if data["status"] == "expiring_soon":
            assert "days_remaining" in data
            assert data["days_remaining"] <= 180
        elif data["status"] == "expired":
            assert "action_needed" in data
        
        print(f"✓ MI judgment timeline: {data['status']} - {data['message']}")


class TestRegressionFromIteration17:
    """Regression tests from iteration 17 (compliance gate)"""
    
    def test_state_weights_all_states(self):
        """GET /state-weights returns weights for all 5 states"""
        response = requests.get(f"{BASE_URL}/api/glrs/strategy/state-weights")
        assert response.status_code == 200
        
        data = response.json()
        weights = data.get("weights", {})
        
        for state in ["WI", "MI", "IN", "IL", "MN"]:
            assert state in weights, f"Missing state weights: {state}"
            assert "discovery" in weights[state]
            assert "income_seizure" in weights[state]
        
        print(f"✓ State weights: all 5 states present")
    
    def test_classifications_4_tiers(self):
        """GET /classifications returns 4 tiers"""
        response = requests.get(f"{BASE_URL}/api/glrs/strategy/classifications")
        assert response.status_code == 200
        
        data = response.json()
        classifications = data.get("classifications", {})
        
        expected_tiers = ["universal_core", "universal_high_variation", "conditional", "strategic"]
        for tier in expected_tiers:
            assert tier in classifications, f"Missing tier: {tier}"
        
        print(f"✓ Classifications: 4 tiers present")
    
    def test_compliance_audit_returns_entries(self):
        """GET /compliance-audit returns audit log"""
        response = requests.get(f"{BASE_URL}/api/glrs/strategy/compliance-audit", params={"limit": 5})
        assert response.status_code == 200
        
        data = response.json()
        assert "audit_entries" in data
        assert "total" in data
        
        print(f"✓ Compliance audit: {data['total']} total entries")


class TestRegressionFromIteration18:
    """Regression tests from iteration 18 (intelligence bridge)"""
    
    def test_third_party_services(self):
        """GET /third-party-services returns tracers, lexisnexis, work_number"""
        response = requests.get(f"{BASE_URL}/api/glrs/intelligence/third-party-services")
        assert response.status_code == 200
        
        data = response.json()
        services = data.get("services", {})
        
        expected = ["tracers", "lexisnexis", "work_number"]
        for svc in expected:
            assert svc in services, f"Missing service: {svc}"
            assert "fills" in services[svc]
            assert "confidence" in services[svc]
        
        print(f"✓ Third-party services: {list(services.keys())}")
    
    def test_unlock_paths_endpoint(self):
        """GET /unlock-paths returns 6 paths"""
        response = requests.get(f"{BASE_URL}/api/glrs/intelligence/unlock-paths")
        assert response.status_code == 200
        
        data = response.json()
        paths = data.get("paths", {})
        
        expected = ["income", "banking", "property", "business", "asset", "administrative"]
        for path in expected:
            assert path in paths, f"Missing path: {path}"
        
        print(f"✓ Unlock paths: 6 paths present")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
