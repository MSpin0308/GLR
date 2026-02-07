"""
Test suite for Agent Hub, Cron Scheduler, and Business Intelligence APIs
Tests the new Mission Control features for Clawdbot
"""

import pytest
import requests
import os
import time
from datetime import datetime

# Get BASE_URL from environment
BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestAgentHubAPI:
    """Tests for Agent Hub API - /api/mission/hub/*"""
    
    def test_hub_status(self):
        """GET /api/mission/hub/status - returns hub statistics"""
        response = requests.get(f"{BASE_URL}/api/mission/hub/status")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        # Verify response structure
        assert "active_conversations" in data, "Missing active_conversations"
        assert "pending_handoffs" in data, "Missing pending_handoffs"
        assert "total_messages" in data, "Missing total_messages"
        assert "total_handoffs" in data, "Missing total_handoffs"
        assert "coordination_sessions" in data, "Missing coordination_sessions"
        
        # Verify data types
        assert isinstance(data["active_conversations"], int)
        assert isinstance(data["pending_handoffs"], int)
        assert isinstance(data["total_messages"], int)
        print(f"Hub status: {data}")
    
    def test_hub_capabilities(self):
        """GET /api/mission/hub/capabilities - returns agent capabilities"""
        response = requests.get(f"{BASE_URL}/api/mission/hub/capabilities")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "capabilities" in data, "Missing capabilities"
        
        capabilities = data["capabilities"]
        # Should have at least main agent
        assert "main" in capabilities, "Missing main agent capabilities"
        
        # Verify main agent structure
        main_caps = capabilities["main"]
        assert "name" in main_caps, "Missing name in main agent"
        assert "specializations" in main_caps, "Missing specializations"
        assert "model" in main_caps, "Missing model"
        assert "recommended_for" in main_caps, "Missing recommended_for"
        
        print(f"Agent capabilities: {list(capabilities.keys())}")
    
    def test_create_handoff(self):
        """POST /api/mission/hub/handoff - creates task handoff"""
        handoff_data = {
            "from_agent": "main",
            "to_agent": "research",
            "task_description": f"TEST_handoff_{int(time.time())}",
            "context": "Test context for handoff",
            "priority": "normal"
        }
        
        response = requests.post(f"{BASE_URL}/api/mission/hub/handoff", json=handoff_data)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("ok") == True, "Expected ok=True"
        assert "handoff" in data, "Missing handoff in response"
        
        handoff = data["handoff"]
        assert "id" in handoff, "Missing handoff id"
        assert handoff["from_agent"] == "main"
        assert handoff["to_agent"] == "research"
        assert handoff["status"] == "pending"
        assert handoff["task"] == handoff_data["task_description"]
        
        print(f"Created handoff: {handoff['id']}")
        return handoff["id"]
    
    def test_get_handoffs(self):
        """GET /api/mission/hub/handoffs - returns handoffs list"""
        response = requests.get(f"{BASE_URL}/api/mission/hub/handoffs")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "handoffs" in data, "Missing handoffs"
        assert "total" in data, "Missing total"
        assert isinstance(data["handoffs"], list)
        
        print(f"Total handoffs: {data['total']}")
    
    def test_get_handoffs_with_filter(self):
        """GET /api/mission/hub/handoffs with status filter"""
        response = requests.get(f"{BASE_URL}/api/mission/hub/handoffs?status=pending")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        # All returned handoffs should be pending
        for handoff in data["handoffs"]:
            assert handoff["status"] == "pending", f"Expected pending status, got {handoff['status']}"
    
    def test_get_conversations(self):
        """GET /api/mission/hub/conversations - returns conversations"""
        response = requests.get(f"{BASE_URL}/api/mission/hub/conversations")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "conversations" in data, "Missing conversations"
        assert "total" in data, "Missing total"
        assert isinstance(data["conversations"], list)
        
        print(f"Total conversations: {data['total']}")
    
    def test_send_agent_message(self):
        """POST /api/mission/hub/message - sends message between agents"""
        message_data = {
            "from_agent": "main",
            "to_agent": "research",
            "message": f"TEST_message_{int(time.time())}",
            "priority": "normal",
            "context": {"test": True}
        }
        
        response = requests.post(f"{BASE_URL}/api/mission/hub/message", json=message_data)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("ok") == True, "Expected ok=True"
        assert "message_id" in data, "Missing message_id"
        assert "conversation_id" in data, "Missing conversation_id"
        
        print(f"Sent message: {data['message_id']}")
    
    def test_coordinate_agents(self):
        """POST /api/mission/hub/coordinate - coordinates multiple agents"""
        coord_data = {
            "coordinator": "main",
            "agents": ["research", "quick-tasks"],
            "task": f"TEST_coordination_{int(time.time())}",
            "strategy": "sequential"
        }
        
        response = requests.post(f"{BASE_URL}/api/mission/hub/coordinate", json=coord_data)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("ok") == True, "Expected ok=True"
        assert "session" in data, "Missing session"
        
        session = data["session"]
        assert "id" in session, "Missing session id"
        assert session["strategy"] == "sequential"
        assert session["status"] == "active"
        
        print(f"Created coordination session: {session['id']}")


