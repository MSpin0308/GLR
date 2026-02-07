"""
Test suite for Monitoring and Security API endpoints
Tests the new /api/mission/monitoring/* and /api/mission/security/* endpoints
"""

import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')


class TestMonitoringHealth:
    """Tests for /api/mission/monitoring/health endpoint - real system metrics"""

    def test_monitoring_health_returns_200(self):
        """GET /api/mission/monitoring/health should return 200"""
        response = requests.get(f"{BASE_URL}/api/mission/monitoring/health")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print(f"✓ Health endpoint returned 200")

    def test_monitoring_health_has_status(self):
        """Health response should have status field (healthy/degraded/critical)"""
        response = requests.get(f"{BASE_URL}/api/mission/monitoring/health")
        data = response.json()
        assert "status" in data, "Response missing 'status' field"
        assert data["status"] in ["healthy", "degraded", "critical"], f"Invalid status: {data['status']}"
        print(f"✓ Health status: {data['status']}")

    def test_monitoring_health_has_services(self):
        """Health response should have services with running/total counts"""
        response = requests.get(f"{BASE_URL}/api/mission/monitoring/health")
        data = response.json()
        assert "services" in data, "Response missing 'services' field"
        services = data["services"]
        assert "running" in services, "Services missing 'running' count"
        assert "total" in services, "Services missing 'total' count"
        assert "list" in services, "Services missing 'list' array"
        assert isinstance(services["list"], list), "Services list should be an array"
        print(f"✓ Services: {services['running']}/{services['total']} running")

    def test_monitoring_health_has_real_metrics(self):
        """Health response should have real CPU/memory/disk metrics"""
        response = requests.get(f"{BASE_URL}/api/mission/monitoring/health")
        data = response.json()
        assert "metrics" in data, "Response missing 'metrics' field"
        metrics = data["metrics"]
        
        # CPU validation
        assert "cpu_percent" in metrics, "Metrics missing cpu_percent"
        assert 0 <= metrics["cpu_percent"] <= 100, f"CPU percent out of range: {metrics['cpu_percent']}"
        
        # Memory validation
        assert "memory_used_mb" in metrics, "Metrics missing memory_used_mb"
        assert metrics["memory_used_mb"] > 0, f"Memory used should be > 0: {metrics['memory_used_mb']}"
        
        # Disk validation
        assert "disk_used_gb" in metrics, "Metrics missing disk_used_gb"
        assert metrics["disk_used_gb"] > 0, f"Disk used should be > 0: {metrics['disk_used_gb']}"
        
        print(f"✓ Real metrics: CPU={metrics['cpu_percent']}%, Mem={metrics['memory_used_mb']}MB, Disk={metrics['disk_used_gb']}GB")

    def test_monitoring_health_has_agents(self):
        """Health response should have agents info"""
        response = requests.get(f"{BASE_URL}/api/mission/monitoring/health")
        data = response.json()
        assert "agents" in data, "Response missing 'agents' field"
        assert "total_agents" in data["agents"], "Agents missing 'total_agents' count"
        print(f"✓ Total agents: {data['agents']['total_agents']}")

    def test_monitoring_health_has_timestamp(self):
        """Health response should have ISO timestamp"""
        response = requests.get(f"{BASE_URL}/api/mission/monitoring/health")
        data = response.json()
        assert "timestamp" in data, "Response missing 'timestamp' field"
        # Check timestamp is ISO format (contains T and +)
        assert "T" in data["timestamp"], "Timestamp should be ISO format"
        print(f"✓ Timestamp: {data['timestamp']}")


