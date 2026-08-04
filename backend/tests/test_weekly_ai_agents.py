"""
Test suite for Weekly AI Agent Hub APIs
Tests agent metadata, capabilities, broadcast, and handoff endpoints
"""

import pytest
import requests
import os
import time

# API URL from environment - public endpoint for testing
BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://glrs-compliance.preview.emergentagent.com')
if BASE_URL.endswith('/'):
    BASE_URL = BASE_URL.rstrip('/')

# Expected 21 agents based on clawdbot.json configuration
EXPECTED_AGENT_IDS = [
    "main", "research", "quick-tasks",  # Core agents
    "saturday", "sunday",  # Executive
    "pmo", "control", "sentinel", "reliability", "keeper", "watchtower", "academy", "bi",  # Control
    "monday", "tuesday", "thursday", "friday", "taxops",  # Operations
    "success", "people", "legal"  # Customer & People
]

EXPECTED_DEPARTMENTS = ["executive", "core", "control", "operations", "customer_people"]


class TestMissionAgents:
    """Tests for GET /api/mission/agents endpoint"""
    
    def test_get_agents_returns_21_agents(self):
        """Verify /api/mission/agents returns exactly 21 agents"""
        response = requests.get(f"{BASE_URL}/api/mission/agents", timeout=30)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "agents" in data, "Response should contain 'agents' key"
        
        agents = data["agents"]
        assert len(agents) == 21, f"Expected 21 agents, got {len(agents)}"
        print(f"✓ GET /api/mission/agents returns {len(agents)} agents")
    
    def test_agents_have_required_fields(self):
        """Verify each agent has required metadata fields"""
        response = requests.get(f"{BASE_URL}/api/mission/agents", timeout=30)
        assert response.status_code == 200
        
        agents = response.json()["agents"]
        required_fields = ["id", "name", "model", "status"]
        
        for agent in agents:
            for field in required_fields:
                assert field in agent, f"Agent {agent.get('id', 'unknown')} missing '{field}' field"
        
        print(f"✓ All {len(agents)} agents have required fields: {required_fields}")
    
    def test_agents_have_metadata_fields(self):
        """Verify agents have role and reportsTo metadata from weekly_ai_metadata.json"""
        response = requests.get(f"{BASE_URL}/api/mission/agents", timeout=30)
        assert response.status_code == 200
        
        agents = response.json()["agents"]
        
        # Check that at least some agents have role and reportsTo from metadata
        agents_with_role = [a for a in agents if a.get("role")]
        agents_with_reports_to = [a for a in agents if a.get("reportsTo")]
        
        # At minimum, the Weekly AI agents (not core) should have metadata
        # 18 agents from metadata file + 3 core agents (main, research, quick-tasks)
        assert len(agents_with_role) >= 10, f"Expected at least 10 agents with role, got {len(agents_with_role)}"
        
        print(f"✓ {len(agents_with_role)} agents have role field")
        print(f"✓ {len(agents_with_reports_to)} agents have reportsTo field")
    
    def test_wednesday_is_ceo(self):
        """Verify main agent (Wednesday) is marked as CEO/default"""
        response = requests.get(f"{BASE_URL}/api/mission/agents", timeout=30)
        assert response.status_code == 200
        
        agents = response.json()["agents"]
        main_agent = next((a for a in agents if a["id"] == "main"), None)
        
        assert main_agent is not None, "Main agent not found"
        assert main_agent.get("name") == "Wednesday", f"Main agent name should be 'Wednesday', got '{main_agent.get('name')}'"
        assert main_agent.get("is_default") == True, "Main agent should be marked as default"
        
        print(f"✓ Main agent is 'Wednesday' and marked as default/CEO")


