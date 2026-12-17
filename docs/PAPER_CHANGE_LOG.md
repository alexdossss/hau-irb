# Paper change log (draft)

Paper: `WD402_Group09_ProposalManuscript_v3.docx` (file saved October 25, 2026). This log lists where the paper and the built system differ after Sprints 1 and 2, with proposed wording. Nothing here has been put into the paper yet. Each row needs the team's approval first.

Status: **Draft, December 14, 2026.** Owner: Carla.

## Changes to make in the paper

| # | Paper section | The paper says | The system does | Decided | Proposed wording |
|---|---|---|---|---|---|
| 1 | Workflow (scope paragraph on groups) and Table of roles, Co-Investigator | "A Co-Investigator will have view-only access to the protocol files of the group." Role functions: "view the files uploaded by the PI (view only)." | Co-Investigators help fill in the details and upload files while the protocol is a draft or returned to the research team. Only the PI submits. The Co-Investigator role is given when a PI adds the person to a group, and the person keeps the PI role. | Sprint 1 decisions (Co-Investigators row); roadmap question 7 | "A Co-Investigator can edit the protocol details and upload files while the protocol is being prepared or has been returned to the research team. Only the PI submits. The PI remains the contact for the messages of the HAU-IRB, and Co-Investigators are only informed." Role functions: "Access assigned protocols; edit details and upload files while the protocol is being prepared or returned; view the files of the protocol." |
| 2 | Table of roles, External; FR for External sign-up | "The approval of the External account and any related fee are handled outside the system." | The applicant signs up in the system with the Control Number and the signed MOA. The System Administrator reviews the application in the system (In review, then Accept or Reject with a message). Accepting creates the account. Fees stay outside the system. | Sprint 1 decisions (External applications rows); roadmap question 7 | "The External applicant signs up in the system using the Control Number and a scanned copy of the signed MOA. The System Administrator reviews the application in the system and accepts or rejects it; accepting creates the External account. Any related fee is handled outside the system." |
| 3 | Data Dictionary, Users | No Public Account ID; department is free text. | Every account gets a Public Account ID (`HAU-2026-000123`) that can't be changed. Department is a fixed list: the 9 schools, Graduate School and Other. External accounts have no department. | Sprint 1 decisions (Public Account ID, Departments) | Add a Public Account ID field and change Department to the fixed list. Alex updates the ERD and Data Dictionary to the built tables (roadmap, Alex's task). |
| 4 | Development Tools | Lists Visual Studio Code, GitHub, GitHub Actions, the Supabase CLI, Figma and Postman. No email service or scheduler. | Emails go through Brevo, sent by Supabase Edge Functions. A Supabase Cron job sends new notifications by email every minute (NFR-07) and sends deadline reminders daily. | Roadmap question 10 (Supabase Cron); Email provider decision (Brevo) | See "Development Tools paragraph" below. |
| 5 | Development Tools | "GitHub Actions runs type checks and the test suite on every pull request." | No test runner is installed. Testing uses Postman and manual test steps. | Open: roadmap question 9 | Wait for the answer to question 9. |

## Development Tools paragraph (proposed)

Add after the second paragraph of Development Tools:

> Two services support notifications. Brevo is the email service. Supabase Edge Functions send the emails through it, and its API key is stored as a server-side secret in Supabase, never in the browser (Brevo, n.d.; Supabase, n.d.-c). Supabase Cron runs scheduled jobs inside the database (Supabase, n.d.-b). One job runs every minute and emails new notifications, so that they can be sent within the five-minute target of NFR-07. A second job runs daily and sends deadline reminders.

References to add. APA orders same-author, no-date entries by title, so "Supabase Cron" falls between "Auth" (n.d.-a) and "Edge Functions". It becomes n.d.-b, and the later Supabase letters (and their in-text citations) each move down one. The paragraph above uses the letters after that shift:

- Brevo. (n.d.). *Brevo API documentation*. Retrieved [date], from https://developers.brevo.com/
- Supabase. (n.d.-b). *Supabase Cron*. Retrieved [date], from https://supabase.com/docs/guides/cron

## Terminology: "Full Review" (adviser or panel feedback, December 14, 2026)

The review type is now named **Full Review**, which is the title of SOP 4.2. "Full-board" is kept only for the meeting and its deliberation. The SOP also writes "Full-Board Review" in its outcome list and glossary, so this is a move to the SOP 4.2 title and not the correction of an error.

**A. The review type**

