# HAU-IRB Sprint Roadmap

The shared reference for building the HAU-IRB ethics review system. It combines the official Capstone Plan (HAU-IRB Methodology Sprint Plan and Task Distribution, both revised November 6, 2026) with our earlier roadmap. It is checked against the capstone manuscript, the Figma Capstone UI file, and the HAU-IRB SOP Manual (MN-AAC-IRB-2001, Version 6, effective November 1, 2026). The full protocol lifecycle is in `docs/IRB_PROCESS.md`.

**Last updated:** November 12, 2026 (Sprint 1 Phases 4 and 5 done)
**Current sprint:** Sprint 1 (November 9 to 15). Alex's backend (Phases 1 to 5) is done, and the Gate 1 screens (L04 to L09, L16, L17) were built by Claude so the flow can be tested in the app. Remaining Sprint 1 work: the three layout passes, theme tokens, NAV01, and matching the screens to Figma.
**Current member:** Alex

## Questions waiting for you

Check this list first. Answered questions are removed.

### Before Sprint 2

1. Please send FM-AAC-IRB-2048 (Preliminary Assessment for Exemption) and 2030 (Primary Reviewer Appointment) before November 16. 2028, 2029, 2020 and 2026 were found in your Downloads folder. Is the November 2025 edition of 2028 and 2029 the current one?
2. **Adding Co-Investigators:** how does a PI add someone to a protocol group? Recommended: by the email or Public Account ID of an existing HAU-IRB account. Can External accounts be added as Co-Investigators?
3. **Removing Co-Investigators:** when someone is removed from every protocol group, should they lose the Co-Investigator role (keeping PI)? Recommended: yes, so they don't see an empty dashboard.
4. **Member types:** SOP 4.1 and 4.2 need at least one scientist and one non-scientist primary reviewer, and quorum needs a non-affiliated and a non-scientist member. Should accounts record each member's type (scientist, non-scientist, non-affiliated, alternate, Member-Secretary)?

### For the team (Carla can bring IRB questions to the Chairperson)

5. The plan says a sample of 305 across 10 strata, but the manuscript's Table 12 says 323 across 12 strata, plus 6 internal users for 329. Which is correct?
6. The Task Distribution interprets results with Tables 13 and 14, but the manuscript's scales are Tables 14 and 15. Please align them.
7. The paper needs these changes: External approval now happens inside the system, and the Public Account ID, department list and new tables and fields are added, and Co-Investigators can edit and upload but not submit (the paper says view only). Carla's change log should record them.
8. Figma L36 and L04 still say External approval is "handled outside the system". Should the Figma file be updated to the new approval flow?
9. The plan's GitHub Actions task includes a "test suite", but you chose Postman and no test runner is installed. Should the Action run only the type check and ESLint?
10. The scheduler must be chosen by November 20. Which will the team use? (Email uses Brevo.)
11. Does the student UAT need ethics review? If it does, it must be submitted by November 15.
12. Which results does the adviser require at the defense? The defense date isn't announced yet.
13. **Archived protocol code (Dr. Noriel):** SOP 7.3 adds the year a protocol became inactive to its code, but the SOP's example has a typo. What is the exact format? A likely one is `2026-001-2029`.

Later questions are listed under their sprints.

## TASK YOU NEED TO ACCOMPLISH ON YOUR END

These are done by you, because they involve your accounts, passwords or keys. Tick them off here when done.

- [ ] **Brevo:** create a Brevo account and verify your sender email in Brevo. In the Supabase dashboard, open Edge Functions, then Secrets, and add `BREVO_API_KEY` (the key) and `BREVO_SENDER_EMAIL` (your verified sender). Optional: `BREVO_SENDER_NAME` (defaults to "HAU Institutional Review Board") and `SITE_URL` (the site address, used for the status page link in emails). Until then, every email function runs but reports `emailSent: false`.
- [ ] **Turn on the email code for Create account (later, after Brevo):** in Supabase Authentication, set Brevo as the custom SMTP server, turn on "Confirm email", and add `{{ .Token }}` to the "Confirm signup" email template. The code step on Create account then appears by itself.
- [ ] **Turn on the email code for External sign-up (later, after Brevo):** tell Claude, or set `external_email_code` to `on` in the `system_settings` table. The External sign-up page (L04) then needs its code step, which Carla adds when she connects L04.
- [x] **Leaked password protection:** not available. Supabase offers it only on the Pro plan, so it stays off on the Free plan. The 12-character minimum still applies.
- [ ] **Test accounts:** your 6 accounts (HAU-2026-000005 to 000010) have their roles. There is no PI or Co-Investigator test account; create a PI through Create account with an `@hau.edu.ph` or `@student.hau.edu.ph` address you control. The Supabase dashboard's Add user now works only for HAU addresses; create other accounts from the System Administrator's User accounts page.
- [ ] **Send the files** listed in "Files and information still needed" below, starting with FM-AAC-IRB-2013.
- [ ] **Commit and push** each finished phase; Claude suggests the commit message.

## Files and information still needed