class TestHubCapabilities:
    """Tests for GET /api/mission/hub/capabilities endpoint"""
    
    def test_capabilities_returns_21_agents(self):
        """Verify /api/mission/hub/capabilities returns 21 agent capabilities"""
        response = requests.get(f"{BASE_URL}/api/mission/hub/capabilities", timeout=30)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "capabilities" in data, "Response should contain 'capabilities' key"
        
        capabilities = data["capabilities"]
        assert len(capabilities) == 21, f"Expected 21 capabilities, got {len(capabilities)}"
        
        print(f"✓ GET /api/mission/hub/capabilities returns {len(capabilities)} agent capabilities")
    
    def test_capabilities_have_department_classification(self):
        """Verify each capability has department field"""
        response = requests.get(f"{BASE_URL}/api/mission/hub/capabilities", timeout=30)
        assert response.status_code == 200
        
        capabilities = response.json()["capabilities"]
        
        for agent_id, caps in capabilities.items():
            assert "department" in caps, f"Agent {agent_id} missing 'department' field"
            assert caps["department"] in EXPECTED_DEPARTMENTS, f"Agent {agent_id} has invalid department: {caps['department']}"
        
        print(f"✓ All {len(capabilities)} agents have valid department classification")
    
    def test_capabilities_include_metadata(self):
        """Verify capabilities include name, role, reportsTo from metadata"""
        response = requests.get(f"{BASE_URL}/api/mission/hub/capabilities", timeout=30)
        assert response.status_code == 200
        
        capabilities = response.json()["capabilities"]
        
        # Check specific agents from metadata
        assert "saturday" in capabilities, "Saturday agent should be in capabilities"
        saturday = capabilities["saturday"]
        
        assert saturday.get("name") == "Saturday", f"Saturday name mismatch: {saturday.get('name')}"
        assert saturday.get("role") == "Chief Strategy Officer", f"Saturday role mismatch: {saturday.get('role')}"
        assert saturday.get("department") == "executive", f"Saturday department mismatch: {saturday.get('department')}"
        
        print(f"✓ Capabilities include correct metadata for Weekly AI agents")
    
    def test_department_distribution(self):
        """Verify agents are distributed across departments"""
        response = requests.get(f"{BASE_URL}/api/mission/hub/capabilities", timeout=30)
        assert response.status_code == 200
        
        capabilities = response.json()["capabilities"]
        
        dept_counts = {}
        for agent_id, caps in capabilities.items():
            dept = caps.get("department", "unknown")
            dept_counts[dept] = dept_counts.get(dept, 0) + 1
        
        # Verify each department has at least one agent
        for dept in EXPECTED_DEPARTMENTS:
            assert dept in dept_counts, f"Department {dept} has no agents"
            assert dept_counts[dept] >= 1, f"Department {dept} should have at least 1 agent"
        
        print(f"✓ Department distribution: {dept_counts}")


