# Sprint 1 Postman Tests

Step-by-step Postman checks for the Sprint 1 backend in Supabase. Each test lists the request and what a pass looks like. Run them in order; later steps use values saved by earlier ones.

## 1. Set up the Postman environment

Create an environment named `HAU-IRB` with these variables:

| Variable | Value |
|---|---|
| `baseUrl` | The `VITE_SUPABASE_URL` value from `.env.local` |
| `anonKey` | The `VITE_SUPABASE_ANON_KEY` value from `.env.local` (public key, safe for testing) |
| `token` | Leave empty; filled by the sign-in request |
| `protocolId` | Leave empty |
| `filePath` | Leave empty |
| `statusCode` | Leave empty |
| `applicationId` | Leave empty |

Never put the service role key in Postman.

Every request below sends these headers unless it says otherwise:

```
apikey: {{anonKey}}
Authorization: Bearer {{token}}
```

For requests made "without signing in", use `Authorization: Bearer {{anonKey}}`.

## 2. Sign in as a test account

`POST {{baseUrl}}/auth/v1/token?grant_type=password`

Headers: `apikey: {{anonKey}}`, `Content-Type: application/json`

```json
{ "email": "<test account email>", "password": "<its password>" }
```

Type the password yourself in Postman. In the Tests tab add:

```js
pm.environment.set('token', pm.response.json().access_token)
```

Pass: `200` with an `access_token`. Repeat this request whenever a step says "sign in as".

There is no HAU PI test account yet. Either create one through Create account (`/signup/registered-email`) with an `@hau.edu.ph` or `@student.hau.edu.ph` address, or use the External test account (HAU-2026-000010), which follows the PI workflow and also needs proof of payment.

## 3. Create account rules (L03)

| # | Test | Request | Pass |
|---|---|---|---|
| 3.1 | Gmail self sign-up is blocked | `POST {{baseUrl}}/auth/v1/signup` with `apikey` only, body `{"email":"someone@gmail.com","password":"twelvecharacters"}` | Error; no account created |
| 3.2 | Student HAU email is accepted | Same request through the Create account page with an `@student.hau.edu.ph` address you control | Account created as Principal Investigator |

## 4. Protocol submission (sign in as the PI or External test account)

| # | Test | Request | Pass |
|---|---|---|---|
| 4.1 | Create a draft | `POST {{baseUrl}}/rest/v1/protocols` with header `Prefer: return=representation`, body `{"pi_user_id":"<your user id>","study_title":"Postman test study"}`. Save `id` as `protocolId` | `201`, `status` is `draft` |
| 4.2 | Can't create for someone else | Same request with another user's id | `403` row-level security error |
| 4.3 | Can't set the status yourself | `PATCH {{baseUrl}}/rest/v1/protocols?id=eq.{{protocolId}}` body `{"status":"approved"}` | Permission error |
| 4.4 | Answer the 5 screening questions | `POST {{baseUrl}}/rest/v1/protocol_screening_answers` body: an array of 5 objects `{"protocol_id":"{{protocolId}}","condition":"human_participants","answer":true}` for `human_participants`, `minors`, `personal_data`, `incentives`, `vulnerable_population` | `201` |
| 4.5 | See required files | `POST {{baseUrl}}/rest/v1/rpc/get_protocol_requirements` body `{"p_protocol_id":"{{protocolId}}"}` | List of document types with `is_required` and `is_present` |
| 4.6 | Submit is blocked without files | `POST {{baseUrl}}/rest/v1/rpc/submit_protocol` body `{"p_protocol_id":"{{protocolId}}"}` | Error listing the missing documents |
| 4.7 | Upload a file | `POST {{baseUrl}}/storage/v1/object/protocol-files/{{protocolId}}/study-protocol.pdf`, Body: binary PDF file, header `Content-Type: application/pdf`. Save `{{protocolId}}/study-protocol.pdf` as `filePath` | `200` |
| 4.8 | Upload to another protocol is blocked | Same with a protocol id you don't own | `403` |
| 4.9 | Read the version and date | `POST {{baseUrl}}/functions/v1/read-document-version` body `{"path":"{{filePath}}"}` | `version` and `date`, or `found: false` when the footer has none |
| 4.10 | Save the version | `POST {{baseUrl}}/rest/v1/rpc/add_document_version` body `{"p_protocol_id":"{{protocolId}}","p_document_type":"study_protocol","p_file_path":"{{filePath}}","p_file_name":"study-protocol.pdf","p_footer_version":"1.0","p_footer_date":"2026-11-10","p_version_source":"parsed"}` | Returns a version id |
| 4.11 | Wrong file type is blocked | Upload a PNG and save it as `study_protocol` | Error: protocol documents must be PDF or DOCX |
| 4.12 | Upload and save every required file | Repeat 4.7 and 4.10 for each type with `is_required: true` in 4.5 | 4.5 shows every required type as present |
| 4.13 | Submit | Repeat 4.6 | `200`; the protocol `status` is `submitted` |
| 4.14 | Editing after submit is blocked | `PATCH` the title | No rows changed |

## 5. Secretariat intake (sign in as the Secretariat test account)

