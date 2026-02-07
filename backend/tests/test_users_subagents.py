"""
Test Suite for Multi-User Access Management and Sub-Agent Spawning APIs
Tests the new P2 backlog features:
- Users API: invite/role/revoke with ACL
- Subagents API: 46 templates, spawn/terminate lifecycle
"""

import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestUsersAPI:
    """Tests for /api/mission/users/* endpoints - Multi-user access management"""
    
    def test_get_roles(self):
        """GET /api/mission/users/roles - returns 4 roles with permissions"""
        response = requests.get(f"{BASE_URL}/api/mission/users/roles")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "roles" in data, "Response should have 'roles' key"
        
        roles = data["roles"]
        # Verify all 4 roles exist
        expected_roles = ["owner", "admin", "operator", "viewer"]
        for role in expected_roles:
            assert role in roles, f"Missing role: {role}"
        
        # Verify owner has all permissions
        assert "permissions" in roles["owner"]
        assert "*" in roles["owner"]["permissions"], "Owner should have all permissions (*)"
        
        # Verify admin permissions
        admin_perms = roles["admin"]["permissions"]
        assert "read" in admin_perms and "write" in admin_perms and "agents" in admin_perms and "config" in admin_perms
        
        # Verify operator permissions
        operator_perms = roles["operator"]["permissions"]
        assert "read" in operator_perms and "write" in operator_perms and "agents" in operator_perms
        assert "config" not in operator_perms, "Operator should not have config permission"
        
        # Verify viewer permissions (read only)
        viewer_perms = roles["viewer"]["permissions"]
        assert viewer_perms == ["read"], f"Viewer should only have read permission, got {viewer_perms}"
        
        print(f"✓ Roles API returned 4 roles: {list(roles.keys())}")
        print(f"  - Owner: {roles['owner']['permissions']}")
        print(f"  - Admin: {roles['admin']['permissions']}")
        print(f"  - Operator: {roles['operator']['permissions']}")
        print(f"  - Viewer: {roles['viewer']['permissions']}")
    
    def test_list_users(self):
        """GET /api/mission/users - list users and pending invites"""
        response = requests.get(f"{BASE_URL}/api/mission/users")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "users" in data, "Response should have 'users' key"
        assert "invites" in data, "Response should have 'invites' key"
        assert isinstance(data["users"], list), "users should be a list"
        assert isinstance(data["invites"], list), "invites should be a list"
        
        print(f"✓ Users list: {len(data['users'])} users, {len(data['invites'])} pending invites")
    
    def test_invite_role_change_revoke_flow(self):
        """Test complete invite → list → role change → revoke flow"""
        test_email = f"TEST_user_{int(time.time())}@example.com"
        
        # Step 1: Invite user as viewer
        invite_response = requests.post(
            f"{BASE_URL}/api/mission/users/invite",
            json={"email": test_email, "role": "viewer"}
        )
        assert invite_response.status_code == 200, f"Invite failed: {invite_response.text}"
        assert invite_response.json().get("ok") == True
        print(f"✓ Step 1: Invited {test_email} as viewer")
        
        # Step 2: Verify invite appears in list
        list_response = requests.get(f"{BASE_URL}/api/mission/users")
        assert list_response.status_code == 200
        invites = list_response.json().get("invites", [])
        found = any(i["email"] == test_email for i in invites)
        assert found, f"Invited user not found in invites list"
        print(f"✓ Step 2: Verified invite appears in pending list")
        
        # Step 3: Change role to operator
        role_response = requests.put(
            f"{BASE_URL}/api/mission/users/{test_email}/role",
            json={"role": "operator"}
        )
        assert role_response.status_code == 200, f"Role change failed: {role_response.text}"
        assert role_response.json().get("ok") == True
        print(f"✓ Step 3: Changed role to operator")
        
        # Step 4: Revoke access
        revoke_response = requests.delete(f"{BASE_URL}/api/mission/users/{test_email}")
        assert revoke_response.status_code == 200, f"Revoke failed: {revoke_response.text}"
        assert revoke_response.json().get("ok") == True
        print(f"✓ Step 4: Revoked access")
        
        # Step 5: Verify user no longer in list
        final_list = requests.get(f"{BASE_URL}/api/mission/users")
        invites = final_list.json().get("invites", [])
        users = final_list.json().get("users", [])
        found_in_invites = any(i["email"] == test_email for i in invites)
        found_in_users = any(u["email"] == test_email for u in users)
        assert not found_in_invites and not found_in_users, "User should be removed after revoke"
        print(f"✓ Step 5: Verified user removed from lists")
    
    def test_invite_duplicate_blocked(self):
        """Test that duplicate invites are blocked with 409"""
        test_email = f"TEST_dup_{int(time.time())}@example.com"
        
        # First invite should succeed
        response1 = requests.post(
            f"{BASE_URL}/api/mission/users/invite",
            json={"email": test_email, "role": "viewer"}
        )
        assert response1.status_code == 200
        
        # Second invite should fail with 409
        response2 = requests.post(
            f"{BASE_URL}/api/mission/users/invite",
            json={"email": test_email, "role": "admin"}
        )
        assert response2.status_code == 409, f"Expected 409 for duplicate, got {response2.status_code}"
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/mission/users/{test_email}")
        print(f"✓ Duplicate invite correctly blocked with 409")
    
    def test_invite_invalid_role_blocked(self):
        """Test that invalid roles are blocked (including 'owner')"""
        test_email = f"TEST_invalid_{int(time.time())}@example.com"
        
        # Cannot invite as owner
        response = requests.post(
            f"{BASE_URL}/api/mission/users/invite",
            json={"email": test_email, "role": "owner"}
        )
        assert response.status_code == 400, f"Expected 400 for owner role, got {response.status_code}"
        
        # Cannot invite with invalid role
        response2 = requests.post(
            f"{BASE_URL}/api/mission/users/invite",
            json={"email": test_email, "role": "superadmin"}
        )
        assert response2.status_code == 400, f"Expected 400 for invalid role, got {response2.status_code}"
        
        print(f"✓ Invalid roles correctly blocked with 400")


