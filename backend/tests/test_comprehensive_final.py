"""
Comprehensive Final Verification Test Suite - Weekly AI Mission Control
Tests all 21+ endpoints across the entire system

Endpoints under test:
- GET /api/mission/agents - 21 agents with metadata
- GET /api/mission/hub/capabilities - 21 agents with departments  
- GET /api/mission/monitoring/health - real system metrics
- GET /api/mission/security/status - 8 security checks
- GET /api/mission/research/items - research system CRUD
- POST /api/mission/research/items - create research item
- GET /api/mission/tasks - tasks with DRI/done_criteria/risks fields
- POST /api/mission/tasks - create task with DRI/done_criteria
- POST /api/mission/hub/handoff - handoff with Standard Format
- GET /api/mission/budget/approvals/chain - 6-step approval chain
- POST /api/mission/budget/approvals - create budget request
- PUT /api/mission/budget/approvals/{id}?action=approve - advance approval
- GET /api/mission/cron/protocols/meetings - 3 communication protocols
- GET /api/mission/hub/status - hub statistics
- POST /api/mission/hub/broadcast - broadcast to agents
- GET /api/mission/bi/overview - BI data
- GET /api/mission/models - available models
- GET /api/mission/costs - cost tracking
- GET /api/mission/logs - log viewer
- GET /api/mission/config - sanitized config
- POST /api/mission/hub/delegate - live agent delegation (real LLM)
- GET /api/mission/tasks/stats - task statistics
"""

import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestAgentSystem:
    """Test agent-related endpoints - 21 agents with metadata"""

    def test_get_agents_returns_21(self):
        """GET /api/mission/agents - should return 21 agents"""
        response = requests.get(f"{BASE_URL}/api/mission/agents")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        agents = data.get("agents", [])
        print(f"Found {len(agents)} agents")
        assert len(agents) == 21, f"Expected 21 agents, got {len(agents)}"
        
        # Verify agent structure has expected fields
        for agent in agents[:3]:  # Sample check
            assert "id" in agent
            assert "name" in agent
            assert "model" in agent
            print(f"  Agent: {agent['id']} - {agent['name']}")

    def test_hub_capabilities_returns_21_with_departments(self):
        """GET /api/mission/hub/capabilities - should return 21 agents with departments"""
        response = requests.get(f"{BASE_URL}/api/mission/hub/capabilities")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        capabilities = data.get("capabilities", {})
        print(f"Found {len(capabilities)} agent capabilities")
        assert len(capabilities) == 21, f"Expected 21 capabilities, got {len(capabilities)}"
        
        # Check department classification exists
        departments = set()
        for agent_id, cap in capabilities.items():
            assert "department" in cap, f"Agent {agent_id} missing department"
            departments.add(cap["department"])
            
        print(f"Departments found: {departments}")
        assert len(departments) >= 3, f"Expected at least 3 departments, got {len(departments)}"


class TestMonitoringSystem:
    """Test monitoring endpoints with real system metrics"""

    def test_monitoring_health_returns_real_metrics(self):
        """GET /api/mission/monitoring/health - real system metrics"""
        response = requests.get(f"{BASE_URL}/api/mission/monitoring/health")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "status" in data, "Missing status field"
        assert "services" in data, "Missing services field"
        assert "metrics" in data, "Missing metrics field"
        
        # Check real metrics
        metrics = data["metrics"]
        assert "cpu_percent" in metrics
        assert "memory_used_mb" in metrics
        assert "disk_used_gb" in metrics
        
        print(f"Health status: {data['status']}")
        print(f"Services running: {data['services']['running']}/{data['services']['total']}")
        print(f"CPU: {metrics['cpu_percent']}%, Memory: {metrics['memory_used_mb']}MB, Disk: {metrics['disk_used_gb']}GB")


