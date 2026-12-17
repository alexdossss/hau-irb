# Showcase guide: what is built so far (Sprints 1 and 2)

A step-by-step walk-through for showing the system to the adviser, the panel or the team. It uses the test data already in Supabase, so nothing new has to be created. Run the app with `npm run dev` and open http://localhost:5173.

Each account's password is the one you set; this guide never lists passwords.

## Test accounts

| Role | Email | Public Account ID |
|---|---|---|
| Principal Investigator (Sample PI) | principalinvestigatorsoc@student.hau.edu.ph | |
| Co-Investigator (Sample Co-Investigator) | coinvestigator@hau.edu.ph | HAU-2026-000022 |
| IRB Secretariat | secretariat@hau.edu.ph | |
| IRB Chairperson | chairperson@hau.edu.ph | |
| IRB Reviewer, Scientist | reviewer@hau.edu.ph | HAU-2026-000007 |
| IRB Reviewer, Non-scientist | fullboard@hau.edu.ph | HAU-2026-000008 |
| Independent Consultant | independentconsultant@hau.edu.ph | HAU-2026-000009 |
| System Administrator | systemadmin@hau.edu.ph | |

Protocols used: **2026-001** (approved, Sample PI, with Sample Co-Investigator) and **2026-004** (under Expedited review, with two reviewers and a consultant opinion).

## Checklist of what is done

**Sprint 1: accounts and submission**
- [ ] Landing page with the HAU-IRB requirements (Public User)
- [ ] Create account for `@hau.edu.ph` and `@student.hau.edu.ph` only; sign in; password reset
- [ ] External sign-up with Control Number and MOA scan, and a status page (the System Administrator's review screen, L36, is not built yet; its backend is done and tested in Postman)
- [ ] Public Account ID on every account; fixed department list; every account keeps at least one role
- [ ] One login, one dashboard tab per role; each account sees only its own roles' dashboards and data (row-level security)
- [ ] New submission: details, screening questions, required files decided by the answers, proof of payment or a waiver for every PI, version and date read from each file
- [ ] Secretariat receives and logs (protocol code `2026-NNN`), checks completeness, and the Acknowledgment Letter is prepared
- [ ] Audit log for every action

**Sprint 2: review workflow**
- [ ] PI adds Co-Investigators (My groups); Co-Investigators accept, help edit and upload, and can't submit
- [ ] Classification (Exempt, Expedited, Full Review, Return for Clarification) with a required basis
- [ ] Reviewer assignment: at least one scientist and one non-scientist primary reviewer; reviewer workload; optional Independent Consultant with a question
- [ ] Chairperson can withdraw a reviewer who does not answer, with a required reason
- [ ] Reviewers accept or decline, declare conflict of interest, and fill FM-2028 and FM-2029
- [ ] Consultant gives an advisory opinion (no vote)
- [ ] Chairperson issues the decision: Approval, Minor or Major Modification, Disapproval
- [ ] PI responds point by point and resubmits; Secretariat checks and logs the resubmission
- [ ] Notifications for every step (emails built, off until Brevo is set up); deadline reminders
- [ ] Review timelines with the SOP targets and pause while waiting for the PI
- [ ] Secretariat dashboard, workflow routing; Chairperson dashboard
- [ ] Works on phone (375 px), tablet (768 px) and desktop (1280 and 1440 px)

## Step-by-step demo (about 20 minutes)

### 1. Public User (not signed in)
1. Open http://localhost:5173. Show the requirements and the downloadable forms.
2. Click **Create account**. Point out that only HAU emails are accepted.
3. Go back and open **External sign-up**. Show the Control Number and MOA fields, and the status page link.

### 2. System Administrator: systemadmin@hau.edu.ph
1. **User accounts and roles**: show the Public Account IDs, filters and search.
2. Click **View account** on Sample IRB Reviewer (HAU-2026-000007): department, IRB member type (Scientist), roles and status.
3. **System settings**: the Notification emails switch and the audit log check.
4. Sign out.

### 3. Principal Investigator: principalinvestigatorsoc@student.hau.edu.ph
1. **My protocols**: open **2026-001**. Show the stage tracker, the decision (Approval, approved period) and the full history.
2. **My groups**: 2026-001 has Sample Co-Investigator (Accepted). Show **Add** and how a pending invite can be cancelled.
3. **New submission** (optional, don't submit): show how the screening answers change the required files.
4. Paste the Chairperson dashboard address `/dashboard/irb-chairperson`: the PI is sent back to My protocols.
5. Sign out.

### 4. Co-Investigator: coinvestigator@hau.edu.ph
1. **Assigned protocols**: only 2026-001 is listed.
2. Click **View**: status, history and every file with **Open**. There is no Submit button.
3. Sign out.

### 5. IRB Secretariat: secretariat@hau.edu.ph
1. **Dashboard**: counts, all open protocols sorted by next action, **Export list** (CSV), recent Secretariat actions, clearances expiring.
2. **Applications** and **Completeness**: the logbook and the completeness check.
3. **Workflow routing**: each protocol's stage, the next responsible party and how long it has waited.
4. **Review timelines**: open 2026-004 to show the SOP target and the days left.
5. Sign out.

### 6. IRB Chairperson: chairperson@hau.edu.ph
1. **Dashboard**: Needs your action and reviewer workload.
2. **Classification**: open 2026-004 to show the recorded Expedited classification and its basis.
3. **Reviewer assignment**: open 2026-004. Two primary reviewers (scientist and non-scientist) and the Independent Consultant. Point out the assignment rule notice and **Withdraw** (cancel it; do not withdraw during the demo).
4. **Decisions**: open 2026-004. Show the consultant's opinion card ("Advisory input, no vote") and that the decision opens only after a scientist and a non-scientist review are submitted.
5. **Notifications**: the type tabs (Decisions, Submissions, Reviews, Deadlines, Groups and accounts).
6. Sign out.

### 7. IRB Reviewer: reviewer@hau.edu.ph
1. **My reviews**: the tiles and the table with each assignment's state and days left.
2. Open 2026-004: the conflict of interest declaration (already declared) and the FM-2028 and FM-2029 forms with the protocol files.
3. Sign out.

### 8. Independent Consultant: independentconsultant@hau.edu.ph
1. **Assigned protocols**: 2026-004 shows Submitted.
2. **View**: the Chairperson's question and the locked opinion.
3. Sign out.

### 9. Security points to mention
- Every dashboard needs a signed-in account, and each account sees only the dashboards of its own roles.
- The rules are enforced in Supabase (row-level security and role-checked database functions), not only in the screens. The tests are in `docs/POSTMAN_SPRINT1.md` and `docs/POSTMAN_SPRINT2.md`.
- Nothing is deleted: removals are recorded, and every action is in a tamper-evident audit log.

## Not built yet
- L36 External sign-ups screen for the System Administrator (backend done)
- Full-board meetings, deliberation and votes
- Decision letters and Full Review decisions
- Post-approval reports and continuing review, with the two clearance expiry reminders
- Real emails: waiting for the Brevo account and secrets