| Needed | For | Sprint |
|---|---|---|
| FM-AAC-IRB-2013 Registration and Application Form | Protocol application fields beyond the data dictionary | 1 |
| Official FM-AAC-IRB-2031 Acknowledgment Letter | Replaces the draft in `docs/templates/` | 1 |
| Your Brevo sender email (the key goes straight into Supabase secrets) | Sending emails | 1 |
| Which test account email belongs to which role, after you create them | Phase 2 test accounts | 1 |
| FM-AAC-IRB-2012 Review Checklist | Matching the completeness rules to the official checklist | 1 |
| HAU-IRB logo or letterhead image, and the IRB's contact email | Emails and letters | 1 |
| FM-AAC-IRB-2048 Preliminary Assessment for Exemption | Exempt classification | 2 |
| FM-AAC-IRB-2030 Primary Reviewer Appointment | Reviewer notices | 2 |
| FM-AAC-IRB-2035 Minutes, and an Exemption Report sample | Full Board meetings | 3 |
| FM-AAC-IRB-2036, 2037, 2038 and 2039 decision letters | Decision letters | 3 |
| FM-AAC-IRB-2014, 2016, 2018, 2019, 2022, 2024 and 2027 | Post-approval reports and closure | 3 |
| Archived protocol code format (question 13) | Archiving | 3 |
| List of settings the System Administrator may change | L37 settings | 3 |
| Defense date and required results | Evaluation | 6 |

## How we work

1. Claude follows **Alex's tasks** first in each sprint.
2. You start a sprint by saying so. Nothing from a later sprint gets built early.
3. Claude inspects the existing code, database and Figma screens, then asks about anything unclear instead of assuming.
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

| Member | Track | Screens |
|---|---|---|
| Alex | Backend (Supabase) | 5 System Administrator screens |
| Carla | Thesis paper; Product Owner proxy; test plan and evaluation; desktop layout pass (1440) | 9 public, Co-Investigator and shared screens |
| Chean | App shell; Scrum Master in Sprints 1, 3 and 5; CI, hosting and performance tests; tablet layout pass (1024) | 14 screens |
| Ericka | Shared components; Scrum Master in Sprints 2, 4 and 6; test data, access and browser tests; mobile layout pass (440) | 13 screens |

**Ceremonies:** planning on Monday; stand-ups on Monday, Wednesday and Friday; demo and retrospective on Sunday.

**Typical week:** Monday, backend and dependent screens begin. Tuesday to Wednesday, function and flow are built. Thursday, screens are merged and layout passes begin. Friday to Saturday, layouts and integration fixes finish. Sunday, demo and gate check.

**Working agreements (from the Task Distribution):**

- One branch per FR or module, such as `fr-10-completeness`, merged into `main` only through a pull request reviewed by one other member.
- One small pull request per screen per breakpoint, such as `l5-tablet`, merged in order: desktop, tablet, mobile.
- Alex regenerates the TypeScript types after every migration. Nobody hand-writes table types.
- Synthetic or sample protocols only, never real protocol files.
- One working copy of the manuscript; changes go through Carla.

## Screen list

Screen numbers follow the Figma Capstone UI file, which has desktop, tablet and mobile pages. They differ from the manuscript's Figures L1 to L23.

| Screens | Figma names | Owner | Sprint |
|---|---|---|---|
| L01 to L04 | Landing and requirements, sign in, create account, External sign-up | Carla | 1 |
| L05 to L09 | PI: my protocols, submission details, required files, submission received, protocol status | Chean | 1 |
| L10 | PI: respond to modifications | Chean | 2 |
| L11 | PI: post-approval reports | Chean | 3 |
| L12 | PI: my groups | Carla | 2 |
| L13 to L14 | Co-Investigator: assigned protocols, protocol files (edit, no submit) | Carla | 2 |
| L15 | Secretariat dashboard | Chean | 2 |
| L16 to L17 | Secretariat: receive and log, verify completeness | Ericka | 1 |
| L18 to L19 | Secretariat: workflow routing, review timelines | Chean | 2 |
| L20 | Secretariat: messages | Chean | 3 |
| L21 | Secretariat: administrative reports | Carla | 3 |
| L22 to L23 | Secretariat: official documents, records and archive | Ericka | 3 |
| L24 to L26 | Chairperson: dashboard, classify review type, assign reviewers | Ericka | 2 |
| L27 to L29 | Chairperson: Full Board meeting, issue decision, review performance reports | Ericka | 3 |
| L30 to L32 | Reviewer: my reviews, declare conflict of interest, review form | Ericka | 2 |
| L33 | Independent Consultant: consultation request | Chean | 2 |
| L34 | Full Board Member: comments and vote | Chean | 3 |
| L35 to L39 | System Administrator: users and roles, External sign-ups, settings, audit log, performance | Alex | 3 |
| L40 | Shared: notifications | Chean | 2 |
| L41 | Shared: my account | Carla | 3 |
| NAV01 | Menu open on tablet and mobile (part of the shell) | Chean | 1 |

## Definition of Done

For development sprints, a task is done only when all of these are true:

- It works in the running app for the intended role, at 1440, 1024 and 440 px where it has a screen.
- Row-level security is in place, with one allowed and one blocked user checked.
- State changes write an audit entry.
- The paper change log is updated.
- ESLint and the production build pass.
- Source code contains no comments.
- Database changes are non-destructive, approved first, and saved as migrations.
- The UI matches the existing maroon and gold design and the Figma screens.
- No dependency was added or upgraded without approval.

Test cases and cross-testing belong to Sprints 4 to 6. There, screens are tested by someone who didn't build them, using Carla's test cases.

## Decisions already made

