# HAU-IRB Sprint Roadmap

The shared reference for building the HAU-IRB ethics review system. It replaces all earlier sprint plans.

**Last updated:** November 6, 2026
**Current sprint:** Sprint 1 (in progress)

## How we work

1. You start one sprint by saying so. Nothing from a later sprint gets built early.
2. Claude inspects the existing code and database, then asks about anything unclear.
3. You answer that sprint's open questions before the affected work starts.
4. Claude builds the sprint backlog and runs the checks.
5. Sprint review: Claude reports results, you test the feature, and we update this file.
6. You decide whether to commit, merge and start the next sprint.

Sprint length has not been set yet. Add the team's capacity and any capstone deadlines here once they're known.

## Definition of Done

A backlog item is done only when all of these are true:

- It works in the running app for the intended role.
- Permissions are enforced in Supabase, and both an allowed and a blocked attempt have been tested.
- ESLint and the production build pass.
- Source code contains no comments.
- Database changes are non-destructive, approved first, and saved as migrations.
- The UI matches the existing maroon and gold design.
- No dependency was added or upgraded without approval.
- From Sprint 3 onward, actions that change a protocol or account are written to the audit log.

## Decisions already made

| Decision | Result |
|---|---|
| Backend logic | Lives in Supabase: row-level security, database functions, triggers and Edge Functions |
| API layer | No custom API. Pages use the generated API through `supabase.from()` and `supabase.rpc()` |
| `src/features/` | Shared hooks, components and types only. Final structure still needs approval (Sprint 1) |
| System Administrator | The Chairperson holds this role and the IRB Chairperson role, as separate tabs |
| External users | Follow the PI workflow through the External role, with no separate PI role |
| External accounts | Start as `pending`. A System Administrator approves or rejects them in the system |
| Completeness check | Rule-based only. The AI check is parked and out of scope |
| Classification and decisions | Always made by authorized people. The system never suggests a result |
| Linting | Keep ESLint |
| Typecheck script | Not added. `npm run build` already runs the TypeScript check |

## Sprint overview

Size is a rough relative estimate (S, M, L), not a time commitment.

| Sprint | Goal | Requirements | Size | Status |
|---|---|---|---|---|
| 1 | Finish the foundation | FR-29 (verify) | S | In progress |
| 2 | Accounts and access | FR-24, FR-27 | M | Not started |
| 3 | Audit log, settings and notifications | FR-25, part of FR-03, NFR-03, NFR-11 | L | Not started |
| 4 | Official documents and public page | FR-01, FR-26 | S | Not started |
| 5 | Protocol submission | FR-02, FR-06, FR-07, FR-28, parts of FR-03 and FR-08 | L | Not started |
| 6 | Secretariat intake | FR-09, FR-10, FR-11 | M | Not started |
| 7 | Classification and assignment | FR-19, FR-20 | M | Not started |
| 8 | Ethical review | FR-15, FR-16, FR-17, FR-18 | L | Not started |
| 9 | Full Board | FR-22 | M | Not started |
| 10 | Decisions and modifications | FR-04, FR-21 | L | Not started |
| 11 | Post-approval and clearance | FR-05 | L | Not started |
| 12 | Monitoring, reports and archive | FR-12, FR-13, FR-14, FR-23, FR-30 | L | Not started |
| 13 | Hardening | NFR-01 to NFR-11 | M | Not started |
| 14 | Deployment and evaluation | Evaluation plan | M | Not started |

## Sprint 1: Finish the foundation

**Goal:** Close out the existing work so feature development starts from a clean, documented base.

**Already completed**

- [x] Supabase client, sign in, registered-email sign up and password reset
- [x] Dashboard routing, role tabs and role navigation
- [x] `users`, `roles` and `user_roles` tables with row-level security on the hosted project
- [x] Your account given a profile and the Chairperson and System Administrator roles
- [x] `admin-create-user` Edge Function written and deployed
- [x] Earlier work committed on `sprint-1-foundation` (`46f9a76`, `ba1ad20`)
- [x] Unused template files deleted

**Backlog**

- [x] Restore the 4 applied migration files
- [x] Commit the template file cleanup and this roadmap
- [ ] Approve the `src/features/` structure
- [ ] Merge `sprint-1-foundation` into `main`
- [ ] Replace the template README
- [ ] Show the Edge Function's real error message on the User Accounts page
- [ ] Confirm sign in, role tabs and account creation in the browser

**Open questions**

