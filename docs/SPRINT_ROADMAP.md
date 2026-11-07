# HAU-IRB Sprint Roadmap

The shared reference for building the HAU-IRB ethics review system. It combines the official Capstone Plan (HAU-IRB Methodology Sprint Plan, revised November 6, 2026) with our earlier roadmap, checked against the capstone manuscript.

**Last updated:** November 8, 2026
**Current sprint:** Sprint 0 is done. Sprint 1 runs November 9 to 15 and has not started.
**Current member:** Alex

## Questions waiting for you

Check this list first. Answered questions are removed.

### Before Alex starts Sprint 1

**Plan and team**

1. Please share the HAU-IRB Capstone Task Distribution (Revised). The plan's screen numbers (L1 to L41, NAV01) come from it and don't match the manuscript's Figures L1 to L23.
2. When should the 6 local commits go to GitHub? The plan uses pull requests, and teammates can't see the current code or database files until they're pushed.
3. Should Chean and Carla reuse what already exists? The role tabs, route guards, Supabase client, landing page, sign in and sign up are already built. Recommended: reuse them.
4. How should the seeded test accounts get their passwords? Recommended: you set them, and they stay out of the repository.
5. Should Sprint 1 actions write to the audit log? The plan's Definition of Done requires it, but its audit triggers are scheduled for Sprint 2. Recommended: build the audit table and Sprint 1 triggers now.

**Database design, needed to finish all 20 tables**

6. The data dictionary uses integer IDs, `role_id` and names like `UserRoles`. The live database uses UUIDs, `role_key` and names like `user_roles`. Should new tables follow the live database? Recommended: yes.
7. The rules use four flags, but Figures L3 and L9 require consent forms for "human participants", which has no flag. Should a fifth flag be added?
8. Does the flag for vulnerable populations affect required files? The manuscript only says it's used for classification and reviewer assignment.
9. The landing page lists 8 basic documents, but Figure L3 lists 6. Which is correct?
10. Are a document's version and date typed by the PI, or read from the file?
11. Can a PI submit while required files are missing?
12. What is the complete list of protocol stages? The manuscript only gives examples.
13. Is the protocol code assigned at logging (the plan and FR-09) or when completeness is confirmed (Figure L5)?
14. The data dictionary has no payment check field. May one be added?
15. Figure L9 shows "Handled by" and "Unclaimed", which have no field. May one be added?
16. How should "Return for Clarification" and the Exempt designee be stored? Neither fits the documented fields.
17. Where should the Preliminary Assessment and review form answers be stored? No documented table has fields for them.
18. Please provide the full FM-AAC-IRB-2048, 2028 and 2029 items. Figures L10 and L13 only show sample items.
19. The manuscript has no meetings table. May one be added for Full Board meetings?
20. The manuscript has no messages table, but FR-13 needs one. May one be added?
21. Figure L17 shows an acting role that the data dictionary lacks. May it be added?

**Accounts**

22. The four account statuses have no "rejected". What should a rejection set?
23. Should registered-email self-signups stay automatically active as Principal Investigators?
24. Figure L2 says "HAU-registered email", while the Scope section accepts any registered email. Which applies?
25. The External form asks for an institution, but no column stores it. May one be added?
26. When an admin creates an External account directly, should it start `active` or `pending`?
27. Can users change their own department, or only the System Administrator? The database currently allows both.

### For the team (Carla can bring IRB questions to the Chairperson)

28. The plan says a sample of 305, but the manuscript's Table 12 says 323 (233 students and 90 faculty), plus 6 internal users for 329. Which is correct? The plan's "about 78 users each" also doesn't match 329.
29. Will the team record in the paper that External approval now happens inside the system? The manuscript says it happens outside.
30. Will the paper add the Public Account ID, the department list and any new tables or fields? The plan has Carla keep a change log.
31. The plan's GitHub Actions task includes a "test suite", but you chose Postman and no test runner is installed. Should the Action run only the type check and ESLint?
32. The email service must be chosen by November 15, and the scheduler by November 20. Which will the team use?
33. Does the student UAT need ethics review? If it does, it must be submitted by November 15.
34. Which results does the adviser require at the defense? The defense date isn't announced yet.

