# Sprint 2 Postman Tests

Step-by-step Postman checks for the Sprint 2 review workflow in Supabase. Each step lists the request and what a pass looks like. Run them in order; later steps use values saved by earlier ones.

Every rule runs in Supabase database functions that check the caller's role and the protocol's status. The app only calls them, so a request from Postman is held to the same rules as a click in the app.

## 1. Set up

Use the `HAU-IRB` environment from `POSTMAN_SPRINT1.md` (sections 1 and 2) and add these variables:

| Variable | Value |
|---|---|
| `protocolId` | A protocol with status `for_classification` (finish Sprint 1 section 5 first, or pick one in the Secretariat's Classification page) |
| `reviewer1Id`, `reviewer2Id` | User ids of a Scientist and a Non-scientist IRB Reviewer (from `get_reviewer_pool`, step 4.1) |
| `designeeId` | User id of an IRB Reviewer to assess an exemption |
| `assignmentId` | Leave empty |
| `decisionItemId` | Leave empty |

Every request is `POST {{baseUrl}}/rest/v1/rpc/<function>` with these headers and a JSON body, unless it says otherwise:

```
apikey: {{anonKey}}
Authorization: Bearer {{token}}
Content-Type: application/json
```

Sign in again (Sprint 1 step 2) whenever a step says "sign in as". Type passwords yourself. Never put the service role key in Postman.

## 2. Co-Investigators (sign in as the PI)

Use a draft protocol of the PI for these.

| # | Test | Function and body | Pass |
|---|---|---|---|
| 2.1 | Invite a Co-Investigator | `add_co_investigator` `{"p_protocol_id":"<draft id>","p_identifier":"<their email or HAU ID>"}` | `200`; they get a Group Invitation notification |
| 2.2 | They answer | Sign in as the invited account. `respond_to_group_invitation` `{"p_protocol_id":"<draft id>","p_accept":true}` | `200`; the PI gets a Group Response notification |
| 2.3 | Only the PI removes | As the Co-Investigator, `remove_co_investigator` `{"p_protocol_id":"<draft id>","p_user_id":"<PI id>"}` | Error |
| 2.4 | Team list | As the PI or an accepted Co-Investigator, `get_group_members` `{"p_protocol_id":"<draft id>"}` | Name, email, ID and invitation status only; any other PI gets an error |

## 3. Classification (SOP 2 Step 4)

| # | Sign in as | Function and body | Pass |
|---|---|---|---|
| 3.1 | PI | `save_classification_draft` `{"p_protocol_id":"{{protocolId}}","p_outcome":"expedited"}` | Error: only the Chairperson or Secretariat |
| 3.2 | Secretariat | `get_classification_assessors` `{"p_protocol_id":"{{protocolId}}"}` | Active IRB Chairpersons and IRB Reviewers; `is_chairperson` marks who the Secretariat can record as the decider |
| 3.3 | Secretariat | `save_classification_draft` `{"p_protocol_id":"{{protocolId}}","p_outcome":"expedited","p_basis":"Postman draft"}` | `200`; status stays `for_classification` |
| 3.4 | Secretariat | `refer_exemption_assessment` `{"p_protocol_id":"{{protocolId}}","p_designee_id":"{{designeeId}}"}` | `200`; the designee gets an Exemption Assessment notification |
| 3.5 | Chairperson | `record_classification` `{"p_protocol_id":"{{protocolId}}","p_outcome":"expedited","p_basis":""}` | Error: enter the basis for the classification |
| 3.6 | Chairperson | `record_classification` `{"p_protocol_id":"{{protocolId}}","p_outcome":"expedited","p_basis":"Minimal risk, Postman test"}` | `200`; status stays `for_classification`, `review_type` `expedited`; the PI gets a Status Update. An account that is also the Secretariat can add `"p_acting_role":"irb-secretariat"` |
| 3.7 | Chairperson | `reopen_classification` `{"p_protocol_id":"{{protocolId}}","p_reason":"Postman test"}` then repeat 3.6 | `200` both times while no reviewer is assigned |
| 3.8 | Secretariat | `reopen_classification` `{"p_protocol_id":"{{protocolId}}","p_reason":"x"}` | Error: only the Chairperson |

## 4. Reviewer assignment

| # | Sign in as | Function and body | Pass |
|---|---|---|---|
| 4.1 | Chairperson | `get_reviewer_pool` `{"p_protocol_id":"{{protocolId}}"}` | Active IRB Reviewers and Independent Consultants (`role_keys` tells which) with member types and workload. Save two reviewer ids |
| 4.2 | Chairperson | `assign_reviewers` `{"p_protocol_id":"{{protocolId}}","p_reviewer_ids":["{{reviewer1Id}}"]}` | Error: Expedited needs a Scientist and a Non-scientist |
| 4.3 | Chairperson | `assign_reviewers` `{"p_protocol_id":"{{protocolId}}","p_reviewer_ids":["{{reviewer1Id}}","{{reviewer2Id}}"]}` | `200`; status `under_review`; each reviewer gets a Reviewer Assignment notification |
| 4.4 | PI | `GET {{baseUrl}}/rest/v1/reviewer_assignments?protocol_id=eq.{{protocolId}}` | Empty list (reviewers are blinded from the PI) |
| 4.5 | Reviewer 1 | `GET {{baseUrl}}/rest/v1/reviewer_assignments?select=id,accepted&assignee_user_id=eq.<your id>` | Your assignment. Save `id` as `assignmentId` |
| 4.6 | Reviewer 1 | `GET {{baseUrl}}/rest/v1/documents?protocol_id=eq.{{protocolId}}` | Empty list (files open only after accepting and declaring no conflict) |
| 4.7 | Reviewer 1 | `respond_to_assignment` `{"p_assignment_id":"{{assignmentId}}","p_accept":false}` | Error: a reason is required to decline |
| 4.8 | Reviewer 1 | `respond_to_assignment` `{"p_assignment_id":"{{assignmentId}}","p_accept":true}` | `200`; the Chairperson and the Secretariat get an Assignment Response |
| 4.9 | Secretariat | `withdraw_assignment` `{"p_assignment_id":"<reviewer 2's assignment>","p_reason":"x"}` | Error: only the Chairperson |
| 4.10 | Chairperson | `withdraw_assignment` `{"p_assignment_id":"<reviewer 2's assignment>","p_reason":""}` | Error: enter the reason |
| 4.11 | Chairperson | 4.10 with `"p_reason":"No answer"` (only if you have another Non-scientist reviewer to assign next with 4.3) | `200`; the reviewer loses access and is told the reason; the Secretariat is notified |

## 5. Conflict of interest and reviews (SOP 2 Steps 5 to 6)

| # | Sign in as | Function and body | Pass |
|---|---|---|---|
| 5.1 | Reviewer 1 | `save_review_draft` `{"p_assignment_id":"{{assignmentId}}","p_form_code":"FM-AAC-IRB-2028","p_answers":{}}` | Error: declare conflict of interest first |
| 5.2 | Reviewer 1 | `declare_conflict_of_interest` `{"p_assignment_id":"{{assignmentId}}","p_has_conflict":false}` | `200` |
| 5.3 | Reviewer 1 | Repeat 4.6 | The protocol files are listed |
| 5.4 | Reviewer 1 | `save_review_draft` `{"p_assignment_id":"{{assignmentId}}","p_form_code":"FM-AAC-IRB-2028","p_answers":{"title":{"rating":"adequate"}},"p_reviewer_classification":"scientist","p_recommended_action":"minor_modification"}` | `200` |
| 5.5 | Reviewer 1 | `submit_review` `{"p_assignment_id":"{{assignmentId}}"}` | Error: "Answer every item of FM-AAC-IRB-2028." |
| 5.6 | Reviewer 1 | Fill every item in the app's review form, then repeat 5.5 | `200`; the Chairperson gets a Review Submitted notification |
| 5.7 | Reviewer 2 | Repeat 4.5, 4.8, 5.2 and 5.6 with your own assignment | `200` |
| 5.8 | Reviewer 1 | `save_review_draft` again | Error: the review is already submitted |

## 6. Decision and resubmission (SOP 2 Steps 7 to 9)

| # | Sign in as | Function and body | Pass |
|---|---|---|---|
| 6.1 | Secretariat | `issue_decision` `{"p_protocol_id":"{{protocolId}}","p_decision":"approval","p_summary":"x"}` | Error: only the Chairperson |
| 6.1b | Chairperson | The same, after only one review is submitted | Error: waiting for the other reviewer, or a scientist and a non-scientist review are both needed |
| 6.2 | Chairperson | `issue_decision` `{"p_protocol_id":"{{protocolId}}","p_decision":"minor_modification","p_summary":"Postman test","p_items":[{"section":"Methodology and procedures","details":"Clarify the sampling"}]}` | `200`; status `for_modification`; the PI gets an IRB Decision notification |
| 6.3 | PI | `GET {{baseUrl}}/rest/v1/modification_requests?select=id,request_details&protocol_id=eq.{{protocolId}}` | The item from 6.2. Save `id` as `decisionItemId` |
| 6.4 | PI | `resubmit_protocol` `{"p_protocol_id":"{{protocolId}}"}` | Error: answer every item first |
| 6.5 | PI | `save_modification_responses` `{"p_protocol_id":"{{protocolId}}","p_responses":[{"id":"{{decisionItemId}}","response":"Sampling clarified on page 4"}]}` then repeat 6.4 | Error: upload at least one revised file |
| 6.6 | PI | Upload a revised file with a new version and date (Sprint 1 steps 4.7 and 4.10), then repeat 6.4 | `200`; status `resubmitted`; the Secretariat gets a Resubmission notification |
| 6.7 | Secretariat | `review_resubmission` `{"p_protocol_id":"{{protocolId}}","p_complete":false}` | Error: a note is required when incomplete |
| 6.8 | Secretariat | `review_resubmission` `{"p_protocol_id":"{{protocolId}}","p_complete":true}` | `200`; the protocol goes to the Chairperson for the compliance review |
| 6.9 | Chairperson | Either `send_to_original_reviewers` `{"p_protocol_id":"{{protocolId}}"}`, or `issue_decision` with `"p_decision":"approval"`, `"p_summary":"Postman test"`, `"p_approval_start":"<today>"`, `"p_approval_end":"<one year later>"` | `200`; with approval the status is `approved` and the clearance dates are saved |

## 7. Timelines, accounts and audit

| # | Sign in as | Function and body | Pass |
|---|---|---|---|
| 7.1 | Secretariat | `get_review_timelines` `{}` | One row per protocol with a running review period, with `due_date`, `days_left`, and `handled_by_name` |
| 7.2 | PI | `get_review_timelines` `{}` | Error: only the Secretariat or Chairperson |
| 7.3 | Secretariat | `extend_review_target` `{"p_protocol_id":"<an open protocol>","p_new_due_date":"<a later date>","p_reason":"Postman test"}` | `200`; 7.1 shows `extended: true` with the reason |
| 7.4 | Secretariat | `set_account_access` `{"p_user_id":"<any id>","p_roles":["irb-reviewer"],"p_status":"active"}` | Error: only the System Administrator |
| 7.5 | System Administrator | `set_system_setting` `{"p_key":"notification_emails","p_value":"off"}` | `200` |
| 7.6 | System Administrator | `verify_audit_chain` `{}` | `first_broken_id` is `null` and `entries_checked` matches the audit log count |
| 7.7 | System Administrator | `PATCH {{baseUrl}}/rest/v1/audit_logs?id=eq.1` body `{"action":"changed"}` | Permission error; audit entries can't be changed |

## 8. Staff dashboards and routing (Phase 5)

| # | Sign in as | Function and body | Pass |
|---|---|---|---|
| 8.1 | Secretariat | `get_recent_secretariat_actions` `{"p_limit":5}` | The 5 latest Secretariat actions with protocol code and time |
| 8.2 | Chairperson | `get_reviewer_workload` `{}` | One row per active IRB Reviewer with `active_reviews` |
| 8.3 | PI or Reviewer | 8.1 and 8.2 | Error: only the Secretariat or Chairperson |
| 8.4 | Secretariat | `remind_next_party` `{"p_protocol_id":"<a protocol waiting on the Chairperson>"}` | Returns the step text; every IRB Chairperson gets a notification; the audit log shows it under your name |
| 8.5 | Secretariat | `remind_next_party` on a protocol waiting on the PI, or under review with reviews still out | Error: the next step is not the Chairperson's, or the reviews are not all in yet |
| 8.6 | Chairperson | `remind_next_party` `{"p_protocol_id":"{{protocolId}}"}` | Error: only the Secretariat |

## 9. Role access checks

| # | Sign in as | Request | Pass |
|---|---|---|---|
| 9.1 | Reviewer not assigned | `GET {{baseUrl}}/rest/v1/reviews?select=id,form_code,reviewer_assignments!inner(protocol_id)&reviewer_assignments.protocol_id=eq.{{protocolId}}` | Empty list |
| 9.2 | Reviewer 1 | The request from 9.1 | Only your own review |
| 9.3 | PI | `GET {{baseUrl}}/rest/v1/coi_declarations` | Empty list |
| 9.4 | Without signing in | Any function above with `Authorization: Bearer {{anonKey}}` | Permission error |
| 9.5 | System Administrator | `GET {{baseUrl}}/rest/v1/audit_logs?order=created_at.desc&limit=30` | Entries for the steps above, each with its acting role |

## Test data already in the database

Records are never deleted. 2026-001 is Approved (recorded as Expedited for testing), 2026-002 is Returned for clarification with its target extended to December 19, 2026-003 is Exempt, and 2026-004 is Under review (Expedited). Create a new protocol with Sprint 1 section 4 to run this document from the start.