class TestMonitoringServices:
    """Tests for /api/mission/monitoring/services endpoint - supervisor services"""

    def test_services_returns_200(self):
        """GET /api/mission/monitoring/services should return 200"""
        response = requests.get(f"{BASE_URL}/api/mission/monitoring/services")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print(f"✓ Services endpoint returned 200")

    def test_services_has_list(self):
        """Services response should have services array"""
        response = requests.get(f"{BASE_URL}/api/mission/monitoring/services")
        data = response.json()
        assert "services" in data, "Response missing 'services' field"
        assert isinstance(data["services"], list), "Services should be an array"
        assert len(data["services"]) >= 5, f"Expected at least 5 services, got {len(data['services'])}"
        print(f"✓ Found {len(data['services'])} supervisor services")

    def test_services_have_required_fields(self):
        """Each service should have id, name, status"""
        response = requests.get(f"{BASE_URL}/api/mission/monitoring/services")
        data = response.json()
        for service in data["services"]:
            assert "id" in service, f"Service missing 'id': {service}"
            assert "name" in service, f"Service missing 'name': {service}"
            assert "status" in service, f"Service missing 'status': {service}"
            assert service["status"] in ["running", "stopped"], f"Invalid status: {service['status']}"
        print(f"✓ All services have required fields (id, name, status)")

    def test_services_include_backend_frontend(self):
        """Services should include backend and frontend"""
        response = requests.get(f"{BASE_URL}/api/mission/monitoring/services")
        data = response.json()
        service_ids = [s["id"] for s in data["services"]]
        assert "backend" in service_ids, "Missing backend service"
        assert "frontend" in service_ids, "Missing frontend service"
        print(f"✓ Backend and frontend services present")


class TestMonitoringMetrics:
    """Tests for /api/mission/monitoring/metrics endpoint - CPU/memory/disk"""

    def test_metrics_returns_200(self):
        """GET /api/mission/monitoring/metrics should return 200"""
        response = requests.get(f"{BASE_URL}/api/mission/monitoring/metrics")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print(f"✓ Metrics endpoint returned 200")

    def test_metrics_has_cpu(self):
        """Metrics should have cpu_percent < 100"""
        response = requests.get(f"{BASE_URL}/api/mission/monitoring/metrics")
        data = response.json()
        assert "cpu_percent" in data, "Response missing 'cpu_percent'"
        assert 0 <= data["cpu_percent"] <= 100, f"CPU percent out of range: {data['cpu_percent']}"
        print(f"✓ CPU: {data['cpu_percent']}%")

    def test_metrics_has_memory(self):
        """Metrics should have memory stats > 0"""
        response = requests.get(f"{BASE_URL}/api/mission/monitoring/metrics")
        data = response.json()
        assert "memory_used_mb" in data, "Response missing 'memory_used_mb'"
        assert "memory_total_mb" in data, "Response missing 'memory_total_mb'"
        assert "memory_percent" in data, "Response missing 'memory_percent'"
        assert data["memory_used_mb"] > 0, f"Memory used should be > 0"
        assert data["memory_total_mb"] > 0, f"Memory total should be > 0"
        print(f"✓ Memory: {data['memory_used_mb']}/{data['memory_total_mb']} MB ({data['memory_percent']}%)")

    def test_metrics_has_disk(self):
        """Metrics should have disk stats > 0"""
        response = requests.get(f"{BASE_URL}/api/mission/monitoring/metrics")
        data = response.json()
        assert "disk_used_gb" in data, "Response missing 'disk_used_gb'"
        assert "disk_total_gb" in data, "Response missing 'disk_total_gb'"
        assert "disk_percent" in data, "Response missing 'disk_percent'"
        assert data["disk_used_gb"] > 0, f"Disk used should be > 0"
        assert data["disk_total_gb"] > 0, f"Disk total should be > 0"
        print(f"✓ Disk: {data['disk_used_gb']}/{data['disk_total_gb']} GB ({data['disk_percent']}%)")

    def test_metrics_has_load_avg(self):
        """Metrics should have load_avg array"""
        response = requests.get(f"{BASE_URL}/api/mission/monitoring/metrics")
        data = response.json()
        assert "load_avg" in data, "Response missing 'load_avg'"
        assert isinstance(data["load_avg"], list), "load_avg should be an array"
        assert len(data["load_avg"]) == 3, f"load_avg should have 3 values: {data['load_avg']}"
        print(f"✓ Load average: {data['load_avg']}")