class TestSubagentsAPI:
    """Tests for /api/mission/subagents/* endpoints - Sub-agent spawning with 46 templates"""
    
    def test_get_all_templates(self):
        """GET /api/mission/subagents/templates - 46 templates across 18 departments"""
        response = requests.get(f"{BASE_URL}/api/mission/subagents/templates")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "templates" in data, "Response should have 'templates' key"
        assert "total" in data, "Response should have 'total' key"
        
        templates = data["templates"]
        total = data["total"]
        
        # Verify 18 departments
        assert len(templates) == 18, f"Expected 18 departments, got {len(templates)}"
        
        # Verify 46 total templates
        assert total == 46, f"Expected 46 total templates, got {total}"
        
        # Verify expected departments
        expected_departments = [
            "thursday", "tuesday", "monday", "friday", "sentinel", "keeper",
            "success", "people", "legal", "bi", "taxops", "academy",
            "watchtower", "saturday", "sunday", "pmo", "control", "reliability"
        ]
        for dept in expected_departments:
            assert dept in templates, f"Missing department: {dept}"
        
        print(f"✓ Templates API returned {total} templates across {len(templates)} departments")
        print(f"  Departments: {list(templates.keys())}")
    
    def test_filter_templates_thursday(self):
        """GET /api/mission/subagents/templates?parent_agent=thursday - 4 bots"""
        response = requests.get(f"{BASE_URL}/api/mission/subagents/templates?parent_agent=thursday")
        assert response.status_code == 200
        
        data = response.json()
        assert data.get("parent") == "thursday"
        assert data.get("count") == 4, f"Thursday should have 4 templates, got {data.get('count')}"
        
        templates = data.get("templates", [])
        template_ids = [t["template_id"] for t in templates]
        expected = ["developer", "qa", "integration", "deployment"]
        for exp in expected:
            assert exp in template_ids, f"Missing Thursday template: {exp}"
        
        print(f"✓ Thursday filtered: {template_ids}")
    
    def test_filter_templates_tuesday(self):
        """GET /api/mission/subagents/templates?parent_agent=tuesday - 4 bots"""
        response = requests.get(f"{BASE_URL}/api/mission/subagents/templates?parent_agent=tuesday")
        assert response.status_code == 200
        
        data = response.json()
        assert data.get("count") == 4, f"Tuesday should have 4 templates, got {data.get('count')}"
        
        template_ids = [t["template_id"] for t in data.get("templates", [])]
        expected = ["content", "social", "seo", "ads"]
        for exp in expected:
            assert exp in template_ids, f"Missing Tuesday template: {exp}"
        
        print(f"✓ Tuesday filtered: {template_ids}")
    
    def test_filter_templates_monday(self):
        """GET /api/mission/subagents/templates?parent_agent=monday - 3 bots"""
        response = requests.get(f"{BASE_URL}/api/mission/subagents/templates?parent_agent=monday")
        assert response.status_code == 200
        
        data = response.json()
        assert data.get("count") == 3, f"Monday should have 3 templates, got {data.get('count')}"
        
        template_ids = [t["template_id"] for t in data.get("templates", [])]
        expected = ["outreach", "followup", "proposal"]
        for exp in expected:
            assert exp in template_ids, f"Missing Monday template: {exp}"
        
        print(f"✓ Monday filtered: {template_ids}")
    
    def test_filter_templates_friday(self):
        """GET /api/mission/subagents/templates?parent_agent=friday - 3 bots"""
        response = requests.get(f"{BASE_URL}/api/mission/subagents/templates?parent_agent=friday")
        assert response.status_code == 200
        
        data = response.json()
        assert data.get("count") == 3, f"Friday should have 3 templates, got {data.get('count')}"
        
        template_ids = [t["template_id"] for t in data.get("templates", [])]
        expected = ["bookkeeping", "reporting", "taxops_bot"]
        for exp in expected:
            assert exp in template_ids, f"Missing Friday template: {exp}"
        
        print(f"✓ Friday filtered: {template_ids}")
    
    def test_filter_templates_sentinel(self):
        """GET /api/mission/subagents/templates?parent_agent=sentinel - 2 bots"""
        response = requests.get(f"{BASE_URL}/api/mission/subagents/templates?parent_agent=sentinel")
        assert response.status_code == 200
        
        data = response.json()
        assert data.get("count") == 2, f"Sentinel should have 2 templates, got {data.get('count')}"
        
        template_ids = [t["template_id"] for t in data.get("templates", [])]
        expected = ["audit", "monitoring_bot"]
        for exp in expected:
            assert exp in template_ids, f"Missing Sentinel template: {exp}"
        
        print(f"✓ Sentinel filtered: {template_ids}")
    
    def test_filter_templates_keeper(self):
        """GET /api/mission/subagents/templates?parent_agent=keeper - 2 bots"""
        response = requests.get(f"{BASE_URL}/api/mission/subagents/templates?parent_agent=keeper")
        assert response.status_code == 200
        
        data = response.json()
        assert data.get("count") == 2, f"Keeper should have 2 templates, got {data.get('count')}"
        
        template_ids = [t["template_id"] for t in data.get("templates", [])]
        expected = ["health_monitor", "backup_recovery"]
        for exp in expected:
            assert exp in template_ids, f"Missing Keeper template: {exp}"
        
        print(f"✓ Keeper filtered: {template_ids}")
    
    def test_spawn_terminate_lifecycle(self):
        """Test complete spawn → list → terminate flow"""
        # Step 1: Spawn a sub-agent from Thursday's developer template
        spawn_response = requests.post(
            f"{BASE_URL}/api/mission/subagents/spawn",
            json={
                "parent_agent": "thursday",
                "template_id": "developer",
                "task": "TEST: Build test feature"
            }
        )
        assert spawn_response.status_code == 200, f"Spawn failed: {spawn_response.text}"
        
        spawn_data = spawn_response.json()
        assert spawn_data.get("ok") == True
        assert "subagent" in spawn_data
        
        subagent = spawn_data["subagent"]
        subagent_id = subagent["id"]
        assert subagent["parent"] == "thursday"
        assert subagent["template_id"] == "developer"
        assert subagent["name"] == "Developer Bot"
        assert subagent["status"] == "active"
        print(f"✓ Step 1: Spawned sub-agent {subagent_id}")
        
        # Step 2: Verify it appears in spawned list
        list_response = requests.get(f"{BASE_URL}/api/mission/subagents/spawned")
        assert list_response.status_code == 200
        
        spawned = list_response.json().get("spawned", [])
        found = any(s["id"] == subagent_id for s in spawned)
        assert found, f"Spawned sub-agent not found in list"
        print(f"✓ Step 2: Verified sub-agent in spawned list")
        
        # Step 3: Terminate the sub-agent
        terminate_response = requests.delete(f"{BASE_URL}/api/mission/subagents/spawned/{subagent_id}")
        assert terminate_response.status_code == 200, f"Terminate failed: {terminate_response.text}"
        assert terminate_response.json().get("ok") == True
        print(f"✓ Step 3: Terminated sub-agent")
        
        # Step 4: Verify it's removed from list
        final_list = requests.get(f"{BASE_URL}/api/mission/subagents/spawned")
        spawned = final_list.json().get("spawned", [])
        found = any(s["id"] == subagent_id for s in spawned)
        assert not found, "Sub-agent should be removed after termination"
        print(f"✓ Step 4: Verified sub-agent removed")
    
    def test_spawn_invalid_template(self):
        """Test spawning with invalid template returns 404"""
        response = requests.post(
            f"{BASE_URL}/api/mission/subagents/spawn",
            json={
                "parent_agent": "thursday",
                "template_id": "nonexistent",
                "task": "TEST task"
            }
        )
        assert response.status_code == 404, f"Expected 404 for invalid template, got {response.status_code}"
        print(f"✓ Invalid template correctly returns 404")
    
    def test_terminate_nonexistent(self):
        """Test terminating nonexistent sub-agent returns 404"""
        response = requests.delete(f"{BASE_URL}/api/mission/subagents/spawned/nonexistent_id_12345")
        assert response.status_code == 404, f"Expected 404 for nonexistent, got {response.status_code}"
        print(f"✓ Terminate nonexistent correctly returns 404")
    
    def test_subagent_stats(self):
        """GET /api/mission/subagents/stats - statistics"""
        response = requests.get(f"{BASE_URL}/api/mission/subagents/stats")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "total_spawned" in data
        assert "total_templates" in data
        assert "departments_with_templates" in data
        assert "by_parent" in data
        assert "by_model" in data
        
        # Verify template counts
        assert data["total_templates"] == 46, f"Expected 46 templates, got {data['total_templates']}"
        assert data["departments_with_templates"] == 18, f"Expected 18 departments, got {data['departments_with_templates']}"
        
        print(f"✓ Stats API: {data['total_spawned']} spawned, {data['total_templates']} templates, {data['departments_with_templates']} departments")
    
    def test_filter_spawned_by_parent(self):
        """Test filtering spawned sub-agents by parent"""
        # First spawn a sub-agent
        spawn_response = requests.post(
            f"{BASE_URL}/api/mission/subagents/spawn",
            json={
                "parent_agent": "tuesday",
                "template_id": "content",
                "task": "TEST: Create content"
            }
        )
        assert spawn_response.status_code == 200
        subagent_id = spawn_response.json()["subagent"]["id"]
        
        # Filter by parent
        filtered = requests.get(f"{BASE_URL}/api/mission/subagents/spawned?parent=tuesday")
        assert filtered.status_code == 200
        
        spawned = filtered.json().get("spawned", [])
        # All returned should be from tuesday
        for s in spawned:
            assert s["parent"] == "tuesday", f"Filter failed: got parent={s['parent']}"
        
        # Cleanup
        requests.delete(f"{BASE_URL}/api/mission/subagents/spawned/{subagent_id}")
        print(f"✓ Spawned filtering by parent works")


