import json
import urllib.request
import urllib.error
from datetime import datetime, timedelta, timezone

API_BASE_URL = "http://localhost:8000/api/v1"
TENANT_ID = "local-clinic"

def make_request(url, method="GET", data=None, headers=None):
    req_headers = {
        "X-Tenant-ID": TENANT_ID,
        "Content-Type": "application/json"
    }
    if headers:
        req_headers.update(headers)
    
    req_data = None
    if data:
        req_data = json.dumps(data).encode("utf-8")
        
    req = urllib.request.Request(url, data=req_data, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req) as response:
            return response.status, json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8")
        try:
            body = json.loads(body)
        except json.JSONDecodeError:
            pass
        return e.code, body

def run_tests():
    print("Starting E2E API Verification tests...")
    
    # 1. Verify health endpoints
    print("Testing /health/live...")
    status, body = make_request(f"{API_BASE_URL}/health/live")
    assert status == 200, f"Expected 200, got {status}"
    assert body["status"] == "ok", f"Expected ok, got {body}"
    print("Liveness check passed!")

    print("Testing /health/ready...")
    status, body = make_request(f"{API_BASE_URL}/health/ready")
    assert status == 200, f"Expected 200, got {status}"
    assert body["status"] == "ok", f"Expected ok, got {body}"
    assert body["components"]["mongodb"] == "ok"
    assert body["components"]["redis"] == "ok"
    print("Readiness check passed!")

    # 2. List current appointments
    print("Listing current appointments...")
    status, initial_appointments = make_request(f"{API_BASE_URL}/appointments")
    assert status == 200, f"Expected 200, got {status}"
    print(f"Current appointments: {len(initial_appointments)}")

    # 3. Create a new appointment
    # We use a unique future starts_at timestamp to avoid collisions
    future_time = datetime.now(timezone.utc) + timedelta(days=2, hours=3)
    # format starts_at with Z
    starts_at_str = future_time.isoformat().replace("+00:00", "Z")
    
    payload = {
        "patient_name": "E2E Test Patient",
        "doctor_name": "Dr. Isha Shah",
        "branch_name": "Main branch",
        "starts_at": starts_at_str,
        "duration_minutes": 20
    }
    
    print(f"Creating new appointment for {payload['patient_name']} with {payload['doctor_name']} at {starts_at_str}...")
    status, created_apt = make_request(f"{API_BASE_URL}/appointments", method="POST", data=payload)
    assert status == 201, f"Expected 201, got {status}. Response: {created_apt}"
    assert created_apt["patient_name"] == payload["patient_name"]
    assert created_apt["doctor_name"] == payload["doctor_name"]
    assert created_apt["id"] is not None
    print(f"Appointment created successfully! ID: {created_apt['id']}")

    # 4. Verify the created appointment is listed
    print("Listing appointments again to verify presence of the new appointment...")
    status, new_appointments = make_request(f"{API_BASE_URL}/appointments")
    assert status == 200
    found = any(apt["id"] == created_apt["id"] for apt in new_appointments)
    assert found, "Created appointment was not found in the appointments list"
    print("New appointment is correctly listed in the active bookings!")

    # 5. Try to double-book the same doctor/time (should fail with 409 Conflict)
    print("Testing double-booking conflict prevention...")
    status, conflict_res = make_request(f"{API_BASE_URL}/appointments", method="POST", data=payload)
    assert status == 409, f"Expected 409 Conflict, got {status}. Response: {conflict_res}"
    assert conflict_res["error"]["code"] == "appointment_slot_unavailable", f"Expected 'appointment_slot_unavailable', got: {conflict_res}"
    print("Conflict prevention checks out! Double-booking correctly prevented.")

    print("\nAll E2E API verification tests completed successfully!")

if __name__ == "__main__":
    run_tests()
