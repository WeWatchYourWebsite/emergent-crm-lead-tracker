#====================================================================================================
# START - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================

# THIS SECTION CONTAINS CRITICAL TESTING INSTRUCTIONS FOR BOTH AGENTS
# BOTH MAIN_AGENT AND TESTING_AGENT MUST PRESERVE THIS ENTIRE BLOCK

# Communication Protocol:
# If the `testing_agent` is available, main agent should delegate all testing tasks to it.
#
# You have access to a file called `test_result.md`. This file contains the complete testing state
# and history, and is the primary means of communication between main and the testing agent.
#
# Main and testing agents must follow this exact format to maintain testing data. 
# The testing data must be entered in yaml format Below is the data structure:
# 
## user_problem_statement: {problem_statement}
## backend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.py"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## frontend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.js"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## metadata:
##   created_by: "main_agent"
##   version: "1.0"
##   test_sequence: 0
##   run_ui: false
##
## test_plan:
##   current_focus:
##     - "Task name 1"
##     - "Task name 2"
##   stuck_tasks:
##     - "Task name with persistent issues"
##   test_all: false
##   test_priority: "high_first"  # or "sequential" or "stuck_first"
##
## agent_communication:
##     -agent: "main"  # or "testing" or "user"
##     -message: "Communication message between agents"

# Protocol Guidelines for Main agent
#
# 1. Update Test Result File Before Testing:
#    - Main agent must always update the `test_result.md` file before calling the testing agent
#    - Add implementation details to the status_history
#    - Set `needs_retesting` to true for tasks that need testing
#    - Update the `test_plan` section to guide testing priorities
#    - Add a message to `agent_communication` explaining what you've done
#
# 2. Incorporate User Feedback:
#    - When a user provides feedback that something is or isn't working, add this information to the relevant task's status_history
#    - Update the working status based on user feedback
#    - If a user reports an issue with a task that was marked as working, increment the stuck_count
#    - Whenever user reports issue in the app, if we have testing agent and task_result.md file so find the appropriate task for that and append in status_history of that task to contain the user concern and problem as well 
#
# 3. Track Stuck Tasks:
#    - Monitor which tasks have high stuck_count values or where you are fixing same issue again and again, analyze that when you read task_result.md
#    - For persistent issues, use websearch tool to find solutions
#    - Pay special attention to tasks in the stuck_tasks list
#    - When you fix an issue with a stuck task, don't reset the stuck_count until the testing agent confirms it's working
#
# 4. Provide Context to Testing Agent:
#    - When calling the testing agent, provide clear instructions about:
#      - Which tasks need testing (reference the test_plan)
#      - Any authentication details or configuration needed
#      - Specific test scenarios to focus on
#      - Any known issues or edge cases to verify
#
# 5. Call the testing agent with specific instructions referring to test_result.md
#
# IMPORTANT: Main agent must ALWAYS update test_result.md BEFORE calling the testing agent, as it relies on this file to understand what to test next.

#====================================================================================================
# END - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================



#====================================================================================================
# Testing Data - Main Agent and testing sub agent both should log testing data below this section
#====================================================================================================

user_problem_statement: |
  CRM app for a small sales team. Sales reps register and log in. Each rep manages their own leads
  (contacts with name, email, phone, company), can log notes against each contact, set follow-up dates.
  Manager account sees all reps' leads and exports them to CSV. Search by name/email. Supabase backend.

