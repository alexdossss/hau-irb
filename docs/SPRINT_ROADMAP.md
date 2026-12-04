# HAU-IRB Sprint Roadmap

The shared reference for building the HAU-IRB ethics review system. It combines the official Capstone Plan (HAU-IRB Methodology Sprint Plan and Task Distribution, both revised November 6, 2026) with our earlier roadmap. It is checked against the capstone manuscript, the Figma Capstone UI file, and the HAU-IRB SOP Manual (MN-AAC-IRB-2001, Version 6, effective November 1, 2026). The full protocol lifecycle is in `docs/IRB_PROCESS.md`.

**Last updated:** December 2, 2026 (Sprint 2 Phases 1 to 4 done and verified)
**Current sprint:** Sprint 2 (November 16 to 22, running over). Phases 1 to 4 are done and verified live; Phase 5 (screens and Postman steps) is next.
**Current member:** Alex

## Questions waiting for you

Check this list first. Answered questions are removed.

### Still needed from you

- Claude waits for you to send FM-AAC-IRB-2048 (Preliminary Assessment for Exemption) and FM-AAC-IRB-2030 (Primary Reviewer Appointment). Until then, the exemption assessment stores the basis as text and the appointment notice is a plain message. Forms that become on-screen forms (FM-2028, FM-2029, FM-2048) follow the Figma screens.

- **Phases 2 to 4 verified (December 2):** you signed in to each account in the browser pane and Claude ran the steps, checking the database after each one. Everything passed:
  - reopen and Expedited
  - assignment and its rule
  - Exempt referral and the assessor's determination
  - conflict of interest (blocked without details; recusal removes access)
  - the review form (Revise needs a comment; drafts are kept)
  - Minor Modification with items
  - PI responses and the revised file
  - Secretariat return and log
  - Approval (an invalid period is blocked)
  - Review timelines (paused, compliance track, extension)
  - account deactivation and reactivation; deactivating yourself is blocked
  - System settings and the audit check ("All 154 entries are intact")
  - PI access blocked to staff pages
  - notification links
- Live test data now: 2026-001 Approved (recorded Expedited for testing, although it involves minors), 2026-002 Returned for clarification, and 2026-003 Exempt. You created a new account, systemadmin@hau.edu.ph, with the System Administrator role on December 2.
- **Next:** Phase 5 (Sprint 2 screens and `docs/POSTMAN_SPRINT2.md`).

### For the team about Figma

14. **Clearance reminders in Figma (L19, L28, L40):** you chose to follow the paper, which excludes clearance expiry reminders. Should the Figma file drop the "Clearance expiry" section of L19, the "Clearance notifications scheduled" box of L28 and the clearance items of L40?

### For the team (Carla can bring IRB questions to the Chairperson)

