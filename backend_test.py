import requests
import sys
import json
from datetime import datetime

class DocMedicalServiceAPITester:
    def __init__(self, base_url="https://docflix.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.session_id = None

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

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2, default=str)[:300]}...")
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

    def test_root_endpoint(self):
        """Test root endpoint"""
        success, response = self.run_test(
            "Root Endpoint",
            "GET",
            "",
            200
        )
        return success

    def test_health_check(self):
        """Test health check endpoint"""
        success, response = self.run_test(
            "Health Check",
            "GET",
            "api/health",
            200
        )
        
        if success and response:
            print(f"   Service: {response.get('service')}")
            print(f"   Database: {response.get('database')}")
        
        return success

    def test_login_endpoint(self):
        """Test Spanish login endpoint"""
        success, response = self.run_test(
            "Login (Spanish Interface)",
            "POST",
            "api/auth/login",
            200,
            data={
                "email": "test@docmedical.com",
                "password": "testpass123",
                "nombre": "Juan Carlos Pérez"
            }
        )
        
        if success and response:
            self.token = response.get('token')
            print(f"   Usuario: {response.get('usuario', {}).get('nombre')}")
            print(f"   Token: {self.token}")
        
        return success

    def test_get_planes(self):
        """Test getting medical plans in Spanish"""
        success, response = self.run_test(
            "Get Medical Plans (Spanish)",
            "GET",
            "api/planes",
            200
        )
        
        if success and response:
            print(f"   Available plans: {list(response.keys())}")
            
            # Verify Plan Básico
            basico = response.get('basico', {})
            if basico:
                print(f"   Plan Básico: ${basico.get('precio')} {basico.get('moneda')}")
                print(f"   Description: {basico.get('descripcion')}")
                
            # Verify Plan Premium
            premium = response.get('premium', {})
            if premium:
                print(f"   Plan Premium: ${premium.get('precio')} {premium.get('moneda')}")
                print(f"   Description: {premium.get('descripcion')}")
        
        return success

    def test_get_doctors(self):
        """Test getting Spanish doctors"""
        success, response = self.run_test(
            "Get Spanish Doctors",
            "GET",
            "api/doctors",
            200
        )
        
        if success and response:
            print(f"   Found {len(response)} doctors")
            for doctor in response[:3]:  # Show first 3 doctors
                print(f"   - {doctor.get('nombre')} ({doctor.get('especialidad')})")
                print(f"     En línea: {doctor.get('enLinea')}")
        
        return success

    def test_search_doctors(self):
        """Test searching doctors by Spanish specialty"""
        success, response = self.run_test(
            "Search Doctors (Cardióloga)",
            "GET",
            "api/doctors?search=Cardióloga",
            200
        )
        
        if success and response:
            print(f"   Found {len(response)} cardiologists")
            for doctor in response:
                print(f"   - {doctor.get('nombre')} ({doctor.get('especialidad')})")
        
        return success

    def test_create_checkout_session(self):
        """Test creating Stripe checkout session"""
        success, response = self.run_test(
            "Create Stripe Checkout Session (Plan Básico)",
            "POST",
            "api/payments/checkout/session",
            200,
            data={
                "plan_id": "basico",
                "origin_url": "https://docflix.preview.emergentagent.com"
            }
        )
        
        if success and response:
            self.session_id = response.get('session_id')
            print(f"   Session ID: {self.session_id}")
            print(f"   Checkout URL: {response.get('url')}")
            print(f"   Plan: {response.get('plan', {}).get('nombre')}")
        
        return success

    def test_checkout_status(self):
        """Test getting checkout status"""
        if not self.session_id:
            print("❌ Skipping - No session ID available")
            return False
            
        success, response = self.run_test(
            "Get Checkout Status",
            "GET",
            f"api/payments/checkout/status/{self.session_id}",
            200
        )
        
        if success and response:
            print(f"   Payment Status: {response.get('payment_status')}")
            print(f"   Status: {response.get('status')}")
            print(f"   Amount: {response.get('amount_total')}")
        
        return success

    def test_create_premium_checkout(self):
        """Test creating Stripe checkout session for Premium plan"""
        success, response = self.run_test(
            "Create Stripe Checkout Session (Plan Premium)",
            "POST",
            "api/payments/checkout/session",
            200,
            data={
                "plan_id": "premium",
                "origin_url": "https://docflix.preview.emergentagent.com"
            }
        )
        
        if success and response:
            print(f"   Premium Session ID: {response.get('session_id')}")
            print(f"   Premium Plan: {response.get('plan', {}).get('nombre')}")
            print(f"   Premium Price: ${response.get('plan', {}).get('precio')}")
        
        return success

    def test_invalid_plan_checkout(self):
        """Test creating checkout with invalid plan"""
        success, response = self.run_test(
            "Create Checkout with Invalid Plan",
            "POST",
            "api/payments/checkout/session",
            400,  # Should return 400 for invalid plan
            data={
                "plan_id": "invalid_plan",
                "origin_url": "https://docflix.preview.emergentagent.com"
            }
        )
        return success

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
            print(f"   Total payments: {response.get('total_payments')}")
            print(f"   Successful payments: {response.get('successful_payments')}")
            print(f"   Service: {response.get('service')}")
        
        return success

def main():
    print("🏥 DOC MEDICAL SERVICE API Testing Suite")
    print("=" * 60)
    
    # Setup
    tester = DocMedicalServiceAPITester()
    
    # Run all tests in logical order
    tests = [
        tester.test_root_endpoint,
        tester.test_health_check,
        tester.test_login_endpoint,
        tester.test_get_planes,
        tester.test_get_doctors,
        tester.test_search_doctors,
        tester.test_create_checkout_session,
        tester.test_checkout_status,
        tester.test_create_premium_checkout,
        tester.test_invalid_plan_checkout,
        tester.test_get_stats
    ]
    
    for test in tests:
        try:
            test()
        except Exception as e:
            print(f"❌ Test failed with exception: {str(e)}")
    
    # Print final results
    print("\n" + "=" * 60)
    print(f"📊 Final Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print("⚠️  Some tests failed. Check the output above for details.")
        return 1

if __name__ == "__main__":
    sys.exit(main())