class TestPreviousEndpointsStillWorking:
    """Regression tests to ensure previous endpoints still work"""
    
    def test_agents_endpoint(self):
        """GET /api/mission/agents - should return 21 agents"""
        response = requests.get(f"{BASE_URL}/api/mission/agents")
        assert response.status_code == 200
        agents = response.json().get("agents", [])
        assert len(agents) == 21, f"Expected 21 agents, got {len(agents)}"
        print(f"✓ Agents endpoint: {len(agents)} agents")
    
    def test_monitoring_health(self):
        """GET /api/mission/monitoring/health - should return health status"""
        response = requests.get(f"{BASE_URL}/api/mission/monitoring/health")
        assert response.status_code == 200
        data = response.json()
        assert "status" in data
        assert "metrics" in data
        assert "cpu_percent" in data.get("metrics", {})
        print(f"✓ Monitoring health: status={data.get('status')}")
    
    def test_security_status(self):
        """GET /api/mission/security/status - should return security checks"""
        response = requests.get(f"{BASE_URL}/api/mission/security/status")
        assert response.status_code == 200
        data = response.json()
        assert "checks" in data
        print(f"✓ Security status: {len(data.get('checks', []))} checks")
    
    def test_research_items(self):
        """GET /api/mission/research/items - should return research items"""
        response = requests.get(f"{BASE_URL}/api/mission/research/items")
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        print(f"✓ Research items: {len(data.get('items', []))} items")
    
    def test_tasks_endpoint(self):
        """GET /api/mission/tasks - should return tasks"""
        response = requests.get(f"{BASE_URL}/api/mission/tasks")
        assert response.status_code == 200
        data = response.json()
        assert "tasks" in data
        print(f"✓ Tasks endpoint: {len(data.get('tasks', []))} tasks")
    
    def test_budget_approvals_chain(self):
        """GET /api/mission/budget/approvals/chain - should return 6-step chain"""
        response = requests.get(f"{BASE_URL}/api/mission/budget/approvals/chain")
        assert response.status_code == 200
        data = response.json()
        assert "chain" in data
        chain = data.get("chain", [])
        assert len(chain) == 6, f"Expected 6-step chain, got {len(chain)}"
        print(f"✓ Budget approvals chain: {len(chain)} steps")
    
    def test_cron_protocols(self):
        """GET /api/mission/cron/protocols/meetings - should return 3 protocols"""
        response = requests.get(f"{BASE_URL}/api/mission/cron/protocols/meetings")
        assert response.status_code == 200
        data = response.json()
        protocols = data.get("protocols", [])
        assert len(protocols) == 3, f"Expected 3 protocols, got {len(protocols)}"
        print(f"✓ Cron protocols: {len(protocols)} meeting protocols")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