class TestSecurityStatus:
    """Tests for /api/mission/security/status endpoint - security checks"""

    def test_security_status_returns_200(self):
        """GET /api/mission/security/status should return 200"""
        response = requests.get(f"{BASE_URL}/api/mission/security/status")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print(f"✓ Security status endpoint returned 200")

    def test_security_has_overall_status(self):
        """Security response should have overall status"""
        response = requests.get(f"{BASE_URL}/api/mission/security/status")
        data = response.json()
        assert "overall" in data, "Response missing 'overall' field"
        assert data["overall"] in ["secure", "review"], f"Invalid overall status: {data['overall']}"
        print(f"✓ Overall security status: {data['overall']}")

    def test_security_has_checks_array(self):
        """Security response should have checks array with 8 items"""
        response = requests.get(f"{BASE_URL}/api/mission/security/status")
        data = response.json()
        assert "checks" in data, "Response missing 'checks' field"
        assert isinstance(data["checks"], list), "Checks should be an array"
        assert len(data["checks"]) == 8, f"Expected 8 security checks, got {len(data['checks'])}"
        print(f"✓ Found {len(data['checks'])} security checks")

    def test_security_checks_have_required_fields(self):
        """Each security check should have id, label, status, description"""
        response = requests.get(f"{BASE_URL}/api/mission/security/status")
        data = response.json()
        for check in data["checks"]:
            assert "id" in check, f"Check missing 'id': {check}"
            assert "label" in check, f"Check missing 'label': {check}"
            assert "status" in check, f"Check missing 'status': {check}"
            assert "description" in check, f"Check missing 'description': {check}"
            assert check["status"] in ["pass", "warning", "fail"], f"Invalid status: {check['status']}"
        print(f"✓ All checks have required fields")

    def test_security_summary_correct(self):
        """Security summary should have passed/warnings/failed/total"""
        response = requests.get(f"{BASE_URL}/api/mission/security/status")
        data = response.json()
        assert "summary" in data, "Response missing 'summary' field"
        summary = data["summary"]
        assert "passed" in summary, "Summary missing 'passed'"
        assert "warnings" in summary, "Summary missing 'warnings'"
        assert "failed" in summary, "Summary missing 'failed'"
        assert "total" in summary, "Summary missing 'total'"
        assert summary["total"] == 8, f"Expected total=8, got {summary['total']}"
        # Verify passed >= 7 (7 or 8 based on gateway status)
        assert summary["passed"] >= 7, f"Expected at least 7 passed checks, got {summary['passed']}"
        print(f"✓ Summary: {summary['passed']}/{summary['total']} passed, {summary['warnings']} warnings")

    def test_security_has_api_providers(self):
        """Security response should have api_providers list"""
        response = requests.get(f"{BASE_URL}/api/mission/security/status")
        data = response.json()
        assert "api_providers" in data, "Response missing 'api_providers' field"
        providers = data["api_providers"]
        assert isinstance(providers, list), "api_providers should be an array"
        assert len(providers) == 3, f"Expected 3 providers, got {len(providers)}"
        print(f"✓ API providers: {providers}")

    def test_security_has_gateway_auth(self):
        """Security response should have gateway_auth info"""
        response = requests.get(f"{BASE_URL}/api/mission/security/status")
        data = response.json()
        assert "gateway_auth" in data, "Response missing 'gateway_auth' field"
        gw = data["gateway_auth"]
        assert "mode" in gw, "gateway_auth missing 'mode'"
        assert "has_token" in gw, "gateway_auth missing 'has_token'"
        assert gw["mode"] == "token", f"Expected mode=token, got {gw['mode']}"
        print(f"✓ Gateway auth mode: {gw['mode']}, has_token: {gw['has_token']}")

    def test_security_cors_warning(self):
        """CORS check should have warning status (origins=*)"""
        response = requests.get(f"{BASE_URL}/api/mission/security/status")
        data = response.json()
        cors_check = next((c for c in data["checks"] if c["id"] == "cors"), None)
        assert cors_check is not None, "Missing CORS check"
        assert cors_check["status"] == "warning", f"Expected CORS warning, got {cors_check['status']}"
        print(f"✓ CORS check has warning status as expected")