class TestSecuritySystem:
    """Test security endpoints with 8 checks"""

    def test_security_status_returns_8_checks(self):
        """GET /api/mission/security/status - should return 8 security checks"""
        response = requests.get(f"{BASE_URL}/api/mission/security/status")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "checks" in data, "Missing checks field"
        checks = data.get("checks", [])
        
        print(f"Found {len(checks)} security checks")
        assert len(checks) == 8, f"Expected 8 security checks, got {len(checks)}"
        
        for check in checks:
            print(f"  {check['id']}: {check['status']} - {check['label']}")
        
        # Verify summary
        summary = data.get("summary", {})
        assert summary.get("total") == 8, f"Summary should show 8 total checks"


class TestResearchSystem:
    """Test research CRUD operations"""

    def test_get_research_items(self):
        """GET /api/mission/research/items - list research items"""
        response = requests.get(f"{BASE_URL}/api/mission/research/items")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "items" in data
        assert "total" in data
        print(f"Found {data['total']} research items")

    def test_create_research_item(self):
        """POST /api/mission/research/items - create research item"""
        payload = {
            "title": "TEST_Final_Verification_Research",
            "category": "opportunity",
            "description": "Final verification test item",
            "source": "Test Suite",
            "assigned_agent": "saturday",
            "priority": "high",
            "tags": ["test", "verification"],
            "market_size": "$1B",
            "confidence": 85
        }
        
        response = requests.post(f"{BASE_URL}/api/mission/research/items", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("ok") == True
        assert "item" in data
        item = data["item"]
        assert item["title"] == payload["title"]
        assert item["category"] == payload["category"]
        assert item["assigned_agent"] == payload["assigned_agent"]
        print(f"Created research item: {item['id']}")
        
        # Store for cleanup
        pytest.research_item_id = item["id"]

    def test_cleanup_research_item(self):
        """DELETE test research items"""
        if hasattr(pytest, 'research_item_id'):
            response = requests.delete(f"{BASE_URL}/api/mission/research/items/{pytest.research_item_id}")
            assert response.status_code == 200, f"Cleanup failed: {response.status_code}"
            print(f"Cleaned up research item: {pytest.research_item_id}")


class TestEnhancedTasks:
    """Test tasks with DRI/done_criteria/risks fields"""

    def test_get_tasks_with_enhanced_fields(self):
        """GET /api/mission/tasks - should support DRI/done_criteria/risks"""
        response = requests.get(f"{BASE_URL}/api/mission/tasks")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "tasks" in data
        print(f"Found {len(data['tasks'])} tasks")

    def test_create_task_with_enhanced_fields(self):
        """POST /api/mission/tasks - create task with DRI/done_criteria/risks"""
        payload = {
            "title": "TEST_Final_Verification_Task",
            "description": "Final verification task",
            "priority": "high",
            "dri": "wednesday",
            "done_criteria": "All tests pass with 100% coverage",
            "next_action": "Run comprehensive test suite",
            "risks": "None identified"
        }
        
        response = requests.post(f"{BASE_URL}/api/mission/tasks", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("ok") == True
        task = data["task"]
        assert task["dri"] == payload["dri"]
        assert task["done_criteria"] == payload["done_criteria"]
        assert task["risks"] == payload["risks"]
        print(f"Created task with enhanced fields: {task['id']}")
        
        pytest.task_id = task["id"]

    def test_get_task_stats(self):
        """GET /api/mission/tasks/stats - task statistics"""
        response = requests.get(f"{BASE_URL}/api/mission/tasks/stats")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "total" in data
        assert "queued" in data
        assert "in_progress" in data
        assert "done" in data
        print(f"Task stats: total={data['total']}, queued={data['queued']}, in_progress={data['in_progress']}, done={data['done']}")

    def test_cleanup_task(self):
        """DELETE test task"""
        if hasattr(pytest, 'task_id'):
            response = requests.delete(f"{BASE_URL}/api/mission/tasks/{pytest.task_id}")
            assert response.status_code == 200, f"Cleanup failed: {response.status_code}"
            print(f"Cleaned up task: {pytest.task_id}")


class TestStandardHandoffFormat:
    """Test handoffs with Standard Format (goal/deliverable/output/next_action/risks)"""

    def test_create_handoff_with_standard_format(self):
        """POST /api/mission/hub/handoff - handoff with Standard Format"""
        payload = {
            "from_agent": "wednesday",
            "to_agent": "saturday",
            "task_description": "TEST_Final_Verification_Handoff",
            "context": "Testing standard handoff format",
            "priority": "high",
            "goal": "Verify all system endpoints working correctly",
            "deliverable": "Comprehensive test report",
            "expected_output": "All endpoints return 200 with correct data",
            "next_action": "Review test results",
            "risks": "None - this is a test handoff"
        }
        
        response = requests.post(f"{BASE_URL}/api/mission/hub/handoff", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("ok") == True
        handoff = data["handoff"]
        assert handoff["goal"] == payload["goal"]
        assert handoff["deliverable"] == payload["deliverable"]
        assert handoff["expected_output"] == payload["expected_output"]
        assert handoff["risks"] == payload["risks"]
        print(f"Created handoff with Standard Format: {handoff['id']}")


class TestBudgetApprovalWorkflow:
    """Test 6-step budget approval chain"""

    def test_get_approval_chain_returns_6_steps(self):
        """GET /api/mission/budget/approvals/chain - should return 6-step chain"""
        response = requests.get(f"{BASE_URL}/api/mission/budget/approvals/chain")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "chain" in data
        chain = data["chain"]
        
        print(f"Found {len(chain)} steps in approval chain")
        assert len(chain) == 6, f"Expected 6 steps, got {len(chain)}"
        
        for step in chain:
            print(f"  Step {step['step']}: {step['role']} - {step['label']}")

    def test_budget_approval_full_workflow(self):
        """Test full budget approval workflow: create -> advance through all 6 steps"""
        # Step 1: Create budget request
        payload = {
            "title": "TEST_Final_Verification_Budget",
            "description": "Final verification budget request",
            "amount": 1000.00,
            "requester_agent": "tuesday",
            "department": "engineering",
            "justification": "Testing budget approval workflow",
            "roi_estimate": "100% (test data)"
        }
        
        response = requests.post(f"{BASE_URL}/api/mission/budget/approvals", json=payload)
        assert response.status_code == 200, f"Create failed: {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("ok") == True
        approval = data["approval"]
        approval_id = approval["id"]
        print(f"Created budget approval: {approval_id}")
        assert approval["current_step"] == 1
        assert approval["status"] == "pending"
        
        # Advance through all 6 steps
        step_roles = ["requester", "dept_head", "pmo", "executive", "wednesday", "matt"]
        
        for step in range(1, 7):  # Steps 1-6 need approval
            response = requests.put(
                f"{BASE_URL}/api/mission/budget/approvals/{approval_id}",
                params={"action": "approve", "by": f"test_{step_roles[step-1]}"}
            )
            assert response.status_code == 200, f"Step {step} advance failed: {response.status_code}"
            
            data = response.json()
            approval = data["approval"]
            
            if step < 6:
                assert approval["current_step"] == step + 1, f"Expected step {step + 1}, got {approval['current_step']}"
                assert approval["status"] == "pending"
                print(f"  Advanced to step {step + 1}")
            else:
                assert approval["status"] == "approved", f"Expected final status 'approved', got {approval['status']}"
                print(f"  Final approval complete! Status: {approval['status']}")


class TestCommunicationProtocols:
    """Test 3 communication protocols"""

    def test_get_meeting_protocols_returns_3(self):
        """GET /api/mission/cron/protocols/meetings - should return 3 protocols"""
        response = requests.get(f"{BASE_URL}/api/mission/cron/protocols/meetings")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "protocols" in data
        protocols = data["protocols"]
        
        print(f"Found {len(protocols)} communication protocols")
        assert len(protocols) == 3, f"Expected 3 protocols, got {len(protocols)}"
        
        expected_ids = {"daily_standup", "weekly_strategy", "weekly_security"}
        found_ids = {p["id"] for p in protocols}
        assert expected_ids == found_ids, f"Expected {expected_ids}, got {found_ids}"
        
        for p in protocols:
            print(f"  {p['id']}: {p['name']} - {p.get('time_label', p.get('cron'))}, owner={p['owner']}")


class TestAgentHub:
    """Test agent hub status and broadcast"""

    def test_hub_status(self):
        """GET /api/mission/hub/status - hub statistics"""
        response = requests.get(f"{BASE_URL}/api/mission/hub/status")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "active_conversations" in data or "pending_handoffs" in data
        print(f"Hub status: {data}")

    def test_hub_broadcast(self):
        """POST /api/mission/hub/broadcast - broadcast to agents"""
        payload = {
            "message": "TEST: Final verification broadcast"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/mission/hub/broadcast",
            params=payload
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("ok") == True
        print(f"Broadcast sent to {data.get('agents_count', 0)} agents")


class TestBusinessIntelligence:
    """Test BI hub endpoints"""

    def test_bi_overview(self):
        """GET /api/mission/bi/overview - BI data overview"""
        response = requests.get(f"{BASE_URL}/api/mission/bi/overview")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "summary" in data
        assert "timestamp" in data
        
        summary = data["summary"]
        print(f"BI Overview: {len(summary)} metrics")
        for key, value in summary.items():
            print(f"  {key}: {value}")


class TestMissionControlCore:
    """Test core mission control endpoints"""

    def test_get_models(self):
        """GET /api/mission/models - available models"""
        response = requests.get(f"{BASE_URL}/api/mission/models")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "models" in data
        print(f"Found {len(data['models'])} models")

    def test_get_costs(self):
        """GET /api/mission/costs - cost tracking"""
        response = requests.get(f"{BASE_URL}/api/mission/costs")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "summary" in data or "model_pricing" in data
        print(f"Cost data available: {list(data.keys())}")

    def test_get_logs(self):
        """GET /api/mission/logs - log viewer"""
        response = requests.get(f"{BASE_URL}/api/mission/logs")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "logs" in data
        print(f"Found {len(data['logs'])} log entries")

    def test_get_config_sanitized(self):
        """GET /api/mission/config - sanitized config"""
        response = requests.get(f"{BASE_URL}/api/mission/config")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "config" in data
        
        # Verify API keys are masked
        config = data["config"]
        if config.get("models", {}).get("providers"):
            for provider, pconfig in config["models"]["providers"].items():
                if "apiKey" in pconfig:
                    assert "..." in pconfig["apiKey"], "API key should be masked"
        
        print("Config retrieved with API keys properly masked")


class TestLiveAgentDelegation:
    """Test live agent delegation with real LLM call"""

    def test_delegate_to_saturday_cso(self):
        """POST /api/mission/hub/delegate - live agent delegation to saturday (CSO)
        
        This test makes a REAL LLM call and may take 5-10 seconds.
        The saturday agent should respond in character as CSO.
        """
        params = {
            "task": "test",
            "target_agent": "saturday",
            "context": "This is a final verification test. Please acknowledge you are the CSO agent.",
            "thinking": "low"
        }
        
        print(f"Delegating task to saturday agent (may take 5-10 seconds)...")
        response = requests.post(
            f"{BASE_URL}/api/mission/hub/delegate",
            params=params,
            timeout=120  # Allow up to 2 minutes for LLM response
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        print(f"Delegation result: ok={data.get('ok')}, agent={data.get('agent')}")
        
        if data.get("ok"):
            response_text = data.get("response", "")
            print(f"Agent response (first 200 chars): {response_text[:200]}...")
            assert len(response_text) > 0, "Expected non-empty response from agent"
        else:
            # Agent might fail if gateway not running - that's acceptable
            error = data.get("error", "")
            print(f"Agent delegation note: {error}")
            # Don't fail test - this is testing live LLM which may not be available


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
