"""
Test Workshop (Tasks) and Budget APIs
Tests CRUD operations for tasks and budget estimation endpoints
"""

import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestTasksAPI:
    """Task management endpoint tests"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test data tracking"""
        self.created_task_ids = []
        yield
        # Cleanup: Delete test tasks
        for task_id in self.created_task_ids:
            try:
                requests.delete(f"{BASE_URL}/api/mission/tasks/{task_id}")
            except:
                pass
    
    def test_get_tasks_returns_list(self):
        """GET /api/mission/tasks returns tasks with momentum scores"""
        response = requests.get(f"{BASE_URL}/api/mission/tasks")
        assert response.status_code == 200
        
        data = response.json()
        assert "tasks" in data
        assert isinstance(data["tasks"], list)
        
        # If tasks exist, verify structure
        if len(data["tasks"]) > 0:
            task = data["tasks"][0]
            assert "id" in task
            assert "title" in task
            assert "status" in task
            assert "momentum" in task
            assert isinstance(task["momentum"], int)
            assert 0 <= task["momentum"] <= 100
    
    def test_create_task_with_momentum(self):
        """POST /api/mission/tasks creates new task with calculated momentum"""
        payload = {
            "title": "TEST_Task for testing",
            "description": "Test description",
            "priority": "high",
            "estimatedMinutes": 60,
            "tags": ["test", "automation"]
        }
        
        response = requests.post(f"{BASE_URL}/api/mission/tasks", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        assert data.get("ok") == True
        assert "task" in data
        
        task = data["task"]
        self.created_task_ids.append(task["id"])
        
        # Verify task fields
        assert task["title"] == payload["title"]
        assert task["description"] == payload["description"]
        assert task["priority"] == payload["priority"]
        assert task["estimatedMinutes"] == payload["estimatedMinutes"]
        assert task["tags"] == payload["tags"]
        assert task["status"] == "queued"
        
        # Verify momentum is calculated (high priority should boost momentum)
        assert "momentum" in task
        assert isinstance(task["momentum"], int)
        assert task["momentum"] >= 70  # Base is 70, high priority adds 15
        
        # Verify persistence with GET
        get_response = requests.get(f"{BASE_URL}/api/mission/tasks")
        assert get_response.status_code == 200
        tasks = get_response.json()["tasks"]
        found = [t for t in tasks if t["id"] == task["id"]]
        assert len(found) == 1
        assert found[0]["title"] == payload["title"]
    
    def test_create_task_medium_priority(self):
        """POST /api/mission/tasks with medium priority"""
        payload = {
            "title": "TEST_Medium priority task",
            "priority": "medium",
            "estimatedMinutes": 30
        }
        
        response = requests.post(f"{BASE_URL}/api/mission/tasks", json=payload)
        assert response.status_code == 200
        
        task = response.json()["task"]
        self.created_task_ids.append(task["id"])
        
        # Medium priority should have base momentum (70)
        assert task["momentum"] == 70
    
    def test_create_task_low_priority(self):
        """POST /api/mission/tasks with low priority"""
        payload = {
            "title": "TEST_Low priority task",
            "priority": "low",
            "estimatedMinutes": 15
        }
        
        response = requests.post(f"{BASE_URL}/api/mission/tasks", json=payload)
        assert response.status_code == 200
        
        task = response.json()["task"]
        self.created_task_ids.append(task["id"])
        
        # Low priority should reduce momentum (70 - 10 = 60)
        assert task["momentum"] == 60
    
    def test_update_task_status(self):
        """PUT /api/mission/tasks/{id} updates task status"""
        # Create a task first
        create_response = requests.post(f"{BASE_URL}/api/mission/tasks", json={
            "title": "TEST_Task to update status",
            "priority": "medium"
        })
        task_id = create_response.json()["task"]["id"]
        self.created_task_ids.append(task_id)
        
        # Update status to in_progress
        update_response = requests.put(f"{BASE_URL}/api/mission/tasks/{task_id}", json={
            "status": "in_progress"
        })
        assert update_response.status_code == 200
        
        updated_task = update_response.json()["task"]
        assert updated_task["status"] == "in_progress"
        # In progress adds 10 to momentum
        assert updated_task["momentum"] == 80  # 70 base + 10 in_progress
        
        # Verify persistence
        get_response = requests.get(f"{BASE_URL}/api/mission/tasks")
        tasks = get_response.json()["tasks"]
        found = [t for t in tasks if t["id"] == task_id]
        assert found[0]["status"] == "in_progress"
    
    def test_update_task_to_done(self):
        """PUT /api/mission/tasks/{id} sets completedAt when moving to done"""
        # Create a task
        create_response = requests.post(f"{BASE_URL}/api/mission/tasks", json={
            "title": "TEST_Task to complete"
        })
        task_id = create_response.json()["task"]["id"]
        self.created_task_ids.append(task_id)
        
        # Update to done
        update_response = requests.put(f"{BASE_URL}/api/mission/tasks/{task_id}", json={
            "status": "done"
        })
        assert update_response.status_code == 200
        
        updated_task = update_response.json()["task"]
        assert updated_task["status"] == "done"
        assert updated_task["completedAt"] is not None
    
    def test_update_task_fields(self):
        """PUT /api/mission/tasks/{id} updates multiple fields"""
        # Create a task
        create_response = requests.post(f"{BASE_URL}/api/mission/tasks", json={
            "title": "TEST_Original title",
            "description": "Original description",
            "priority": "low"
        })
        task_id = create_response.json()["task"]["id"]
        self.created_task_ids.append(task_id)
        
        # Update multiple fields
        update_response = requests.put(f"{BASE_URL}/api/mission/tasks/{task_id}", json={
            "title": "TEST_Updated title",
            "description": "Updated description",
            "priority": "high",
            "estimatedMinutes": 90,
            "tags": ["updated", "important"]
        })
        assert update_response.status_code == 200
        
        updated_task = update_response.json()["task"]
        assert updated_task["title"] == "TEST_Updated title"
        assert updated_task["description"] == "Updated description"
        assert updated_task["priority"] == "high"
        assert updated_task["estimatedMinutes"] == 90
        assert updated_task["tags"] == ["updated", "important"]
    
    def test_delete_task(self):
        """DELETE /api/mission/tasks/{id} deletes task"""
        # Create a task
        create_response = requests.post(f"{BASE_URL}/api/mission/tasks", json={
            "title": "TEST_Task to delete"
        })
        task_id = create_response.json()["task"]["id"]
        
        # Delete the task
        delete_response = requests.delete(f"{BASE_URL}/api/mission/tasks/{task_id}")
        assert delete_response.status_code == 200
        assert delete_response.json()["ok"] == True
        
        # Verify task is gone
        get_response = requests.get(f"{BASE_URL}/api/mission/tasks")
        tasks = get_response.json()["tasks"]
        found = [t for t in tasks if t["id"] == task_id]
        assert len(found) == 0
    
    def test_delete_nonexistent_task(self):
        """DELETE /api/mission/tasks/{id} returns 404 for nonexistent task"""
        response = requests.delete(f"{BASE_URL}/api/mission/tasks/nonexistent_id_12345")
        assert response.status_code == 404
    
    def test_update_nonexistent_task(self):
        """PUT /api/mission/tasks/{id} returns 404 for nonexistent task"""
        response = requests.put(f"{BASE_URL}/api/mission/tasks/nonexistent_id_12345", json={
            "title": "Updated"
        })
        assert response.status_code == 404
    
    def test_get_task_stats(self):
        """GET /api/mission/tasks/stats returns task statistics"""
        response = requests.get(f"{BASE_URL}/api/mission/tasks/stats")
        assert response.status_code == 200
        
        stats = response.json()
        assert "total" in stats
        assert "queued" in stats
        assert "in_progress" in stats
        assert "review" in stats
        assert "done" in stats
        assert "high_priority" in stats
        assert "avg_momentum" in stats
        
        # Verify types
        assert isinstance(stats["total"], int)
        assert isinstance(stats["queued"], int)
        assert isinstance(stats["avg_momentum"], (int, float))
    
    def test_filter_tasks_by_status(self):
        """GET /api/mission/tasks?status=queued filters by status"""
        # Create tasks with different statuses
        create_response = requests.post(f"{BASE_URL}/api/mission/tasks", json={
            "title": "TEST_Queued task for filter"
        })
        task_id = create_response.json()["task"]["id"]
        self.created_task_ids.append(task_id)
        
        # Filter by queued status
        response = requests.get(f"{BASE_URL}/api/mission/tasks?status=queued")
        assert response.status_code == 200
        
        tasks = response.json()["tasks"]
        # All returned tasks should be queued
        for task in tasks:
            assert task["status"] == "queued"


class TestBudgetAPI:
    """Budget and cost estimation endpoint tests"""
    
    def test_get_budget_config(self):
        """GET /api/mission/budget/config returns budget configuration"""
        response = requests.get(f"{BASE_URL}/api/mission/budget/config")
        assert response.status_code == 200
        
        config = response.json()
        assert "daily_limit" in config
        assert "weekly_limit" in config
        assert "monthly_limit" in config
        assert "alert_threshold" in config
        assert "auto_pause" in config
        assert "notifications" in config
        
        # Verify types
        assert isinstance(config["daily_limit"], (int, float))
        assert isinstance(config["weekly_limit"], (int, float))
        assert isinstance(config["monthly_limit"], (int, float))
        assert isinstance(config["alert_threshold"], (int, float))
        assert isinstance(config["auto_pause"], bool)
        assert isinstance(config["notifications"], bool)
    
    def test_estimate_cost_default_model(self):
        """GET /api/mission/budget/estimate returns cost estimation"""
        response = requests.get(f"{BASE_URL}/api/mission/budget/estimate")
        assert response.status_code == 200
        
        estimate = response.json()
        assert "model" in estimate
        assert "input_tokens" in estimate
        assert "output_tokens" in estimate
        assert "input_cost" in estimate
        assert "output_cost" in estimate
        assert "total_cost" in estimate
        assert "pricing_per_1m" in estimate
        
        # Verify calculation
        assert estimate["total_cost"] == round(estimate["input_cost"] + estimate["output_cost"], 6)
    
    def test_estimate_cost_claude_sonnet(self):
        """GET /api/mission/budget/estimate with Claude Sonnet model"""
        response = requests.get(
            f"{BASE_URL}/api/mission/budget/estimate",
            params={
                "input_tokens": 1000,
                "output_tokens": 500,
                "model": "emergent-claude/claude-sonnet-4-5"
            }
        )
        assert response.status_code == 200
        
        estimate = response.json()
        assert estimate["model"] == "emergent-claude/claude-sonnet-4-5"
        assert estimate["input_tokens"] == 1000
        assert estimate["output_tokens"] == 500
        
        # Claude Sonnet pricing: $3/1M input, $15/1M output
        expected_input_cost = (1000 / 1_000_000) * 3.0
        expected_output_cost = (500 / 1_000_000) * 15.0
        
        assert estimate["input_cost"] == round(expected_input_cost, 6)
        assert estimate["output_cost"] == round(expected_output_cost, 6)
        assert estimate["pricing_per_1m"]["input"] == 3
        assert estimate["pricing_per_1m"]["output"] == 15
    
    def test_estimate_cost_deepseek(self):
        """GET /api/mission/budget/estimate with DeepSeek model"""
        response = requests.get(
            f"{BASE_URL}/api/mission/budget/estimate",
            params={
                "input_tokens": 10000,
                "output_tokens": 5000,
                "model": "openrouter/deepseek/deepseek-chat"
            }
        )
        assert response.status_code == 200
        
        estimate = response.json()
        assert estimate["model"] == "openrouter/deepseek/deepseek-chat"
        
        # DeepSeek pricing: $0.14/1M input, $0.28/1M output
        expected_input_cost = (10000 / 1_000_000) * 0.14
        expected_output_cost = (5000 / 1_000_000) * 0.28
        
        assert estimate["input_cost"] == round(expected_input_cost, 6)
        assert estimate["output_cost"] == round(expected_output_cost, 6)
    
    def test_estimate_cost_unknown_model_uses_default(self):
        """GET /api/mission/budget/estimate with unknown model uses default pricing"""
        response = requests.get(
            f"{BASE_URL}/api/mission/budget/estimate",
            params={
                "input_tokens": 1000,
                "output_tokens": 500,
                "model": "unknown/model"
            }
        )
        assert response.status_code == 200
        
        estimate = response.json()
        # Should use default pricing ($3/1M input, $15/1M output)
        assert estimate["pricing_per_1m"]["input"] == 3
        assert estimate["pricing_per_1m"]["output"] == 15
    
    def test_get_budget_status(self):
        """GET /api/mission/budget/status returns budget status with alerts"""
        response = requests.get(f"{BASE_URL}/api/mission/budget/status")
        assert response.status_code == 200
        
        status = response.json()
        assert "config" in status
        assert "usage" in status
        assert "alerts" in status
        assert "timestamp" in status
        
        # Verify usage structure
        usage = status["usage"]
        assert "daily" in usage
        assert "weekly" in usage
        assert "monthly" in usage
        
        # Verify daily usage structure
        daily = usage["daily"]
        assert "total_cost" in daily
        assert "total_input_tokens" in daily
        assert "total_output_tokens" in daily
        assert "calls" in daily
    
    def test_get_usage_history(self):
        """GET /api/mission/budget/history returns usage history"""
        response = requests.get(f"{BASE_URL}/api/mission/budget/history")
        assert response.status_code == 200
        
        data = response.json()
        assert "history" in data
        assert "daily_totals" in data
        assert isinstance(data["history"], list)
        assert isinstance(data["daily_totals"], dict)
    
    def test_get_usage_history_with_days_param(self):
        """GET /api/mission/budget/history?days=14 respects days parameter"""
        response = requests.get(f"{BASE_URL}/api/mission/budget/history?days=14")
        assert response.status_code == 200
        
        data = response.json()
        assert "history" in data
        assert "daily_totals" in data


class TestTaskMomentumCalculation:
    """Test momentum score calculation logic"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        self.created_task_ids = []
        yield
        for task_id in self.created_task_ids:
            try:
                requests.delete(f"{BASE_URL}/api/mission/tasks/{task_id}")
            except:
                pass
    
    def test_momentum_high_priority_boost(self):
        """High priority tasks get +15 momentum"""
        response = requests.post(f"{BASE_URL}/api/mission/tasks", json={
            "title": "TEST_High priority momentum test",
            "priority": "high"
        })
        task = response.json()["task"]
        self.created_task_ids.append(task["id"])
        
        # Base 70 + high priority 15 = 85
        assert task["momentum"] == 85
    
    def test_momentum_low_priority_reduction(self):
        """Low priority tasks get -10 momentum"""
        response = requests.post(f"{BASE_URL}/api/mission/tasks", json={
            "title": "TEST_Low priority momentum test",
            "priority": "low"
        })
        task = response.json()["task"]
        self.created_task_ids.append(task["id"])
        
        # Base 70 - low priority 10 = 60
        assert task["momentum"] == 60
    
    def test_momentum_in_progress_boost(self):
        """In progress status adds +10 momentum"""
        # Create task
        create_response = requests.post(f"{BASE_URL}/api/mission/tasks", json={
            "title": "TEST_In progress momentum test",
            "priority": "medium"
        })
        task_id = create_response.json()["task"]["id"]
        self.created_task_ids.append(task_id)
        
        # Update to in_progress
        update_response = requests.put(f"{BASE_URL}/api/mission/tasks/{task_id}", json={
            "status": "in_progress"
        })
        task = update_response.json()["task"]
        
        # Base 70 + in_progress 10 = 80
        assert task["momentum"] == 80
    
    def test_momentum_review_boost(self):
        """Review status adds +5 momentum"""
        # Create task
        create_response = requests.post(f"{BASE_URL}/api/mission/tasks", json={
            "title": "TEST_Review momentum test",
            "priority": "medium"
        })
        task_id = create_response.json()["task"]["id"]
        self.created_task_ids.append(task_id)
        
        # Update to review
        update_response = requests.put(f"{BASE_URL}/api/mission/tasks/{task_id}", json={
            "status": "review"
        })
        task = update_response.json()["task"]
        
        # Base 70 + review 5 = 75
        assert task["momentum"] == 75
    
    def test_momentum_combined_factors(self):
        """Momentum combines priority and status factors"""
        # Create high priority task
        create_response = requests.post(f"{BASE_URL}/api/mission/tasks", json={
            "title": "TEST_Combined momentum test",
            "priority": "high"
        })
        task_id = create_response.json()["task"]["id"]
        self.created_task_ids.append(task_id)
        
        # Update to in_progress
        update_response = requests.put(f"{BASE_URL}/api/mission/tasks/{task_id}", json={
            "status": "in_progress"
        })
        task = update_response.json()["task"]
        
        # Base 70 + high priority 15 + in_progress 10 = 95
        assert task["momentum"] == 95


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
