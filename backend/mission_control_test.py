import requests
import sys
from datetime import datetime

class MissionControlAPITester:
    def __init__(self, base_url="https://vigorous-haslett-1.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.tests_failed = 0
        self.failed_tests = []
        # Use test token for authentication
        self.test_token = "test_session_owner_1769688072511"

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        if headers is None:
            headers = {
                'Content-Type': 'application/json',
                'Authorization': f'Bearer {self.test_token}'
            }

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=15)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=15)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=15)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=15)

            success = response.status_code == expected_status
            
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response keys: {list(response_data.keys()) if isinstance(response_data, dict) else 'Non-dict response'}")
                    # Print first few items for lists
                    if isinstance(response_data, dict):
                        for key, value in response_data.items():
                            if isinstance(value, list) and len(value) > 0:
                                print(f"   {key}: {len(value)} items")
                            elif not isinstance(value, (list, dict)):
                                print(f"   {key}: {value}")
                except:
                    print(f"   Response: {response.text[:200]}")
            else:
                self.tests_failed += 1
                self.failed_tests.append(name)
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Response: {response.text[:200]}")

            return success, response

        except requests.exceptions.Timeout:
            self.tests_failed += 1
            self.failed_tests.append(name)
            print(f"❌ Failed - Request timeout")
            return False, None
        except requests.exceptions.ConnectionError as e:
            self.tests_failed += 1
            self.failed_tests.append(name)
            print(f"❌ Failed - Connection error: {str(e)}")
            return False, None
        except Exception as e:
            self.tests_failed += 1
            self.failed_tests.append(name)
            print(f"❌ Failed - Error: {str(e)}")
            return False, None

    def test_mission_status(self):
        """Test GET /api/mission/status"""
        success, response = self.run_test(
            "Mission Status",
            "GET",
            "mission/status",
            200
        )
        
        if success:
            data = response.json()
            required_fields = ['gateway', 'current_model', 'fallbacks', 'agents_count', 'config_exists', 'workspace', 'timestamp']
            missing_fields = [field for field in required_fields if field not in data]
            
            if missing_fields:
                print(f"   ⚠ Missing fields: {missing_fields}")
            else:
                print(f"   ✓ All required fields present")
                print(f"   Gateway running: {data.get('gateway', {}).get('running')}")
                print(f"   Current model: {data.get('current_model')}")
                print(f"   Agents count: {data.get('agents_count')}")
        
        return success

    def test_mission_agents(self):
        """Test GET /api/mission/agents"""
        success, response = self.run_test(
            "Mission Agents",
            "GET",
            "mission/agents",
            200
        )
        
        if success:
            data = response.json()
            if 'agents' in data:
                agents = data['agents']
                print(f"   ✓ Found {len(agents)} agents")
                if agents:
                    agent = agents[0]
                    required_fields = ['id', 'name', 'model', 'workspace', 'is_default', 'status']
                    missing_fields = [field for field in required_fields if field not in agent]
                    if missing_fields:
                        print(f"   ⚠ Agent missing fields: {missing_fields}")
                    else:
                        print(f"   ✓ Agent structure correct")
            else:
                print(f"   ⚠ No 'agents' field in response")
        
        return success

    def test_mission_models(self):
        """Test GET /api/mission/models"""
        success, response = self.run_test(
            "Mission Models",
            "GET",
            "mission/models",
            200
        )
        
        if success:
            data = response.json()
            required_fields = ['models', 'current', 'fallbacks']
            missing_fields = [field for field in required_fields if field not in data]
            
            if missing_fields:
                print(f"   ⚠ Missing fields: {missing_fields}")
            else:
                print(f"   ✓ All required fields present")
                models = data.get('models', [])
                print(f"   Models count: {len(models)}")
                if models:
                    model = models[0]
                    model_fields = ['id', 'name', 'provider', 'cost_input', 'cost_output', 'context_window', 'max_tokens']
                    missing_model_fields = [field for field in model_fields if field not in model]
                    if missing_model_fields:
                        print(f"   ⚠ Model missing fields: {missing_model_fields}")
                    else:
                        print(f"   ✓ Model structure correct")
        
        return success

    def test_mission_logs(self):
        """Test GET /api/mission/logs"""
        success, response = self.run_test(
            "Mission Logs",
            "GET",
            "mission/logs?lines=50&source=gateway",
            200
        )
        
        if success:
            data = response.json()
            required_fields = ['logs', 'source', 'count']
            missing_fields = [field for field in required_fields if field not in data]
            
            if missing_fields:
                print(f"   ⚠ Missing fields: {missing_fields}")
            else:
                print(f"   ✓ All required fields present")
                logs = data.get('logs', [])
                print(f"   Logs count: {len(logs)}")
                print(f"   Source: {data.get('source')}")
        
        return success

    def test_mission_history(self):
        """Test GET /api/mission/history"""
        success, response = self.run_test(
            "Mission History",
            "GET",
            "mission/history?limit=10",
            200
        )
        
        if success:
            data = response.json()
            required_fields = ['conversations', 'total']
            missing_fields = [field for field in required_fields if field not in data]
            
            if missing_fields:
                print(f"   ⚠ Missing fields: {missing_fields}")
            else:
                print(f"   ✓ All required fields present")
                conversations = data.get('conversations', [])
                print(f"   Conversations count: {len(conversations)}")
                print(f"   Total: {data.get('total')}")
        
        return success

    def test_mission_config(self):
        """Test GET /api/mission/config"""
        success, response = self.run_test(
            "Mission Config",
            "GET",
            "mission/config",
            200
        )
        
        if success:
            data = response.json()
            if 'config' in data:
                print(f"   ✓ Config data present")
                config = data['config']
                if isinstance(config, dict):
                    print(f"   Config sections: {list(config.keys())}")
                else:
                    print(f"   ⚠ Config is not a dict: {type(config)}")
            else:
                print(f"   ⚠ No 'config' field in response")
        
        return success

    def test_mission_restart_gateway(self):
        """Test POST /api/mission/config/restart-gateway"""
        success, response = self.run_test(
            "Mission Restart Gateway",
            "POST",
            "mission/config/restart-gateway",
            200,
            data={}
        )
        
        if success:
            data = response.json()
            if 'ok' in data:
                print(f"   ✓ Restart response: {data.get('ok')}")
                print(f"   Message: {data.get('message', 'No message')}")
            else:
                print(f"   ⚠ No 'ok' field in response")
        
        return success

    def test_mission_clear_session(self):
        """Test POST /api/mission/actions/clear-session"""
        success, response = self.run_test(
            "Mission Clear Session",
            "POST",
            "mission/actions/clear-session",
            200,
            data={}
        )
        
        if success:
            data = response.json()
            if 'ok' in data:
                print(f"   ✓ Clear session response: {data.get('ok')}")
                print(f"   Message: {data.get('message', 'No message')}")
            else:
                print(f"   ⚠ No 'ok' field in response")
        
        return success

    def test_mission_costs(self):
        """Test GET /api/mission/costs (optional endpoint)"""
        success, response = self.run_test(
            "Mission Costs",
            "GET",
            "mission/costs",
            200
        )
        
        if success:
            data = response.json()
            if 'summary' in data:
                print(f"   ✓ Cost summary present")
                summary = data['summary']
                print(f"   Sessions: {summary.get('sessions', 0)}")
                print(f"   Total cost: ${summary.get('total_cost', 0)}")
            else:
                print(f"   ⚠ No 'summary' field in response")
        
        return success

    def print_summary(self):
        """Print test summary"""
        print("\n" + "="*60)
        print("📊 MISSION CONTROL API TEST SUMMARY")
        print("="*60)
        print(f"Total Tests: {self.tests_run}")
        print(f"✅ Passed: {self.tests_passed}")
        print(f"❌ Failed: {self.tests_failed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        if self.failed_tests:
            print("\n❌ Failed Tests:")
            for test in self.failed_tests:
                print(f"   - {test}")
        
        print("="*60)

def main():
    print("="*60)
    print("🎯 MISSION CONTROL API TESTING")
    print("="*60)
    print(f"Started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    tester = MissionControlAPITester()
    
    # Run all Mission Control API tests
    print("\n--- Mission Control Status Tests ---")
    tester.test_mission_status()
    
    print("\n--- Mission Control Agents Tests ---")
    tester.test_mission_agents()
    
    print("\n--- Mission Control Models Tests ---")
    tester.test_mission_models()
    
    print("\n--- Mission Control Logs Tests ---")
    tester.test_mission_logs()
    
    print("\n--- Mission Control History Tests ---")
    tester.test_mission_history()
    
    print("\n--- Mission Control Config Tests ---")
    tester.test_mission_config()
    
    print("\n--- Mission Control Actions Tests ---")
    tester.test_mission_restart_gateway()
    tester.test_mission_clear_session()
    
    print("\n--- Mission Control Costs Tests ---")
    tester.test_mission_costs()
    
    # Print summary
    tester.print_summary()
    
    # Return exit code
    return 0 if tester.tests_failed == 0 else 1

if __name__ == "__main__":
    sys.exit(main())