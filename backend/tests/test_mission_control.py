"""
Mission Control API Tests
Tests for Dashboard, Agents, Models, Voice, and other Mission Control endpoints
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestMissionControlStatus:
    """Test /api/mission/status endpoint - Gateway and system status"""
    
    def test_mission_status_returns_200(self):
        """GET /api/mission/status should return 200"""
        response = requests.get(f"{BASE_URL}/api/mission/status")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    
    def test_mission_status_has_required_fields(self):
        """Status response should have gateway, current_model, fallbacks, agents_count"""
        response = requests.get(f"{BASE_URL}/api/mission/status")
        data = response.json()
        
        assert "gateway" in data, "Missing 'gateway' field"
        assert "current_model" in data, "Missing 'current_model' field"
        assert "fallbacks" in data, "Missing 'fallbacks' field"
        assert "agents_count" in data, "Missing 'agents_count' field"
        
    def test_gateway_status_structure(self):
        """Gateway status should have running and pid fields"""
        response = requests.get(f"{BASE_URL}/api/mission/status")
        data = response.json()
        
        gateway = data.get("gateway", {})
        assert "running" in gateway, "Gateway missing 'running' field"
        assert isinstance(gateway["running"], bool), "Gateway 'running' should be boolean"


class TestMissionControlAgents:
    """Test /api/mission/agents endpoint - Agent configuration"""
    
    def test_agents_returns_200(self):
        """GET /api/mission/agents should return 200"""
        response = requests.get(f"{BASE_URL}/api/mission/agents")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    
    def test_agents_returns_list(self):
        """Agents response should contain agents list"""
        response = requests.get(f"{BASE_URL}/api/mission/agents")
        data = response.json()
        
        assert "agents" in data, "Missing 'agents' field"
        assert isinstance(data["agents"], list), "Agents should be a list"
    
    def test_agent_structure(self):
        """Each agent should have id, name, model fields"""
        response = requests.get(f"{BASE_URL}/api/mission/agents")
        data = response.json()
        agents = data.get("agents", [])
        
        if len(agents) > 0:
            agent = agents[0]
            assert "id" in agent, "Agent missing 'id' field"
            assert "name" in agent, "Agent missing 'name' field"
            assert "model" in agent, "Agent missing 'model' field"


class TestMissionControlModels:
    """Test /api/mission/models endpoint - Available models"""
    
    def test_models_returns_200(self):
        """GET /api/mission/models should return 200"""
        response = requests.get(f"{BASE_URL}/api/mission/models")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    
    def test_models_returns_list(self):
        """Models response should contain models list"""
        response = requests.get(f"{BASE_URL}/api/mission/models")
        data = response.json()
        
        assert "models" in data, "Missing 'models' field"
        assert isinstance(data["models"], list), "Models should be a list"


class TestVoiceAPI:
    """Test /api/mission/voice/* endpoints - Voice chat functionality"""
    
    def test_voices_returns_200(self):
        """GET /api/mission/voice/voices should return 200"""
        response = requests.get(f"{BASE_URL}/api/mission/voice/voices")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    
    def test_voices_returns_list(self):
        """Voices response should contain voices list"""
        response = requests.get(f"{BASE_URL}/api/mission/voice/voices")
        data = response.json()
        
        assert "voices" in data, "Missing 'voices' field"
        assert isinstance(data["voices"], list), "Voices should be a list"
        assert len(data["voices"]) > 0, "Should have at least one voice"
    
    def test_voice_structure(self):
        """Each voice should have id, name, description"""
        response = requests.get(f"{BASE_URL}/api/mission/voice/voices")
        data = response.json()
        voices = data.get("voices", [])
        
        if len(voices) > 0:
            voice = voices[0]
            assert "id" in voice, "Voice missing 'id' field"
            assert "name" in voice, "Voice missing 'name' field"
            assert "description" in voice, "Voice missing 'description' field"
    
    def test_tts_endpoint_validation(self):
        """POST /api/mission/voice/tts should validate input"""
        # Test with empty text
        response = requests.post(
            f"{BASE_URL}/api/mission/voice/tts",
            json={"text": "", "voice": "nova"}
        )
        assert response.status_code == 400, "Should reject empty text"
    
    def test_tts_invalid_voice(self):
        """POST /api/mission/voice/tts should reject invalid voice"""
        response = requests.post(
            f"{BASE_URL}/api/mission/voice/tts",
            json={"text": "Hello", "voice": "invalid_voice"}
        )
        assert response.status_code == 400, "Should reject invalid voice"


class TestMissionControlLogs:
    """Test /api/mission/logs endpoint - Gateway logs"""
    
    def test_logs_returns_200(self):
        """GET /api/mission/logs should return 200"""
        response = requests.get(f"{BASE_URL}/api/mission/logs")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    
    def test_logs_with_lines_param(self):
        """GET /api/mission/logs?lines=10 should work"""
        response = requests.get(f"{BASE_URL}/api/mission/logs?lines=10")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"


class TestMissionControlHistory:
    """Test /api/mission/history endpoint - ChatGPT history"""
    
    def test_history_returns_200(self):
        """GET /api/mission/history should return 200"""
        response = requests.get(f"{BASE_URL}/api/mission/history")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"


class TestMissionControlConfig:
    """Test /api/mission/config endpoint - Configuration"""
    
    def test_config_returns_200(self):
        """GET /api/mission/config should return 200"""
        response = requests.get(f"{BASE_URL}/api/mission/config")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"


class TestMissionControlCosts:
    """Test /api/mission/costs endpoint - Cost tracking"""
    
    def test_costs_returns_200(self):
        """GET /api/mission/costs should return 200"""
        response = requests.get(f"{BASE_URL}/api/mission/costs")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"


class TestMissionControlProviders:
    """Test /api/mission/providers endpoint - API providers"""
    
    def test_providers_returns_200(self):
        """GET /api/mission/providers should return 200"""
        response = requests.get(f"{BASE_URL}/api/mission/providers")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"


class TestAuthEndpoints:
    """Test authentication endpoints"""
    
    def test_instance_status_returns_200(self):
        """GET /api/auth/instance should return 200"""
        response = requests.get(f"{BASE_URL}/api/auth/instance")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    
    def test_auth_me_without_session(self):
        """GET /api/auth/me without session should return 401"""
        response = requests.get(f"{BASE_URL}/api/auth/me")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
