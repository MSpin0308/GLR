"""
Voice Chat and Config API Tests
Tests for Voice Chat with Clawdbot agent and Config editing endpoints
"""
import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestVoiceChatAgents:
    """Test /api/mission/voice/agents endpoint - Available agents for voice chat"""
    
    def test_agents_returns_200(self):
        """GET /api/mission/voice/agents should return 200"""
        response = requests.get(f"{BASE_URL}/api/mission/voice/agents")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    
    def test_agents_returns_list(self):
        """Agents response should contain agents list"""
        response = requests.get(f"{BASE_URL}/api/mission/voice/agents")
        data = response.json()
        
        assert "agents" in data, "Missing 'agents' field"
        assert isinstance(data["agents"], list), "Agents should be a list"
        assert len(data["agents"]) > 0, "Should have at least one agent"
    
    def test_agent_structure(self):
        """Each agent should have id, name, model, is_default fields"""
        response = requests.get(f"{BASE_URL}/api/mission/voice/agents")
        data = response.json()
        agents = data.get("agents", [])
        
        if len(agents) > 0:
            agent = agents[0]
            assert "id" in agent, "Agent missing 'id' field"
            assert "name" in agent, "Agent missing 'name' field"
            assert "model" in agent, "Agent missing 'model' field"
            assert "is_default" in agent, "Agent missing 'is_default' field"
    
    def test_has_main_agent(self):
        """Should have a 'main' agent available"""
        response = requests.get(f"{BASE_URL}/api/mission/voice/agents")
        data = response.json()
        agents = data.get("agents", [])
        
        agent_ids = [a["id"] for a in agents]
        assert "main" in agent_ids, "Should have 'main' agent"


