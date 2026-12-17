# HAU-IRB Protocol Lifecycle

The main HAU-IRB process, from the first form a researcher fills in to the archived file. It is based on the HAU-IRB SOP Manual (MN-AAC-IRB-2001, Version 6) and the manuscript's functional requirements. Use it together with `docs/SPRINT_ROADMAP.md`; where a decision in the roadmap differs, the roadmap's decision applies.

## 1. Before submission

- A public user views the submission requirements and guidance without signing in (FR-01).
- The researcher creates an account and becomes the Principal Investigator (PI).

## 2. Submission (PI, helped by Co-Investigators)

- The PI fills in the Registration and Application Form (FM-2013).
- The PI uploads the protocol, the informed consent form, research tools, team CVs, and proof of payment or an approved fee waiver.
- Co-Investigators can help fill in forms and upload documents (FR-06).
- On submit, the system runs the automated completeness check against the Review Checklist (FM-2012) and records an audit log entry.
- Status: Submitted.

## 3. Intake (Secretariat)

- The Secretariat receives and logs the submission (FR-09).
- The Secretariat reviews the automated check result and confirms it or overrides it with a justification (FR-10).
- The Secretariat verifies the payment or waiver.
- For an external researcher, the Secretariat checks that an MOU or MOA with HAU exists.
- If incomplete, the submission goes back to the PI. Status: Returned, incomplete.
- If complete:
  - The Secretariat assigns a protocol code (YYYY-NNN, for example 2027-001).
  - The logbook entry records the code, title, proponent, submission date and receiver.
  - The Secretariat sends the Acknowledgment Letter (FM-2031).
  - The review clock starts. All SOP timelines count from the date completeness is confirmed.

## 4. Classification (Chairperson)

The Chairperson picks one of four paths:

- **Exempt:** no human participants, or minimal risk that fits an exemption category. The Chairperson fills in the Preliminary Assessment Form (FM-2048).
- **Expedited:** minimal risk, no vulnerable group, and the study creates no vulnerability (for example, non-sensitive surveys).
- **Full Review:** more than minimal risk, or involves minors, sensitive topics, data or privacy issues, dependent relationships, or clinical trials.
- **Return for Clarification:** not enough information to classify.

## 5. Review paths

### A. Exempt

- The Secretariat issues the Exempt from Review Letter (FM-2039). The exemption takes effect once it is signed.
- The exemption is listed in the Exemption Report at the next meeting.
- The Board marks it Confirmed or Referred for Further Assessment.

### B. Expedited (decision within 4 weeks)

- The Chairperson assigns at least 2 reviewers: one scientist and one non-scientist (the non-scientist covers the ICF). The Chairperson may add an Independent Consultant.
- Staff notify the reviewers the same day with the Primary Reviewer Appointment (FM-2030). Reviewers respond within 2 days.
- Each reviewer declares any conflict of interest (FR-15).
- Each reviewer fills in the Protocol Assessment Form (FM-2028) and the ICF Assessment Form (FM-2029).
- The Chairperson consolidates the recommendations. If the Chairperson and reviewers disagree and can't settle it, the Chairperson can escalate the protocol to Full Review.
- The result is reported at the next meeting for information only.

### C. Full Review (decision within 6 weeks)

- The Chairperson assigns at least 2 primary reviewers within 2 days. Reviewers confirm within 3 days.
- Reviewers get the forms at least 2 weeks before the meeting. Other members get an executive summary.
- The meeting is held monthly. Quorum is checked, members with a conflict of interest step out, and the reviewers present their findings.
- The Board discusses technical, ethical and ICF issues, then votes. Majority wins.
- Staff record the Minutes (FM-2035).
- The Chairperson signs the decision letter within 3 days after the meeting.

## 6. Decision (Chairperson signs, staff send)

- **Approved:** Approval Letter (FM-2036). The study becomes Active.
- **Minor or major modification:** Notification of IRB Decision (FM-2037).
- **Disapproved:** Notification of IRB Decision (FM-2038).

The letter is emailed, and the PI is asked to acknowledge receipt. A copy is filed in the protocol folder.

## 7. Loops back into the system

### Resubmission (after a modification decision)

- The PI uploads revised documents with an updated version number and date in the footer, plus a point-by-point response (FR-04).
- The Secretariat checks completeness, the version, and that each response matches a required change.
- Minor modifications go to the Chairperson or the original reviewers, with a decision in 1 to 2 weeks.
- Major modifications, or any new risk issue, go through Full Review again.

### Appeal (after a disapproval)

- The PI files an appeal (SOP 9.2).
- The appeal goes on the next meeting's agenda. The PI may be called in to clarify.
- The Board decides by consensus, and the response is sent to the PI.

## 8. Post-approval (study is Active, FR-05)

Every report follows the same steps: received, coded, protocol file retrieved, Chairperson notified, reviewed, decision sent. The review type usually matches the initial review.

| Report | Form | When | Code |
|---|---|---|---|
| Progress Report | FM-2014 | Every 6 months | PR1, PR2 and so on |
| Amendment | FM-2020 | Before the change is implemented | A1, A2 and so on |
| Deviation or Violation | FM-2022 | Within 1 week of the event | None |
| SAE or RNE | FM-2024 | On-site 7 to 14 days, off-site within 4 weeks, deaths 24 to 48 hours | None |
| Continuing Review | FM-2026 | At least 30 days before clearance expires | None |

The response to any report is an Approval Letter or a Request for Information (FM-2016).

Site visits (FM-2040 and 2041) and participant complaints (FM-2042) can also happen in this phase.

## 9. Exit

1. **Final Report** (FM-2027, code FR): due within 4 weeks after the study ends. The outcome is Approval of Final Report (FM-2019), which closes the study, or a request to resubmit with corrections.
2. **Early Termination** (FM-2018, code ET): always goes to Full Review, and also ends with FM-2019.
3. **Disapproved with no appeal, or abandoned:** the Chairperson notifies the PI, and the protocol is marked inactive.

### Archiving (SOP 7.3)

- The file is reclassified as Inactive.
- The code gets the year it became inactive added to it. The SOP's example has a typo, so the exact format is confirmed with Dr. Noriel before it is built. A likely format is `2026-001-2029`.
- The file is kept for 3 years.

## Suggested status set

Draft, Submitted, Returned as incomplete, Complete (coded), For classification, Under review (Exempt, Expedited or Full Review), For modification, Resubmitted, Approved or Active, Disapproved, Under appeal, Closed, Archived.
