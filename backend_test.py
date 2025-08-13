import requests
import sys
import json
from datetime import datetime

class MediConnectAPITester:
    def __init__(self, base_url="https://docflix.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.doctor_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        default_headers = {'Content-Type': 'application/json'}
        
        if headers:
            default_headers.update(headers)
            
        if self.token:
            default_headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=default_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=default_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=default_headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2, default=str)[:200]}...")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error Response: {json.dumps(error_data, indent=2)}")
                except:
                    print(f"   Error Text: {response.text}")
                return False, {}

        except requests.exceptions.RequestException as e:
            print(f"❌ Failed - Network Error: {str(e)}")
            return False, {}
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test health check endpoint"""
        success, response = self.run_test(
            "Health Check",
            "GET",
            "api/health",
            200
        )
        return success

    def test_root_endpoint(self):
        """Test root endpoint"""
        success, response = self.run_test(
            "Root Endpoint",
            "GET",
            "",
            200
        )
        return success

    def test_get_all_doctors(self):
        """Test getting all doctors"""
        success, response = self.run_test(
            "Get All Doctors",
            "GET",
            "api/doctors",
            200
        )
        
        if success and response:
            print(f"   Found {len(response)} doctors")
            if len(response) > 0:
                self.doctor_id = response[0].get('id')
                print(f"   Sample doctor ID: {self.doctor_id}")
        
        return success

    def test_search_doctors(self):
        """Test searching doctors by specialty"""
        success, response = self.run_test(
            "Search Doctors (Cardio)",
            "GET",
            "api/doctors?search=cardio",
            200
        )
        
        if success and response:
            print(f"   Found {len(response)} cardiologists")
        
        return success

    def test_get_online_doctors(self):
        """Test getting only online doctors"""
        success, response = self.run_test(
            "Get Online Doctors",
            "GET",
            "api/doctors/online",
            200
        )
        
        if success and response:
            print(f"   Found {len(response)} online doctors")
        
        return success

    def test_get_specific_doctor(self):
        """Test getting a specific doctor by ID"""
        if not self.doctor_id:
            print("❌ Skipping - No doctor ID available")
            return False
            
        success, response = self.run_test(
            "Get Specific Doctor",
            "GET",
            f"api/doctors/{self.doctor_id}",
            200
        )
        return success

    def test_update_doctor_status(self):
        """Test updating doctor status"""
        if not self.doctor_id:
            print("❌ Skipping - No doctor ID available")
            return False
            
        # Test going offline
        success1, response1 = self.run_test(
            "Update Doctor Status (Offline)",
            "PUT",
            f"api/doctors/{self.doctor_id}/status",
            200,
            data={"is_online": False}
        )
        
        # Test going online
        success2, response2 = self.run_test(
            "Update Doctor Status (Online)",
            "PUT",
            f"api/doctors/{self.doctor_id}/status",
            200,
            data={"is_online": True}
        )
        
        return success1 and success2

    def test_get_stats(self):
        """Test getting platform statistics"""
        success, response = self.run_test(
            "Get Platform Stats",
            "GET",
            "api/stats",
            200
        )
        
        if success and response:
            print(f"   Total doctors: {response.get('total_doctors')}")
            print(f"   Online doctors: {response.get('online_doctors')}")
            print(f"   Offline doctors: {response.get('offline_doctors')}")
        
        return success

    def test_login_endpoint(self):
        """Test login endpoint"""
        success, response = self.run_test(
            "Login as Patient",
            "POST",
            "api/auth/login",
            200,
            data={
                "email": "test@example.com",
                "password": "testpass123",
                "role": "patient"
            }
        )
        
        if success and response:
            self.token = response.get('token')
            print(f"   Received token: {self.token}")
        
        return success

def main():
    print("🏥 MediConnect API Testing Suite")
    print("=" * 50)
    
    # Setup
    tester = MediConnectAPITester()
    
    # Run all tests
    tests = [
        tester.test_root_endpoint,
        tester.test_health_check,
        tester.test_get_all_doctors,
        tester.test_search_doctors,
        tester.test_get_online_doctors,
        tester.test_get_specific_doctor,
        tester.test_update_doctor_status,
        tester.test_get_stats,
        tester.test_login_endpoint
    ]
    
    for test in tests:
        try:
            test()
        except Exception as e:
            print(f"❌ Test failed with exception: {str(e)}")
    
    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 Final Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print("⚠️  Some tests failed. Check the output above for details.")
        return 1

if __name__ == "__main__":
    sys.exit(main())