1. Which shared UI approach should we use: inline Tailwind, small custom components, or shadcn components?
2. Should the unused packages be removed? (`@base-ui/react`, `class-variance-authority`, `lucide-react`)
3. Which test tools should we use? None are installed. The manuscript names Postman and GitHub Actions.
4. Should the product name "SERAPH" appear in the app? The manuscript and current UI say HAU-IRB.
5. How long is a sprint, and what are the capstone deadlines?

**Done when:** the branch is merged, the open questions are answered, and the existing features are confirmed in the browser.

## Sprint 2: Accounts and access

**Goal:** Every account has the correct status, and only active accounts can use the system.

**Backlog**

- [ ] As an External applicant, I can sign up with my Control Number and signed MOA
- [ ] As a pending user, I am blocked from dashboards and data, including by direct URL or API call
- [ ] As a System Administrator, I can review External sign-ups and approve or reject them
- [ ] As a System Administrator, I can edit and deactivate accounts
- [ ] As any user, I can view my account in My Account
- [ ] As an External user, my navigation includes the post-approval and group functions

**Backend:** private MOA storage bucket, server-side status and role rules, updated signup trigger, row-level security that checks account status.

**Open questions**

1. The four account statuses have no "rejected". What should a rejection set?
2. Should registered-email self-signups stay automatically active as Principal Investigators?
3. Figure L2 says "HAU-registered email", while the Scope section accepts any registered email. Which applies?
4. The manuscript places External approval outside the system; the current decision places it inside. Confirm this for the paper.

**Done when:** a pending account is blocked in the UI and at the database, and an approved account reaches the External tab.

## Sprint 3: Audit log, settings and notifications

**Goal:** Build the shared services that every later workflow depends on.

**Backlog**

- [ ] As a System Administrator, I can filter the audit log and export it as CSV
- [ ] Audit entries cannot be edited or deleted by any role
- [ ] Account and role changes are recorded in the audit log
- [ ] As a System Administrator, I can change system settings
- [ ] As a user, I can see in-app notifications and mark them as read
- [ ] The system can send email notifications within the 5-minute target

**Backend:** `AuditLogs`, `SystemSettings` and `Notifications` tables, audit triggers, email Edge Function.

**Open questions**

1. Which email service should we use?
2. Figure L17 shows an acting role that the data dictionary lacks. May it be added?
3. Which settings must the System Administrator be able to change? Some password rules live in Supabase Auth, not a table.

**Done when:** a role change creates a permanent audit entry, and a test notification arrives in the app and by email.

## Sprint 4: Official documents and public page

**Goal:** Visitors can read the requirements and download the current HAU-IRB forms.

**Backlog**

- [ ] As a Secretariat member, I can upload and update official forms and keep previous versions
- [ ] As a visitor, I can download the current forms without signing in
- [ ] Only the current version of each document appears publicly

**Backend:** `BoardDocuments` table and a storage bucket.

**Needed from the team:** the current HAU-IRB form files.

**Done when:** a form update appears on the landing page, and the earlier version is still kept.

## Sprint 5: Protocol submission

**Goal:** A Principal Investigator or External user can prepare and submit a complete protocol.

**Backlog**

- [ ] As a PI, I can answer the screening questions and save a draft
- [ ] As a PI, I can upload required files with a version number and date
- [ ] As a PI, I can see which files are required through the rule-based Required-Files Check
- [ ] As a PI, I can submit a protocol
- [ ] As a PI, I can create a group and add Co-Investigators, or work alone
- [ ] As a PI, I can see My Protocols and the status page
- [ ] As a Co-Investigator, I can view assigned protocols and files without changing them
- [ ] As an External user, I can do the same through the External tab

**Backend:** `Protocols`, `ProtocolCoInvestigators`, `Documents`, `ProtocolStatusHistory` and `CompletenessChecks` tables, a private protocol bucket, a submission function and status history triggers.

**Open questions**

1. The landing page lists 8 basic documents, but Figure L3 lists 6. Which is correct?
2. Are version and date typed by the PI, or read from the file?
3. Can a PI submit while required files are missing?
4. What is the complete list of protocol stages? The manuscript only gives examples.

**Done when:** a PI submits a protocol, the check runs automatically, and other applicants cannot see it.

## Sprint 6: Secretariat intake

**Goal:** The Secretariat can receive, verify and route submissions.

**Backlog**

