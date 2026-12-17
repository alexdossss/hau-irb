# Gate 1 verification

Run on 14 November 2026 against the team's hosted Supabase dev project (the project in `.env.local`), through the app and the anon key. No schema, RLS, auth-setting or secret was changed, and no migration was applied. Existing accounts HAU-2026-000005 to 000010 were not touched.

How these results were obtained: the screen flows were run on 14 November 2026 with a Playwright script that has since been removed from the repository (the team uses Postman, and no test runner is installed). To repeat them, follow `docs/GATE1_MANUAL_TESTS.md`. The backend access rules can be re-run with `node scripts/check-access.mjs`.

**Result: all 7 scripted checks passed.** The Secretariat checks ran on 14 November 2026 with the Secretariat test login provided by the team, on protocols created by the PI test account only. A manual run by the team gave the same result (code 2026-002 assigned and logged; a second protocol returned as incomplete and not logged).

## What was created on the hosted project

Everything below can be deleted by the team. Titles start with `ZZ-CLOSEOUT TEST`.

| Kind | Identifier | Notes |
|---|---|---|
| Account (PI) | HAU-2026-000018, `zz.closeout.pi@student.hau.edu.ph` | Created through Create account. Number assigned automatically. Role: Principal Investigator only |
| Account (Co-I) | HAU-2026-000019, `zz.closeout.coi@student.hau.edu.ph` | Created through Create account. Role: Principal Investigator only (see finding 1: it could not be attached to a protocol) |
| Protocol, draft | `5a1f8cad-655b-4935-9027-2f771db063ff` | "ZZ-CLOSEOUT TEST visual L06 handwashing education". Used for screenshots. 12 files uploaded, never submitted |
| Protocol, logged | `2ffd7524-b8ec-4b3e-b4fc-4c6ece9b6354` | "ZZ-CLOSEOUT TEST gate1 202611140340". 9 files, 10 versions (Study protocol replaced once). Confirmed complete by the team's manual test as protocol 2026-002 |
| Protocol, submitted | `65b6030f-23e7-4642-a512-0a999b20ea3c` | "ZZ-CLOSEOUT TEST gate1 202611140341". Same shape as above. Returned as incomplete by the team's manual test |
| Protocol, logged | `bd0f6044-7c19-47ac-96d3-da9023da5fbf` | "ZZ-CLOSEOUT TEST secretariat confirm 202611140513". Confirmed complete by the scripted run, so it **used the next protocol code number for 2026** and has a logbook row |
| Protocol, returned | `0876618c-62dc-4ba4-b85d-f4ed3644e11e` | "ZZ-CLOSEOUT TEST secretariat return 202611140513". Returned as incomplete by the scripted run |
| Protocol, submitted | `35b26c9f-e646-4d3d-8b48-2de8f8e5fa25` | "ZZ-CLOSEOUT TEST secretariat confirm 202611140509". Left over from a first test run that failed on a test-helper bug. **Still waiting in the Secretariat queue** |
| Storage objects | `protocol-files/<protocol id>/...` | Test PDFs under the three protocol folders, plus one uploaded file that was never saved to the draft (the Replace file dialog was cancelled) |
| Status history, audit log, notifications | rows written by the app's own triggers | Created by the actions above |

The test codes (2026-002 and the one the scripted run used) are real entries in the project's protocol counter and logbook. Deleting the test protocols does not give the numbers back, so the team may want to tell the Secretariat these two codes are test data. The service-role key was not used.

## Principal Investigator flow