class TestBroadcast:
    """Tests for broadcast endpoints"""
    
    def test_broadcast_to_all_agents(self):
        """Test POST /api/mission/hub/broadcast sends to all agents"""
        test_message = f"TEST_broadcast_all_{int(time.time())}"
        
        response = requests.post(
            f"{BASE_URL}/api/mission/hub/broadcast",
            params={"message": test_message},
            timeout=30
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("ok") == True, f"Broadcast should succeed: {data}"
        assert "broadcast" in data, "Response should contain 'broadcast'"
        assert "agents_count" in data, "Response should contain 'agents_count'"
        
        # Should broadcast to all 21 agents
        assert data["agents_count"] == 21, f"Expected 21 agents, got {data['agents_count']}"
        
        broadcast = data["broadcast"]
        assert broadcast.get("message") == test_message
        assert broadcast.get("target_department") is None or broadcast.get("target_department") == ""
        assert len(broadcast.get("target_agents", [])) == 21
        
        print(f"✓ POST /api/mission/hub/broadcast sent to {data['agents_count']} agents")
    
    def test_broadcast_to_executive_department(self):
        """Test POST /api/mission/hub/broadcast with target_department=executive"""
        test_message = f"TEST_broadcast_exec_{int(time.time())}"
        
        response = requests.post(
            f"{BASE_URL}/api/mission/hub/broadcast",
            params={"message": test_message, "target_department": "executive"},
            timeout=30
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("ok") == True, f"Broadcast should succeed: {data}"
        
        # Executive department should have saturday and sunday
        assert data["agents_count"] >= 2, f"Executive department should have at least 2 agents, got {data['agents_count']}"
        
        broadcast = data["broadcast"]
        assert broadcast.get("target_department") == "executive"
        
        # Verify target agents are in executive department
        target_agents = broadcast.get("target_agents", [])
        assert "saturday" in target_agents or "sunday" in target_agents, f"Executive agents should be in target: {target_agents}"
        
        print(f"✓ POST /api/mission/hub/broadcast to executive sent to {data['agents_count']} agents: {target_agents}")
    
    def test_broadcast_to_operations_department(self):
        """Test POST /api/mission/hub/broadcast with target_department=operations"""
        test_message = f"TEST_broadcast_ops_{int(time.time())}"
        
        response = requests.post(
            f"{BASE_URL}/api/mission/hub/broadcast",
            params={"message": test_message, "target_department": "operations"},
            timeout=30
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("ok") == True, f"Broadcast should succeed: {data}"
        
        # Operations should have monday, tuesday, thursday, friday, taxops
        assert data["agents_count"] >= 3, f"Operations department should have at least 3 agents, got {data['agents_count']}"
        
        print(f"✓ POST /api/mission/hub/broadcast to operations sent to {data['agents_count']} agents")
    
    def test_get_broadcasts_history(self):
        """Test GET /api/mission/hub/broadcasts returns broadcast history"""
        response = requests.get(f"{BASE_URL}/api/mission/hub/broadcasts", timeout=30)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "broadcasts" in data, "Response should contain 'broadcasts'"
        assert "total" in data, "Response should contain 'total'"
        
        broadcasts = data["broadcasts"]
        assert isinstance(broadcasts, list), "Broadcasts should be a list"
        
        # Should have at least the test broadcasts we created
        if len(broadcasts) > 0:
            broadcast = broadcasts[0]
            assert "id" in broadcast, "Broadcast should have 'id'"
            assert "message" in broadcast, "Broadcast should have 'message'"
            assert "timestamp" in broadcast, "Broadcast should have 'timestamp'"
        
        print(f"✓ GET /api/mission/hub/broadcasts returns {len(broadcasts)} broadcasts (total: {data['total']})")


class TestHubStatus:
    """Tests for GET /api/mission/hub/status endpoint"""
    
    def test_hub_status_returns_statistics(self):
        """Test GET /api/mission/hub/status returns hub statistics"""
        response = requests.get(f"{BASE_URL}/api/mission/hub/status", timeout=30)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        expected_fields = ["active_conversations", "pending_handoffs", "total_messages", "total_handoffs", "coordination_sessions"]
        
        for field in expected_fields:
            assert field in data, f"Hub status missing '{field}' field"
            assert isinstance(data[field], int), f"'{field}' should be integer, got {type(data[field])}"
        
        print(f"✓ GET /api/mission/hub/status returns all statistics")
        print(f"  - Active conversations: {data['active_conversations']}")
        print(f"  - Pending handoffs: {data['pending_handoffs']}")
        print(f"  - Total messages: {data['total_messages']}")
        print(f"  - Total handoffs: {data['total_handoffs']}")
        print(f"  - Coordination sessions: {data['coordination_sessions']}")


class TestHandoffs:
    """Tests for handoff endpoints"""
    
    def test_create_handoff(self):
        """Test POST /api/mission/hub/handoff creates a new handoff"""
        handoff_data = {
            "from_agent": "main",
            "to_agent": "saturday",
            "task_description": f"TEST_task_{int(time.time())} - Test handoff creation",
            "context": "Testing handoff API",
            "priority": "normal"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/mission/hub/handoff",
            json=handoff_data,
            timeout=30
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("ok") == True, f"Handoff creation should succeed: {data}"
        assert "handoff" in data, "Response should contain 'handoff'"
        
        handoff = data["handoff"]
        assert handoff.get("from_agent") == "main"
        assert handoff.get("to_agent") == "saturday"
        assert "TEST_task_" in handoff.get("task", "")
        assert handoff.get("status") == "pending"
        assert "id" in handoff
        
        print(f"✓ POST /api/mission/hub/handoff created handoff: {handoff['id']}")
        return handoff["id"]
    
    def test_get_handoffs_list(self):
        """Test GET /api/mission/hub/handoffs returns handoff list"""
        response = requests.get(f"{BASE_URL}/api/mission/hub/handoffs", timeout=30)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "handoffs" in data, "Response should contain 'handoffs'"
        assert "total" in data, "Response should contain 'total'"
        
        handoffs = data["handoffs"]
        assert isinstance(handoffs, list), "Handoffs should be a list"
        
        if len(handoffs) > 0:
            handoff = handoffs[0]
            assert "id" in handoff, "Handoff should have 'id'"
            assert "from_agent" in handoff, "Handoff should have 'from_agent'"
            assert "to_agent" in handoff, "Handoff should have 'to_agent'"
            assert "task" in handoff, "Handoff should have 'task'"
            assert "status" in handoff, "Handoff should have 'status'"
        
        print(f"✓ GET /api/mission/hub/handoffs returns {len(handoffs)} handoffs (total: {data['total']})")
    
    def test_get_handoffs_by_status(self):
        """Test GET /api/mission/hub/handoffs with status filter"""
        response = requests.get(
            f"{BASE_URL}/api/mission/hub/handoffs",
            params={"status": "pending"},
            timeout=30
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        handoffs = data["handoffs"]
        
        # All returned handoffs should be pending
        for handoff in handoffs:
            assert handoff.get("status") == "pending", f"Filtered handoff should be pending: {handoff}"
        
        print(f"✓ GET /api/mission/hub/handoffs?status=pending returns {len(handoffs)} pending handoffs")
    
    def test_get_handoffs_by_agent(self):
        """Test GET /api/mission/hub/handoffs with agent filter"""
        response = requests.get(
            f"{BASE_URL}/api/mission/hub/handoffs",
            params={"agent": "main"},
            timeout=30
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        handoffs = data["handoffs"]
        
        # All returned handoffs should involve 'main'
        for handoff in handoffs:
            assert handoff.get("from_agent") == "main" or handoff.get("to_agent") == "main", \
                f"Filtered handoff should involve 'main': {handoff}"
        
        print(f"✓ GET /api/mission/hub/handoffs?agent=main returns {len(handoffs)} handoffs involving 'main'")


class TestHandoffWorkflow:
    """Tests for handoff lifecycle (create -> accept -> complete)"""
    
    def test_handoff_full_lifecycle(self):
        """Test complete handoff workflow: create -> accept -> complete"""
        # 1. Create handoff
        handoff_data = {
            "from_agent": "main",
            "to_agent": "pmo",
            "task_description": f"TEST_lifecycle_{int(time.time())} - Full lifecycle test",
            "priority": "high"
        }
        
        create_response = requests.post(
            f"{BASE_URL}/api/mission/hub/handoff",
            json=handoff_data,
            timeout=30
        )
        assert create_response.status_code == 200
        handoff_id = create_response.json()["handoff"]["id"]
        assert create_response.json()["handoff"]["status"] == "pending"
        print(f"  1. Created handoff: {handoff_id} (status: pending)")
        
        # 2. Accept handoff
        accept_response = requests.put(
            f"{BASE_URL}/api/mission/hub/handoffs/{handoff_id}",
            params={"status": "accepted"},
            timeout=30
        )
        assert accept_response.status_code == 200
        assert accept_response.json()["handoff"]["status"] == "accepted"
        assert accept_response.json()["handoff"]["accepted_at"] is not None
        print(f"  2. Accepted handoff (status: accepted)")
        
        # 3. Complete handoff
        complete_response = requests.put(
            f"{BASE_URL}/api/mission/hub/handoffs/{handoff_id}",
            params={"status": "completed", "result": "Task completed successfully"},
            timeout=30
        )
        assert complete_response.status_code == 200
        assert complete_response.json()["handoff"]["status"] == "completed"
        assert complete_response.json()["handoff"]["completed_at"] is not None
        assert complete_response.json()["handoff"]["result"] == "Task completed successfully"
        print(f"  3. Completed handoff (status: completed)")
        
        print(f"✓ Full handoff lifecycle test passed")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