backend:
  - task: "Supabase auth signup (auto-confirmed) and signin"
    implemented: true
    working: true
    file: "app/api/[[...path]]/route.js"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
      - working: "NA"
        agent: "main"
        comment: "POST /api/auth/signup creates Supabase auth user with email_confirm=true via admin.auth.admin.createUser, inserts profile row with role 'rep' or 'manager', then signs in and returns session. POST /api/auth/signin uses signInWithPassword. GET /api/me validates Bearer token via admin.auth.getUser."
      - working: true
        agent: "testing"
        comment: "Tested all auth endpoints successfully. POST /api/auth/signup correctly creates users with role 'rep' or 'manager' and returns session.access_token. POST /api/auth/signin works with correct credentials. GET /api/me validates Bearer token and returns user+profile. GET /api/me without token correctly returns 401. All 6 auth test scenarios passed."

  - task: "Leads CRUD with ownership + manager override"
    implemented: true
    working: true
    file: "app/api/[[...path]]/route.js"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
      - working: "NA"
        agent: "main"
        comment: "GET /api/leads filters by owner_id for reps; managers see all and get owner profile attached. POST creates lead owned by current user. PUT/DELETE/GET on /api/leads/:id check ownership unless manager. Search uses ilike on name/email/company via .or()."
      - working: true
        agent: "testing"
        comment: "Tested all leads CRUD operations successfully. POST /api/leads creates leads with all fields. GET /api/leads correctly filters by owner_id for reps (rep2 cannot see rep1's leads). Manager can see all leads with owner field attached. Search functionality works correctly (search=acme returns only Acme lead). GET /api/leads/:id returns 403 when rep2 tries to access rep1's lead. PUT /api/leads/:id updates fields correctly. DELETE /api/leads/:id removes lead and subsequent GET returns 404. All 11 leads test scenarios passed."

  - task: "Notes per lead"
    implemented: true
    working: true
    file: "app/api/[[...path]]/route.js"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
      - working: "NA"
        agent: "main"
        comment: "GET/POST /api/leads/:id/notes. Server first verifies the lead belongs to user (or user is manager). Notes attach author profile on GET."
      - working: true
        agent: "testing"
        comment: "Tested all notes endpoints successfully. POST /api/leads/:id/notes creates notes with body field. GET /api/leads/:id/notes returns all notes with author field attached (email, full_name). Access control works correctly - rep2 gets 403 when trying to access rep1's lead notes. Manager can access all notes regardless of ownership. All 5 notes test scenarios passed."

  - task: "Manager CSV export"
    implemented: true
    working: true
    file: "app/api/[[...path]]/route.js"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
      - working: "NA"
        agent: "main"
        comment: "GET /api/admin/export returns CSV of all leads with owner email/name. Returns 403 for non-managers."
      - working: true
        agent: "testing"
        comment: "Tested CSV export functionality successfully. GET /api/admin/export as manager returns 200 with Content-Type: text/csv. CSV contains header row and data rows with leads from all reps including owner_email and owner_name columns. Non-manager (rep) correctly receives 403 when attempting to access export endpoint. All 2 export test scenarios passed."

frontend:
  - task: "Auth + dashboard UI"
    implemented: true
    working: "NA"
    file: "app/page.js"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Single-page app with sign-in/sign-up, role selector at signup (rep/manager), dashboard with stat cards, search, add/edit/delete leads, notes dialog, CSV export button for managers. Auth state via localStorage."

metadata:
  created_by: "main_agent"
  version: "1.0"
  test_sequence: 2
  run_ui: false

test_plan:
  current_focus: []
  stuck_tasks: []
  test_all: false
  test_priority: "high_first"

agent_communication:
  - agent: "main"
    message: |
      CRM backend wired to Supabase. Test these flows:
      1. POST /api/auth/signup with role 'rep' and a unique email → expect 200 with session.access_token and profile.role=='rep'
      2. POST /api/auth/signup with role 'manager' and a different unique email → expect manager profile
      3. POST /api/auth/signin with those creds → expect session token
      4. GET /api/me with Bearer token → expect user+profile
      5. As rep1: POST /api/leads {name,email,phone,company,follow_up_date} → create lead; GET /api/leads → see only own lead
      6. As rep1: POST /api/leads/{id}/notes {body} → add note; GET /api/leads/{id}/notes → list with author info
      7. As rep2: GET /api/leads → empty; GET /api/leads/{rep1_lead_id} → 403/404
      8. As manager: GET /api/leads → sees both reps' leads with owner attached; GET /api/leads?search=<partial name> → filtered
      9. As manager: GET /api/admin/export → CSV with content-type text/csv and rows from both reps
      10. As rep: GET /api/admin/export → 403
      11. PUT /api/leads/{id} → update fields; DELETE /api/leads/{id} → cleanup
      All endpoints require Authorization: Bearer <token> except /auth/signup, /auth/signin.
  - agent: "testing"
    message: |
      ✅ ALL BACKEND TESTS PASSED (25/25 scenarios)
      
      Completed comprehensive testing of all backend endpoints:
      - Auth: signup (rep/manager), signin, /me endpoint with/without token
      - Leads: CRUD operations, ownership filtering, manager override, search
      - Notes: create, list with author info, access control
      - Admin: CSV export with proper content-type and access control
      
      All functionality working correctly:
      ✅ Reps can only see/modify their own leads
      ✅ Managers can see all leads with owner information
      ✅ Search works across name/email/company fields
      ✅ Notes include author profile information
      ✅ Access control enforced (403 for unauthorized access)
      ✅ CSV export includes all leads with owner details
      ✅ All CRUD operations work as expected
      
      No issues found. Backend is production-ready.