- [ ] As a Secretariat member, I can see all submissions in a queue
- [ ] As a Secretariat member, I can assign the protocol code (format `2026-045`, from Figure L9)
- [ ] As a Secretariat member, I can confirm the check, or override it with a justification
- [ ] As a Secretariat member, I can record proof of payment or an approved waiver
- [ ] As a Secretariat member, I can return an incomplete protocol to the PI
- [ ] As a Secretariat member, I can route a confirmed protocol to the next stage
- [ ] Each action records the individual member who performed it

**Open questions**

1. The data dictionary has no payment check field. May one be added?
2. Figure L9 shows "Handled by" and "Unclaimed", which also have no field. May one be added?

**Done when:** only a confirmed-complete protocol can move forward, and the record shows who confirmed it.

## Sprint 7: Classification and assignment

**Goal:** Authorized people classify protocols and assign the right reviewers.

**Backlog**

- [ ] As the Chairperson or Secretariat, I can record the Preliminary Assessment (FM-AAC-IRB-2048)
- [ ] As the Chairperson or Secretariat, I can assign a member to make the full Exempt determination
- [ ] As the Chairperson, I can assign reviewers, consultants and Board members with deadlines
- [ ] As the Chairperson, I can see reviewer workload
- [ ] Assigned people are notified of their deadline

**Backend:** `ReviewerAssignments` table.

**Open questions**

1. Please provide the full FM-AAC-IRB-2048 form. Figure L10 only has placeholder criteria.
2. How should "Return for Clarification" and the Exempt designee be stored? Neither fits the documented fields.
3. Table G3 has the Secretariat routing to reviewers, while FR-20 has the Chairperson assigning. Which applies?

**Done when:** the system offers no suggested classification, and an assigned reviewer can reach the protocol.

## Sprint 8: Ethical review

**Goal:** Reviewers and consultants can complete their assessments independently.

**Backlog**

- [ ] As a reviewer, I must declare any conflict of interest before reviewing
- [ ] As a reviewer, I can complete the electronic review form and state my classification
- [ ] As a reviewer, I can submit a recommended action
- [ ] As a consultant, I can read the request and submit an advisory opinion, with no vote
- [ ] Reviewers cannot see each other's comments before consolidation
- [ ] Reviewers can only reach protocols assigned to them

**Backend:** `ConflictOfInterestDeclarations`, `Reviews` and `ConsultantOpinions` tables.

**Open questions**

1. Please provide the full FM-AAC-IRB-2028 and FM-AAC-IRB-2029 items.
2. Where should form answers be stored? The `Reviews` table has no fields for them.

**Done when:** a review can't start without a declaration, and a blocked reviewer can't read another's review.

## Sprint 9: Full Board

**Goal:** Full Board protocols can be scheduled, discussed and voted on.

**Backlog**

- [ ] As the Chairperson, I can set up a meeting and its agenda
- [ ] As a Board member, I can see the scheduled protocols and the assigned reviewers' comments
- [ ] As a Board member, I can add comments before and during the meeting
- [ ] As a Board member, I can declare a conflict and record my vote or abstention
- [ ] As the Chairperson, I can confirm quorum, which the system records but does not calculate

**Backend:** `BoardDeliberations` table, plus a meetings table if approved.

**Open questions**

1. The manuscript has no meetings table. May one be added?

**Done when:** vote totals appear on the Chairperson's decision page.

## Sprint 10: Decisions and modifications

**Goal:** The Chairperson can issue decisions, and the PI can respond until the protocol is compliant.

**Backlog**

- [ ] As the Chairperson, I can consolidate recommendations and issue one of the four decisions
- [ ] As the Chairperson, I can record the approved period on approval
- [ ] The system generates the decision letter
- [ ] As a PI, I can download the letter and respond to each requested modification
- [ ] As a PI, I can upload revised files as new versions and resubmit
- [ ] The compliance check records who performed it
- [ ] Applicants cannot see reviewer names

**Backend:** `Decisions` and `ModificationRequests` tables, decision function, letter generation.

**Open questions**

1. Flowchart B1 shows "Deferred" and an appeal, but the manuscript lists four decisions. Are they in scope?
2. Please provide the letter templates (they appear to be FM-AAC-IRB-2036 to 2038; please confirm).
3. May a PDF library be added if one is needed?
4. Can the Secretariat issue modification requests? Table G1 says yes; FR-04 says reviewers or the Chairperson.
5. What final outcome does an Exempt protocol receive?

**Done when:** a protocol can go from modification through resubmission to approval with a complete history.