5. The plan says a sample of 305 across 10 strata, but the manuscript's Table 12 says 323 across 12 strata, plus 6 internal users for 329. Which is correct?
6. The Task Distribution interprets results with Tables 13 and 14, but the manuscript's scales are Tables 14 and 15. Please align them.
7. The paper needs these changes: External approval now happens inside the system, and the Public Account ID, department list and new tables and fields are added, and Co-Investigators can edit and upload but not submit (the paper says view only). Carla's change log should record them.
8. Figma L36 and L04 still say External approval is "handled outside the system". Should the Figma file be updated to the new approval flow?
9. The plan's GitHub Actions task includes a "test suite", but you chose Postman and no test runner is installed. Should the Action run only the type check and ESLint?
10. Scheduler: decided, Supabase Cron. Carla adds it to Development Tools in the paper.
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
- [ ] **Send FM-AAC-IRB-2048 and FM-AAC-IRB-2030** for Sprint 2 (Claude is waiting for them).
- [x] **Reviewer test accounts for Phase 2:** done November 24 with your approval. HAU-2026-000007 is a Scientist IRB Reviewer; HAU-2026-000008 is a Non-scientist IRB Reviewer (it keeps Full Board Member).
- [ ] **Turn on notification emails (after Brevo):** once the Brevo secrets are in Supabase (see the Brevo task above), sign in as System Administrator, open System settings and switch Notification emails On. Emails then go out within about a minute of each notification.
- [x] **Run the Phase 4 checklist signed in** (done together December 2).
- [x] **Run the Phase 2 and Phase 3 checklists signed in** (done together December 2): start on Classification and click **Record classification** (a saved draft doesn't move the protocol on). Use HAU-2026-000007 and 000008 as the two reviewers. Tell Claude when you're done, so the live records can be checked.
- [ ] **Send the files** listed in "Files and information still needed" below, starting with FM-AAC-IRB-2013.
- [ ] **Commit and push** each finished phase; Claude suggests the commit message.

## Files and information still needed

| Needed | For | Sprint |
|---|---|---|
| FM-AAC-IRB-2013 Registration and Application Form | Protocol application fields beyond the data dictionary | 1 |
| Official FM-AAC-IRB-2031 Acknowledgment Letter | Replaces the draft in `docs/templates/` | 1 |
| Your Brevo sender email (the key goes straight into Supabase secrets) | Sending emails | 1 |
| FM-AAC-IRB-2011 Service Agreement for Independent Consultants | Figma L33 shows it signed before the consultation; tell Claude if it should be uploaded or confirmed in the system | 2 |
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
| FM-2028 and FM-2029 | The November 2025 editions in your Downloads folder are used for the review forms |
| Adding Co-Investigators | A PI adds a person to a protocol's group by their registered email or Public Account ID. HAU and External accounts can both be added. The person must already have an account. The L06 Research team panel uses one field and one button (the separate pop-up is removed) |
| Removing Co-Investigators | Removing someone from their last protocol group removes the Co-Investigator role; the PI role stays |
| Member types | A database enum, stored per account as a list so one person can hold several: `scientist` or `non_scientist`, plus `non_affiliated`, `alternate` and `member_secretary` where they apply. Set by the System Administrator. Used for the Expedited and Full Board assignment rules and for quorum |
| Classification recording | The Chairperson records the classification. The Secretariat can record it on the Chairperson's behalf; the record shows who entered it (Figma L25) |
| Modification requests | The Chairperson issues them from the consolidated reviews. Reviewers only recommend (SOP 4.2 and 6.2) |
| Scheduler | Supabase Cron, calling a Supabase Edge Function every minute, so notification emails go out within 5 minutes; daily reminders use the same scheduler |
| Sprint 2 screens | Claude builds the 15 Sprint 2 screens after the backend, in the current theme and following Figma, so Gate 2 can be tested in the app; the team adjusts them later |
| On-screen forms | FM-2028, FM-2029 and FM-2048 become on-screen forms that follow the Figma screens (L25, L32); Claude waits for the form files before matching every item |
| Groups (Phase 1) | Supabase functions `find_account_for_group`, `add_co_investigator`, `remove_co_investigator` (PI only) and `set_member_types` (System Administrator only). A removed Co-Investigator's row is kept with `removed_at`, never deleted, and re-adding reopens it. PI and Co-Investigators can read each other's account details on shared protocols. Screens: the L06 Research team panel (one field, one button), L12 My groups (also for External PIs), and member types on the System Administrator's account page. Figma L12 and L14 still say Co-Investigators are view-only; that text is outdated |
| Group invitations | Adding a Co-Investigator sends an invitation (Pending). The invitee accepts or declines from the Co-Investigator dashboard. Declined rows show to the PI for 1 day; the "declined" notification stays. The PI can cancel a pending invitation. The PI can't submit while any invitation is Pending. A Co-Investigator can leave a group. Everyone affected gets an in-app notification. Account search (by name, email or Public Account ID) lists only active accounts with the PI or External role, at most 8 at a time |
| Draft resume | `protocols.draft_step` remembers the step a draft was saved on; drafts reopen there. The step circles at the top are clickable; Step 2 needs the title and all 5 screening answers |
| Protocol statuses | The database stores the detailed lifecycle statuses: `draft`, `submitted`, `returned_incomplete`, `for_classification` (complete, coded and logged), `returned_for_clarification`, `under_review` (with the review type: Exempt, Expedited or Full Board), `exempt`, `for_modification`, `resubmitted`, `approved` (Active), `disapproved`, `under_appeal`, `closed` and `archived` (Inactive). Every change goes to the status history |
| L09 stages | L09 shows the PI Figma's 7 stages, grouped from the statuses: Submitted (`submitted`, `returned_incomplete`), Completeness confirmed (`for_classification`), Classified (`returned_for_clarification`, review type set), Under review (`under_review`), Decision (`exempt`, `for_modification`, `disapproved`, `under_appeal`), Compliance check (`resubmitted`), Approval (`approved`, `closed`, `archived`). `draft` shows before the stages |
| Protocol code timing | Assigned when the Secretariat logs the submission, which SOP 2 places right after the completeness check |
| Protocol code format | SOP 2 format `YYYY-NNN`, such as `2027-001`: the year submitted and a 3-digit number in order received, restarting each year. Figma's name part is not used |
| Acknowledgment Letter | FM-AAC-IRB-2031 is emailed through Brevo when the Secretariat confirms completeness and logs the protocol. The draft in `docs/templates/FM-AAC-IRB-2031-draft.md` is used until the IRB provides the official template |
| Logbook entry | SOP 2 fields: code, title, proponent, submission date and receiving Secretariat member. Resubmissions add the resubmission date and receiver |
| Reviewer assignment | The Chairperson assigns reviewers; the Secretariat notifies them and sends the documents (SOP 4.1 and 4.2) |
| Exempt designee (November 21) | The Chairperson either records Exempt as the assessor or sends the assessment to another IRB Chairperson or IRB Reviewer, who records the determination (any of the four outcomes, SOP 4.3). Exempt sets the status to Exempt at once; the letter and the Exemption Report come in Sprint 3 |
| Classified status (November 21) | Expedited and Full Board set the review type and keep the status "Completeness confirmed" (L09 shows "Classified"); assigning reviewers moves the protocol to Under review |
| Clarification (November 21) | The PI edits and clicks Submit; the protocol goes straight back to classification with the same code, without another completeness check |
| Phase 3 decisions (November 23) | The Chairperson's Issue decision screen (L28) is built now for Expedited protocols: Approval, Minor Modification, Major Modification or Disapproval, with the PI notified in the app; letters and Full Board decisions come in Sprint 3. Every primary reviewer fills FM-2028 and FM-2029 (FM-2029 when there are human participants). Declaring a conflict of interest ends the assignment and the Chairperson assigns a replacement. Resubmissions go to the Secretariat (version, date and point-by-point check, resubmission logbook entry), then the Chairperson decides directly or sends it to the original reviewers |
| Phase 4 decisions (November 25) | **Emails:** a Supabase Cron job calls an Edge Function every minute to email new notifications through Brevo (NFR-07, Figma L40); it stays OFF in system settings until Brevo is set up and you switch it on. **Review clock (FR-12, SOP General Rules on Review Timelines):** starts when completeness is confirmed; Expedited 4 weeks (SOP 4.1), Full Board 6 weeks (SOP 4.2), unclassified and Exempt 4 weeks with 6 weeks as the outer limit; it pauses while waiting for the PI's clarification; a resubmission starts a new 2-week compliance period when the Secretariat confirms it; it ends when the decision or action is sent. The Secretariat can extend a target with a required reason, and the PI is notified. **Clearance reminders:** not built, following the paper's scope ("does not compute ethical clearance expiry dates or issue automated renewal reminders"); the Figma clearance sections are out of scope. **Reminders:** reviewer 3 days before the review is due and the day after it is overdue; Chairperson when a reviewer hasn't answered within 2 days (Expedited) or 3 days (Full Board); Secretariat when a review clock is overdue. **Roles (Figma L35):** roles and account status are saved together in one operation; an administrator can't remove their own System Administrator role or deactivate themself. **Audit (NFR-03):** draft saves are also audited, personal notification actions are not; the audit log gets a hash chain so tampering can be detected |
| Reopen classification (November 29) | Not in the SOP; your rule. Only the IRB Chairperson can reopen a recorded Expedited or Full Board classification, only before reviewers are assigned, with a required reason. The earlier classification stays in the record (marked reopened), the protocol goes back to Waiting for classification, the PI and Secretariat are told, and it is audited (migration `20261129141613_add_reopen_classification`) |
| Secretariat "Decided by" (November 29) | When the Secretariat records a classification, the field is labelled "Decided by (IRB Chairperson)", with a note that the Secretariat records the Chairperson's decision (SOP 4.3). Both Chairperson accounts stay selectable |
| Reviewer pool (November 21) | Active accounts with the IRB Reviewer role. Expedited and Full Board each need a scientist and a non-scientist primary reviewer (SOP 4.1 and 4.2). Consultants come from the Independent Consultant role. A reviewer who declines loses access to the protocol and gives a reason; the Chairperson assigns a replacement |
| Backend logic | Lives in Supabase: row-level security, database functions, triggers and Edge Functions. Confirmed November 20: data rules stay in database functions behind row-level security; Edge Functions are used only for work outside the database (emails, External sign-up, reading files, creating accounts). No code comments |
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

### Alex: backend, in 5 phases

Each phase ends with the Supabase security check, an access test per role, the build and ESLint, and a pause for you to commit. Figma frames used: L12 (1:1143), L25 (1:6027), L26 (1:6230), L32 (1:7936).

**Phase 1: Co-Investigators and member types (done November 16)**
- [x] Look up an account by email or Public Account ID for adding to a group (returns only name, department and Public Account ID; nothing else about the account)
- [x] Add and remove a Co-Investigator (PI only, at any stage, as Figma L12 shows for coded protocols); adding gives the Co-Investigator role, removing from the last group takes it away (FR-06, FR-28)
- [x] PI and Co-Investigators can see each other's names on shared protocols
- [x] Member type enum on accounts, set by the System Administrator
- [x] Connect the L06 Research team panel (one field, one button) and the L12 My groups data

**Phase 1 test checklist, round 2 (November 16, after your feedback):**

| # | Sign in as | Do this | Expected |
|---|---|---|---|
| 1 | PI | New submission, "Work with a group", type 2 or more letters of a name, email or `HAU-2026-0000` | A dropdown lists matching HAU and External accounts (name, email, Public Account ID); arrow keys and Enter work |
| 2 | PI | Pick someone before saving, then Save draft | Shown as "Invited when you save", then "Pending" after saving |
| 3 | PI | Invite yourself or the same person again | Yourself never appears in the dropdown; inviting the same person shows "...already has a pending invitation" |
| 4 | Invited account | Sign in | Bell shows "<PI> invited you to join ..."; Co-Investigator tab, Assigned protocols, Invitations box with Accept and Decline |
| 5 | PI | Try to submit while someone is Pending | Error: waiting for <name> to accept; cancel the invitation to submit without them |
| 6 | Invited account | Accept | Protocol appears under Assigned protocols; PI's bell shows "<name> accepted ..."; PI sees "Accepted" |
| 7 | Co-Investigator | Open and edit the protocol | Same screens as the PI; can save details and upload files; no Submit button; "Leave this group" in Research team |
| 8 | Another invited account | Decline | PI's bell shows "<name> declined ..." (stays); PI sees "Declined" for 1 day, then it disappears from the group |
| 9 | PI | Cancel a Pending invite, or Remove an Accepted member | Confirm dialog; the person's bell shows "cancelled your invitation" or "removed you" |
| 10 | Co-Investigator | Leave this group | Back to Assigned protocols; PI's bell shows "<name> left the group" |
| 11 | PI | On Required files click Save draft, leave, then Continue from My protocols | Opens on Required files again |
| 12 | PI | Click the step circles at the top | Step 1 and Step 2 are clickable; Step 2 only opens when the title and all 5 screening answers are filled in (otherwise the same error as Continue); Step 3 is not clickable |
| 13 | PI | My protocols | Under each status badge: "Step 1 of 2 · Protocol details", "Step 2 of 2 · Required files", or "Stage n of 7 · ..." after submission |
| 14 | System Administrator | View account on the Reviewer (000007), set Scientist and Non-affiliated, Save | Green "Member type saved"; reload keeps it |

**Phase 1 round 2 results (November 20):** all 14 steps passed in your test. Changes after it: the search dropdown shows the department on its own line instead of a long chip; invited people can open a read-only preview of the draft (View draft) before answering; the notifications page now lists every notification with an expandable details row and a button to the right page, for every role; bell items open the same page.

**Phase 1 round 3 test checklist:**

| # | Sign in as | Do this | Expected |
|---|---|---|---|
| 1 | PI | Search for a Co-Investigator | Each result shows the name with a small HAU or External tag, the email, then the Public Account ID and department on a third line; nothing is cut off badly |
| 2 | Invited account | Assigned protocols, then View draft on an invitation | Read-only page with the study information, screening answers, the list of files so far, the PI's details, and Accept and Decline; Accept opens the protocol for editing, Decline returns to Assigned protocols |
| 3 | Any role | Bell, then click a notification | Opens the related page (invitation, My groups, the protocol, or External sign-ups) and marks it read |
| 4 | Any role | Bell, then View all notifications | Full list with All and Unread filters and Mark all as read; clicking a row expands it to show when it was received, read and emailed, and a button to the related page |

**Phase 1 round 3 results (November 21):** all 4 steps worked. Changes after it, decided with you: the search tag now shows HAU-IRB (the person also has an IRB Reviewer, Secretariat, Chairperson or Full Board role), HAU (other university accounts) or External; the department wraps instead of being cut off; notifications can be pinned, marked as unread and deleted. Deleting only hides the notification from that person; the record stays in the database. The rules live in the database functions `set_notification_read`, `set_notification_pinned` and `hide_notification`, which only work on your own notifications (migration `20261121114235_add_notification_pin_hide_and_irb_search_tag`).

**Phase 1 round 4 test checklist:**

| # | Sign in as | Do this | Expected |
|---|---|---|---|
| 1 | PI | Search for a Co-Investigator, including someone who is also an IRB Reviewer or Secretariat | Tag says HAU-IRB for that person, HAU for other university accounts, External for External accounts; the department shows in full on the third line |
| 2 | Any role | Notifications page, open a notification, click Pin | Green "Pinned to the top."; the row shows a Pinned chip and moves to the top; the Pinned filter counts it; reload keeps it |
| 3 | Same | Click Unpin | Chip goes away and the row returns to its date order |
| 4 | Same | Click Mark as unread | Row turns highlighted with the New chip; the Unread count and the bell count go up by one; reload keeps it |
| 5 | Same | Click Delete, then Delete in the dialog | Green "Notification deleted."; the row disappears from the page and the bell; reload keeps it gone |

**Phase 1 round 4 results (November 21):** all 5 steps passed. Phase 1 is closed.

**Phase 2: Classification and reviewer assignment (done; verified live December 2)**
- [x] Classification with four outcomes, a required basis, Exempt naming a designee, Return for Clarification sending the note to the PI; no suggested result (FR-19)
- [x] Reviewer list with member type, active reviews and last assignment (workload data for L26)
- [x] Assignment rules: Expedited and Full Board each need at least two primary reviewers, a scientist and a non-scientist (SOP 4.1 and 4.2); deadline defaults to two weeks; optional Independent Consultant (FR-20)
- [x] Reviewers accept or decline; reviewers reach only assigned protocols, and applicants never see reviewer names (FR-08)
- [x] Status changes in the status history, with who did each (FR-11)

**How Phase 2 follows the SOP and the capstone paper:**
- SOP 2 Step 4 and SOP 4.3: the Chairperson, or an authorized qualified designee, completes the preliminary assessment (FM-AAC-IRB-2048), and the result is one of Exempt, Expedited, Full Board or Return for Clarification. When the Chairperson picks Exempt and names another member, the protocol is sent to that member, who records the determination (any of the four). The assessor can't be on the protocol's research team.
- SOP 4.3 Step 4: Exempt from Review sets the status to Exempt; the Secretariat is told to prepare the Exempt from Review Letter (FM-AAC-IRB-2039) and add it to the next Exemption Report (Sprint 3 builds the letter and the report).
- SOP 4.3 Step 4: Return for Clarification sends the note to the PI. The PI edits and clicks Submit; it goes straight back to classification with the same code, without another completeness check.
- SOP 4.3 responsibilities: the Secretariat can record the classification on the Chairperson's or the assessor's behalf. The record keeps who decided, who entered it and the role used.
- SOP 4.1 and 4.2 Step 1: the Chairperson assigns at least two primary reviewers, a scientist and a non-scientist, for both Expedited and Full Board. Reviewers answer within 2 days (Expedited) or 3 days (Full Board). An Independent Consultant is optional (SOP 1.2).
- Capstone paper, scope: the system never computes or suggests a classification, and when the Chairperson serves as a primary reviewer it is recorded outside the system.
- Capstone FR-08: reviewers and consultants see only protocols assigned to them, and lose access when they decline. PIs never see reviewer names.
- Status moves: classified Expedited or Full Board keeps the status "Completeness confirmed" and L09 shows the "Classified" stage; assigning reviewers moves it to Under review.

**Phase 2 backend:** migrations `20261121132940_add_classification_and_reviewer_assignment` and `20261121133130_check_other_accounts_roles_in_classification_and_assignment`. Database functions: `get_classification_assessors`, `save_classification_draft`, `refer_exemption_assessment`, `record_classification`, `get_reviewer_pool`, `assign_reviewers`, `respond_to_assignment`, and `submit_protocol` (now also sends clarifications). Each checks the caller's role inside and is callable by signed-in users only. New notification types: Reviewer Assignment, Assignment Response, Exemption Assessment.

**Phase 2 screens:** Chairperson Classification list and L25 Classify review type; Chairperson Reviewer assignment list and L26 Assign reviewers; Secretariat Classification (same L25 screen, recording on behalf); IRB Reviewer My reviews (accept or decline, and exemption assessments); Independent Consultant Assigned protocols (accept or decline); PI status page shows the clarification note.

**Before you test Phase 2:** as System Administrator, give the IRB Reviewer role to at least two accounts, and set one as Scientist and the other as Non-scientist (View account, IRB member type). You need a protocol that the Secretariat already confirmed complete (status "Completeness confirmed").

**Phase 2 test checklist:**

| # | Sign in as | Do this | Expected |
|---|---|---|---|
| 1 | IRB Chairperson | Classification in the menu | A list "Waiting for classification" with the logged protocols, and a second list for protocols waiting for the PI's clarification |
| 2 | IRB Chairperson | Classify a protocol, pick Expedited, leave the basis empty, click Record classification | Red "Enter the basis for the classification." |
| 3 | IRB Chairperson | Pick a classification, type a basis, click Save draft, then reload | Green "Draft saved."; after reload the choice and basis are still there |
| 4 | IRB Chairperson | Expedited with a basis, Record classification, confirm | Green "Classification recorded: Expedited review."; the page shows the result, the assessor and an Assign reviewers button. The PI gets a notification and L09 shows the Classified stage |
| 5 | IRB Chairperson | Assign reviewers, tick only one reviewer, click Assign reviewers | Red message that two primary reviewers, a scientist and a non-scientist, are needed |
| 6 | IRB Chairperson | Tick the scientist and the non-scientist, keep the deadline (two weeks ahead), optionally pick a consultant, Assign reviewers, confirm | Green "Reviewers assigned…"; Current assignments lists them as "Waiting for answer"; the protocol is Under review. The PI sees "Under review" but no reviewer names |
| 7 | IRB Reviewer (one of them) | My reviews | The protocol is under "Waiting for your answer" with its code, Expedited tag and due date |
| 8 | Same reviewer | Decline with an empty reason, then with a reason | Empty: red "Give the reason for declining." With a reason: green message; the assignment moves to Answered as Declined. The Chairperson and Secretariat get an Assignment Response notification |
| 9 | Other reviewer | Accept | Green message; the assignment shows Accepted |
| 10 | IRB Chairperson | Open the protocol in Reviewer assignment | The declined reviewer shows the reason; you can tick a replacement and assign again |
| 11 | IRB Secretariat | Classification in the menu, classify another protocol as Return for Clarification with a basis and a note | Green "Classification recorded…"; the record says it was entered by the Secretariat on behalf of the Chairperson (if there are two Chairperson accounts, choose one in "Recorded for") |
| 12 | PI of that protocol | Open the protocol | Amber notice with the note; Continue editing, then Submit sends it back. The Chairperson gets a notification and the protocol is back in "Waiting for classification" with the same code |
| 13 | IRB Chairperson | Classify a protocol as Exempt, choose an IRB Reviewer as the member, click Send for assessment | Green "Sent to … for the exemption assessment"; the list shows who is assessing it |
| 14 | That IRB Reviewer | Bell, then the Exemption assessment notification (or My reviews, Assess) | The L25 screen with the protocol's files; record Exempt with a basis. The protocol becomes Exempt from review and the PI and Secretariat are notified |
| 15 | PI or a reviewer who was not assigned | Try opening `/dashboard/irb-chairperson/classification` | Redirected away; the Chairperson pages are not available |

**Phase 3: Reviews, modifications and resubmission (done; verified live December 2)**
- [x] Conflict of interest declared before a review form can be saved (FR-15)
- [x] Review forms FM-2028 and FM-2029 saved as drafts and submitted, stored with the form code and version; consultant opinion (FR-16, FR-17)
- [x] Reviewers don't see each other's forms; the Chairperson sees all to consolidate
- [x] Modification request, PI's point-by-point response and resubmitted files, the Secretariat's compliance check, and the resubmission logbook entry (FR-18, FR-04)
- [x] Chairperson's Issue decision (L28) for Expedited protocols: Approval (with the approved period), Minor or Major Modification (numbered items), Disapproval (FR-21, letters in Sprint 3)

**How Phase 3 follows the SOP and the forms:**
- SOP 4.1, 4.2, 4.3 and SOP 1.2: a reviewer or consultant declares conflict of interest after accepting and before the files open; declaring a conflict recuses them (the assignment ends with the details as the reason) and the Chairperson is told to assign a replacement.
- FM-AAC-IRB-2028 (Rev 0, November 15, 2025) and FM-AAC-IRB-2029 (Rev 0, November 27, 2025) follow Figma L32: each FM-2028 item is Adequate, Revise or N/A (a comment is required for Revise); each FM-2029 element is Yes, No or N/A with the page and paragraph (a comment is required for No). Answers are stored with the form code and version. FM-2029 is required when the protocol has human participants.
- SOP 4.1 Step 4 and 5: every primary reviewer submits; the Chairperson consolidates and decides. The decision opens only when every active primary reviewer of the current round has submitted. The Independent Consultant's opinion is advisory (no vote).
- SOP 6.2: the decision names its letter (FM-2036 Approval, FM-2037 Modification, FM-2038 Disapproval) and the Secretariat is told to prepare and send it. The letter templates come in Sprint 3.
- SOP 2 section 6.2 (Resubmission): the PI answers every item and uploads at least one new file version, then resubmits. The Secretariat checks the version numbers and dates and the point-by-point response, then logs it (a resubmission logbook entry with the receiver) or returns it. The Chairperson then decides directly (compliance review) or sends it to the original reviewers for a new review round.
- Full Board decisions and Full Board resubmissions wait for the Board meeting (Sprint 3).

**Phase 3 backend:** migration `20261123044012_add_reviews_decisions_and_resubmission`. Database functions: `declare_conflict_of_interest`, `save_review_draft`, `submit_review`, `save_consultant_opinion`, `issue_decision`, `save_modification_responses`, `resubmit_protocol`, `review_resubmission`, `send_to_original_reviewers`, and `assign_reviewers` now takes the consultant's question. Protocol files (documents, versions and storage) now open to reviewers and consultants only after they accept and declare no conflict. New notification types: Review Submitted, IRB Decision, Resubmission.

**Phase 3 screens:** IRB Reviewer L31 Declare conflict of interest and L32 Review form (both forms); Independent Consultant L31 and L33 Consultation; Chairperson Decisions list and L28 Issue decision (with Send to original reviewers for resubmissions); Secretariat Resubmissions (check and log); PI and Co-Investigator L10 Respond to modification request; the PI status page shows the decision.

**Before you test Phase 3:** you need an Expedited protocol with two accepted primary reviewers (Phase 2, steps 4 to 9), on a protocol whose screening says human participants = Yes so FM-2029 shows. Assign an Independent Consultant on a new protocol if you want to test step 6.

**Phase 3 recheck by Claude (November 24):**
- Rolled-back tests of every role passed:
  - classify, then assign, accept, declare, review, decide
  - the Full Board decision is blocked
  - the Secretariat returns a resubmission and the PI resubmits again
  - the second round with the original reviewers, then Approval
  - Co-Investigators answer items but cannot resubmit
  - other reviewers, PIs, outsiders and signed-out visitors cannot reach reviews, decisions, items or files
- All 23 migration files match the live database. Build, type check and lint pass. Signed out, every new page redirects to sign-in and every new function and table is refused.
- **Why Reviewer assignment was empty (November 24):** no protocol had been classified yet. 2026-001 had only a saved draft, and Reviewer assignment lists a protocol only after Expedited or Full Board is recorded. The Classification list now shows "Draft saved, not recorded", and the empty Reviewer assignment list links back to Classification.
- **Reviewer setup done with your approval (November 24):** HAU-2026-000007 (Sample IRB Reviewer) is now a Scientist. HAU-2026-000008 (Sample IRB Full Board Member) now also has the IRB Reviewer role, as a Non-scientist. Both changes went through the System Administrator functions and are in the audit log.
- **Full rerun with these real accounts (rolled back):** 2026-001 Expedited through to Approval; 2026-002 Returned for Clarification by the Secretariat; 2026-003 sent to the Scientist reviewer and recorded Exempt. Everything passed.
- **What Claude cannot test:** signing in through the app. The sign-in sends passwords to the hosted Supabase Auth, and Claude does not enter passwords or sign in to hosted services. The signed-in screens are tested by you, using the checklists.
- **Figma check:** L25, L26, L28, L31, L32 and L33 match in content. L30 My reviews works differently from Figma: Figma has summary tiles and one table, while ours has Accept/Decline sections, because SOP 4.1/4.2 has reviewers confirm the assignment first. The layout is aligned in Phase 5.

**Phase 3 test checklist:**

| # | Sign in as | Do this | Expected |
|---|---|---|---|
| 1 | IRB Reviewer (accepted) | My reviews, Open review | L31 Declare conflict of interest; the files are locked until you submit |
| 2 | Same | Choose Yes, leave Details empty, tick the declaration, Submit | Red "Describe the conflict of interest." Then choose No and submit: green message, the review form opens with the protocol files |
| 3 | Same | Mark one FM-2028 item Revise without a comment, fill the rest, overall comments and recommended action, Submit recommendation | Red message asking for a comment on Revise items |
| 4 | Same | Add the comment, leave FM-2029 incomplete, Save draft, reload | Green "Draft saved."; answers are kept after reload. Submit shows a red message until FM-2029 is complete |
| 5 | Same | Complete FM-2029, Submit recommendation, confirm | Green "Review submitted…"; the form is locked; the Chairperson gets a Review submitted notification |
| 6 | Other IRB Reviewer | Open review, declare Yes with details | Recused message; the protocol disappears from your access; the Chairperson and Secretariat are notified (assign a replacement in Reviewer assignment if needed) |
| 7 | Independent Consultant (optional) | Assigned protocols, accept, Open consultation, declare No, write and submit the opinion | The Chairperson's question shows; green "Opinion submitted…" |
| 8 | IRB Chairperson | Decisions | The protocol is under "Ready for your decision" once every active primary reviewer submitted (otherwise under "Waiting for reviews") |
| 9 | IRB Chairperson | Open it | Each reviewer's recommendation with their comments; "View form answers" lists Revise/No items; the consultant's opinion if any. Other reviewers never see these |
| 10 | IRB Chairperson | Choose Minor Modification, write the consolidated summary, add 2 items (section and details), Issue decision, confirm | Green "Decision issued: Minor Modification…"; status For modification; the PI, Co-Investigators and Secretariat get an IRB decision notification |
| 11 | PI | Open the protocol, Respond to modification request | L10 with the numbered items; Resubmit is disabled with the warnings "no response yet" and "No revised file yet" |
| 12 | PI | Answer both items, Save draft, upload a new version of one file (new footer version and date), Resubmit for compliance check, confirm | Green "Resubmitted…"; status Resubmitted; the Secretariat is notified |
| 13 | IRB Secretariat | Resubmissions, Check resubmission | The responses and the revised file with its version and date; Confirm and log (tick the checkbox) adds a resubmission logbook entry and notifies the Chairperson. Return to the PI with a note sends it back instead |
| 14 | IRB Chairperson | Decisions, Compliance review | The PI's responses and the revised files marked "New version"; either Issue decision (for example Approval with the approved period) or Send to original reviewers |
| 15 | IRB Chairperson | Approval: set the approved period end before the start | Red message; with a valid period the PI's status page shows "IRB decision: Approval" with the approved period |
| 16 | PI | Try to open a reviewer's page, e.g. `/dashboard/irb-reviewer/my-reviews` | Redirected away; PIs never see reviewer names or forms |

**Phase 4: Notifications, audit and timelines (done; verified live December 2; emails stay off until Brevo is set up)**
- [x] In-app notifications for every Sprint 2 step, emailed through Brevo within 5 minutes by a scheduled Edge Function (FR-03, NFR-07). Built and switched OFF until Brevo is set up
- [x] Review clock: starts at completeness, pauses while waiting for the PI, Expedited 4 weeks and Full Board 6 weeks, for L19 (FR-12), with extensions that carry a reason
- [x] Deadline reminders for reviewers, the Chairperson and the Secretariat (NFR-07)
- [x] Audit entries for every remaining state change, including drafts, account status and profile changes, with a tamper-evident hash chain (NFR-03)
- [x] Roles and account status saved as one operation; deactivated accounts lose every role in the database itself

**How Phase 4 follows the SOP and the paper:**
- SOP General Rules on Review Timelines: the clock counts calendar weeks from the date the Secretariat confirms completeness; Expedited 4 weeks (SOP 4.1), Full Board 6 weeks (SOP 4.2), compliance review of a resubmission 1 to 2 weeks (2 is used as the target); time waiting for the PI's clarification is not counted; a resubmission starts a new period when the Secretariat confirms it; an extension needs a reason and the PI is told the revised date.
- Capstone FR-12: the Secretariat tracks deadlines and sees overdue protocols. NFR-07: notifications, including deadline reminders, within 5 minutes. NFR-03: every action affecting a protocol or account goes into a tamper-evident audit log.
- Capstone scope: no clearance expiry reminders (the paper excludes them), so the Clearance expiry section of Figma L19 and the clearance items of L40 are not built.

**Phase 4 backend:** migration `20261125154332_add_notification_emails_timelines_accounts_and_audit_chain`.
- New Edge Function `send-notification-emails` (only the scheduler can call it, with a secret kept in the Supabase Vault).
- Supabase Cron jobs: `notification-emails` (every minute) and `deadline-reminders` (daily, 8:00 AM Manila).
- Database functions: `get_review_timelines`, `extend_review_target`, `set_account_access`, `set_system_setting` and `verify_audit_chain`.
- `has_role` now also requires an active account.
- New tables: `review_clock_extensions` and `reminder_log`.
- New notification type: Deadline Reminder.

**Phase 4 screens:**
- Secretariat: Review timelines (L19).
- System Administrator: User accounts now saves roles and status together (L35), and System settings has the email switch and the audit log check.

**Phase 4 checks by Claude (rolled back):**
- Accounts:
  - An administrator can't remove their own admin role or deactivate themself, and an account must keep at least one role.
  - A deactivated account loses every role and function.
- Review timelines:
  - 2026-001 shows a 4-week target.
  - An extension needs a later date and a reason, then notifies the PI.
  - PIs can't open review timelines.
- Reminders are sent once each.
- Audit:
  - Draft saves are now audited.
  - Audit entries can't be edited or deleted, and the chain of 132 entries verifies.
- The email function refuses a wrong secret and reports "switched off".
- **Mistake to note:** one test script by Claude was wrongly written and saved a real change. Sample IRB Reviewer (HAU-2026-000007) was deactivated and given Full Board Member at 15:44 UTC on November 25. It was restored right away through the same admin function. Both changes stay in the audit log.

**Phase 4 test checklist:**

| # | Sign in as | Do this | Expected |
|---|---|---|---|
| 1 | IRB Secretariat | Review timelines | Tiles (On track, Due within 7 days, Overdue, Paused), the SOP periods, and one row per running review. 2026-001, 2026-002 and 2026-003 show "Initial, not yet classified", 4 weeks, due 4 weeks after completeness was confirmed |
| 2 | IRB Secretariat | Extend on one row, leave the reason empty, Extend | Red "Enter the reason…" |
| 3 | IRB Secretariat | Pick a date before the current target, with a reason | Red message that it must be after the current target |
| 4 | IRB Secretariat | A later date with a reason, Extend | Green message; the row shows the new due date and "Extended: reason"; the PI gets a notification with the reason |
| 5 | IRB Chairperson, then the PI | Return a protocol for clarification, then check Review timelines as the Secretariat | That row shows "Paused, waiting for the PI"; after the PI sends the clarification, the due date moves later by the days it was paused |
| 6 | System Administrator | User accounts: on a test account, change two roles and set the status to Deactivated, then Save roles and status | Green message; both changes saved together. Signing in with that account shows no dashboard |
| 7 | System Administrator | Set it back to Active with its roles | The account works again |
| 8 | System Administrator | Try to untick your own System Administrator role, or deactivate yourself | Red message; nothing changes |
| 9 | System Administrator | System settings | Notification emails Off and External sign-up email code Off. Verify the audit log shows "All N entries are intact" |
| 10 | Any reviewer | Wait for a review due within 3 days (or ask Claude to run the reminder job) | A Deadline reminder notification; the bell links to My reviews |

**Phase 5: Screens and test steps**
- [ ] Sprint 2 screens connected to the backend, in the current theme
- [ ] Postman steps for Gate 2 in `docs/POSTMAN_SPRINT2.md`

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

**Open questions:** none; answered November 16 (see Decisions).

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
- [x] Scheduled jobs: reviewer deadline reminders and overdue flags (FR-03, FR-12), built in Sprint 2 Phase 4. Clearance expiry reminders dropped on November 25 (the paper's scope excludes them)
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