Later questions are listed under their sprints.

## How we work

1. Claude follows **Alex's tasks** first in each sprint.
2. You start a sprint by saying so. Nothing from a later sprint gets built early.
3. Claude inspects the existing code and database, then asks about anything unclear instead of assuming.
4. Claude builds the tasks, runs the checks, and you test the result.
5. When Alex's tasks for a sprint are done, Claude asks whether to move on to another member's tasks, such as Carla's.
6. You decide when to commit, merge, push and start the next sprint.

This file is updated whenever new information arrives and after every sprint. New problems go under the affected sprint and in the questions above.

## Schedule

| Phase | Dates | Scrum Master | What happens |
|---|---|---|---|
| Sprint 0 | Done | | Setup, roles, auth and account administration |
| Sprint 1 | Nov 9 to 15 | Chean | Foundation, submission and intake |
| Sprint 2 | Nov 16 to 22 | Ericka | Routing, assignment and review |
| Sprint 3 | Nov 23 to 29 | Chean | Decision, post-approval, reports and admin; feature freeze |
| Sprint 4 | Nov 30 to Dec 6 | Ericka | Test plan, test cases, cross-testing and Postman access tests |
| Sprint 5 | Dec 7 to 13 | Chean | Cross-testing finishes, bug fixes, performance and backup tests |
| Sprint 6 | Dec 14 to 20 | Ericka | Regression, evaluation build live on Hostinger, UAT prep |
| Holiday break | Dec 21 to Jan 3 | | Build frozen; blocking bugs only |
| Evaluation | Jan 4 to 15 | | UAT, expert and internal sessions |
| Final paper | Jan 11 to 22, 2027 | | Results, conclusions and defense prep |

## Team

- **Alex:** backend lead, and a smaller set of screens.
- **Chean:** most screens, and the tablet layout pass (1024).
- **Ericka:** most screens, and the mobile layout pass (440).
- **Carla:** Product Owner proxy, the paper, a smaller set of screens, and the desktop layout pass (1440).

**Ceremonies:** planning on Monday; stand-ups on Monday, Wednesday and Friday; demo and retrospective on Sunday.

**Typical week:** Monday, backend and dependent screens begin. Tuesday to Wednesday, function and flow are built. Thursday, screens are merged and layout passes begin. Friday to Saturday, layouts and integration fixes finish. Sunday, demo and gate check.

**Layout passes:** small per-screen pull requests, merged in order: desktop, tablet, mobile.

## Definition of Done

For development sprints, a task is done only when all of these are true:

- It works in the running app for the intended role, at 1440, 1024 and 440 px where it has a screen.
- Row-level security is in place, with one allowed and one blocked user checked.
- State changes write an audit entry.
- The paper change log is updated.
- ESLint and the production build pass.
- Source code contains no comments.
- Database changes are non-destructive, approved first, and saved as migrations.
- The UI matches the existing maroon and gold design.
- No dependency was added or upgraded without approval.

Test cases and cross-testing belong to Sprints 4 to 6. There, screens are tested by someone who didn't build them, using Carla's test cases.

## Decisions already made