class TestVoiceChatEndpoint:
    """Test /api/mission/voice/chat endpoint - Chat with Clawdbot agent"""
    
    def test_chat_validation_empty_message(self):
        """POST /api/mission/voice/chat should reject empty message"""
        response = requests.post(
            f"{BASE_URL}/api/mission/voice/chat",
            json={"message": "", "agent": "main"}
        )
        assert response.status_code == 400, f"Should reject empty message, got {response.status_code}"
    
    def test_chat_validation_long_message(self):
        """POST /api/mission/voice/chat should reject message > 10000 chars"""
        long_message = "x" * 10001
        response = requests.post(
            f"{BASE_URL}/api/mission/voice/chat",
            json={"message": long_message, "agent": "main"}
        )
        assert response.status_code == 400, f"Should reject long message, got {response.status_code}"
    
    def test_chat_returns_response(self):
        """POST /api/mission/voice/chat should return meaningful response from Clawdbot"""
        response = requests.post(
            f"{BASE_URL}/api/mission/voice/chat",
            json={"message": "What is 5 plus 3?", "agent": "main", "thinking": "medium"},
            timeout=130  # Agent has 120s timeout
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "response" in data, "Missing 'response' field"
        assert "success" in data, "Missing 'success' field"
        assert data["success"] == True, "Response should indicate success"
        assert len(data["response"]) > 0, "Response should not be empty"
        # Check that response contains something related to the math question
        assert "8" in data["response"] or "eight" in data["response"].lower(), \
            f"Response should contain answer '8', got: {data['response'][:200]}"
    
    def test_chat_response_structure(self):
        """Chat response should have response, session_id, agent, timestamp, success"""
        response = requests.post(
            f"{BASE_URL}/api/mission/voice/chat",
            json={"message": "Hello", "agent": "main", "thinking": "medium"},
            timeout=130
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "response" in data, "Missing 'response' field"
        assert "agent" in data, "Missing 'agent' field"
        assert "timestamp" in data, "Missing 'timestamp' field"
        assert "success" in data, "Missing 'success' field"
        assert data["agent"] == "main", f"Agent should be 'main', got {data['agent']}"


class TestConfigEndpoint:
    """Test /api/mission/config endpoint - Configuration viewing"""
    
    def test_config_returns_200(self):
        """GET /api/mission/config should return 200"""
        response = requests.get(f"{BASE_URL}/api/mission/config")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    
    def test_config_has_config_field(self):
        """Config response should have 'config' field"""
        response = requests.get(f"{BASE_URL}/api/mission/config")
        data = response.json()
        
        assert "config" in data, "Missing 'config' field"
        assert isinstance(data["config"], dict), "Config should be a dict"
    
    def test_config_has_expected_sections(self):
        """Config should have gateway, agents, models sections"""
        response = requests.get(f"{BASE_URL}/api/mission/config")
        data = response.json()
        config = data.get("config", {})
        
        # Check for common config sections
        assert "gateway" in config or "models" in config or "agents" in config, \
            "Config should have at least one of: gateway, models, agents"


class TestConfigUpdateEndpoint:
    """Test /api/mission/config/update endpoint - Configuration editing"""
    
    def test_config_update_returns_200(self):
        """POST /api/mission/config/update should return 200 for valid path"""
        response = requests.post(
            f"{BASE_URL}/api/mission/config/update",
            json={"path": "gateway.port", "value": 3030}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    
    def test_config_update_response_structure(self):
        """Config update response should have ok and message fields"""
        response = requests.post(
            f"{BASE_URL}/api/mission/config/update",
            json={"path": "gateway.port", "value": 3030}
        )
        data = response.json()
        
        assert "ok" in data, "Missing 'ok' field"
        assert "message" in data, "Missing 'message' field"
        assert data["ok"] == True, "Update should succeed"
    
    def test_config_update_validates_path(self):
        """POST /api/mission/config/update should validate path"""
        response = requests.post(
            f"{BASE_URL}/api/mission/config/update",
            json={"path": "", "value": "test"}
        )
        # Should either reject empty path or handle gracefully
        # 520 is returned when clawdbot CLI returns error
        assert response.status_code in [200, 400, 422, 520], \
            f"Should handle empty path, got {response.status_code}"
        # Verify error message is returned
        if response.status_code == 520:
            data = response.json()
            assert "detail" in data, "Error response should have detail"
            assert "empty" in data["detail"].lower(), "Should mention empty path"


class TestTTSEndpoint:
    """Test /api/mission/voice/tts endpoint - Text-to-Speech"""
    
    def test_tts_returns_200(self):
        """POST /api/mission/voice/tts should return 200 for valid request"""
        response = requests.post(
            f"{BASE_URL}/api/mission/voice/tts",
            json={"text": "Hello world", "voice": "nova", "model": "tts-1", "speed": 1.0}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    
    def test_tts_returns_audio_base64(self):
        """TTS response should contain audio_base64"""
        response = requests.post(
            f"{BASE_URL}/api/mission/voice/tts",
            json={"text": "Hello", "voice": "nova"}
        )
        data = response.json()
        
        assert "audio_base64" in data, "Missing 'audio_base64' field"
        assert len(data["audio_base64"]) > 100, "Audio data should not be empty"
    
    def test_tts_response_structure(self):
        """TTS response should have audio_base64, format, voice, text_length"""
        response = requests.post(
            f"{BASE_URL}/api/mission/voice/tts",
            json={"text": "Test message", "voice": "nova"}
        )
        data = response.json()
        
        assert "audio_base64" in data, "Missing 'audio_base64' field"
        assert "format" in data, "Missing 'format' field"
        assert "voice" in data, "Missing 'voice' field"
        assert "text_length" in data, "Missing 'text_length' field"
        assert data["format"] == "mp3", f"Format should be 'mp3', got {data['format']}"
        assert data["voice"] == "nova", f"Voice should be 'nova', got {data['voice']}"
    
    def test_tts_validation_empty_text(self):
        """POST /api/mission/voice/tts should reject empty text"""
        response = requests.post(
            f"{BASE_URL}/api/mission/voice/tts",
            json={"text": "", "voice": "nova"}
        )
        assert response.status_code == 400, f"Should reject empty text, got {response.status_code}"
    
    def test_tts_validation_invalid_voice(self):
        """POST /api/mission/voice/tts should reject invalid voice"""
        response = requests.post(
            f"{BASE_URL}/api/mission/voice/tts",
            json={"text": "Hello", "voice": "invalid_voice_xyz"}
        )
        assert response.status_code == 400, f"Should reject invalid voice, got {response.status_code}"


class TestVoicesEndpoint:
    """Test /api/mission/voice/voices endpoint - Available voices"""
    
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
        assert len(data["voices"]) >= 9, f"Should have at least 9 voices, got {len(data['voices'])}"
    
    def test_voices_has_default(self):
        """Voices response should have default voice"""
        response = requests.get(f"{BASE_URL}/api/mission/voice/voices")
        data = response.json()
        
        assert "default" in data, "Missing 'default' field"
        assert data["default"] == "nova", f"Default voice should be 'nova', got {data['default']}"
    
    def test_voices_has_models(self):
        """Voices response should have models list"""
        response = requests.get(f"{BASE_URL}/api/mission/voice/voices")
        data = response.json()
        
        assert "models" in data, "Missing 'models' field"
        assert isinstance(data["models"], list), "Models should be a list"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