class TestSecurityAudit:
    """Tests for /api/mission/security/audit endpoint - audit log"""

    def test_audit_get_returns_200(self):
        """GET /api/mission/security/audit should return 200"""
        response = requests.get(f"{BASE_URL}/api/mission/security/audit")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print(f"✓ Audit GET endpoint returned 200")

    def test_audit_has_entries_and_total(self):
        """Audit response should have entries array and total count"""
        response = requests.get(f"{BASE_URL}/api/mission/security/audit")
        data = response.json()
        assert "entries" in data, "Response missing 'entries' field"
        assert "total" in data, "Response missing 'total' field"
        assert isinstance(data["entries"], list), "Entries should be an array"
        print(f"✓ Audit log has {data['total']} entries")

    def test_audit_post_adds_entry(self):
        """POST /api/mission/security/audit should add an entry"""
        unique_id = f"test_{int(time.time())}"
        response = requests.post(
            f"{BASE_URL}/api/mission/security/audit",
            params={"action": f"pytest_{unique_id}", "details": "Test entry from pytest", "severity": "low"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert data.get("ok") == True, f"Expected ok=True, got {data}"
        print(f"✓ POST audit entry succeeded")

    def test_audit_entry_persists(self):
        """Verify audit entry was persisted"""
        unique_id = f"persist_test_{int(time.time())}"
        # Add entry
        requests.post(
            f"{BASE_URL}/api/mission/security/audit",
            params={"action": unique_id, "details": "Persistence test", "severity": "medium"}
        )
        # Verify it exists
        response = requests.get(f"{BASE_URL}/api/mission/security/audit")
        data = response.json()
        found = any(e.get("action") == unique_id for e in data["entries"])
        assert found, f"Audit entry '{unique_id}' not found in log"
        print(f"✓ Audit entry persisted correctly")

    def test_audit_entry_has_required_fields(self):
        """Audit entries should have action, details, severity, timestamp"""
        response = requests.get(f"{BASE_URL}/api/mission/security/audit")
        data = response.json()
        if data["entries"]:
            entry = data["entries"][0]
            assert "action" in entry, "Entry missing 'action'"
            assert "details" in entry, "Entry missing 'details'"
            assert "severity" in entry, "Entry missing 'severity'"
            assert "timestamp" in entry, "Entry missing 'timestamp'"
            print(f"✓ Audit entries have required fields")
        else:
            print(f"⚠ No entries to validate (empty audit log)")


class TestExistingEndpoints:
    """Verify existing endpoints still work after new additions"""

    def test_agents_endpoint_works(self):
        """GET /api/mission/agents should still work"""
        response = requests.get(f"{BASE_URL}/api/mission/agents")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert "agents" in data, "Response missing 'agents'"
        assert len(data["agents"]) >= 20, f"Expected at least 20 agents, got {len(data['agents'])}"
        print(f"✓ /api/mission/agents works ({len(data['agents'])} agents)")

    def test_capabilities_endpoint_works(self):
        """GET /api/mission/hub/capabilities should still work"""
        response = requests.get(f"{BASE_URL}/api/mission/hub/capabilities")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert "capabilities" in data, "Response missing 'capabilities'"
        print(f"✓ /api/mission/hub/capabilities works")

    def test_broadcast_endpoint_works(self):
        """POST /api/mission/hub/broadcast should still work"""
        response = requests.post(
            f"{BASE_URL}/api/mission/hub/broadcast",
            json={"message": "Test ping from pytest", "priority": "low"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print(f"✓ /api/mission/hub/broadcast works")

    def test_handoffs_endpoint_works(self):
        """GET /api/mission/hub/handoffs should still work"""
        response = requests.get(f"{BASE_URL}/api/mission/hub/handoffs")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert "handoffs" in data, "Response missing 'handoffs'"
        print(f"✓ /api/mission/hub/handoffs works")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