| Decision | Result |
|---|---|
| Sprint plan | The official Capstone Plan sets the sprints and dates. Earlier roadmap items were merged into it |
| Sprint length | One week, Monday to Sunday |
| Supabase region | Stay in Singapore |
| Browser tab title | HAU Institutional Review Board |
| Backend logic | Lives in Supabase: row-level security, database functions, triggers and Edge Functions |
| API layer | No custom API. Pages use the generated API through `supabase.from()` and `supabase.rpc()` |
| `src/features/` | Shared hooks, components and types only, with folders created only when a sprint needs them |
| System Administrator | The Chairperson holds this role and the IRB Chairperson role, as separate tabs |
| External users | Follow the PI workflow through the External role, with no separate PI role |
| External accounts | Start as `pending`. A System Administrator approves or rejects them in the system |
| Completeness check | Rule-based only. The AI check is parked and out of scope |
| Classification and decisions | Always made by authorized people. The system never suggests a result |
| Linting | Keep ESLint |
| Typecheck script | Not added. `npm run build` already runs the TypeScript check |
| UI | Mainly Tailwind classes, with shadcn/ui where it saves work, such as dialogs and toasts |
| Unused packages | Kept for now: `@base-ui/react`, `class-variance-authority`, `lucide-react` |
| Testing | Postman, with Claude providing the steps |
| Product name | HAU-IRB |
| Migrations | Kept in `supabase/migrations/` |
| Edge Function code | Deployed in Supabase and not kept in this repository |
| Public Account ID | Format `HAU-2026-000123`, created by a database trigger for every account. It can't be changed, and numbers may skip |
| Departments | A database enum: the 9 schools plus `Graduate School` and `Other` |
| External departments | External accounts have no department, enforced in the database |
| Minimum roles | Every account keeps at least 1 role, enforced in the database |
| Account Page | The System Administrator can view account details and edit the department there. Roles are edited on the accounts list |

## Manuscript check

All 30 functional requirements appear in the Capstone Plan, and its roles, UAT tasks, expert count and retention rules match the manuscript. These differences need attention:

| Finding | Capstone Plan | Manuscript | Status |
|---|---|---|---|
| Sample size | 305 | 323 applicant-side, 329 end users (Tables 12 and 13) | Question 28 |
| Screen numbers | L1 to L41 | Figures L1 to L23, numbered differently | Question 1 |
| Reminder requirement | Lists reminders under FR-12 and FR-13 | FR-13 is stakeholder communication. Reminders are FR-03 and NFR-07 | Corrected in this file |
| Audit timing | Definition of Done requires it from Sprint 1; triggers in Sprint 2 | FR-02 requires an audit entry on submission | Question 5 |
| Required-file rules | Four flags | Four flags, but Figures L3 and L9 also use "human participants" | Question 7 |
| Protocol code timing | At logging | FR-09 at logging, but Figure L5 at completeness confirmation | Question 13 |
| External approval | Status Pending | Handled outside the system | Your decision applied; question 29 |
| Database design | Match the data dictionary | Live database already differs | Question 6 |
| Non-functional requirements | NFR-04, NFR-10 and NFR-11 have no build task | All are required | Assigned below |
| Official forms on the landing page | FR-01 in Sprint 1, FR-26 uploads in Sprint 3 | FR-01 needs downloadable documents | Sprint 1 and Sprint 3 notes |
| Test suite | GitHub Actions runs a test suite | Names GitHub Actions and Postman | Question 31 |

Requirements not named in the manuscript but needed by it are also flagged: Full Board meetings, messages, the payment check and review form answers.

## Sprint 0: Setup (done)

The earlier foundation sprint is part of this sprint.

- [x] Packages and tech stack
- [x] Supabase client, sign in, registered-email sign up and password reset
- [x] Dashboard routing, role tabs and role navigation (FR-29)
- [x] `users`, `roles` and `user_roles` tables with row-level security
- [x] `admin-create-user` Edge Function
- [x] Account filters, search, Account Page, department editing and the one-role minimum (part of FR-24)
- [x] Public Account ID and department enum
- [x] Faster sign in and the shadcn loading modal
- [x] Migrations and README

**Plan correction:** the plan assumes Sprint 0 covered the full schema. Only 3 of the 20 tables exist, so the remaining 17 are in Sprint 1.

## Sprint 1: Foundation, submission, intake (Nov 9 to 15)

**Goal:** A Principal Investigator can sign up and submit a protocol, and the Secretariat can log it and check completeness.