| Decision | Result |
|---|---|
| Sprint plan | The official Capstone Plan sets the sprints and dates. Earlier roadmap items were merged into it |
| Sprint length | One week, Monday to Sunday |
| Supabase region | Stay in Singapore |
| Browser tab title | HAU Institutional Review Board |
| Existing code | Chean and Carla reuse the role tabs, route guards, Supabase client, landing page, sign in and sign up |
| Test accounts | You set their passwords, and passwords stay out of the repository |
| Audit log | The audit table and triggers for Sprint 1 actions are built in Sprint 1 |
| Database conventions | New tables follow the live database: UUID keys, `role_key`, snake_case names. The data dictionary is a basis, not copied exactly |
| Screening conditions | One enum of five conditions: human participants, minors, personal data, incentives and vulnerable population. Each protocol stores yes or no for each, and the required-files rules use them |
| Vulnerable populations | Don't change the required files; used for classification and reviewer assignment only |
| Basic documents | The landing page's 8 basic documents |
| Required files | A PI can't submit until every required initial file is present. The IRB checks the content |
| AI completeness check | Not built. The Secretariat checks completeness by hand, helped by the rule-based required-files list |
| Version and date | Read from each file by a Supabase Edge Function, which may use PDF and DOCX parsing packages. No backend code lives in this repository. When a file has no readable footer, such as a scanned PDF, the PI types the version and date, and the Secretariat sees that they were typed |
| Payment | Not processed or verified in the system. Only External PIs upload proof of payment or a waiver; HAU accounts skip that document completely |
| Handled by | A field records which Secretariat member handles each submission |
| Return for Clarification and Exempt designee | New fields store them |
| Assessment and review form answers | Stored with the form code and version they were answered on, so form changes don't break old answers |
| Full Board meetings | A meetings table is added |
| Messages | A protocol messages table is added, indexed for fast loading by protocol and date |
| Audit acting role | The audit log stores the role used for each action, indexed for filtering |
| External applications | The applicant sets a password on the External sign-up (L04). The Chairperson is notified and pointed to the System Administrator, who checks the MOA and Control Number, then creates the account with the application's email, choosing either the applicant's password or a new one. No forced password change. An approval email goes to the application's email, and it includes the new password when the admin set one |
| External applicant password | Stored only as a secure hash in Supabase, never readable, and used only if the System Administrator chooses it |
| Rejected External applications | No account is created. The application is kept for reference. The System Administrator writes a rejection message on the dashboard, and Send emails it to the applicant. Reapplying updates the same application: details, MOA, uploads and Control Number. Old MOA files and uploads stay as history |
| Process reference | `docs/IRB_PROCESS.md` describes the main protocol lifecycle. Decisions in this table win where they differ |
| Security | Row-level security on every table and storage bucket, every time Supabase changes. Dashboards need a signed-in account, and each account sees only the dashboards and data of the roles assigned to it, enforced in Supabase and not only by route guards |
| Email provider | Brevo, sent by a Supabase Edge Function. The API key is a Supabase secret |
| External status-check code | One code per application, emailed after sign-up and entered with the sign-up email. "Email my code again" resends the same code; the code never changes |
| External status page | Statuses: Submitted, In review (set when the System Administrator clicks "Mark as in review"), Accepted, and Rejected. Accepted says the applicant can now sign in with their email and password. Rejected shows the admin's typed message. The applicant can edit and resend the application from this page only while it is Submitted or Rejected, never while it is In review or Accepted, enforced in Supabase |
| Duplicate External sign-up | Once an email has an application, External sign-up with that email is blocked while it is Submitted, In review or Accepted, and points to the status page. A Rejected applicant may sign up again, which updates the same application |
| External application history | Every attempt is kept as a snapshot. The System Administrator sees all previous attempts of an applicant |
| Status page design | Not in Figma. Alex builds it in Sprint 1 as L04b; it is adjusted later when the Figma design exists |
| IRB decisions | Approval, minor modifications, major modifications and disapproval. No "Deferred" |
| Appeals | In scope (SOP 9.2): a disapproved protocol can be appealed, goes on the next meeting's agenda, and the Board decides by consensus |
| Retention | SOP 7.3: a protocol becomes Inactive when closed, terminated or abandoned, gets the inactive year added to its code (question 13), and is kept 3 years. Never deleted |
| External institution | Free text |
| Admin-created External accounts | Start `active` |
| Registered self-signups | Create account (L03) accepts only `@hau.edu.ph` and `@student.hau.edu.ph` addresses, enforced in Supabase. Everyone else uses External sign-up. HAU accounts stay automatically active as Principal Investigators |
| Department changes | Only the System Administrator can change a department |
| Co-Investigators | Help fill in forms and upload documents; only the PI submits. Every new account starts as a PI. A user gets the Co-Investigator role when another PI adds them to a protocol group, keeps the PI role, and sees both dashboards. The role is per protocol: a user can lead one protocol and be a Co-Investigator on another |
| Who sees protocols | PI and External: their own. Co-Investigator: protocols whose group they are in. Secretariat and Chairperson: all. IRB Reviewer and Independent Consultant: only assigned protocols, and only their own review forms until the Chairperson consolidates. Full Board Member: Full Board protocols on a meeting they are part of, and their own comments and votes. System Administrator: accounts, roles, External applications, settings and the audit log, not protocol files. Audit log: read by the System Administrator only, never edited or deleted |
| Application form fields | The data dictionary fields for now (title, research objectives, methodology summary, target participants, sampling method, sample size, funding source and the 5 screening conditions). More are added when FM-2013 arrives |
| Code year | The year the protocol was submitted. Numbers follow the logging order within that year, so a protocol submitted December 30, 2026 and logged January 3, 2027 gets a `2026-` code |
| Database (Phase 1) | 22 new tables built from the data dictionary. Documents are split into a document and its numbered versions, so old versions are never lost. Consultant opinions are stored as reviews by an Independent Consultant assignment. An appeal's result is recorded as a new decision. Nothing is deleted: protocol records use `on delete restrict` |
| Access helpers | Role checks used by row-level security live in a `private` schema that the API doesn't expose |
| Writes | Pages can only create and edit their own draft protocols and screening answers, and mark their notifications read. Every other change goes through Supabase functions added in later phases |
| Registered sign-up email code | Create account (L03) ends with a step where the user types a code emailed to their HAU address. It uses Supabase Auth's own email confirmation code, sent through Brevo once Brevo is set up. It is built now but stays off (Supabase "Confirm email" off) until you turn it on, so no emails go out during testing |
| Test emails | No emails are sent to test accounts yet |
| Submission and intake (Phase 3) | Supabase functions: `get_protocol_requirements` (required and present files), `add_document_version` (saves an uploaded file as a new numbered version; proof of payment may be PDF, JPG or PNG, other documents PDF or DOCX), `submit_protocol` (PI only; needs a title, all 5 screening answers and every required file), `review_completeness` (Secretariat only; complete assigns the code, logbook entry and For classification; incomplete needs a reason and returns it to the PI). Research instruments, CVs and other documents can have several files; every other type keeps one file with numbered versions |
| Version and date reading | Edge Function `read-document-version` reads the PDF text or DOCX header and footer, using the caller's own access, and returns the version and date it finds. When it finds none, the PI types them and the version is saved as typed |
| External sign-up backend (Phase 4) | Edge Function `external-application` (no sign-in): `submit` (blocks HAU emails, existing accounts and open applications; a rejected email reapplies on the same application with the same status code), `status`, `update` (only while Submitted or Rejected), `resend-code` and `send-verification`. Passwords are stored as bcrypt hashes. Chairpersons get an in-app notice for each sign-up. Every attempt is kept in `external_application_attempts` |
| External review (Phase 4) | Edge Function `review-external-application` (System Administrator only): `mark-in-review`, then `reject` (message required) or `accept` (uses the applicant's password, or `newPassword`). Accept and reject both need In review first, so the applicant can't edit during a decision. Accepting creates the account with only the External role, the institution, Control Number and MOA |
| Create account domain | The Create account page accepts only `@hau.edu.ph` and `@student.hau.edu.ph`. In the database, any other self-sign-up becomes a pending account with no roles, so it can't open a dashboard. Accounts created or approved by the System Administrator get their roles and are made active by the admin functions. (Fixed November 12: the first version blocked admin-created accounts, because Supabase saves the admin marker after the account row is created) |
| Email code (built, off) | Create account uses Supabase's own confirmation code; External sign-up uses `external_email_verifications` (6 digits, 10 minutes, 5 tries, 60 seconds between codes), switched by `system_settings.external_email_code` |
| Staff account access | The Secretariat and Chairperson can read account names and details, needed for intake. Other roles still see only their own account |
| Status page (L04b, Phase 5) | `/signup/status`, linked from the landing page header and the sign-in page. Layout matches L04 until a Figma design exists |
| Storage (Phase 2) | Four private buckets: `protocol-files` (folder per protocol; PI and Co-Investigators upload only while the protocol is editable; viewers of the protocol can read), `moa-scans` (System Administrator reads; uploads go through a Supabase Edge Function in Phase 4), `board-documents` (anyone reads the current official forms), `decision-letters` (protocol members and staff read). Files can't be renamed or deleted from the app |
| Upload limits | 10 MB per file. Protocol documents: PDF and DOCX. MOA scans and proof of payment: PDF, JPG and PNG. The Free plan has 1 GB of storage in total |
| Consent documents | Separate required uploads: ICF in English, ICF in the local language (human participants), Assent form and Parental consent form (minors) |
| Intake step | One Secretariat action confirms completeness, assigns the `YYYY-NNN` code, writes the logbook entry with that member as receiver, starts the review clock and moves the protocol to For classification. Returning it as incomplete needs a reason |
| Project folder | Moved to `D:\Project-Manabat\hau-irb` on November 12. The old `C:\Project-Manabat\hau-irb` copy is no longer used |
| Protocol statuses | The database stores the detailed lifecycle statuses: `draft`, `submitted`, `returned_incomplete`, `for_classification` (complete, coded and logged), `returned_for_clarification`, `under_review` (with the review type: Exempt, Expedited or Full Board), `exempt`, `for_modification`, `resubmitted`, `approved` (Active), `disapproved`, `under_appeal`, `closed` and `archived` (Inactive). Every change goes to the status history |
| L09 stages | L09 shows the PI Figma's 7 stages, grouped from the statuses: Submitted (`submitted`, `returned_incomplete`), Completeness confirmed (`for_classification`), Classified (`returned_for_clarification`, review type set), Under review (`under_review`), Decision (`exempt`, `for_modification`, `disapproved`, `under_appeal`), Compliance check (`resubmitted`), Approval (`approved`, `closed`, `archived`). `draft` shows before the stages |
| Protocol code timing | Assigned when the Secretariat logs the submission, which SOP 2 places right after the completeness check |
| Protocol code format | SOP 2 format `YYYY-NNN`, such as `2027-001`: the year submitted and a 3-digit number in order received, restarting each year. Figma's name part is not used |
| Acknowledgment Letter | FM-AAC-IRB-2031 is emailed through Brevo when the Secretariat confirms completeness and logs the protocol. The draft in `docs/templates/FM-AAC-IRB-2031-draft.md` is used until the IRB provides the official template |
| Logbook entry | SOP 2 fields: code, title, proponent, submission date and receiving Secretariat member. Resubmissions add the resubmission date and receiver |
| Reviewer assignment | The Chairperson assigns reviewers; the Secretariat notifies them and sends the documents (SOP 4.1 and 4.2) |
| Backend logic | Lives in Supabase: row-level security, database functions, triggers and Edge Functions |
| API layer | No custom API. Pages use the generated API through `supabase.from()` and `supabase.rpc()` |
| `src/features/` | Shared hooks, components and types only, with folders created only when a sprint needs them |
| System Administrator | The Chairperson holds this role and the IRB Chairperson role, as separate tabs |
| External users | Follow the PI workflow through the External role, with no separate PI role |
| Completeness rules | Rule-based only |
| Classification and decisions | Always made by authorized people. The system never suggests a result |
| Linting | Keep ESLint |
| Typecheck script | Not added. `npm run build` already runs the TypeScript check |
| UI | Mainly Tailwind classes, with shadcn/ui where it saves work, such as dialogs and toasts |
| Unused packages | Kept for now: `@base-ui/react`, `class-variance-authority`, `lucide-react` |
| Testing | Postman, with Claude providing the steps |
| Product name | HAU-IRB |
| Migrations | Kept in `supabase/migrations/`, never deleted or edited after they are applied. They are the only copy of the backend in the repository: they rebuild the database on a new Supabase project (deployment, a restored or replaced Free-plan project, or a teammate's copy), let teammates review backend changes on GitHub, and match the version list Supabase keeps. Later files may replace functions or policies from earlier ones; that is expected, because they run in order. Checked November 12: all 11 files match the live database exactly |
| Edge Function code | Deployed in Supabase and not kept in this repository |
| Public Account ID | Format `HAU-2026-000123`, created by a database trigger for every account. It can't be changed, and numbers may skip |
| Departments | A database enum: the 9 schools plus `Graduate School` and `Other` |
| External departments | External accounts have no department, enforced in the database |
| Minimum roles | Every account keeps at least 1 role, enforced in the database |
| Account Page | The System Administrator can view account details and edit the department there. Roles are edited on the accounts list |

## Manuscript and Figma check

All 30 functional requirements appear in the Capstone Plan, and its roles, UAT tasks, expert count and retention rules match the manuscript. These differences need attention:

| Finding | Capstone Plan or Figma | Manuscript | Status |
|---|---|---|---|
| Sample size | 305 across 10 strata | 323 across 12 strata, 329 end users (Tables 12 and 13) | Question 5 |
| Interpretation tables | Tables 13 and 14 | Tables 14 and 15 | Question 6 |
| Screen numbers | L01 to L41 in Figma | Figures L1 to L23, numbered differently | Figma numbering used |
| Reminder requirement | Lists reminders under FR-12 and FR-13 | FR-13 is stakeholder communication. Reminders are FR-03 and NFR-07 | Corrected in this file |
| Protocol code timing | At logging (plan, Figma L16) | FR-09 at logging, but Figure L5 at completeness confirmation | At logging, as decided |
| Protocol code format | `2026-131-ARVILLANUEVA-Handwashing` | Figure L9 shows `2026-045` as sample data; SOP 2 shows `2027-001` | SOP 2 format, as decided |
| External approval | Figma L04 and L36 say handled outside the system | Handled outside the system | Your new flow applied; questions 7 and 8 |
| Proof of payment | Required basic document in Figma L07 | SOP 2 requires it for internal and external applicants | External PIs only, as decided |
| Registered email | Figma L03 | Manuscript accepts any registered email for HAU users | `@hau.edu.ph` only, as decided |
| Required-file rules | Four flags | Four flags, but Figures L3 and L9 also use human participants | Fifth condition added |
| Audit timing | Triggers scheduled for Sprint 2 | FR-02 requires an audit entry on submission | Built in Sprint 1 |
| Database design | Match the data dictionary | Live database already differs | Live database conventions kept |
| Non-functional requirements | NFR-04, NFR-10 and NFR-11 have no build task | All are required | Assigned below |
| Official forms on the landing page | FR-01 in Sprint 1, uploads (FR-26) in Sprint 3 | FR-01 needs downloadable documents | Sprint 1 note |
| Test suite | GitHub Actions runs a test suite | Names GitHub Actions and Postman | Question 9 |

## SOP manual check

The SOP manual's flow chart (page xi) is an image and couldn't be read as text. These SOP rules shape the build:

| SOP | Rule | Where it applies |
|---|---|---|
| General rules | Review timelines count calendar weeks from confirmed completeness, pause while waiting for the PI, and end when the decision is sent | Sprint 2, L19 |
| SOP 2 | Only complete submissions are accepted; incomplete ones go back to the PI. External researchers need an MOU or MOA with HAU | Sprint 1 |
| SOP 2 | Code, then logbook entry, then the Chairperson sets the review type | Sprints 1 and 2 |
| SOP 3.1 to 3.7 | Seven post-approval report types, each logged, given a primary reviewer and reviewed Expedited or Full Board | Sprint 3 |
| SOP 4.1 to 4.3 | Expedited, Full Board and Exempt rules (details under Sprint 2) | Sprint 2 |
| SOP 5 and 6 | Monthly meeting on the last Friday; agenda from submissions received in the 3 weeks before; notice 2 weeks before; minutes drafted within 2 working days | Sprint 3, L27 |
| SOP 7.2 | Database fields: code, title, researcher, submission date, review type, review date, reviewers, decision, meeting date, approval date and progress report schedule | Sprints 1 to 3 |
| SOP 7.3 | Inactive files kept 3 years | Sprint 3 |
| SOP 7.4 | Access to confidential files is approved by the Chairperson and logged | Audit log |

## Sprint 0: Setup (done)

- [x] Packages and tech stack
- [x] Supabase client, sign in, registered-email sign up and password reset
- [x] Dashboard routing, role tabs and role navigation (FR-29)
- [x] `users`, `roles` and `user_roles` tables with row-level security
- [x] `admin-create-user` Edge Function
- [x] Account filters, search, Account Page, department editing and the one-role minimum (part of FR-24)
- [x] Public Account ID and department enum
- [x] Faster sign in and the shadcn loading modal
- [x] Migrations and README
- [x] UI designed in Figma for desktop, tablet and mobile

**Plan correction:** the plan assumes Sprint 0 covered the full schema. Only 3 of the 20 tables exist, so the rest are in Sprint 1.

## Sprint 1: Foundation, submission, intake (Nov 9 to 15)

**Goal:** A Principal Investigator can sign up and submit a protocol, and the Secretariat can log it and check completeness.

**Requirements:** FR-29, FR-01, FR-02, FR-07, FR-09, FR-10, FR-27, NFR-01, NFR-02, and the start of NFR-03 and NFR-10.

**Screens:** 11 (Chean 5, Carla 4, Ericka 2), plus the new L04b status page (Alex)

### Alex: backend

- [x] Finish the remaining tables as migrations, using the data dictionary as a basis, plus the decided additions: screening enum, handled by, Return for Clarification, Exempt designee, form answers, meetings, messages, audit acting role, External applications and institution
- [x] Replace the hand-written database types with generated types, with comments removed, and share them
- [x] Row-level security on every table (buckets in Phase 2), with each role seeing only its own dashboards and data: Secretariat sees all protocols; Co-Investigators can edit but not submit group protocols; reviewers can't see each other's comments before consolidation
- [x] Only the System Administrator can change a department (remove users' own access)
- [x] Auth with the registered email
- [x] Storage buckets and policies for protocol files, MOA scans, board documents and decision letters
- [x] Seed one test account per role: you created HAU-2026-000005 to 000010 with their roles; you chose not to add System Administrator to the Chairperson test account
- [x] Required-files rules from the screening conditions, blocking submission until every required initial file is present (FR-02)
- [x] Completeness record: Secretariat confirms or overrides the result with a justification, and the handling member is recorded (FR-10)
- [x] Edge Function that reads the version and date from each uploaded PDF or DOCX file, with the PI typing them when the footer can't be read (FR-07)
- [x] Document versioning that keeps superseded versions (FR-07)
- [ ] Add the FM-2013 application fields to protocols once the form is received
- [x] Protocol code generator in the SOP 2 format `YYYY-NNN` using the submission year, assigned at logging, with the SOP 2 logbook fields (FR-09)
- [x] Acknowledgment Letter (FM-2031) emailed when completeness is confirmed, from the draft template: Edge Function `send-acknowledgment-letter`, called by the Secretariat screen after `review_completeness`
- [x] Proof-of-payment document required only for External PIs
- [x] Create account accepts only `@hau.edu.ph` and `@student.hau.edu.ph`, enforced in Supabase, with the email code step built but off
- [x] External application with password (stored as a hash), Control Number and MOA scan; Chairperson notified; no account until the System Administrator creates one with the applicant's password or a new one; a rejected application is kept and updated if the same email reapplies, with every attempt kept for the System Administrator; sign-up with the same email is blocked unless the application was rejected (FR-27)
- [x] Brevo email sending in the Edge Functions for the status-check code, approval email, rejection message and Acknowledgment Letter; inactive until you add the Brevo secrets
- [x] Postman test steps for the whole Sprint 1 flow in `docs/POSTMAN_SPRINT1.md`
- [x] "Mark as in review" action for External applications, System Administrator only
- [x] Status-check code (never changes, can be emailed again), status lookup and applicant edits for External applications, in Supabase
- [x] L04b External sign-up status page, linked from the landing and sign-in pages
- [x] Audit table and audit triggers for Sprint 1 actions (NFR-03): protocol created, document uploaded, submitted, returned as incomplete, completeness confirmed and logged, role assigned or removed, department changed

### Chean: shell and Principal Investigator screens

- [ ] Theme tokens from the Figma style guide
- [x] App shell, role tabs (FR-29), route guards and typed Supabase client (reuse what exists)
- [ ] NAV01 menu and notification panel
- [x] L05 my protocols, L06 and L07 submission steps, L08 submission received, L09 protocol status (built by Claude on November 12 so Gate 1 can be tested; working screens in the current theme, desktop first, to be matched to Figma)
- [ ] Tablet layout pass on all Sprint 1 screens

### Ericka: shared components and Secretariat intake

- [x] Shared components (November 12, to be tested in the app): `src/components/ResponsiveTable.tsx` (table that becomes stacked record cards below 768 px), `src/components/FormStates.tsx` (notices, loading, empty, field error, required mark), `src/components/ConfirmDialog.tsx` (used before Submit protocol and the completeness decision), `src/features/protocols/FileUploader.tsx` (upload with progress bar, type and size checks, version and date), completeness panel with required, present and missing counts, status badge and a timeline that stacks on mobile. Co-Investigator mode: Co-Investigators can edit and upload, and only the PI sees Submit
- [x] L16 receive and log, L17 verify completeness (built by Claude on November 12; to be matched to Figma)
- [ ] Mobile layout pass on all Sprint 1 screens: page content done for L01 to L09, L04b, L16 and L17. Dashboard screens can only be checked at 440 px once Chean's NAV01 shell replaces the fixed sidebar and the `min-w-[900px]` in `DashboardLayout`. Still to do: compare with the Figma mobile frames

### Carla: public screens and the paper

- [ ] L01 landing page, L02 sign-in and L03 create account (reuse what exists; layouts still need review)
- [x] L04 External sign-up: connect the form to the `external-application` Edge Function (`action=submit`, form-data), show the status code when `emailSent` is false, and add the email-code step for when it is turned on; follow L04b's code
- [ ] Desktop layout pass on all Sprint 1 screens
- [ ] Apply the panel's post-defense comments; update User Roles, Table 1 and Scope; redraw Figure E1 with the 6 missing fields; re-export the 41 Appendix L figures from Figma
- [ ] Ask the adviser about ethics review for the student UAT

**Notes:**

- L01 can link official forms in Sprint 1 only if the files are loaded, because the upload screen (L22) is in Sprint 3.
- External accounts are created from the existing User accounts page until L36 is built in Sprint 3.

**Gate 1 (Sunday):** schema, row-level security and app shell are ready. A PI can sign up and submit a protocol with required files, and the Secretariat can log it and see the completeness result. All 11 screens work at the three widths.

**Gate 1 status (November 12):** ready for you to test in the app. Backend and the 11 screens work at desktop width:

1. Sign up at `/signup/registered-email` with an `@hau.edu.ph` or `@student.hau.edu.ph` address (Supabase auto-confirms, so no email code is asked yet).
2. As the PI: New protocol, fill in the details and the 5 screening questions, upload every required file, then Submit. My protocols and the status page show the progress.
3. As the Secretariat (HAU-2026-000006): Applications lists the submission; Verify completeness opens it, shows the files and versions, and confirms it (code, logbook entry, Acknowledgment Letter) or returns it with a reason.

Still open for Sprint 1:

- Chean: theme tokens from the Figma style guide, NAV01 menu and notification panel, and the 1024 tablet pass
- Ericka: check the 440 mobile pass in the browser (dashboard screens after NAV01) and match it to the Figma mobile frames
- Carla: the 1440 desktop pass and the paper tasks
- Everyone: match the screens Claude built to the Figma designs
- You: the FM-2013 form (adds application fields) and the Brevo set-up

## Sprint 2: Routing, assignment, review (Nov 16 to 22)

**Goal:** A logged protocol can be classified, assigned, reviewed and tracked, with notifications going out.

**Requirements:** FR-03, FR-04, FR-06, FR-08, FR-11, FR-12, FR-15, FR-16, FR-17, FR-18, FR-19, FR-20, FR-28, NFR-03, NFR-07.

**Screens:** 15 (Chean 6, Ericka 6, Carla 3). Owners start on Monday against Alex's stubbed endpoints.

### Alex: backend

- [ ] Status changes written to the status history, including the compliance check stage and who performed it (FR-04, FR-11)
- [ ] Classification with four outcomes, including Return for Clarification, where Exempt assigns a member (FR-19); the system offers no suggested result
- [ ] Assignment rules: a scientist and a non-scientist for Expedited, at least two primary reviewers for Full Board, and a deadline of about two weeks, with reviewer workload data (FR-20)
- [ ] PI groups and Co-Investigator access (FR-06, FR-28)
- [ ] Notifications saved in the system and emailed within 5 minutes (FR-03, NFR-07)
- [ ] Audit triggers on every remaining state-changing action, including account, role and department changes (NFR-03)
- [ ] Multiple role changes saved as one operation
- [ ] Conflict of interest required before a review form is accepted (FR-15)
- [ ] Review forms, consultant opinion, modification request and response (FR-16, FR-17, FR-18, FR-04)
- [ ] Reviewers reach only their assigned protocols, and applicants can't see reviewer names (FR-08)

### Chean

- [ ] L10 respond to modifications, L15 Secretariat dashboard, L18 workflow routing, L19 review timelines, L33 consultation request, L40 notifications
- [ ] Tablet layout pass on all Sprint 2 screens

### Ericka

- [ ] L24 Chairperson dashboard, L25 classify review type, L26 assign reviewers, L30 my reviews, L31 conflict of interest, L32 review form
- [ ] Mobile layout pass on all Sprint 2 screens

### Carla

- [ ] L12 my groups, L13 Co-Investigator assigned protocols, L14 Co-Investigator protocol files
- [ ] Desktop layout pass on all Sprint 2 screens
- [ ] Update the paper change log, and add the email service to Development Tools

**Open questions**

1. Can the Secretariat issue modification requests? Table G1 says yes; FR-04 says reviewers or the Chairperson. SOP 4.2 and 6.2 have the Secretariat drafting the letter and the Chairperson finalizing and signing it. Recommended: follow the SOP.
2. The forms in question 1 are still needed.
3. Member types for assignment and quorum (question 4).

**From the SOP manual:**

- Review clock: starts when the Secretariat confirms a complete submission, pauses while waiting for the PI, and ends when the decision is sent. Targets: Expedited 4 weeks, Full Board 6 weeks, compliance review of a resubmission 1 to 2 weeks.
- Assignment: the Chairperson assigns within 2 days; reviewers confirm within 2 days (Expedited) or 3 days (Full Board); Full Board reviewers get the forms at least 2 weeks before the meeting.
- Exemption: the Chairperson or a qualified designee uses FM-AAC-IRB-2048. The outcome is Exempt, Expedited, Full Board or Return for Clarification. Exempt protocols are listed in an Exemption Report for the next meeting, where the Board records Confirmed or Referred for Further Assessment.
- Resubmission: the Secretariat checks the version number and date and the PI's point-by-point response. Minor modifications go to the Chairperson or original reviewers; major modifications go back to Full Board.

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
- [ ] Post-approval submissions backend for the seven forms, with the Early Termination and Final Report rules (FR-05); the Amendment Review Form (FM-AAC-IRB-2020) has been received
- [ ] Protocol messages backend (FR-13)
- [ ] Official documents backend that keeps previous versions (FR-26)
- [ ] Retention (SOP 7.3): closed, terminated or abandoned protocols become Inactive, get the inactive year added to the code, and are kept 3 years, never deleted (FR-30)
- [ ] Audit log made append-only (NFR-03)
- [ ] Report views for administrative reports (FR-14) and performance (FR-23)
- [ ] Backup and restore script (NFR-09)
- [ ] L35 users and roles: add editing of name and contact number, and deactivation (mostly built)
- [ ] L36 External sign-ups: review the MOA and Control Number, then create the account with the applicant's password or a new one, or write a rejection message and send it by email
- [ ] L37 settings (FR-25, NFR-11)
- [ ] L38 audit log, with filters and CSV export
- [ ] L39 system performance

### Chean

- [ ] L11 post-approval reports, L20 messages, L34 Full Board Member comments and vote
- [ ] Tablet sweep of all 41 screens

### Ericka

- [ ] L22 official documents, L23 records and archive, L27 Full Board meeting, L28 issue decision, L29 review performance reports
- [ ] Mobile sweep of all 41 screens

### Carla

- [ ] L21 administrative reports, L41 my account, including the Public Account ID
- [ ] Desktop sweep of all 41 screens
- [ ] Update the change log, add the scheduler to Development Tools, and reconcile the paper with the built system

**Open questions**

1. Please send the letter templates: FM-AAC-IRB-2036 (Approval), 2037 (Modification), 2038 (Disapproval) and 2039 (Exempt from Review).
2. May a PDF library be added to a Supabase Edge Function if one is needed for decision letters?
3. Which settings must the System Administrator be able to change? Some password rules live in Supabase Auth, not a table.
4. Is the Supabase Free plan's lack of automatic backups acceptable if the backup script covers NFR-09 during evaluation?

**From the SOP manual:**

- Post-approval report codes: `PR1` for the first progress report, `A1` for the first amendment, `ET` for early termination and `FR` for the final report.
- Post-approval review usually follows the initial review type. Early termination and protocol violations always go to Full Board. Minor amendments are Expedited; major ones go to Full Board.
- An Exempt protocol takes effect when the Chairperson signs the Exempt from Review Letter. It still needs amendments and a final report.
- A protocol closes when its final report or early termination report is accepted, or when it is identified as abandoned. It then becomes an inactive file.
- Full Board: quorum is 50% plus one, including a non-affiliated and a non-scientist member. Members with a conflict of interest leave the discussion, and yes and no votes go into the minutes.
- Decision letters are emailed, and the PI is asked to acknowledge receipt (SOP 6.2).

**First to cut if time runs short:** scheduled jobs and report views.

**Gate 3 (Sunday):** feature freeze. One synthetic protocol runs from submission to decision, and every FR has a working screen and backend. No sample data remains on the dashboards. Only bug fixes after this point.

## Sprint 4: Test plan and cross-testing begin (Nov 30 to Dec 6)

**Goal:** Testing starts on the frozen build. Only bug fixes change the code.

- [ ] **Alex:** fix bugs from GitHub issues, each logged with the FR number and steps to reproduce
- [ ] **Carla:** test plan; test cases for FR-01 to FR-30 and NFR-01 to NFR-11; first rows of the traceability matrix
- [ ] **Ericka:** synthetic protocol data for every screening combination, plus missing and extra files; Postman collection per role with allowed and blocked requests (NFR-01); start cross-testing Chean's and Alex's screens
- [ ] **Chean:** GitHub Actions on every pull request; start cross-testing Carla's and Ericka's screens
- [ ] **Carla and Chean:** ask the adviser about UAT ethics review, if not already answered

**Test cases must include:** completeness rules, role tabs, Secretariat attribution, both clearance notices, the reviewer deadline notice, External applications seen by the Admin, archiving, and Co-Investigator access (edit, no submit).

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

1. Sprint 1's tables are due Tuesday.
2. Teammates can't build on the current code until it's pushed to GitHub.
3. External sign-up and the Acknowledgment Letter need Brevo in Sprint 1, and real emails can't be tested until you set up Brevo (see "TASK YOU NEED TO ACCOMPLISH ON YOUR END"), earlier than the November 15 deadline. The scheduler is due November 20.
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
| NFR-03 Audit logging | 1, 2, 3 | 4, 5 |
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