| Where in the paper | Now | Replace with |
|---|---|---|
| Figure L12 title (list of figures and caption) | (Full Board Review) | (Full Review) |
| Scope | Exempt, Expedited, or Full Board | Exempt from Review, Expedited Review, or Full Review |
| Scope | For Full Board review, SOP 4.2 provides | For Full Review, SOP 4.2 provides |
| Table 1, Full Board Member | protocols scheduled for Full Board consideration / review | protocols under Full Review that are scheduled for a full-board meeting |
| Table 4, FR-19 | Exempt, Expedited, Full Board, or Return for Clarification | Exempt from Review, Expedited Review, Full Review, or Return for Clarification |
| Table 4, FR-20 | before the meeting for Full Board review | before the meeting for Full Review |
| Table 4, FR-22 | protocols scheduled for Full Board review | protocols under Full Review that are scheduled for a full-board meeting |
| After Table 5 | six weeks for full-board initial review | six weeks for an initial Full Review |
| Table F1 | Exempt, Expedited, or Full Board. | Exempt from Review, Expedited Review, or Full Review. |

**B. The meeting**

| Where in the paper | Now | Replace with |
|---|---|---|
| Scope | The Full Board meets once a month | The Board holds a full-board meeting once a month |
| Scope | After the reviewers or the Full Board respond | After the reviewers submit their reviews or the Board decides at the full-board meeting |
| Scope | outcome of Full Board deliberation | outcome of the full-board deliberation |
| Data text | Full Board scheduling notices | full-board meeting notices |
| Data dictionary | meeting of the Full Board; deliberation by the Full Board | full-board meeting; full-board deliberation |
| Figure L12 text | the Full Board outcome | the outcome of the full-board deliberation |

**C. Figures to redraw:** C2, L10, L11, L12 and L15. Figure B1 shows the current process from the Chairperson's flowchart, so ask before changing it.

**D. The "Full Board Member" role** is merged into IRB Reviewer (decided December 14). The SOP has no such position; its IRB members review and also vote.

| Where in the paper | Change |
|---|---|
| Role identification paragraph | "Ten system roles" becomes "Nine system roles"; remove Full Board Member from the list; "nine of the ten roles bear accounts" becomes "eight of the nine roles bear accounts" |
| Table 1 | Remove the Full Board Member row. Add to IRB Reviewer: "As a Board member, adds comments and records a vote on protocols under Full Review that are scheduled for a full-board meeting." |
| Use cases, context diagram, NFR-04, role-based access, dashboards, data model paragraph | "ten" becomes "nine" wherever it counts roles or external entities |
| FR-22 and its user column | "Allow an IRB Reviewer who is part of a full-board meeting to access ..." |
| Process 4.0 paragraph | The deliberation input, comments, votes and meeting notices are exchanged with the IRB Reviewer |
| ReviewerAssignments paragraph; data dictionary `role_in_review` | Reviewer or Consultant only. Members of a meeting are kept in their own table |
| Data dictionary, BoardDeliberations | "Board member" in place of "Full Board Member" |
| Appendix L text and Figure L15 | The board meeting screen belongs to the IRB Reviewer |
| Figures C1, C2, D2 and L15 | Remove the Full Board Member actor or entity |

## Figma text changes

The Figma account connected to Claude can only view the file, so nothing in Figma has been changed yet. The same text repeats on Desktop, Tablet, Mobile, Page 4 and Page 5.

| Screen | Now | Replace with |
|---|---|---|
| L01, L15, L24, L28, L29, L34 (type label) | Full Board | Full Review |
| L08 | Expedited or Full Board; Full Board: about 6 weeks | Expedited or Full Review; Full Review: about 6 weeks |
| L19, L37 | Full Board initial review; Full Board, initial | Full Review, initial |
| L25, L42 | Full Board review | Full Review |
| L26 | For Full Board review, assign at least two ... | For Full Review, assign at least two ... |
| L26 | IRB Reviewer, Full Board Member | IRB Reviewer |
| L29 | Average days to decision, Full Board | Average days to decision, Full Review |
| L30 | Full Board, primary reviewer | Full Review, primary reviewer |
| L15, L24, L25 to L29 | Full Board meeting(s); Full Board today | Full-board meeting(s); Full-board meeting today |
| L15 | on the Full Board agenda | on the full-board meeting agenda |
| L24 | Preside over Full Board deliberation | Preside over the full-board deliberation |
| L27 | sent to all Full Board members | sent to all Board members |
| L28 | Full Board outcome; The Full Board decided ...; follows the Full Board | Full-board meeting outcome; The Board decided ...; follows the full-board meeting |
| L33 | Before the Full Board meeting on ... | Before the full-board meeting on ... |
| L34 | Full Board Member (role, menu and page) | IRB Reviewer |
| L35, L38 | Full Board Member (role) | IRB Reviewer, or remove the entry if the person already has it |
| L09, L10, L14, L15, L18, L21, L28, L30 | Compliance check | Compliance review |
| L27 and L34 frame names; "Full Board and System Admin" section | Full Board ... | Keep L27; rename L34 to L34-REV04 and the section to "System Admin" if the team agrees |

