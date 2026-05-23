#!/usr/bin/env python3
"""
Backend API test for CRM application
Tests all auth, leads, notes, and admin endpoints
"""

import requests
import json
import time
from datetime import datetime

# Base URL
BASE_URL = "https://9c84e6e4-0e3c-46c3-ae54-aec469499979.preview.emergentagent.com/api"

# Generate unique emails using timestamp
timestamp = int(time.time())
rep1_email = f"rep1_{timestamp}@test.com"
rep2_email = f"rep2_{timestamp}@test.com"
manager_email = f"manager_{timestamp}@test.com"

# Store tokens and IDs
token1 = None
token2 = None
manager_token = None
lead_id1 = None
lead_id2 = None

def test_step(step_num, description):
    """Print test step header"""
    print(f"\n{'='*80}")
    print(f"STEP {step_num}: {description}")
    print('='*80)

def check_response(response, expected_status, step_num):
    """Check if response status matches expected"""
    if response.status_code == expected_status:
        print(f"✅ Step {step_num}: Status {response.status_code} - PASS")
        return True
    else:
        print(f"❌ Step {step_num}: Expected {expected_status}, got {response.status_code} - FAIL")
        print(f"Response: {response.text}")
        return False

try:
    # Step 1: Signup rep1
    test_step(1, "POST /api/auth/signup - Create rep1")
    response = requests.post(
        f"{BASE_URL}/auth/signup",
        json={
            "email": rep1_email,
            "password": "testpass123",
            "full_name": "Rep One",
            "role": "rep"
        }
    )
    if check_response(response, 200, 1):
        data = response.json()
        if 'session' in data and 'access_token' in data['session']:
            token1 = data['session']['access_token']
            print(f"✅ Got access_token for rep1")
        else:
            print(f"❌ No session.access_token in response")
            print(f"Response: {json.dumps(data, indent=2)}")
        
        if 'profile' in data and data['profile'].get('role') == 'rep':
            print(f"✅ Profile role is 'rep'")
        else:
            print(f"❌ Profile role is not 'rep': {data.get('profile', {}).get('role')}")
    
    # Step 2: Signup rep2
    test_step(2, "POST /api/auth/signup - Create rep2")
    response = requests.post(
        f"{BASE_URL}/auth/signup",
        json={
            "email": rep2_email,
            "password": "testpass123",
            "full_name": "Rep Two",
            "role": "rep"
        }
    )
    if check_response(response, 200, 2):
        data = response.json()
        if 'session' in data and 'access_token' in data['session']:
            token2 = data['session']['access_token']
            print(f"✅ Got access_token for rep2")
        else:
            print(f"❌ No session.access_token in response")
    
    # Step 3: Signup manager
    test_step(3, "POST /api/auth/signup - Create manager")
    response = requests.post(
        f"{BASE_URL}/auth/signup",
        json={
            "email": manager_email,
            "password": "testpass123",
            "full_name": "Boss",
            "role": "manager"
        }
    )
    if check_response(response, 200, 3):
        data = response.json()
        if 'session' in data and 'access_token' in data['session']:
            manager_token = data['session']['access_token']
            print(f"✅ Got access_token for manager")
        else:
            print(f"❌ No session.access_token in response")
        
        if 'profile' in data and data['profile'].get('role') == 'manager':
            print(f"✅ Profile role is 'manager'")
        else:
            print(f"❌ Profile role is not 'manager': {data.get('profile', {}).get('role')}")
    
    # Step 4: Signin rep1
    test_step(4, "POST /api/auth/signin - Sign in rep1")
    response = requests.post(
        f"{BASE_URL}/auth/signin",
        json={
            "email": rep1_email,
            "password": "testpass123"
        }
    )
    if check_response(response, 200, 4):
        data = response.json()
        if 'session' in data and 'access_token' in data['session']:
            print(f"✅ Got access_token on signin")
        else:
            print(f"❌ No session.access_token in signin response")
    
    # Step 5: GET /api/me with token1
    test_step(5, "GET /api/me - With valid token")
    response = requests.get(
        f"{BASE_URL}/me",
        headers={"Authorization": f"Bearer {token1}"}
    )
    if check_response(response, 200, 5):
        data = response.json()
        if 'user' in data and 'id' in data['user']:
            print(f"✅ Got user.id")
        if 'profile' in data and 'email' in data['profile']:
            if data['profile']['email'] == rep1_email:
                print(f"✅ Profile email matches")
            else:
                print(f"❌ Profile email mismatch: {data['profile']['email']} vs {rep1_email}")
    
    # Step 6: GET /api/me without token
    test_step(6, "GET /api/me - Without token (expect 401)")
    response = requests.get(f"{BASE_URL}/me")
    check_response(response, 401, 6)
    
    # Step 7: Create lead as rep1
    test_step(7, "POST /api/leads - Create Acme lead as rep1")
    response = requests.post(
        f"{BASE_URL}/leads",
        headers={"Authorization": f"Bearer {token1}"},
        json={
            "name": "Acme Lead",
            "email": "lead@acme.com",
            "phone": "555-1111",
            "company": "Acme",
            "follow_up_date": "2026-12-01"
        }
    )
    if check_response(response, 200, 7):
        data = response.json()
        if 'lead' in data and 'id' in data['lead']:
            lead_id1 = data['lead']['id']
            print(f"✅ Created lead with id: {lead_id1}")
        else:
            print(f"❌ No lead.id in response")
    
    # Step 8: Create minimal lead as rep1
    test_step(8, "POST /api/leads - Create minimal lead as rep1")
    response = requests.post(
        f"{BASE_URL}/leads",
        headers={"Authorization": f"Bearer {token1}"},
        json={"name": "Beta Co"}
    )
    check_response(response, 200, 8)
    
    # Step 9: Get leads as rep1 (expect 2)
    test_step(9, "GET /api/leads - As rep1 (expect 2 leads)")
    response = requests.get(
        f"{BASE_URL}/leads",
        headers={"Authorization": f"Bearer {token1}"}
    )
    if check_response(response, 200, 9):
        data = response.json()
        if 'leads' in data:
            lead_count = len(data['leads'])
            if lead_count == 2:
                print(f"✅ Got 2 leads as expected")
            else:
                print(f"❌ Expected 2 leads, got {lead_count}")
        else:
            print(f"❌ No 'leads' key in response")
    
    # Step 10: Search leads as rep1
    test_step(10, "GET /api/leads?search=acme - Search for Acme lead")
    response = requests.get(
        f"{BASE_URL}/leads?search=acme",
        headers={"Authorization": f"Bearer {token1}"}
    )
    if check_response(response, 200, 10):
        data = response.json()
        if 'leads' in data:
            lead_count = len(data['leads'])
            if lead_count == 1:
                print(f"✅ Got 1 lead from search")
                if data['leads'][0]['name'] == "Acme Lead":
                    print(f"✅ Found the Acme lead")
                else:
                    print(f"❌ Wrong lead: {data['leads'][0]['name']}")
            else:
                print(f"❌ Expected 1 lead, got {lead_count}")
    
    # Step 11: Create lead as rep2
    test_step(11, "POST /api/leads - Create lead as rep2")
    response = requests.post(
        f"{BASE_URL}/leads",
        headers={"Authorization": f"Bearer {token2}"},
        json={
            "name": "Rep2 Lead",
            "company": "RepCo"
        }
    )
    if check_response(response, 200, 11):
        data = response.json()
        if 'lead' in data and 'id' in data['lead']:
            lead_id2 = data['lead']['id']
            print(f"✅ Created lead with id: {lead_id2}")
    
    # Step 12: Get leads as rep2 (should only see own lead)
    test_step(12, "GET /api/leads - As rep2 (should only see own lead)")
    response = requests.get(
        f"{BASE_URL}/leads",
        headers={"Authorization": f"Bearer {token2}"}
    )
    if check_response(response, 200, 12):
        data = response.json()
        if 'leads' in data:
            lead_count = len(data['leads'])
            if lead_count == 1:
                print(f"✅ Rep2 sees only 1 lead (own lead)")
                # Check that it's not rep1's lead
                if lead_id1 and data['leads'][0]['id'] != lead_id1:
                    print(f"✅ Rep2 does NOT see rep1's lead")
                else:
                    print(f"❌ Rep2 can see rep1's lead!")
            else:
                print(f"❌ Expected 1 lead for rep2, got {lead_count}")
    
    # Step 13: Try to get rep1's lead as rep2 (expect 403)
    test_step(13, f"GET /api/leads/{lead_id1} - As rep2 (expect 403)")
    if lead_id1:
        response = requests.get(
            f"{BASE_URL}/leads/{lead_id1}",
            headers={"Authorization": f"Bearer {token2}"}
        )
        check_response(response, 403, 13)
    else:
        print("⚠️ Skipping - no lead_id1")
    
    # Step 14: Get all leads as manager
    test_step(14, "GET /api/leads - As manager (should see all leads)")
    response = requests.get(
        f"{BASE_URL}/leads",
        headers={"Authorization": f"Bearer {manager_token}"}
    )
    if check_response(response, 200, 14):
        data = response.json()
        if 'leads' in data:
            lead_count = len(data['leads'])
            if lead_count >= 3:
                print(f"✅ Manager sees {lead_count} leads (from both reps)")
                # Check for owner field
                has_owner = all('owner' in lead for lead in data['leads'])
                if has_owner:
                    print(f"✅ All leads have 'owner' field")
                else:
                    print(f"❌ Some leads missing 'owner' field")
            else:
                print(f"❌ Expected at least 3 leads, got {lead_count}")
    
    # Step 15: Search as manager
    test_step(15, "GET /api/leads?search=acme - As manager")
    response = requests.get(
        f"{BASE_URL}/leads?search=acme",
        headers={"Authorization": f"Bearer {manager_token}"}
    )
    if check_response(response, 200, 15):
        data = response.json()
        if 'leads' in data and len(data['leads']) >= 1:
            print(f"✅ Manager found Acme lead via search")
    
    # Step 16: Add first note to lead as rep1
    test_step(16, f"POST /api/leads/{lead_id1}/notes - Add first note")
    if lead_id1:
        response = requests.post(
            f"{BASE_URL}/leads/{lead_id1}/notes",
            headers={"Authorization": f"Bearer {token1}"},
            json={"body": "First call, interested"}
        )
        check_response(response, 200, 16)
    else:
        print("⚠️ Skipping - no lead_id1")
    
    # Step 17: Add second note to lead as rep1
    test_step(17, f"POST /api/leads/{lead_id1}/notes - Add second note")
    if lead_id1:
        response = requests.post(
            f"{BASE_URL}/leads/{lead_id1}/notes",
            headers={"Authorization": f"Bearer {token1}"},
            json={"body": "Sent proposal"}
        )
        check_response(response, 200, 17)
    else:
        print("⚠️ Skipping - no lead_id1")
    
    # Step 18: Get notes as rep1
    test_step(18, f"GET /api/leads/{lead_id1}/notes - As rep1 (expect 2 notes)")
    if lead_id1:
        response = requests.get(
            f"{BASE_URL}/leads/{lead_id1}/notes",
            headers={"Authorization": f"Bearer {token1}"}
        )
        if check_response(response, 200, 18):
            data = response.json()
            if 'notes' in data:
                note_count = len(data['notes'])
                if note_count == 2:
                    print(f"✅ Got 2 notes as expected")
                    # Check for author info
                    has_author = all('author' in note for note in data['notes'])
                    if has_author:
                        print(f"✅ All notes have 'author' field")
                    else:
                        print(f"❌ Some notes missing 'author' field")
                else:
                    print(f"❌ Expected 2 notes, got {note_count}")
    else:
        print("⚠️ Skipping - no lead_id1")
    
    # Step 19: Try to get notes as rep2 (expect 403)
    test_step(19, f"GET /api/leads/{lead_id1}/notes - As rep2 (expect 403)")
    if lead_id1:
        response = requests.get(
            f"{BASE_URL}/leads/{lead_id1}/notes",
            headers={"Authorization": f"Bearer {token2}"}
        )
        check_response(response, 403, 19)
    else:
        print("⚠️ Skipping - no lead_id1")
    
    # Step 20: Get notes as manager
    test_step(20, f"GET /api/leads/{lead_id1}/notes - As manager (expect 2 notes)")
    if lead_id1:
        response = requests.get(
            f"{BASE_URL}/leads/{lead_id1}/notes",
            headers={"Authorization": f"Bearer {manager_token}"}
        )
        if check_response(response, 200, 20):
            data = response.json()
            if 'notes' in data:
                note_count = len(data['notes'])
                if note_count == 2:
                    print(f"✅ Manager can see 2 notes")
                else:
                    print(f"❌ Expected 2 notes, got {note_count}")
    else:
        print("⚠️ Skipping - no lead_id1")
    
    # Step 21: Update lead as rep1
    test_step(21, f"PUT /api/leads/{lead_id1} - Update phone")
    if lead_id1:
        response = requests.put(
            f"{BASE_URL}/leads/{lead_id1}",
            headers={"Authorization": f"Bearer {token1}"},
            json={"phone": "555-9999"}
        )
        if check_response(response, 200, 21):
            data = response.json()
            if 'lead' in data and data['lead'].get('phone') == "555-9999":
                print(f"✅ Phone updated to 555-9999")
            else:
                print(f"❌ Phone not updated correctly: {data.get('lead', {}).get('phone')}")
    else:
        print("⚠️ Skipping - no lead_id1")
    
    # Step 22: Export CSV as manager
    test_step(22, "GET /api/admin/export - As manager (expect CSV)")
    response = requests.get(
        f"{BASE_URL}/admin/export",
        headers={"Authorization": f"Bearer {manager_token}"}
    )
    if check_response(response, 200, 22):
        content_type = response.headers.get('Content-Type', '')
        if 'text/csv' in content_type:
            print(f"✅ Content-Type is text/csv")
        else:
            print(f"❌ Content-Type is not text/csv: {content_type}")
        
        csv_content = response.text
        lines = csv_content.strip().split('\n')
        if len(lines) >= 2:
            print(f"✅ CSV has header and {len(lines)-1} data rows")
            # Check if it includes leads from both reps
            if rep1_email in csv_content and rep2_email in csv_content:
                print(f"✅ CSV includes leads from both reps")
            else:
                print(f"⚠️ CSV might not include leads from both reps")
        else:
            print(f"❌ CSV has insufficient rows: {len(lines)}")
    
    # Step 23: Try export as rep1 (expect 403)
    test_step(23, "GET /api/admin/export - As rep1 (expect 403)")
    response = requests.get(
        f"{BASE_URL}/admin/export",
        headers={"Authorization": f"Bearer {token1}"}
    )
    check_response(response, 403, 23)
    
    # Step 24: Delete lead as rep1
    test_step(24, f"DELETE /api/leads/{lead_id1} - Delete lead")
    if lead_id1:
        response = requests.delete(
            f"{BASE_URL}/leads/{lead_id1}",
            headers={"Authorization": f"Bearer {token1}"}
        )
        if check_response(response, 200, 24):
            data = response.json()
            if data.get('ok'):
                print(f"✅ Lead deleted successfully")
    else:
        print("⚠️ Skipping - no lead_id1")
    
    # Step 25: Try to get deleted lead (expect 404)
    test_step(25, f"GET /api/leads/{lead_id1} - Get deleted lead (expect 404)")
    if lead_id1:
        response = requests.get(
            f"{BASE_URL}/leads/{lead_id1}",
            headers={"Authorization": f"Bearer {token1}"}
        )
        check_response(response, 404, 25)
    else:
        print("⚠️ Skipping - no lead_id1")
    
    print("\n" + "="*80)
    print("BACKEND TESTING COMPLETE")
    print("="*80)

except Exception as e:
    print(f"\n❌ EXCEPTION OCCURRED: {str(e)}")
    import traceback
    traceback.print_exc()