## Sprint 11: Post-approval and clearance

**Goal:** Approved protocols can be monitored through to closure.

**Backlog**

- [ ] As a PI, I can submit each of the seven post-approval forms
- [ ] As a PI, I can apply for continuing review
- [ ] Early Termination and Final Report rules follow the manuscript
- [ ] The system sends a reminder 6 to 8 weeks before clearance expires
- [ ] The system sends a warning when clearance expires
- [ ] A completed protocol can be closed

**Backend:** `PostApprovalSubmissions` table, scheduled jobs (`pg_cron` is not enabled yet).

**Open questions**

1. Who reviews each post-approval report type?
2. What exactly closes a protocol?
3. The manuscript excludes site visits (SOP 8). Confirm they stay out of scope.

**Done when:** both expiry notices fire on test dates, and a Final Report can close a protocol.

## Sprint 12: Monitoring, reports and archive

**Goal:** IRB staff can see performance, communicate on protocols and retain records.

**Backlog**

- [ ] As a Secretariat member, I can track deadlines and see overdue protocols
- [ ] As a Secretariat member, I can send protocol-specific messages
- [ ] As a Secretariat member, I can generate administrative reports
- [ ] As the Chairperson or System Administrator, I can view performance reports
- [ ] Records become Inactive after 3 years and are archived, never deleted
- [ ] All dashboards show real data in place of sample numbers and badges

**Open questions**

1. Messaging has no table in the manuscript. May one be added?
2. What does "application accepted" mean for the 3-year retention start?
3. How should the paused review clock in Figure L5 work?

**Done when:** no sample data remains, and the reports match the database.

## Sprint 13: Hardening

**Goal:** The complete system meets the non-functional requirements.

**Backlog**

- [ ] Tablet and mobile layouts (Figures L18 to L23)
- [ ] Allowed and blocked access tests for all nine account roles
- [ ] Measure the 3 to 5 second response and 5-minute notification targets
- [ ] Test backup and restore
- [ ] Reduce the main bundle size
- [ ] Clear the remaining Supabase security warnings, including leaked password protection
- [ ] Record the browser and device compatibility matrix
- [ ] Decide whether icons should keep loading from `api.iconify.design` while the app runs
- [ ] Resolve the missing `HydrateFallback` warning on lazy-loaded pages
- [ ] Confirm Edge Function code can be recovered, since it is only stored in Supabase

**Done when:** every NFR has a recorded test result.

## Sprint 14: Deployment and evaluation

**Goal:** Deploy the system and complete the study's evaluation.

**Backlog**

- [ ] Deploy the frontend to Hostinger and connect production settings
- [ ] Move to the Supabase Pro plan if approved
- [ ] Run the requirement-based technical tests
- [ ] Run UAT with role tasks G1 to G5 and questionnaire G6 (329 end users)
- [ ] Run the expert evaluation with instrument H1 (3 evaluators)
- [ ] Fix issues found and record results for the paper

**Open questions**

1. Will the university fund the Supabase Pro plan? The Free plan pauses after a week of inactivity and has no backups.

**Done when:** the deployed system passes evaluation and the results are recorded.

## Requirement coverage

| Requirement | Sprint | Requirement | Sprint | Requirement | Sprint |
|---|---|---|---|---|---|
| FR-01 | 4 | FR-11 | 6 | FR-21 | 10 |
| FR-02 | 5 | FR-12 | 12 | FR-22 | 9 |
| FR-03 | 3, 5, 7, 11 | FR-13 | 12 | FR-23 | 12 |
| FR-04 | 10 | FR-14 | 12 | FR-24 | 2 |
| FR-05 | 11 | FR-15 | 8 | FR-25 | 3 |
| FR-06 | 5 | FR-16 | 8 | FR-26 | 4 |
| FR-07 | 5 | FR-17 | 8 | FR-27 | 2 |
| FR-08 | 5, 7, 8, 9 | FR-18 | 8 | FR-28 | 5 |
| FR-09 | 6 | FR-19 | 7 | FR-29 | 1 |
| FR-10 | 6 | FR-20 | 7 | FR-30 | 12 |

## Out of scope (from the manuscript)

AI-assisted completeness checking, online payments, native mobile apps, predictive analytics, third-party system integration, IRB memoranda (SOP 11), honorarium records (SOP 1.1), site visits (SOP 8), internal audit and turnaround monitoring (SOP 10.1), and entering protocols submitted before deployment.