class TestCronSchedulerAPI:
    """Tests for Cron Scheduler API - /api/mission/cron/*"""
    
    def test_list_scheduled_tasks(self):
        """GET /api/mission/cron - returns scheduled tasks"""
        response = requests.get(f"{BASE_URL}/api/mission/cron")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "tasks" in data, "Missing tasks"
        assert "total" in data, "Missing total"
        assert "enabled_count" in data, "Missing enabled_count"
        assert isinstance(data["tasks"], list)
        
        print(f"Total scheduled tasks: {data['total']}, enabled: {data['enabled_count']}")
    
    def test_create_scheduled_task(self):
        """POST /api/mission/cron - creates scheduled task"""
        task_data = {
            "name": f"TEST_task_{int(time.time())}",
            "description": "Test scheduled task",
            "cron_expression": "0 9 * * *",  # Daily at 9am
            "agent": "main",
            "task_type": "message",
            "payload": "Test task payload",
            "enabled": True,
            "tags": ["test", "automated"]
        }
        
        response = requests.post(f"{BASE_URL}/api/mission/cron", json=task_data)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("ok") == True, "Expected ok=True"
        assert "task" in data, "Missing task"
        
        task = data["task"]
        assert "id" in task, "Missing task id"
        assert task["name"] == task_data["name"]
        assert task["cron_expression"] == "0 9 * * *"
        assert "next_run" in task, "Missing next_run"
        assert "schedule_readable" in task, "Missing schedule_readable"
        
        print(f"Created task: {task['id']}, next run: {task['next_run']}")
        return task["id"]
    
    def test_create_task_invalid_cron(self):
        """POST /api/mission/cron - rejects invalid cron expression"""
        task_data = {
            "name": f"TEST_invalid_{int(time.time())}",
            "cron_expression": "invalid cron",
            "agent": "main",
            "task_type": "message",
            "payload": "Test"
        }
        
        response = requests.post(f"{BASE_URL}/api/mission/cron", json=task_data)
        assert response.status_code == 400, f"Expected 400 for invalid cron, got {response.status_code}"
        print("Correctly rejected invalid cron expression")
    
    def test_get_cron_presets(self):
        """GET /api/mission/cron/presets/list - returns cron presets"""
        response = requests.get(f"{BASE_URL}/api/mission/cron/presets/list")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "presets" in data, "Missing presets"
        assert isinstance(data["presets"], list)
        assert len(data["presets"]) > 0, "Expected at least one preset"
        
        # Verify preset structure
        preset = data["presets"][0]
        assert "expression" in preset, "Missing expression in preset"
        assert "name" in preset, "Missing name in preset"
        assert "category" in preset, "Missing category in preset"
        
        print(f"Found {len(data['presets'])} cron presets")
    
    def test_validate_cron_expression_valid(self):
        """POST /api/mission/cron/validate - validates valid cron expression"""
        response = requests.post(
            f"{BASE_URL}/api/mission/cron/validate",
            params={"expression": "0 9 * * *"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("valid") == True, "Expected valid=True"
        assert "readable" in data, "Missing readable"
        assert "next_runs" in data, "Missing next_runs"
        assert len(data["next_runs"]) > 0, "Expected at least one next run"
        
        print(f"Valid cron: {data['readable']}, next runs: {len(data['next_runs'])}")
    
    def test_validate_cron_expression_invalid(self):
        """POST /api/mission/cron/validate - validates invalid cron expression"""
        response = requests.post(
            f"{BASE_URL}/api/mission/cron/validate",
            params={"expression": "invalid"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("valid") == False, "Expected valid=False"
        assert "error" in data, "Missing error message"
        
        print(f"Invalid cron error: {data['error']}")


class TestBusinessIntelligenceAPI:
    """Tests for Business Intelligence API - /api/mission/bi/*"""
    
    def test_bi_overview(self):
        """GET /api/mission/bi/overview - returns system overview"""
        response = requests.get(f"{BASE_URL}/api/mission/bi/overview")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "timestamp" in data, "Missing timestamp"
        assert "summary" in data, "Missing summary"
        
        summary = data["summary"]
        assert "total_tasks" in summary, "Missing total_tasks"
        assert "tasks_completed" in summary, "Missing tasks_completed"
        assert "total_documents" in summary, "Missing total_documents"
        assert "agent_conversations" in summary, "Missing agent_conversations"
        assert "scheduled_tasks" in summary, "Missing scheduled_tasks"
        
        print(f"BI Overview: {summary}")
    
    def test_bi_productivity(self):
        """GET /api/mission/bi/productivity - returns productivity metrics"""
        response = requests.get(f"{BASE_URL}/api/mission/bi/productivity?days=30")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "period_days" in data, "Missing period_days"
        assert "timeline" in data, "Missing timeline"
        assert "totals" in data, "Missing totals"
        
        assert data["period_days"] == 30
        assert isinstance(data["timeline"], list)
        
        totals = data["totals"]
        assert "created" in totals, "Missing created in totals"
        assert "completed" in totals, "Missing completed in totals"
        
        print(f"Productivity: {totals}")
    
    def test_bi_health(self):
        """GET /api/mission/bi/health - returns system health"""
        response = requests.get(f"{BASE_URL}/api/mission/bi/health")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "gateway" in data, "Missing gateway"
        assert "storage" in data, "Missing storage"
        assert "scheduled_tasks" in data, "Missing scheduled_tasks"
        assert "overall" in data, "Missing overall"
        
        # Verify gateway structure
        gateway = data["gateway"]
        assert "status" in gateway, "Missing gateway status"
        
        # Verify storage structure
        storage = data["storage"]
        assert "used_mb" in storage, "Missing used_mb"
        assert "documents" in storage, "Missing documents count"
        
        print(f"System health: {data['overall']}, gateway: {gateway['status']}")
    
    def test_bi_trends(self):
        """GET /api/mission/bi/trends - returns week-over-week trends"""
        response = requests.get(f"{BASE_URL}/api/mission/bi/trends")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "tasks" in data, "Missing tasks"
        assert "documents" in data, "Missing documents"
        assert "agent_activity" in data, "Missing agent_activity"
        
        # Verify tasks structure
        tasks = data["tasks"]
        assert "this_week" in tasks, "Missing this_week"
        assert "last_week" in tasks, "Missing last_week"
        assert "change_percent" in tasks, "Missing change_percent"
        assert "trend" in tasks, "Missing trend"
        
        # Verify trend is valid
        assert tasks["trend"] in ["up", "down", "stable"], f"Invalid trend: {tasks['trend']}"
        
        print(f"Trends: tasks this week={tasks['this_week']}, trend={tasks['trend']}")
    
    def test_bi_agents(self):
        """GET /api/mission/bi/agents - returns agent analytics"""
        response = requests.get(f"{BASE_URL}/api/mission/bi/agents")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "handoffs" in data, "Missing handoffs"
        assert "messages" in data, "Missing messages"
        assert "total_conversations" in data, "Missing total_conversations"
        assert "total_handoffs" in data, "Missing total_handoffs"
        
        # Verify handoffs structure
        handoffs = data["handoffs"]
        assert "delegated" in handoffs, "Missing delegated"
        assert "received" in handoffs, "Missing received"
        
        print(f"Agent analytics: {data['total_conversations']} conversations, {data['total_handoffs']} handoffs")
    
    def test_bi_knowledge_base(self):
        """GET /api/mission/bi/knowledge-base - returns knowledge base analytics"""
        response = requests.get(f"{BASE_URL}/api/mission/bi/knowledge-base")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "total_documents" in data, "Missing total_documents"
        assert "total_size_mb" in data, "Missing total_size_mb"
        assert "total_words" in data, "Missing total_words"
        assert "by_category" in data, "Missing by_category"
        assert "by_type" in data, "Missing by_type"
        
        print(f"Knowledge base: {data['total_documents']} docs, {data['total_size_mb']} MB")
    
    def test_bi_costs(self):
        """GET /api/mission/bi/costs - returns cost analytics"""
        response = requests.get(f"{BASE_URL}/api/mission/bi/costs?days=30")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "period_days" in data, "Missing period_days"
        assert "estimated_costs" in data, "Missing estimated_costs"
        assert "averages" in data, "Missing averages"
        assert "projections" in data, "Missing projections"
        assert "model_pricing" in data, "Missing model_pricing"
        
        # Verify projections structure
        projections = data["projections"]
        assert "monthly" in projections, "Missing monthly projection"
        assert "quarterly" in projections, "Missing quarterly projection"
        
        print(f"Cost projections: monthly=${projections['monthly']}, quarterly=${projections['quarterly']}")


class TestCronTaskLifecycle:
    """Test full lifecycle of cron tasks - create, toggle, run, delete"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Create a test task for lifecycle tests"""
        self.task_name = f"TEST_lifecycle_{int(time.time())}"
        task_data = {
            "name": self.task_name,
            "description": "Lifecycle test task",
            "cron_expression": "*/5 * * * *",  # Every 5 minutes
            "agent": "main",
            "task_type": "message",
            "payload": "Lifecycle test payload",
            "enabled": True,
            "tags": ["test", "lifecycle"]
        }
        
        response = requests.post(f"{BASE_URL}/api/mission/cron", json=task_data)
        if response.status_code == 200:
            self.task_id = response.json()["task"]["id"]
        else:
            self.task_id = None
        
        yield
        
        # Cleanup - delete the task
        if self.task_id:
            requests.delete(f"{BASE_URL}/api/mission/cron/{self.task_id}")
    
    def test_toggle_task(self):
        """POST /api/mission/cron/{task_id}/toggle - toggles task enabled state"""
        if not self.task_id:
            pytest.skip("Task creation failed")
        
        # Toggle off
        response = requests.post(f"{BASE_URL}/api/mission/cron/{self.task_id}/toggle")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data.get("ok") == True
        assert data.get("enabled") == False, "Expected enabled=False after toggle"
        
        # Toggle back on
        response = requests.post(f"{BASE_URL}/api/mission/cron/{self.task_id}/toggle")
        assert response.status_code == 200
        
        data = response.json()
        assert data.get("enabled") == True, "Expected enabled=True after second toggle"
        
        print(f"Toggle test passed for task {self.task_id}")
    
    def test_run_task_now(self):
        """POST /api/mission/cron/{task_id}/run - runs task immediately"""
        if not self.task_id:
            pytest.skip("Task creation failed")
        
        response = requests.post(f"{BASE_URL}/api/mission/cron/{self.task_id}/run")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data.get("ok") == True
        assert "message" in data
        assert self.task_name in data["message"]
        
        print(f"Run now test passed: {data['message']}")
    
    def test_get_task_by_id(self):
        """GET /api/mission/cron/{task_id} - gets task details"""
        if not self.task_id:
            pytest.skip("Task creation failed")
        
        response = requests.get(f"{BASE_URL}/api/mission/cron/{self.task_id}")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data["id"] == self.task_id
        assert data["name"] == self.task_name
        assert "next_run" in data
        assert "schedule_readable" in data
        
        print(f"Get task test passed: {data['name']}")
    
    def test_delete_task(self):
        """DELETE /api/mission/cron/{task_id} - deletes task"""
        # Create a separate task to delete
        task_data = {
            "name": f"TEST_delete_{int(time.time())}",
            "cron_expression": "0 0 * * *",
            "agent": "main",
            "task_type": "message",
            "payload": "Delete test"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/mission/cron", json=task_data)
        assert create_response.status_code == 200
        
        delete_task_id = create_response.json()["task"]["id"]
        
        # Delete the task
        response = requests.delete(f"{BASE_URL}/api/mission/cron/{delete_task_id}")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data.get("ok") == True
        
        # Verify it's deleted
        get_response = requests.get(f"{BASE_URL}/api/mission/cron/{delete_task_id}")
        assert get_response.status_code == 404, "Expected 404 for deleted task"
        
        print(f"Delete task test passed")


class TestHandoffLifecycle:
    """Test full lifecycle of handoffs - create, update status"""
    
    def test_handoff_status_update(self):
        """PUT /api/mission/hub/handoffs/{handoff_id} - updates handoff status"""
        # Create a handoff
        handoff_data = {
            "from_agent": "main",
            "to_agent": "research",
            "task_description": f"TEST_status_update_{int(time.time())}",
            "priority": "high"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/mission/hub/handoff", json=handoff_data)
        assert create_response.status_code == 200
        
        handoff_id = create_response.json()["handoff"]["id"]
        
        # Update to accepted
        response = requests.put(
            f"{BASE_URL}/api/mission/hub/handoffs/{handoff_id}",
            params={"status": "accepted"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data.get("ok") == True
        assert data["handoff"]["status"] == "accepted"
        assert data["handoff"]["accepted_at"] is not None
        
        # Update to completed
        response = requests.put(
            f"{BASE_URL}/api/mission/hub/handoffs/{handoff_id}",
            params={"status": "completed", "result": "Task completed successfully"}
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["handoff"]["status"] == "completed"
        assert data["handoff"]["completed_at"] is not None
        assert data["handoff"]["result"] == "Task completed successfully"
        
        print(f"Handoff status update test passed for {handoff_id}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