| # | Step | Result |
|---|---|---|
| 1 | Create account with an `@student.hau.edu.ph` address. No email code was needed and the dashboard opened | Pass |
| 2 | Sign in lands on L05 My protocols; the page loads with 0 protocols | Pass |
| 3 | L05 Download on a form shows a toast. No form files are loaded, so the toast says the form is not available yet | Pass (behaviour is a placeholder, see finding 6) |
| 4 | L06: Continue with the study title only is blocked with "Answer all 5 screening questions." | Pass |
| 5 | L06: answer the five screening questions, Continue saves the protocol and opens L07 | Pass |
| 6 | L07: the list is built from the screening flags. With human participants = Yes and the other four = No, 9 files are required (7 basic and 2 consent forms). Incentive, assent, parental and privacy rows show "Not required: you answered No" | Pass |
| 7 | L07: Submit with files missing opens "Required files are missing" and lists them | Pass |
| 8 | L07: a 10.8 MB file opens "File could not be uploaded" with the size and the 10 MB limit; nothing is uploaded | Pass |
| 9 | L07: upload with a progress bar. The Edge Function read "Version 1.0" and the date from the PDF footer in the test files | Pass |
| 10 | L07: Cancel Upload on a throttled 3 MB upload aborts it and leaves no file and no error | Pass (checked by hand with network throttling, not in the script) |
| 11 | L07: required-files check reads "9 of 9 required files are present" | Pass |
| 12 | L07: Replace file uploads version 2; the row shows the new file | Pass |
| 13 | L07: Submit opens a confirmation that needs the confirm checkbox before Submit protocol is enabled | Pass |
| 14 | L08 Submission received appears; no protocol code is shown yet | Pass |
| 15 | L09 status page shows the progress timeline and the files; "Show 1 earlier upload" reveals the superseded version (FR-07) | Pass |

## Secretariat flow