## Other differences found by the Sprint 2 check (December 14)

| # | Topic | Proposed wording or action |
|---|---|---|
| 6 | Primary reviewers for Full Review | "The Chairperson assigns at least two primary reviewers, a scientist and a non-scientist, for both Expedited Review and Full Review." (SOP 4.1 and 4.2) |
| 7 | Who classifies | "The Chairperson or a designated qualified member decides the classification. The Secretariat may record it on the Chairperson's behalf, and the record shows who decided and who entered it." |
| 8 | Sign-up email | "Self sign-up accepts only @hau.edu.ph and @student.hau.edu.ph addresses; External applicants use the email in their application." |
| 9 | Modification and resubmission | "The Chairperson issues the modification request. The Secretariat checks and logs the resubmission, and then the Chairperson or the original reviewers do the compliance review." Use "compliance review", not "compliance check". |
| 10 | Screening conditions | Five, not four: "human participants" was added (Figures E1 and L10). |
| 11 | Database | The paper counts twenty entities; the built database has 34 tables. Alex updates the ERD and Data Dictionary. |
| 12 | Functions not described in the paper | Group invitations with accept and decline; reviewers accept or decline with a reason; recusal and replacement; the Chairperson withdraws an assignment with a reason; timeline extension with a reason; reopening a classification; member types set by the System Administrator. |
| 13 | Row 1 also appears elsewhere | The Co-Investigator "view only" wording is also in FR-06, the use cases, Figure C2 and the UAT tasks. |
| 14 | System Administrator | One paragraph says the System Administrator will be the Chairperson; another says it is not yet determined. Choose one. |
| 15 | Proof of payment | Decided December 14: every PI uploads proof of payment or an approved waiver before submitting, as the paper and the SOP say. The paper needs no change here. |

## Adviser's revisions decided December 15 (apply after each is built)

| Topic | The paper says now | Change to |
|---|---|---|
| External role | External is its own role | A type of Principal Investigator: External researcher (outside HAU) |
| IRB Reviewer | IRB Reviewer role | IRB Board Member, with the member types of SOP 1.1 |
| Member-Secretary, non-affiliated and alternate members | Not described | Add them from SOP page 8 and state how they differ |
| Honorarium | Out of scope | A monthly summary of completed reviews and meetings attended is in scope; amounts and payments are not |
| Reviewer's remarks | Go to the Chairperson for consolidation | Add: the Chairperson accepts a review or returns it with a reason; an unresolved disagreement can move the protocol to Full Review |
| Chairperson as reviewer | Recorded outside the system | Allowed as a primary reviewer without a conflict of interest (SOP 4.1) |
| PI forms | Upload only | Filled in on screen, or uploaded as Word or PDF |
| Comments shown to the PI | FR-04 says comments come from reviewers | Consolidated comments from the Chairperson only |
| Who holds system administration | Described in two different ways | One description, after the IRB office confirms |
| Expedited Review results | Approval, minor modification, major modification, or disapproval (SOP 4.2 terms) | December 16, SOP page 12: Approval, Minor Modifications, Disapproval, or Refer to Full-Board Review. Major Modifications only for Full Review |
| Compliance review results | Approval once compliant | December 16, SOP page 12: Approval, Further Minor Modifications, Refer for Renewed Review, or Disapproval |
| Independent Consultant | Gives advisory input | December 16, SOP page 8: also completes the Protocol Assessment Form and the Informed Consent Assessment Form |
| Duties outside protocol review | Memoranda, honorarium certification, site visits and internal audit are excluded | December 16: also list complaints, member training, writing SOPs and the consultant's yearly CV as outside the scope |
| Process flowchart | Figure B1, the current process | Compare Figure B1 with SOP page 12 and redraw it to match. Classification stays with the Chairperson or the Secretariat |

## Needs the team's answer before changing the paper

| # | Topic | The paper says | The roadmap says | Question |
|---|---|---|---|---|
| A | Clearance expiry reminders | Scope and continuing review sections: the system sends two clearance expiration notifications (6 to 8 weeks before, and on expiry) by email and in the system. | Said the paper excludes them. | **Answered December 14: the paper is right.** The paper stays as it is; the two reminders become a Sprint 3 task, and the roadmap's scope line is corrected. |
| B | Sample size | Table 12: 323 across 12 strata | The Capstone Plan: 305 across 10 strata | Roadmap question 5 |
| C | Interpretation tables | Tables 14 and 15 | Task Distribution: Tables 13 and 14 | Roadmap question 6 |