**Requirements:** FR-29, FR-01, FR-02, FR-07, FR-09, FR-10, FR-27, NFR-01, NFR-02, and the start of NFR-10.

**Screens:** 11 (Chean 5, Carla 4, Ericka 2)

### Alex: backend

- [ ] Finish the remaining 17 tables as migrations, matching the data dictionary (Monday and Tuesday)
- [ ] Replace the hand-written database types with generated types, with comments removed, and share them
- [ ] Row-level security on every table: Secretariat sees all protocols; Co-Investigators are read-only on group protocols; reviewers can't see each other's comments before consolidation
- [x] Auth with the registered email
- [ ] Storage buckets and policies for protocol files, MOA scans, board documents and decision letters
- [ ] Seed one test account per role, with the Chairperson account also holding System Administrator
- [ ] Completeness verification: required files from the flags, plus proof of payment or a waiver, with Secretariat confirm or override with justification (FR-10)
- [ ] Protocol code generator in the SOP format, such as `2026-045` (FR-09)
- [ ] External sign-up with Control Number and MOA scan, status Pending (FR-27)
- [ ] Pending accounts blocked in the app and in the database, including by direct URL or API call
- [ ] Document versioning that keeps superseded versions (FR-07)

### Chean: shell and Principal Investigator screens

- [ ] Theme tokens
- [x] App shell, role tabs (FR-29), route guards and typed Supabase client (existing; question 3)
- [ ] NAV01 menu
- [ ] L5 my protocols, L6 and L7 submission steps, L8 submission received, L9 protocol status
- [ ] Tablet layout pass on all Sprint 1 screens

### Ericka: shared components and Secretariat intake

- [ ] Shared table with stacked mobile records, file upload, completeness panel, status badge and timeline, form patterns and view-only mode
- [ ] L16 receive and log, L17 verify completeness
- [ ] Mobile layout pass on all Sprint 1 screens

### Carla: public screens and the paper