| # | Step | Result |
|---|---|---|
| 16 | Sign in with the Secretariat test account | Pass |
| 17 | L16: the submission is in the Applications queue; Receive and log opens the per-submission screen; Log and continue opens a confirm and then L17 | Pass (scripted run) |
| 18 | L17: Confirm complete with the confirm checkbox. A `YYYY-NNN` code is assigned, the Logbook table gets a row, and the handler is recorded as the signed-in Secretariat member (FR-09, FR-10) | Pass (scripted run; team's manual run gave code 2026-002 received by "Sample IRB Secretariat") |
| 19 | L17: Override as incomplete. An empty reason is rejected in the modal; with a reason the protocol is returned and the PI gets a notification | Pass (scripted run and manual) |
| 20 | Acknowledgment Letter when Brevo is not set up: the confirm still completes. The screen says the letter was not emailed because email is not set up, and the PI gets an in-app notice "Submission Acknowledgement" | Pass. The failure is swallowed in the browser and not logged there. The Edge Function source is not in this repository, so whether the function logs it could not be checked |

A returned-incomplete protocol does not appear in the Logbook. This is how `review_completeness` is written (the logbook row is created only in the complete branch), not a screen bug. It is a design decision for the team.

## Co-Investigator checks

| # | Check | Result |
|---|---|---|
| 21 | The Co-I test account cannot read the PI's protocol (REST returns an empty list) | Pass |
| 22 | The Co-I test account calling `submit_protocol` is refused: "Only the Principal Investigator can submit this protocol." | Pass |
| 23 | The Co-I test account calling `add_document_version` is refused: "This protocol can't be changed now." | Pass |
| 24 | The Co-I test account cannot insert into `protocol_co_investigators` | Pass (and see finding 1) |
| 25 | A real Co-I (a member of the PI's group) can edit and upload but cannot submit | **Blocked, not tested.** There is no way to add a Co-I (finding 1). By reading the SQL only: `submit_protocol` checks `pi_user_id = auth.uid()`, so a Co-I cannot submit, and `can_edit_protocol` is true for any member while the protocol is editable, so a Co-I can edit and upload. This is code reading, not a test |

Checks 22 and 23 prove the backend refuses a non-owner; they do not prove the Co-I case in step 25.

## Findings that need a human decision

Schema and RLS findings are reported only. Nothing was changed.

1. **A Principal Investigator cannot add a Co-Investigator.** `protocol_co_investigators` grants SELECT only. There is no function to add one, and the `users` table is readable only by its owner and IRB staff, so a PI cannot look someone up by email. The L06 "Add a Co-Investigator" modal is built, but it reports that adding is not available. `src/features/protocols/coInvestigators.ts` is the one place to wire a real function in later. This also blocked attaching the Co-I test account to a draft protocol (Task 2) and testing the Co-I rules (check 25). Roadmap question 2 (how a PI adds someone) is still open.
2. **File size limit is 10 MB, the Figma frames say 20 MB.** The storage buckets are limited to 10,485,760 bytes in the migration. The app shows 10 MB. Raising it needs a storage change.
3. **Five screening questions, not four.** `submit_protocol` requires 5 answers and `required_document_types` uses `human_participants`. The Figma L06 shows four questions (no human participants). The app keeps five, as the roadmap decided.
4. **Proof of payment is required only for External PIs.** The Figma L07 lists it for an HAU PI. The app follows the roadmap decision. L07 shows it only when the database requires it. Changed December 14: every PI must upload it, as L07 shows.
5. **Co-Investigator rights.** The Figma text says view only. The app text says Co-Investigators can edit and upload but cannot submit, which matches the roadmap decision and the database.
6. **Form downloads.** No official form files are loaded, so Download on L05 shows "not available". Add the files and fill `src/features/protocols/officialForms.ts`.
7. **Reset link expiry.** The "Check your email" modal says the link expires in 60 minutes, copied from the Figma frame. The real expiry is a Supabase auth setting and was not checked or changed.
8. **Assent forms.** The Figma L07 lists separate English and Filipino assent forms. The database has one `assent_form` type, so L07 shows one row.

## Email secrets the Edge Functions expect

Not set up, and not invented. A human adds these in Supabase under Edge Functions, Secrets:

- `BREVO_API_KEY`
- `BREVO_SENDER_EMAIL`
- `BREVO_SENDER_NAME` (optional)
- `SITE_URL` (optional)

(Taken from `docs/SPRINT_ROADMAP.md`. The function source is not in this repository.)

## Cleaning up the test records (needs Alex)

The app cannot delete these. The `authenticated` role has no DELETE grant on `protocols` (a delete returned 403, `permission denied for table protocols`), so someone with database access has to remove them. Run in the Supabase SQL editor on the dev project, after checking that every row it will match is a test row:

```sql
select id, study_title, status, protocol_code from public.protocols where study_title like 'ZZ-CLOSEOUT TEST%';
```

Then delete child rows first if the foreign keys do not cascade (documents and document_versions, protocol_screening_answers, completeness_checks, logbook_entries, protocol_status_history, notifications and audit_logs for those protocol ids), and then the protocols. Remove the storage folders `protocol-files/<protocol id>/` in the dashboard. Finally delete the two test accounts, HAU-2026-000018 and HAU-2026-000019, from Authentication.

The protocol code numbers used by the two logged test protocols are not given back by deleting them. If the team wants the counter to start clean, `protocol_code_counters` for 2026 has to be adjusted by hand.

## External sign-up test records (L04 and L04b)

Created on 14 November 2026 with permission. These are new `external_applications` rows (and one dummy MOA PDF each in the `moa-scans` bucket, plus a hashed password). No account was created, and no email was sent. Titles and values start with `ZZ-CLOSEOUT`.

| Email | Control Number |
|---|---|
| `zz.closeout.external.202611140524@example.com` | `ZZ-CLOSEOUT-CN-202611140524` |
| one more with a later timestamp in the same format | `ZZ-CLOSEOUT-CN-<timestamp>` |

Delete these rows (and `external_application_attempts` and `external_email_verifications` rows for the same emails) and the files under `moa-scans/` together with the protocol cleanup above.

The L04 and L04b checks pass: the sign-up returns a status code because email is not set up, the status page accepts the email and code, and a new application shows as Submitted (the roadmap calls it Pending). A password under 12 characters is rejected before anything is sent.
