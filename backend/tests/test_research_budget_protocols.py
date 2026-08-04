"""
Backend tests for Weekly AI Mission Control - New Features (Iteration 14)
Features tested:
1. Use Case Research System (research_api.py)
2. Enhanced Tasks with DRI/Done Criteria/Risks (tasks_api.py)
3. Standard Handoff Format (agenthub_api.py)
4. Budget Approval Workflow - 6-step chain (budget_api.py)
5. Communication Protocols/Meetings (cron_api.py)
"""

import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestResearchSystem:
    """Use Case Research System - market scanning, competitive intel, opportunity tracking"""
    
    created_research_ids = []

    def test_create_research_item_full(self):
        """POST /api/mission/research/items - create with all fields"""
        payload = {
            "title": "TEST_Market Opportunity Analysis Q1",
            "category": "opportunity",
            "description": "Analyzing emerging market opportunities in AI automation",
            "source": "Industry report 2026",
            "assigned_agent": "saturday",
            "priority": "high",
            "market_size": "$5B TAM",
            "confidence": 75,
            "tags": ["ai", "automation"]
        }
        response = requests.post(f"{BASE_URL}/api/mission/research/items", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("ok") is True
        assert "item" in data
        item = data["item"]
        assert item["title"] == payload["title"]
        assert item["category"] == "opportunity"
        assert item["market_size"] == "$5B TAM"
        assert item["confidence"] == 75
        assert item["assigned_agent"] == "saturday"
        assert "id" in item
        self.__class__.created_research_ids.append(item["id"])
        print(f"✅ Created research item: {item['id']}")
    
    def test_create_research_item_competitive(self):
        """POST /api/mission/research/items - competitive category"""
        payload = {
            "title": "TEST_Competitor Analysis 2026",
            "category": "competitive",
            "description": "Deep dive on competitor strategies",
            "assigned_agent": "sunday"
        }
        response = requests.post(f"{BASE_URL}/api/mission/research/items", json=payload)
        assert response.status_code == 200
        data = response.json()
        assert data["item"]["category"] == "competitive"
        self.__class__.created_research_ids.append(data["item"]["id"])
        print(f"✅ Created competitive research item: {data['item']['id']}")
    
    def test_create_research_item_technology(self):
        """POST /api/mission/research/items - technology category"""
        payload = {
            "title": "TEST_Tech Trend Analysis",
            "category": "technology",
            "description": "Emerging tech trends",
            "status": "new"
        }
        response = requests.post(f"{BASE_URL}/api/mission/research/items", json=payload)
        assert response.status_code == 200
        data = response.json()
        assert data["item"]["category"] == "technology"
        self.__class__.created_research_ids.append(data["item"]["id"])
        print(f"✅ Created technology research item")
    
    def test_get_research_items_list(self):
        """GET /api/mission/research/items - list all items"""
        response = requests.get(f"{BASE_URL}/api/mission/research/items")
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        assert "total" in data
        assert isinstance(data["items"], list)
        print(f"✅ Listed research items: {data['total']} total")
    
    def test_get_research_items_filter_category(self):
        """GET /api/mission/research/items?category=opportunity - filter by category"""
        response = requests.get(f"{BASE_URL}/api/mission/research/items", params={"category": "opportunity"})
        assert response.status_code == 200
        data = response.json()
        for item in data["items"]:
            assert item["category"] == "opportunity"
        print(f"✅ Filtered by category=opportunity: {data['total']} items")
    
    def test_get_research_items_filter_status(self):
        """GET /api/mission/research/items?status=new - filter by status"""
        response = requests.get(f"{BASE_URL}/api/mission/research/items", params={"status": "new"})
        assert response.status_code == 200
        data = response.json()
        for item in data["items"]:
            assert item["status"] == "new"
        print(f"✅ Filtered by status=new: {data['total']} items")
    
    def test_get_research_items_filter_agent(self):
        """GET /api/mission/research/items?agent=saturday - filter by agent"""
        response = requests.get(f"{BASE_URL}/api/mission/research/items", params={"agent": "saturday"})
        assert response.status_code == 200
        data = response.json()
        for item in data["items"]:
            assert item["assigned_agent"] == "saturday"
        print(f"✅ Filtered by agent=saturday: {data['total']} items")
    
    def test_update_research_item_status(self):
        """PUT /api/mission/research/items/{id} - update status and findings"""
        if not self.__class__.created_research_ids:
            pytest.skip("No research items created to update")
        item_id = self.__class__.created_research_ids[0]
        payload = {
            "status": "investigating",
            "findings": "Initial analysis shows promising market growth",
            "confidence": 85
        }
        response = requests.put(f"{BASE_URL}/api/mission/research/items/{item_id}", json=payload)
        assert response.status_code == 200
        data = response.json()
        assert data.get("ok") is True
        assert data["item"]["status"] == "investigating"
        assert data["item"]["findings"] == payload["findings"]
        assert data["item"]["confidence"] == 85
        print(f"✅ Updated research item status to 'investigating'")
    
    def test_update_research_item_validated(self):
        """PUT /api/mission/research/items/{id} - mark as validated"""
        if len(self.__class__.created_research_ids) < 2:
            pytest.skip("Need at least 2 research items")
        item_id = self.__class__.created_research_ids[1]
        payload = {
            "status": "validated",
            "confidence": 90,
            "action_items": ["Create proposal", "Schedule review"]
        }
        response = requests.put(f"{BASE_URL}/api/mission/research/items/{item_id}", json=payload)
        assert response.status_code == 200
        data = response.json()
        assert data["item"]["status"] == "validated"
        print(f"✅ Updated research item to 'validated'")
    
    def test_get_research_stats(self):
        """GET /api/mission/research/stats - research pipeline stats"""
        response = requests.get(f"{BASE_URL}/api/mission/research/stats")
        assert response.status_code == 200
        data = response.json()
        assert "total" in data
        assert "by_category" in data
        assert "by_status" in data
        assert "by_agent" in data
        assert "validated_count" in data
        assert "avg_confidence" in data
        print(f"✅ Research stats: total={data['total']}, by_category={data['by_category']}")
    
    def test_delete_research_item(self):
        """DELETE /api/mission/research/items/{id} - delete item"""
        if len(self.__class__.created_research_ids) < 3:
            pytest.skip("Need at least 3 research items to delete one")
        item_id = self.__class__.created_research_ids.pop()  # Remove from list
        response = requests.delete(f"{BASE_URL}/api/mission/research/items/{item_id}")
        assert response.status_code == 200
        data = response.json()
        assert data.get("ok") is True
        # Verify deletion
        verify_response = requests.get(f"{BASE_URL}/api/mission/research/items")
        items = verify_response.json()["items"]
        assert not any(i["id"] == item_id for i in items)
        print(f"✅ Deleted research item: {item_id}")
    
    def test_delete_research_item_404(self):
        """DELETE /api/mission/research/items/{id} - 404 for non-existent"""
        response = requests.delete(f"{BASE_URL}/api/mission/research/items/nonexistent_id")
        assert response.status_code == 404
        print(f"✅ Correctly returns 404 for non-existent research item")


class TestEnhancedTasks:
    """Enhanced Task Board with DRI, Done Criteria, Next Action, Risks"""
    
    created_task_ids = []
    
    def test_create_task_with_new_fields(self):
        """POST /api/mission/tasks - create task with DRI, done_criteria, risks"""
        payload = {
            "title": "TEST_Implement feature X",
            "description": "Build the new feature with all requirements",
            "priority": "high",
            "estimatedMinutes": 120,
            "dri": "tuesday",
            "done_criteria": "Feature deployed to production, all tests passing",
            "next_action": "Create PR for initial implementation",
            "risks": "May require additional API changes",
            "tags": ["feature", "urgent"]
        }
        response = requests.post(f"{BASE_URL}/api/mission/tasks", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("ok") is True
        task = data["task"]
        assert task["title"] == payload["title"]
        assert task["dri"] == "tuesday"
        assert task["done_criteria"] == payload["done_criteria"]
        assert task["next_action"] == payload["next_action"]
        assert task["risks"] == payload["risks"]
        self.__class__.created_task_ids.append(task["id"])
        print(f"✅ Created task with enhanced fields: {task['id']}")
    
    def test_create_task_minimal(self):
        """POST /api/mission/tasks - create task with minimal fields"""
        payload = {
            "title": "TEST_Simple task",
            "description": "A simple task without DRI"
        }
        response = requests.post(f"{BASE_URL}/api/mission/tasks", json=payload)
        assert response.status_code == 200
        data = response.json()
        task = data["task"]
        assert task["dri"] is None
        assert task["done_criteria"] is None
        self.__class__.created_task_ids.append(task["id"])
        print(f"✅ Created minimal task: {task['id']}")
    
    def test_update_task_with_new_fields(self):
        """PUT /api/mission/tasks/{id} - update task with new fields"""
        if not self.__class__.created_task_ids:
            pytest.skip("No tasks created to update")
        task_id = self.__class__.created_task_ids[0]
        payload = {
            "dri": "wednesday",
            "done_criteria": "Updated: All unit tests and integration tests passing",
            "next_action": "Review PR comments and address feedback",
            "risks": "Timeline may slip if blockers arise",
            "status": "in_progress"
        }
        response = requests.put(f"{BASE_URL}/api/mission/tasks/{task_id}", json=payload)
        assert response.status_code == 200
        data = response.json()
        task = data["task"]
        assert task["dri"] == "wednesday"
        assert task["done_criteria"] == payload["done_criteria"]
        assert task["next_action"] == payload["next_action"]
        assert task["status"] == "in_progress"
        print(f"✅ Updated task with new fields")
    
    def test_get_tasks_list(self):
        """GET /api/mission/tasks - list all tasks"""
        response = requests.get(f"{BASE_URL}/api/mission/tasks")
        assert response.status_code == 200
        data = response.json()
        assert "tasks" in data
        print(f"✅ Listed tasks: {len(data['tasks'])} total")


class TestStandardHandoffFormat:
    """Standard Handoff Format - goal, deliverable, expected_output, next_action, risks"""
    
    created_handoff_ids = []
    
    def test_create_handoff_standard_format(self):
        """POST /api/mission/hub/handoff - create with Standard Format fields"""
        payload = {
            "from_agent": "saturday",
            "to_agent": "tuesday",
            "task_description": "TEST_Build user dashboard component",
            "context": "Part of Q1 roadmap",
            "priority": "high",
            "goal": "Create a responsive dashboard that displays user metrics",
            "deliverable": "React component with tests",
            "expected_output": "Dashboard showing: active users, revenue, churn rate",
            "next_action": "Create wireframe mockup for review",
            "risks": "May need additional API endpoints"
        }
        response = requests.post(f"{BASE_URL}/api/mission/hub/handoff", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("ok") is True
        handoff = data["handoff"]
        assert handoff["goal"] == payload["goal"]
        assert handoff["deliverable"] == payload["deliverable"]
        assert handoff["expected_output"] == payload["expected_output"]
        assert handoff["next_action"] == payload["next_action"]
        assert handoff["risks"] == payload["risks"]
        assert handoff["status"] == "pending"
        self.__class__.created_handoff_ids.append(handoff["id"])
        print(f"✅ Created handoff with standard format: {handoff['id']}")
    
    def test_create_handoff_minimal(self):
        """POST /api/mission/hub/handoff - minimal fields still work"""
        payload = {
            "from_agent": "wednesday",
            "to_agent": "friday",
            "task_description": "TEST_Quick review task"
        }
        response = requests.post(f"{BASE_URL}/api/mission/hub/handoff", json=payload)
        assert response.status_code == 200
        data = response.json()
        handoff = data["handoff"]
        assert handoff["goal"] is None
        assert handoff["deliverable"] is None
        self.__class__.created_handoff_ids.append(handoff["id"])
        print(f"✅ Created minimal handoff: {handoff['id']}")
    
    def test_get_handoffs_list(self):
        """GET /api/mission/hub/handoffs - list handoffs"""
        response = requests.get(f"{BASE_URL}/api/mission/hub/handoffs")
        assert response.status_code == 200
        data = response.json()
        assert "handoffs" in data
        assert "total" in data
        print(f"✅ Listed handoffs: {data['total']} total")


class TestBudgetApprovalWorkflow:
    """Budget Approval Workflow - 6-step chain"""
    
    created_approval_ids = []
    
    def test_get_approval_chain(self):
        """GET /api/mission/budget/approvals/chain - returns 6-step chain definition"""
        response = requests.get(f"{BASE_URL}/api/mission/budget/approvals/chain")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert "chain" in data
        chain = data["chain"]
        assert len(chain) == 6, f"Expected 6 steps in chain, got {len(chain)}"
        # Verify chain structure
        expected_roles = ["requester", "dept_head", "pmo", "executive", "wednesday", "matt"]
        for i, step in enumerate(chain):
            assert step["step"] == i + 1
            assert step["role"] == expected_roles[i], f"Step {i+1} should be {expected_roles[i]}"
        print(f"✅ Approval chain has 6 steps: {[s['role'] for s in chain]}")
    
    def test_create_budget_approval(self):
        """POST /api/mission/budget/approvals - create budget approval request"""
        payload = {
            "title": "TEST_Marketing Campaign Budget",
            "description": "Q1 digital marketing campaign",
            "amount": 5000.00,
            "requester_agent": "monday",
            "department": "marketing",
            "justification": "Expected 3x ROI based on previous campaigns",
            "roi_estimate": "300%"
        }
        response = requests.post(f"{BASE_URL}/api/mission/budget/approvals", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("ok") is True
        approval = data["approval"]
        assert approval["title"] == payload["title"]
        assert approval["amount"] == 5000.00
        assert approval["status"] == "pending"
        assert approval["current_step"] == 1
        assert len(approval["approvals"]) == 1
        assert approval["approvals"][0]["status"] == "submitted"
        self.__class__.created_approval_ids.append(approval["id"])
        print(f"✅ Created budget approval: {approval['id']}")
    
    def test_advance_approval_step2(self):
        """PUT /api/mission/budget/approvals/{id}?action=approve - advance to step 2"""
        if not self.__class__.created_approval_ids:
            pytest.skip("No approval created")
        approval_id = self.__class__.created_approval_ids[0]
        response = requests.put(
            f"{BASE_URL}/api/mission/budget/approvals/{approval_id}",
            params={"action": "approve", "by": "dept_head", "comment": "ROI looks good"}
        )
        assert response.status_code == 200
        data = response.json()
        approval = data["approval"]
        assert approval["current_step"] == 2
        print(f"✅ Advanced to step 2 (Dept Head approved)")
    
    def test_advance_approval_step3(self):
        """PUT /api/mission/budget/approvals/{id}?action=approve - advance to step 3"""
        if not self.__class__.created_approval_ids:
            pytest.skip("No approval created")
        approval_id = self.__class__.created_approval_ids[0]
        response = requests.put(
            f"{BASE_URL}/api/mission/budget/approvals/{approval_id}",
            params={"action": "approve", "by": "pmo", "comment": "Aligns with priorities"}
        )
        assert response.status_code == 200
        data = response.json()
        approval = data["approval"]
        assert approval["current_step"] == 3
        print(f"✅ Advanced to step 3 (PMO approved)")
    
    def test_advance_approval_step4(self):
        """PUT /api/mission/budget/approvals/{id}?action=approve - advance to step 4"""
        if not self.__class__.created_approval_ids:
            pytest.skip("No approval created")
        approval_id = self.__class__.created_approval_ids[0]
        response = requests.put(
            f"{BASE_URL}/api/mission/budget/approvals/{approval_id}",
            params={"action": "approve", "by": "executive", "comment": "Strategic fit"}
        )
        assert response.status_code == 200
        data = response.json()
        approval = data["approval"]
        assert approval["current_step"] == 4
        print(f"✅ Advanced to step 4 (Executive approved)")
    
    def test_advance_approval_step5(self):
        """PUT /api/mission/budget/approvals/{id}?action=approve - advance to step 5"""
        if not self.__class__.created_approval_ids:
            pytest.skip("No approval created")
        approval_id = self.__class__.created_approval_ids[0]
        response = requests.put(
            f"{BASE_URL}/api/mission/budget/approvals/{approval_id}",
            params={"action": "approve", "by": "executive_team", "comment": "Strategically aligned"}
        )
        assert response.status_code == 200
        data = response.json()
        approval = data["approval"]
        assert approval["current_step"] == 5
        print(f"✅ Advanced to step 5 (Executive Team approved)")
    
    def test_advance_approval_step6(self):
        """PUT /api/mission/budget/approvals/{id}?action=approve - advance to step 6"""
        if not self.__class__.created_approval_ids:
            pytest.skip("No approval created")
        approval_id = self.__class__.created_approval_ids[0]
        response = requests.put(
            f"{BASE_URL}/api/mission/budget/approvals/{approval_id}",
            params={"action": "approve", "by": "wednesday", "comment": "Proposal prepared"}
        )
        assert response.status_code == 200
        data = response.json()
        approval = data["approval"]
        assert approval["current_step"] == 6
        print(f"✅ Advanced to step 6 (Wednesday prepared proposal)")
    
    def test_advance_approval_final(self):
        """PUT /api/mission/budget/approvals/{id}?action=approve - final approval by Matt"""
        if not self.__class__.created_approval_ids:
            pytest.skip("No approval created")
        approval_id = self.__class__.created_approval_ids[0]
        response = requests.put(
            f"{BASE_URL}/api/mission/budget/approvals/{approval_id}",
            params={"action": "approve", "by": "matt", "comment": "Approved"}
        )
        assert response.status_code == 200
        data = response.json()
        approval = data["approval"]
        assert approval["status"] == "approved"
        print(f"✅ Budget approval FULLY APPROVED through all 6 steps")
    
    def test_create_and_reject_approval(self):
        """PUT /api/mission/budget/approvals/{id}?action=reject - reject at any step"""
        # Create a new approval
        payload = {
            "title": "TEST_Rejected Budget Request",
            "description": "This will be rejected",
            "amount": 10000.00,
            "requester_agent": "friday",
            "department": "engineering",
            "justification": "Insufficient justification"
        }
        create_resp = requests.post(f"{BASE_URL}/api/mission/budget/approvals", json=payload)
        assert create_resp.status_code == 200
        approval_id = create_resp.json()["approval"]["id"]
        
        # Reject at step 1
        reject_resp = requests.put(
            f"{BASE_URL}/api/mission/budget/approvals/{approval_id}",
            params={"action": "reject", "by": "dept_head", "comment": "Budget too high"}
        )
        assert reject_resp.status_code == 200
        data = reject_resp.json()
        assert data["approval"]["status"] == "rejected"
        print(f"✅ Budget approval rejected successfully")
    
    def test_get_approvals_list(self):
        """GET /api/mission/budget/approvals - list all approvals"""
        response = requests.get(f"{BASE_URL}/api/mission/budget/approvals")
        assert response.status_code == 200
        data = response.json()
        assert "approvals" in data
        assert "total" in data
        print(f"✅ Listed budget approvals: {data['total']} total")
    
    def test_get_approvals_filter_status(self):
        """GET /api/mission/budget/approvals?status=approved - filter by status"""
        response = requests.get(f"{BASE_URL}/api/mission/budget/approvals", params={"status": "approved"})
        assert response.status_code == 200
        data = response.json()
        for approval in data["approvals"]:
            assert approval["status"] == "approved"
        print(f"✅ Filtered approvals by status=approved: {data['total']} items")


class TestCommunicationProtocols:
    """Communication Protocols - 3 recurring meetings"""
    
    def test_get_meeting_protocols(self):
        """GET /api/mission/cron/protocols/meetings - returns 3 protocols"""
        response = requests.get(f"{BASE_URL}/api/mission/cron/protocols/meetings")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert "protocols" in data
        protocols = data["protocols"]
        assert len(protocols) >= 3, f"Expected at least 3 protocols, got {len(protocols)}"
        
        # Verify expected meetings exist
        protocol_ids = [p["id"] for p in protocols]
        assert "daily_standup" in protocol_ids, "Missing daily_standup protocol"
        assert "weekly_strategy" in protocol_ids, "Missing weekly_strategy protocol"
        assert "weekly_security" in protocol_ids, "Missing weekly_security protocol"
        
        # Verify protocol structure
        for p in protocols:
            assert "name" in p
            assert "cron" in p
            assert "participants" in p
            assert "format" in p
            assert "duration" in p
            assert "owner" in p
            assert "next_run" in p  # Computed field
            assert "schedule_readable" in p  # Computed field
        
        print(f"✅ Got {len(protocols)} meeting protocols: {protocol_ids}")
    
    def test_daily_standup_details(self):
        """Verify Daily Standup protocol details"""
        response = requests.get(f"{BASE_URL}/api/mission/cron/protocols/meetings")
        assert response.status_code == 200
        protocols = response.json()["protocols"]
        standup = next((p for p in protocols if p["id"] == "daily_standup"), None)
        assert standup is not None
        assert standup["cron"] == "0 9 * * 1-5"  # Weekdays at 9 AM
        assert standup["owner"] == "wednesday"
        assert "wednesday" in standup["participants"]
        print(f"✅ Daily Standup: {standup['time_label']}, owner={standup['owner']}")
    
    def test_weekly_strategy_details(self):
        """Verify Weekly Strategy protocol details"""
        response = requests.get(f"{BASE_URL}/api/mission/cron/protocols/meetings")
        assert response.status_code == 200
        protocols = response.json()["protocols"]
        strategy = next((p for p in protocols if p["id"] == "weekly_strategy"), None)
        assert strategy is not None
        assert strategy["cron"] == "0 8 * * 1"  # Monday at 8 AM
        assert strategy["owner"] == "saturday"
        print(f"✅ Weekly Strategy: {strategy['time_label']}, owner={strategy['owner']}")
    
    def test_weekly_security_details(self):
        """Verify Weekly Security Review protocol details"""
        response = requests.get(f"{BASE_URL}/api/mission/cron/protocols/meetings")
        assert response.status_code == 200
        protocols = response.json()["protocols"]
        security = next((p for p in protocols if p["id"] == "weekly_security"), None)
        assert security is not None
        assert security["cron"] == "0 14 * * 5"  # Friday at 2 PM
        assert security["owner"] == "sentinel"
        print(f"✅ Weekly Security: {security['time_label']}, owner={security['owner']}")
    
    def test_log_meeting(self):
        """POST /api/mission/cron/protocols/meetings/{id}/log - log a completed meeting"""
        response = requests.post(
            f"{BASE_URL}/api/mission/cron/protocols/meetings/daily_standup/log",
            params={
                "summary": "TEST_Discussed blockers and priorities",
                "attendees": "wednesday, saturday, monday",
                "action_items": "1. Fix bug X, 2. Review PR Y"
            }
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("ok") is True
        assert "log" in data
        log = data["log"]
        assert log["protocol_id"] == "daily_standup"
        assert "timestamp" in log
        print(f"✅ Logged meeting for daily_standup")
    
    def test_get_meeting_logs(self):
        """GET /api/mission/cron/protocols/meetings/logs - get meeting logs"""
        response = requests.get(f"{BASE_URL}/api/mission/cron/protocols/meetings/logs")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert "logs" in data
        assert "total" in data
        print(f"✅ Got meeting logs: {data['total']} total")


class TestCleanup:
    """Cleanup test data after all tests"""
    
    def test_cleanup_research_items(self):
        """Delete TEST_ prefixed research items"""
        response = requests.get(f"{BASE_URL}/api/mission/research/items")
        if response.status_code == 200:
            items = response.json().get("items", [])
            deleted = 0
            for item in items:
                if item.get("title", "").startswith("TEST_"):
                    del_resp = requests.delete(f"{BASE_URL}/api/mission/research/items/{item['id']}")
                    if del_resp.status_code == 200:
                        deleted += 1
            print(f"✅ Cleaned up {deleted} TEST_ research items")
    
    def test_cleanup_tasks(self):
        """Delete TEST_ prefixed tasks"""
        response = requests.get(f"{BASE_URL}/api/mission/tasks")
        if response.status_code == 200:
            tasks = response.json().get("tasks", [])
            deleted = 0
            for task in tasks:
                if task.get("title", "").startswith("TEST_"):
                    del_resp = requests.delete(f"{BASE_URL}/api/mission/tasks/{task['id']}")
                    if del_resp.status_code == 200:
                        deleted += 1
            print(f"✅ Cleaned up {deleted} TEST_ tasks")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