- [ ] L1 landing page, L2 sign-in and L3 create account (existing; layouts still need review)
- [ ] L4 External sign-up (the form exists but isn't connected)
- [ ] Desktop layout pass on all Sprint 1 screens
- [ ] Apply the panel's post-defense comments; update User Roles, Table 1 and Scope; redraw Figure E1 with the 6 missing fields
- [ ] Ask the adviser about ethics review for the student UAT, and settle the email service

**Note:** L1 can link official forms in Sprint 1 only if the files are loaded, because the upload screen (L22) is in Sprint 3.

**Gate 1 (Sunday):** schema, row-level security and app shell are ready. A PI can sign up and submit a protocol with required files, and the Secretariat can log it and see the completeness result. All 11 screens work at the three widths.

## Sprint 2: Routing, assignment, review (Nov 16 to 22)

**Goal:** A logged protocol can be classified, assigned, reviewed and tracked, with notifications going out.

**Requirements:** FR-03, FR-04, FR-06, FR-08, FR-11, FR-12, FR-15, FR-16, FR-17, FR-18, FR-19, FR-20, FR-28, NFR-03, NFR-07.

**Screens:** 15 (Chean 6, Ericka 6, Carla 3). Owners start on Monday against Alex's stubbed endpoints.

### Alex: backend

- [ ] Status changes written to `ProtocolStatusHistory`, including the compliance check stage and who performed it (FR-04, FR-11)
- [ ] Classification with four outcomes, where Exempt assigns a member (FR-19); the system offers no suggested result
- [ ] Assignment rules with a deadline of about two weeks, and reviewer workload data (FR-20)
- [ ] PI groups and Co-Investigator access (FR-06, FR-28)
- [ ] Notifications saved in the system and emailed within 5 minutes (FR-03, NFR-07)
- [ ] Audit log triggers on every state-changing action, including account, role and department changes (NFR-03)
- [ ] Multiple role changes saved as one operation
- [ ] Conflict of interest required before a review form is accepted (FR-15)
- [ ] Review forms, consultant opinion, modification request and response (FR-16, FR-17, FR-18, FR-04)
- [ ] Reviewers reach only their assigned protocols, and applicants can't see reviewer names (FR-08)

### Chean

- [ ] L10 respond to modification request, L15 Secretariat dashboard, L18 routing, L19 review timelines, L33 consultant opinion, L40 notifications
- [ ] Tablet layout pass on all Sprint 2 screens

### Ericka

- [ ] L24 Chairperson dashboard, L25 classify, L26 assign reviewers, L30 my reviews, L31 conflict of interest, L32 review form
- [ ] Mobile layout pass on all Sprint 2 screens

### Carla

- [ ] L12 my groups, L13 Co-Investigator assigned protocols, L14 Co-Investigator protocol files
- [ ] Desktop layout pass on all Sprint 2 screens
- [ ] Update the paper change log, and add the email service to Development Tools

**Open questions**

1. Table G3 has the Secretariat routing to reviewers, while FR-20 has the Chairperson assigning. Which applies?
2. Can the Secretariat issue modification requests? Table G1 says yes; FR-04 says reviewers or the Chairperson.

**If this sprint slips:** move L40 notifications and L19 review timelines to Sprint 3.

**Gate 2 (Sunday):** a Sprint 1 protocol can be classified, assigned, reviewed and given a modification request, with status history, notifications and audit entries recorded. All 15 screens work at the three widths.

## Sprint 3: Decision, post-approval, reports, admin (Nov 23 to 29)

**Goal:** Every functional requirement is built, and the feature freeze starts.

**Requirements:** FR-05, FR-13, FR-14, FR-21, FR-22, FR-23, FR-24, FR-25, FR-26, FR-30, NFR-03, NFR-09, NFR-11.

**Screens:** 15 (Alex 5, Ericka 5, Chean 3, Carla 2), plus the final layout sweep of all 41 screens.

### Alex: backend and admin screens

- [ ] Full Board votes, including Abstain, with quorum confirmed by the Chairperson and not calculated by the system (FR-22)
- [ ] Decision with the approved period and a generated decision letter file (FR-21)
- [ ] Compliance check routing after a modification response (FR-04)
- [ ] Scheduled jobs: reviewer deadline reminders, clearance reminder 6 to 8 weeks before expiry, notice on expiry, and overdue flags (FR-03, FR-12)
- [ ] Post-approval submissions backend for the seven forms, with the Early Termination and Final Report rules (FR-05)
- [ ] Protocol messages backend (FR-13)
- [ ] Official documents backend that keeps previous versions (FR-26)
- [ ] Retention: Active for 3 years from acceptance, then Inactive, then Archive, never deleted (FR-30)
- [ ] Audit log made append-only (NFR-03)
- [ ] Report views for administrative reports (FR-14) and performance (FR-23)
- [ ] Backup and restore script (NFR-09)
- [ ] L35 users and roles: add editing of name and contact number, and deactivation (mostly built)
- [ ] L36 External sign-ups, with approve and reject
- [ ] L37 settings (FR-25, NFR-11)
- [ ] L38 audit log, with filters and CSV export
- [ ] L39 system performance

### Chean

- [ ] L11 post-approval reports, L20 messages, L34 Full Board Member vote
- [ ] Tablet sweep of all 41 screens

### Ericka

- [ ] L22 official documents, L23 records and archive, L27 Full Board meeting, L28 issue decision, L29 review performance reports
- [ ] Mobile sweep of all 41 screens

### Carla

- [ ] L21 administrative reports, L41 my account, including the Public Account ID
- [ ] Desktop sweep of all 41 screens
- [ ] Update the change log, add the scheduler to Development Tools, and reconcile the paper with the built system

**Open questions**

1. Flowchart B1 shows "Deferred" and an appeal, but the manuscript lists four decisions. Are they in scope?
2. Please provide the letter templates (they appear to be FM-AAC-IRB-2036 to 2038; please confirm).
3. May a PDF library be added if one is needed for decision letters?
4. What final outcome does an Exempt protocol receive?
5. Who reviews each post-approval report type?
6. What exactly closes a protocol?
7. What does "application accepted" mean for the 3-year retention start?
8. How should the paused review clock in Figure L5 work?
9. Which settings must the System Administrator be able to change? Some password rules live in Supabase Auth, not a table.
10. Is the Supabase Free plan's lack of automatic backups acceptable if the backup script covers NFR-09 during evaluation?

**First to cut if time runs short:** scheduled jobs and report views.

**Gate 3 (Sunday):** feature freeze. One synthetic protocol runs from submission to decision, and every FR has a working screen and backend. No sample data remains on the dashboards. Only bug fixes after this point.

## Sprint 4: Test plan and cross-testing begin (Nov 30 to Dec 6)

**Goal:** Testing starts on the frozen build. Only bug fixes change the code.

- [ ] **Alex:** fix bugs from GitHub issues, each logged with the FR number and steps to reproduce
- [ ] **Carla:** test plan; test cases for FR-01 to FR-30 and NFR-01 to NFR-11; first rows of the traceability matrix
- [ ] **Ericka:** synthetic protocol data for every flag combination; Postman collection per role with allowed and blocked requests (NFR-01); start cross-testing Chean's and Alex's screens
- [ ] **Chean:** GitHub Actions on every pull request; start cross-testing Carla's and Ericka's screens
- [ ] **Carla and Chean:** ask the adviser about UAT ethics review, if not already answered

**Test cases must include:** completeness rules, role tabs, Secretariat attribution, both clearance notices, the reviewer deadline notice, External sign-up seen by the Admin, archiving, and Co-Investigator view-only access.

**Gate (Sunday):** test plan and cases exist for all FRs, the Postman collection covers every role, and cross-testing has covered at least half of the screens.

## Sprint 5: Cross-testing, fixes, performance (Dec 7 to 13)

**Goal:** Cross-testing finishes, and the objective tests run.

- [ ] **Alex:** fix bugs; run backup and restore with Chean (NFR-09)
- [ ] **Alex:** performance and safety fixes found earlier: main bundle size, accounts list paging, the `HydrateFallback` warning, leaked password protection, and the remaining Supabase security warnings
- [ ] **Alex:** decide whether icons keep loading from `api.iconify.design`, and confirm Edge Function code can be recovered from Supabase
- [ ] **Carla:** finish the traceability matrix; log test results; draw the stratified sample; draft the UAT invitation, consent form and briefing script
- [ ] **Ericka:** finish cross-testing, including Full Board Member, Independent Consultant and System Administrator screens; compatibility matrix (NFR-05); full Postman pass (NFR-01)
- [ ] **Chean:** 3 to 5 second response test (NFR-06), 5-minute notification test (NFR-07), and the uptime log (NFR-08)
- [ ] **All four:** triage open GitHub issues at stand-ups; no new features

**Gate (Sunday):** every screen has been tested by someone who didn't build it, and no blocking bugs are open.

## Sprint 6: Regression and release (Dec 14 to 20)

**Goal:** The evaluation build goes live on Hostinger.

- [ ] **Alex:** fix the remaining bugs; keep the Supabase project active, because the Free plan pauses after a week without activity
- [ ] **Chean:** regression run; uptime log; deploy to Hostinger with Supabase keys as environment variables
- [ ] **Ericka:** retest every fixed bug and rerun the Postman pass on the final build
- [ ] **Carla:** test accounts and task checklists per role (Tables G1 to G5); invite the 3 experts and 6 internal role holders; book rooms; confirm the January schedule; print consent forms and questionnaires

**Gate (Dec 20):** the build is live, no blocking bugs are open, and UAT logistics are ready.

## Holiday break, evaluation and final paper

**Holiday break (Dec 21 to Jan 3)**

- **Alex and Chean:** fix blocking bugs only, and keep the Supabase project active.
- **Carla:** set up the Results and Discussion tables.
- **All four:** run expert and internal sessions if those people are available.

**Evaluation (Jan 4 to 15)**

- **All four:** run UAT sessions, grouped by stratum where a lab is free, and finish any remaining expert or internal sessions.
- **Carla:** check and encode questionnaires daily, and track the response rate per stratum.
- **Chean:** watch uptime during sessions, and fix blocking issues with Alex.

**Final paper and defense prep (Jan 11 to 22, 2027)**

- **Alex:** update the design sections to the system as built: ERD, Data Dictionary and Development Tools.
- **Carla:** statistics, Results and Discussion, Conclusions and Recommendations, abstract, references and final formatting.
- **Chean:** write up performance, uptime and backup results.
- **Ericka:** write up functional, row-level security and compatibility results.
- **All four:** defense slides and one full rehearsal.

## If the defense date moves

Development finishes November 29 and the build is live December 20 in every case. Only evaluation and write-up move.

| If the defense lands | What changes |
|---|---|
| Late December | Student UAT can't run first. Present the technical tests, expert panel and 6 internal role holders, if the adviser accepts |
| Early January | Run UAT in one week with group sessions by stratum, and write results the same week |
| Late January | Plan as written |

## Risks

1. Sprint 1 needs the database design answers above by Monday, because the tables are due Tuesday.
2. Teammates can't build on the current code until it's pushed to GitHub.
3. The email service is due November 15 and the scheduler November 20.
4. Ethics review, if needed, takes about four weeks and must be submitted by November 15.
5. Sprint 2 is the heaviest week for screens, and Sprint 3 for the backend.
6. Carla's load is heavy: the paper, Product Owner proxy, 9 screens and the desktop pass on all 41 screens.
7. Three layout passes on the same screens can cause merge conflicts.

## Requirement coverage

| Requirement | Sprint | Requirement | Sprint | Requirement | Sprint |
|---|---|---|---|---|---|
| FR-01 | 1 | FR-11 | 2 | FR-21 | 3 |
| FR-02 | 1 | FR-12 | 2, 3 | FR-22 | 3 |
| FR-03 | 2, 3 | FR-13 | 3 | FR-23 | 3 |
| FR-04 | 2, 3 | FR-14 | 3 | FR-24 | 0, 3 |
| FR-05 | 3 | FR-15 | 2 | FR-25 | 3 |
| FR-06 | 2 | FR-16 | 2 | FR-26 | 3 |
| FR-07 | 1 | FR-17 | 2 | FR-27 | 1 |
| FR-08 | 2 | FR-18 | 2 | FR-28 | 2 |
| FR-09 | 1 | FR-19 | 2 | FR-29 | 0, 1 |
| FR-10 | 1 | FR-20 | 2 | FR-30 | 3 |

| Requirement | Built | Measured |
|---|---|---|
| NFR-01 Access control | 1 | 4, 5, 6 |
| NFR-02 Encryption and authentication | 1 | 4, 5 |
| NFR-03 Audit logging | 2, 3 | 4, 5 |
| NFR-04 Role-specific interfaces | 0 to 3 | 4, 5 |
| NFR-05 Browsers and devices | 1 to 3 | 5 |
| NFR-06 Response time | 1 to 3 | 5 |
| NFR-07 Notification delivery | 2 | 5 |
| NFR-08 Availability | 6 | 5, 6 |
| NFR-09 Integrity and backup | 3 | 5 |
| NFR-10 Modular design | 1 to 3 | 4, 5 |
| NFR-11 Configurable settings | 3 | 4, 5 |

## Out of scope (from the manuscript)

AI-assisted completeness checking, online payments, native mobile apps, predictive analytics, third-party system integration, IRB memoranda (SOP 11), honorarium records (SOP 1.1), site visits (SOP 8), internal audit and turnaround monitoring (SOP 10.1), and entering protocols submitted before deployment.