| # | Test | Request | Pass |
|---|---|---|---|
| 5.1 | Sees all protocols | `GET {{baseUrl}}/rest/v1/protocols?select=*` | Includes the submitted protocol |
| 5.2 | Incomplete needs a reason | `POST {{baseUrl}}/rest/v1/rpc/review_completeness` body `{"p_protocol_id":"{{protocolId}}","p_result":"incomplete"}` | Error asking for the reason |
| 5.3 | Return as incomplete | Same with `"p_justification":"Postman test: ICF is unsigned"` | Status `returned_incomplete`; the PI gets a notification |
| 5.4 | PI resubmits | Sign in as the PI, repeat 4.13 | Status `submitted` |
| 5.5 | Confirm complete | Sign in as the Secretariat, `review_completeness` with `"p_result":"complete"` | Returns a code like `2026-001`; status `for_classification` |
| 5.6 | Logbook entry | `GET {{baseUrl}}/rest/v1/logbook_entries?protocol_id=eq.{{protocolId}}` | One `initial` entry with you as receiver |
| 5.7 | Acknowledgment Letter | `POST {{baseUrl}}/functions/v1/send-acknowledgment-letter` body `{"protocolId":"{{protocolId}}"}` | `emailSent: false` until Brevo is set up; `true` after |

## 6. Role access checks

| # | Sign in as | Request | Pass |
|---|---|---|---|
| 6.1 | Chairperson | `review_completeness` on any protocol | Error: only the Secretariat |
| 6.2 | Reviewer (not assigned) | `GET {{baseUrl}}/rest/v1/protocols?select=*` | Empty list |
| 6.3 | Reviewer | `GET {{baseUrl}}/rest/v1/logbook_entries` | Empty list |
| 6.4 | PI | `GET {{baseUrl}}/rest/v1/audit_logs` | Empty list |
| 6.5 | System Administrator | `GET {{baseUrl}}/rest/v1/audit_logs?order=created_at.desc` | Entries for every step above, each with its acting role |
| 6.6 | Without signing in | `GET {{baseUrl}}/rest/v1/protocols` | Permission error |
| 6.7 | Any non-admin | `PATCH {{baseUrl}}/rest/v1/users?id=eq.<your id>` body `{"institutional_affiliation":"Other"}` | Permission error |

## 7. External sign-up and status page (without signing in)

All use `POST {{baseUrl}}/functions/v1/external-application`.

| # | Test | Body | Pass |
|---|---|---|---|
| 7.1 | Submit | form-data: `action=submit`, `email`, `fullName`, `institution`, `contactNumber`, `controlNumber`, `password` (12+ characters), `privacyConsent=true`, `moa` (PDF, JPG or PNG file) | `201`. While Brevo is off, the response shows `statusCode`; save it |
| 7.2 | HAU email is blocked | 7.1 with an `@hau.edu.ph` email | Error: use Create account |
| 7.3 | Duplicate is blocked | Repeat 7.1 with the same email | `409` |
| 7.4 | Check status | raw JSON `{"action":"status","email":"<email>","code":"{{statusCode}}"}` | `status: submitted`, `canEdit: true` |
| 7.5 | Wrong code | 7.4 with another code | `404` |
| 7.6 | Edit while submitted | form-data `action=update`, `email`, `code`, `fullName`, `institution`, `controlNumber` | Changes returned |
| 7.7 | Email my code again | `{"action":"resend-code","email":"<email>"}` | `503` until Brevo is set up; then a generic success message |

## 8. System Administrator review (sign in as the System Administrator)

All use `POST {{baseUrl}}/functions/v1/review-external-application`. Find the application id with `GET {{baseUrl}}/rest/v1/external_applications?select=id,email,status` and save it as `applicationId`.

| # | Test | Body | Pass |
|---|---|---|---|
| 8.1 | Accept before review is blocked | `{"action":"accept","applicationId":"{{applicationId}}"}` | `409`: mark as in review first |
| 8.2 | Mark as in review | `{"action":"mark-in-review","applicationId":"{{applicationId}}"}` | `status: in_review` |
| 8.3 | Applicant can't edit now | Repeat 7.6 | `409` |
| 8.4 | Reject | `{"action":"reject","applicationId":"{{applicationId}}","message":"Postman test: wrong Control Number"}` | `status: rejected` |
| 8.5 | Applicant sees the message | Repeat 7.4 | `status: rejected` with the message |
| 8.6 | Reapply | Repeat 7.1 with the same email | `reapplied: true`, same status code, attempt 2 |
| 8.7 | History kept | `GET {{baseUrl}}/rest/v1/external_application_attempts?application_id=eq.{{applicationId}}` | Attempt 1 `rejected`, attempt 2 open |
| 8.8 | Password hash hidden | `GET {{baseUrl}}/rest/v1/external_applications?select=password_hash` | Permission error |
| 8.9 | Accept | 8.2, then `{"action":"accept","applicationId":"{{applicationId}}"}` (add `"newPassword"` to set a new one) | `status: accepted` and a `userId` |
| 8.10 | Sign in as the new account | Step 2 with the applicant's password (or the new one) | `200`; the account has only the External role |
| 8.11 | Non-admin is blocked | Sign in as the Secretariat and repeat 8.2 | `403` |

## Test data already in the database

`phase4.test@example.com` is a test External application created on November 12, currently on attempt 2 (attempt 1 was rejected as a test). Its status code is in the `status_code` column of `external_applications` in the Supabase table editor. Records are never deleted, so leave it or use it for 8.1 onward.
